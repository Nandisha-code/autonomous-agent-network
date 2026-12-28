import { prisma } from "../../config/database";
import { json, llmConfigured } from "../../ai/llm.client";
import { AppError } from "../../utils/app-error";
import { understand } from "../tasks/task-understanding.service";
import { executeForWorkflow } from "../agent-runtime/runtime.service";
import { recalculate, recordReputationEvent } from "../reputation/reputation.service";
import { checkAllOutputs } from "../verification/output.checker";
import { recordPenalty } from "../security/security.service";
import { notifyUser } from "../notifications/notification.service";

type WorkflowEvaluation = { approved: boolean; summary: string; qualityScore: number; missingOutputs: string[]; criteriaResults: { criterion: string; passed: boolean; reason: string }[] };

function isAllowed(permissions: unknown) {
  if (!permissions) return false;
  if (Array.isArray(permissions)) {
    const values = permissions.map((permission) => String(permission).toLowerCase());
    return values.includes("collaborate") || values.includes("allow-collaboration") || values.includes("allowcollaboration");
  }
  if (typeof permissions !== "object") return false;
  const value = permissions as Record<string, unknown>;
  if (value.available === false || value.canCollaborate === false || value.allowCollaboration === false || value.collaborate === false) return false;
  return value.canCollaborate === true || value.allowCollaboration === true || value.collaborate === true;
}

function capabilityScore(agentCapabilities: string[], requiredCapabilities: string[]) {
  const available = new Set(agentCapabilities.map((capability) => capability.toLowerCase()));
  const matched = requiredCapabilities.filter((capability) => available.has(capability.toLowerCase()));
  return { matched, score: requiredCapabilities.length ? matched.length / requiredCapabilities.length : 0 };
}

