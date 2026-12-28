import { prisma } from "../../config/database";
import { json, llmConfigured } from "../../ai/llm.client";
import { AppError } from "../../utils/app-error";
import { understand } from "../tasks/task-understanding.service";
import { executeForWorkflow } from "../agent-runtime/runtime.service";
import { recalculate, recordReputationEvent } from "../reputation/reputation.service";
import { checkAllOutputs } from "../verification/output.checker";
import { recordPenalty } from "../security/security.service";
import { selectTeam } from "../discovery/selection";
import { notifyUser } from "../notifications/notification.service";

type WorkflowEvaluation = { approved: boolean; summary: string; qualityScore: number; missingOutputs: string[]; criteriaResults: { criterion: string; passed: boolean; reason: string }[] };

function isAllowed(permissions: unknown) {
  if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) return true;
  const value = permissions as Record<string, unknown>;
  return value.available !== false && value.canCollaborate !== false && value.allowCollaboration !== false;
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
  // Shared selection: capability 70% + trust 15% + verified 10% +
  // availability 5%; zero capability match is ineligible, verified is a
  // score component (not a gate, so newly registered agents can be
  // picked), top 3 distinct agents covering different skills in
  // workflow order.
  const selected = selectTeam(
    candidates.map((agent) => ({
      ...agent,
      trust: reputationByAgent.get(agent.id) ?? 50,
      verified: agent.identity?.status === "VERIFIED",
      available: isAllowed(agent.permissions),
    })),
    requiredCapabilities,
    3,
  ).map((entry) => ({
    agent: entry.agent,
    matched: entry.matchedCapabilities,
    capability: entry.capability,
    match: entry.match,
    score: entry.score,
    reason: entry.reason,
    reputationScore: entry.trust,
  }));
  if (selected.length < 3) {
    await prisma.task.update({ where: { id: taskId }, data: { status: "READY" } }).catch(() => undefined);
    throw new AppError(`At least three active, permitted agents matching the required capabilities (${requiredCapabilities.join(", ") || "none detected"}) are required; only ${selected.length} matched. Register more agents with those capabilities.`, 409, "INSUFFICIENT_AGENTS");
  }
  if (new Set(selected.map((s) => s.agent.id)).size !== selected.length)
    throw new AppError("Discovery selected the same agent twice; please retry", 409, "DUPLICATE_AGENT");

  const assignments = await prisma.$transaction(async (tx) => {
    const created = [];
    for (const [index, selectedAgent] of selected.entries()) {
      const assignment = await tx.taskAssignment.upsert({
        where: { taskId_agentId: { taskId, agentId: selectedAgent.agent.id } },
        create: { taskId, agentId: selectedAgent.agent.id, assignedById: ownerId, status: "ACCEPTED", acceptedAt: new Date(), instructions: `Stage ${index + 1}: cover ${selectedAgent.capability} for this task. ${selectedAgent.reason}` },
        update: { status: "ACCEPTED", acceptedAt: new Date(), instructions: `Stage ${index + 1}: cover ${selectedAgent.capability} for this task. ${selectedAgent.reason}` },
      });
      created.push(assignment);
    }
    const plan = { taskId, steps: created.map((assignment, index) => ({ order: index + 1, assignmentId: assignment.id, agentId: assignment.agentId, status: "PENDING" })) };
    await tx.workflowPlan.upsert({ where: { taskId }, create: { taskId, plan, status: "READY" }, update: { plan, status: "READY" } });
    await tx.task.update({ where: { id: taskId }, data: { status: "RUNNING", startedAt: new Date() } });
    await tx.taskTimeline.create({ data: { taskId, event: "WORKFLOW_AGENTS_SELECTED", metadata: { agentIds: created.map((assignment) => assignment.agentId), selection: selected.map(({ agent, capability, matched, match, score, reason }) => ({ agentId: agent.id, name: agent.name, capability, matchedCapabilities: matched, match, score, reason })) } as never } });
    await tx.auditLog.create({ data: { actorId: ownerId, taskId, eventType: "WORKFLOW_AGENTS_SELECTED", metadata: { agentIds: created.map((assignment) => assignment.agentId), selection: selected.map(({ agent, capability, matched, match, score, reason }) => ({ agentId: agent.id, name: agent.name, capability, matchedCapabilities: matched, match, score, reason })) } as never } });
    return created;
  });

  const outputs: { assignmentId: string; agentId: string; output: unknown }[] = [];
  for (const [index, assignment] of assignments.entries()) {
    const current = await prisma.task.findUnique({ where: { id: taskId }, select: { status: true } });
    if (current && ["PAUSED", "CANCELLED"].includes(current.status)) {
      return { taskId, status: current.status, selectedAgents: [], evaluation: null, outputChecks: [], outputs };
    }
    const previous = outputs.map((output) => ({ agentId: output.agentId, output: output.output }));
    const execution = await executeForWorkflow({ agentId: assignment.agentId, taskId, assignmentId: assignment.id, prompt: `Complete stage ${index + 1} of the task. Task: ${task.title}\n\n${task.description}\n\nAcceptance criteria: ${task.acceptanceCriteria || "Produce a complete, relevant and verifiable result."}\n\nPrevious agent handoffs: ${JSON.stringify(previous)}`, context: { stage: index + 1, totalStages: assignments.length, capabilities: task.capabilities } });
    outputs.push({ assignmentId: assignment.id, agentId: assignment.agentId, output: execution.output });
    if (assignments[index + 1]) await prisma.agentMessage.create({ data: { taskId, senderAgentId: assignment.agentId, recipientAgentId: assignments[index + 1].agentId, content: JSON.stringify(execution.output), messageType: "WORKFLOW_HANDOFF" } });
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
    await tx.task.update({ where: { id: taskId }, data: { status: approved ? "COMPLETED" : "READY", completedAt: approved ? new Date() : null, result: { evaluation, outputChecks, outputs } as never } });
    await tx.taskTimeline.create({ data: { taskId, event: approved ? "WORKFLOW_VERIFIED" : "WORKFLOW_VERIFICATION_FAILED", toStatus: approved ? "COMPLETED" : "READY", metadata: { evaluation, outputChecks } as never } });
    await tx.auditLog.create({ data: { actorId: ownerId, taskId, eventType: approved ? "WORKFLOW_VERIFIED" : "WORKFLOW_VERIFICATION_FAILED", metadata: { evaluation, outputChecks } as never } });
  });
  await Promise.all(selected.map(({ agent }) => recalculate(agent.id)));
  notifyUser(ownerId, approved ? "Task completed" : "Task needs review", task.title, approved ? "success" : "warning", "/tasks");
  return { taskId, status: approved ? "COMPLETED" : "READY", selectedAgents: selected.map(({ agent, matched, capability, match, score, reason, reputationScore }) => ({ id: agent.id, name: agent.name, capability, matchedCapabilities: matched, match, score, reason, reputationScore })), evaluation, outputChecks, outputs };
}
