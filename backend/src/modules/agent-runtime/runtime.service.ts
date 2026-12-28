import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { chat, fallbackText, llmConfigured } from "../../ai/llm.client";
async function ownedExecution(id: string, userId: string) {
  const e = await prisma.agentExecution.findUnique({ where: { id } });
  if (!e) throw new AppError("Execution not found", 404, "NOT_FOUND");
  const a = await prisma.agent.findUnique({ where: { id: e.agentId } });
  if (!a || a.ownerId !== userId)
    throw new AppError("Execution not found", 404, "NOT_FOUND");
  return e;
}
export async function execute(
  userId: string,
  data: {
    agentId: string;
    taskId?: string;
    assignmentId?: string;
    prompt: string;
    context?: unknown;
  },
) {
  const a = await prisma.agent.findUnique({ where: { id: data.agentId } });
  if (!a || a.ownerId !== userId || a.status !== "ACTIVE")
    throw new AppError("Agent not available", 404, "AGENT_NOT_FOUND");
  if (!data.prompt.trim()) throw new AppError("Execution prompt is required", 400, "VALIDATION_ERROR");
  return runAgent({ ...data, userId, requireOwnership: true });
}

async function runAgent(data: { userId?: string; requireOwnership: boolean; agentId: string; taskId?: string; assignmentId?: string; prompt: string; context?: unknown }) {
  const a = await prisma.agent.findUnique({ where: { id: data.agentId }, include: { identity: true } });
  if (!a || a.status !== "ACTIVE" || (data.requireOwnership && a.ownerId !== data.userId)) throw new AppError("Agent is not available", 404, "AGENT_NOT_AVAILABLE");
  if (a.identity?.status !== "VERIFIED") throw new AppError("Agent identity must be verified before execution", 403, "IDENTITY_NOT_VERIFIED");
  const e = await prisma.agentExecution.create({
    data: {
      agentId: data.agentId,
      taskId: data.taskId,
      assignmentId: data.assignmentId,
      prompt: data.prompt,
      context: data.context as never,
      status: "RUNNING",
      startedAt: new Date(),
      attempts: 1,
    },
  });
  await prisma.executionLog.create({
    data: { executionId: e.id, message: "Execution started" },
  });
  try {
    let text: string; let source = "llm";
    if (llmConfigured()) {
      try {
        text = await chat([
          { role: "system", content: `You are the ${a.name} agent in a sequential multi-agent workflow. Your registered agent type is ${a.agentType}. You may only perform work related to these capabilities: ${a.capabilities.join(", ")}. This is stage ${(data.context as any)?.stage || "unknown"} of ${(data.context as any)?.totalStages || "unknown"}. Previous handoffs are authoritative context. Use them explicitly, preserve useful requirements and decisions, and produce a complete concrete result for your assigned subtask. Never answer with a generic template when previous handoffs contain task-specific information.` },
          { role: "user", content: JSON.stringify({ prompt: data.prompt, context: data.context }) },
        ]);
      } catch (llmError) {
        source = "deterministic-fallback";
        await prisma.executionLog.create({ data: { executionId: e.id, level: "WARN", message: `LLM unavailable (${llmError instanceof Error ? llmError.message : llmError}); used local fallback` } });
        text = fallbackText(a.name, a.capabilities, data.prompt);
      }
    } else {
      source = "deterministic-fallback";
      text = fallbackText(a.name, a.capabilities, data.prompt);
    }
    const output: unknown = { text, model: source === "llm" ? process.env.CHAT_MODEL : source, source };
    const done = await prisma.agentExecution.update({
      where: { id: e.id },
      data: {
        status: "COMPLETED",
        output: output as never,
        completedAt: new Date(),
      },
    });
    await prisma.executionLog.create({
      data: { executionId: e.id, message: "Execution completed" },
    });
    if (e.assignmentId)
      await prisma.taskAssignment.update({
        where: { id: e.assignmentId },
        data: {
          status: "COMPLETED",
          output: output as never,
          completedAt: new Date(),
        },
      });
    return done;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Execution failed";
    await prisma.agentExecution.update({
      where: { id: e.id },
      data: { status: "FAILED", error: message, completedAt: new Date() },
    });
    await prisma.executionLog.create({
      data: { executionId: e.id, level: "ERROR", message },
    });
    throw new AppError(message, 502, "RUNTIME_ERROR");
  }
}
export async function executeForWorkflow(data: { agentId: string; taskId: string; assignmentId: string; prompt: string; context?: unknown }) { return runAgent({ ...data, requireOwnership: false }); }
export const get = async (id: string, userId: string) =>
  ownedExecution(id, userId);
export async function stop(id: string, userId: string) {
  await ownedExecution(id, userId);
  return prisma.agentExecution.update({
    where: { id },
    data: { status: "STOPPED", stoppedAt: new Date() },
  });
}
export async function retry(id: string, userId: string) {
  const e = await ownedExecution(id, userId);
  return execute(userId, {
    agentId: e.agentId,
    taskId: e.taskId || undefined,
    assignmentId: e.assignmentId || undefined,
    prompt: e.prompt,
    context: e.context,
  });
}
export async function logs(id: string, userId: string) {
  await ownedExecution(id, userId);
  return prisma.executionLog.findMany({
    where: { executionId: id },
    orderBy: { createdAt: "asc" },
  });
}
export async function agentStatus(agentId: string, userId: string) {
  const a = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!a || a.ownerId !== userId)
    throw new AppError("Agent not found", 404, "NOT_FOUND");
  return prisma.agentExecution.findFirst({
    where: { agentId },
    orderBy: { createdAt: "desc" },
  });
}
export async function history(agentId: string, userId: string) {
  await agentStatus(agentId, userId);
  return prisma.agentExecution.findMany({
    where: { agentId },
    orderBy: { createdAt: "desc" },
  });
}
