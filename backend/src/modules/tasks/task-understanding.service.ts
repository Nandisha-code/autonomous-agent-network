import { prisma } from "../../config/database";
import { json, llmConfigured } from "../../ai/llm.client";
import { AppError } from "../../utils/app-error";

type Understanding = { capabilities: string[]; requirements: Record<string, unknown>; acceptanceCriteria: string; summary: string };
export async function understand(taskId: string, ownerId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== ownerId) throw new AppError("Task not found", 404, "NOT_FOUND");
  if (!llmConfigured()) throw new AppError("LLM is not configured. Set LLM_API_KEY, LLM_BASE_URL and CHAT_MODEL before creating a workflow.", 503, "LLM_NOT_CONFIGURED");
  const result = await json<Understanding>([
    { role: "system", content: "You are StarTrust task-understanding service. Extract only actionable capabilities and acceptance criteria. Return JSON with capabilities as a string array, requirements as an object, acceptanceCriteria as a concise string, and summary as a concise string. Do not invent user data." },
    { role: "user", content: JSON.stringify({ title: task.title, description: task.description, existingRequirements: task.requirements, existingCapabilities: task.capabilities, existingAcceptanceCriteria: task.acceptanceCriteria }) },
  ]);
  const normalized = { capabilities: Array.from(new Set((result.capabilities || []).map((capability) => capability.trim().toLowerCase()).filter(Boolean))), requirements: result.requirements || {}, acceptanceCriteria: result.acceptanceCriteria || task.acceptanceCriteria || "The assigned outputs must be complete and relevant to the task.", summary: result.summary || task.description };
  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.task.update({ where: { id: taskId }, data: { capabilities: normalized.capabilities, requirements: normalized.requirements as never, acceptanceCriteria: normalized.acceptanceCriteria } });
    await tx.taskTimeline.create({ data: { taskId, event: "TASK_UNDERSTOOD", metadata: normalized as never } });
    return saved;
  });
  return { task: updated, understanding: normalized };
}