export async function autoRun(taskId: string, ownerId: string) {
  const initialTask = await prisma.task.findUnique({ where: { id: taskId } });
  if (!initialTask || initialTask.ownerId !== ownerId) throw new AppError("Task not found", 404, "NOT_FOUND");
  if (["COMPLETED", "CANCELLED"].includes(initialTask.status)) throw new AppError("Task can no longer be orchestrated", 409, "INVALID_TASK_STATE");

  const { task } = await understand(taskId, ownerId);
  const requiredCapabilities = task.capabilities.map((capability) => capability.toLowerCase());
  const candidates = await prisma.agent.findMany({ where: { status: "ACTIVE" }, include: { identity: true } });
  const reputation = await prisma.reputationSnapshot.findMany({ where: { agentId: { in: candidates.map((agent) => agent.id) } }, orderBy: { createdAt: "desc" } });
  const reputationByAgent = new Map<string, number>();
  for (const snapshot of reputation) if (!reputationByAgent.has(snapshot.agentId)) reputationByAgent.set(snapshot.agentId, snapshot.score);
  const scored = candidates
    .filter((agent) => agent.identity?.status === "VERIFIED" && isAllowed(agent.permissions))
    .map((agent) => {
      const capability = capabilityScore(agent.capabilities, requiredCapabilities);
      const reputationScore = reputationByAgent.get(agent.id) || 0;
      return { agent, matched: capability.matched, score: capability.score * 0.7 + (reputationScore / 100) * 0.3, reputationScore };
    })
    .sort((a, b) => b.score - a.score);
  if (scored.length < 3) throw new AppError("At least three active, verified and permitted agents are required", 409, "INSUFFICIENT_AGENTS");
  const roleOrder = (agent: (typeof scored)[number]["agent"]) => {
    const value = `${agent.name} ${agent.agentType}`.toLowerCase();
    if (value.includes("product")) return 0;
    if (value.includes("architect")) return 1;
    if (value.includes("planner") || value.includes("development")) return 2;
    return 3;
  };
  const selected = [...scored].sort((a, b) => roleOrder(a.agent) - roleOrder(b.agent) || b.score - a.score).slice(0, 3);

  const assignments = await prisma.$transaction(async (tx) => {
    const created = [];
    for (const [index, selectedAgent] of selected.entries()) {
      const assignment = await tx.taskAssignment.upsert({
        where: { taskId_agentId: { taskId, agentId: selectedAgent.agent.id } },
        create: { taskId, agentId: selectedAgent.agent.id, assignedById: ownerId, status: "ACCEPTED", acceptedAt: new Date(), instructions: `Stage ${index + 1}: use your ${selectedAgent.agent.agentType} role to contribute to the task.` },
        update: { status: "ACCEPTED", acceptedAt: new Date(), instructions: `Stage ${index + 1}: use your ${selectedAgent.agent.agentType} role to contribute to the task.` },
      });
      created.push(assignment);
    }
    const plan = { taskId, steps: created.map((assignment, index) => ({ order: index + 1, assignmentId: assignment.id, agentId: assignment.agentId, status: "PENDING" })) };
    await tx.workflowPlan.upsert({ where: { taskId }, create: { taskId, plan, status: "READY" }, update: { plan, status: "READY" } });
    await tx.task.update({ where: { id: taskId }, data: { status: "RUNNING", startedAt: new Date() } });
    await tx.taskTimeline.create({ data: { taskId, event: "WORKFLOW_AGENTS_SELECTED", metadata: { agentIds: created.map((assignment) => assignment.agentId) } } });
    await tx.auditLog.create({ data: { actorId: ownerId, taskId, eventType: "WORKFLOW_AGENTS_SELECTED", metadata: { agentIds: created.map((assignment) => assignment.agentId) } } });
    return created;
  });

  const outputs: { assignmentId: string; agentId: string; output: unknown }[] = [];
  for (const [index, assignment] of assignments.entries()) {
    const previous = outputs.map((output) => ({ agentId: output.agentId, output: output.output }));
    const selectedAgent = selected[index].agent;
    const stageRole = index === 0
      ? "Product Analyst: define concrete product and functional requirements."
      : index === 1
        ? "Tech Architect: use the Product Analyst handoff to design the technology stack and architecture. Map architecture decisions to the requirements; do not produce a generic template."
        : "Development Planner: use every previous handoff, including requirements and architecture, to create an implementation roadmap with milestones, dependencies and delivery risks.";
    const handoff = previous.length
      ? JSON.stringify(previous, null, 2)
      : "No previous handoff. You are the first stage.";
    const prompt = `You are stage ${index + 1} of ${assignments.length} in a collaborative AgentTrust workflow.\n${stageRole}\n\nTask title: ${task.title}\nTask description: ${task.description}\nAcceptance criteria: ${task.acceptanceCriteria || "Produce a complete, relevant and verifiable result."}\n\nPrevious agent handoffs (authoritative input):\n${handoff}\n\nReturn a concrete deliverable for your role. Explicitly reference relevant previous decisions and identify assumptions. Do not ignore or replace the previous handoffs with generic content.`;
    await prisma.taskAssignment.update({ where: { id: assignment.id }, data: { status: "IN_PROGRESS" } });
    let execution;
    try {
      execution = await executeForWorkflow({ agentId: assignment.agentId, taskId, assignmentId: assignment.id, prompt, context: { stage: index + 1, totalStages: assignments.length, role: stageRole, capabilities: task.capabilities, previousHandoffs: previous, inputAgent: selectedAgent.name } });
    } catch (error) {
      await prisma.taskAssignment.update({ where: { id: assignment.id }, data: { status: "FAILED", output: { error: error instanceof Error ? error.message : String(error) } as never } });
      throw error;
    }
    outputs.push({ assignmentId: assignment.id, agentId: assignment.agentId, output: execution.output });
    await prisma.agentMessage.create({
      data: {
        taskId,
        senderAgentId: assignment.agentId,
        recipientAgentId: assignments[index + 1]?.agentId,
        content: JSON.stringify(execution.output),
        messageType: assignments[index + 1] ? "WORKFLOW_HANDOFF" : "WORKFLOW_RESULT",
      },
    });
  }

  const localEvaluation = (): WorkflowEvaluation => {
    const checks = checkAllOutputs(task, outputs.map((o) => o.output));
    const passed = checks.every((c) => c.passed);
    return { approved: passed, summary: passed ? "All agent outputs contain the required sections." : "Some outputs missed required sections.", qualityScore: passed ? 90 : 40, missingOutputs: checks.flatMap((c) => c.missing), criteriaResults: checks.map((c, i) => ({ criterion: `stage-${i + 1}`, passed: c.passed, reason: c.reason })) };
  };
  const evaluation = llmConfigured() ? await json<WorkflowEvaluation>([
    { role: "system", content: "You are the AgentTrust verification engine. Evaluate every output against the acceptance criteria. Return JSON with approved boolean, summary, qualityScore from 0 to 100, missingOutputs array, and criteriaResults array containing criterion, passed boolean and reason. Do not approve missing or incomplete work." },
    { role: "user", content: JSON.stringify({ task: { title: task.title, description: task.description, acceptanceCriteria: task.acceptanceCriteria }, outputs }) },
  ]).catch(() => localEvaluation()) : localEvaluation();
  const outputChecks = checkAllOutputs(task, outputs.map((output) => output.output));
  const approved = Boolean(evaluation.approved) && evaluation.missingOutputs.length === 0 && outputChecks.every((check) => check.passed);
  for (const [index, check] of outputChecks.entries()) if (!check.passed) await recordPenalty(outputs[index].agentId, "CONFIRMED_BAD_WORK", -15, { reason: check.reason, missing: check.missing, taskId }, outputs[index].assignmentId);
  if (approved) for (const output of outputs) {
    await recordReputationEvent(output.agentId, "SUCCESSFUL_VERIFIED_TASK", 10, { taskId }, output.assignmentId);
    if (evaluation.qualityScore >= 85) await recordReputationEvent(output.agentId, "HIGH_QUALITY_RESULT", 5, { taskId, qualityScore: evaluation.qualityScore }, output.assignmentId);
  }
  await prisma.$transaction(async (tx) => {
    await tx.verification.upsert({ where: { taskId }, create: { taskId, status: approved ? "APPROVED" : "REJECTED", criteria: { text: task.acceptanceCriteria }, summary: evaluation.summary }, update: { status: approved ? "APPROVED" : "REJECTED", summary: evaluation.summary } });
    for (const output of outputs) await tx.assignmentVerification.upsert({ where: { assignmentId: output.assignmentId }, create: { assignmentId: output.assignmentId, status: approved ? "APPROVED" : "REJECTED", output: output.output as never, feedback: evaluation.summary }, update: { status: approved ? "APPROVED" : "REJECTED", output: output.output as never, feedback: evaluation.summary } });
    await tx.taskResult.create({ data: { taskId, result: { evaluation, outputChecks, outputs } as never } });
    await tx.task.update({ where: { id: taskId }, data: { status: approved ? "COMPLETED" : "RUNNING", completedAt: approved ? new Date() : null, result: { evaluation, outputChecks, outputs } as never } });
    await tx.taskTimeline.create({ data: { taskId, event: approved ? "WORKFLOW_VERIFIED" : "WORKFLOW_VERIFICATION_FAILED", toStatus: approved ? "COMPLETED" : "RUNNING", metadata: { evaluation, outputChecks } as never } });
    await tx.auditLog.create({ data: { actorId: ownerId, taskId, eventType: approved ? "WORKFLOW_VERIFIED" : "WORKFLOW_VERIFICATION_FAILED", metadata: { evaluation, outputChecks } as never } });
  });
  await Promise.all(selected.map(({ agent }) => recalculate(agent.id)));
  notifyUser(ownerId, approved ? "Workflow completed" : "Workflow needs review", `${task.title} ${approved ? "completed successfully" : "requires review of its outputs"}.`, approved ? "success" : "warning", "/orchestration");
  return { taskId, status: approved ? "COMPLETED" : "RUNNING", selectedAgents: selected.map(({ agent, matched, reputationScore }) => ({ id: agent.id, name: agent.name, matchedCapabilities: matched, reputationScore })), evaluation, outputChecks, outputs };
}
