import { prisma } from "../../config/database";
import { json, llmConfigured } from "../../ai/llm.client";
import { AppError } from "../../utils/app-error";

type Understanding = { capabilities: string[]; requirements: Record<string, unknown>; acceptanceCriteria: string; summary: string };
export async function understand(taskId: string, ownerId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== ownerId) throw new AppError("Task not found", 404, "NOT_FOUND");
  const local = (): Understanding => {
    const text = `${task.title} ${task.description}`.toLowerCase();
    const capabilities = [
      ...(/feature|product|requirement|messaging|application|app/.test(text) ? ["product planning", "requirements"] : []),
      ...(/architecture|stack|technology|system|database/.test(text) ? ["architecture", "system design", "technology stack"] : []),
      ...(/roadmap|development|plan|delivery/.test(text) ? ["development planning", "roadmap"] : []),
    ];
    return {
      capabilities: capabilities.length ? capabilities : ["product planning", "architecture", "development planning"],
      requirements: { requiredOutputs: ["features", "technology stack", "architecture", "development roadmap"] },
      acceptanceCriteria: task.acceptanceCriteria || "Must include: features, technology stack, architecture and development roadmap.",
      summary: task.description,
    };
  };
  const result = llmConfigured() ? await json<Understanding>([
    { role: "system", content: "You are AgentTrust task-understanding service. Extract only actionable capabilities and acceptance criteria. Return JSON with capabilities as a string array, requirements as an object, acceptanceCriteria as a concise string, and summary as a concise string. Do not invent user data." },
    { role: "user", content: JSON.stringify({ title: task.title, description: task.description, existingRequirements: task.requirements, existingCapabilities: task.capabilities, existingAcceptanceCriteria: task.acceptanceCriteria }) },
  ]).catch(() => local()) : local();
  const normalized = { capabilities: Array.from(new Set((result.capabilities || []).map((capability) => capability.trim().toLowerCase()).filter(Boolean))), requirements: result.requirements || {}, acceptanceCriteria: result.acceptanceCriteria || task.acceptanceCriteria || "The assigned outputs must be complete and relevant to the task.", summary: result.summary || task.description };
  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.task.update({ where: { id: taskId }, data: { capabilities: normalized.capabilities, requirements: normalized.requirements as never, acceptanceCriteria: normalized.acceptanceCriteria } });
    await tx.taskTimeline.create({ data: { taskId, event: "TASK_UNDERSTOOD", metadata: normalized as never } });
    return saved;
  });
  return { task: updated, understanding: normalized };
}
