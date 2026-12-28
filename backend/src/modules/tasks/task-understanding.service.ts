import { prisma } from "../../config/database";
import { json, llmConfigured } from "../../ai/llm.client";
import { AppError } from "../../utils/app-error";
import { extractCapabilities, normalizeCapabilities } from "../discovery/selection";

type Understanding = { capabilities: string[]; requirements: Record<string, unknown>; acceptanceCriteria: string; summary: string };

/**
 * Required capabilities come only from the task: the user's explicit list
 * when given, otherwise keywords in the title/description. Nothing is
 * added by default — a research task must not gain "architecture" or
 * "technology stack" for mentioning "technology evaluation", and LLM
 * suggestions are dropped unless the task text supports them.
 */
export async function understand(taskId: string, ownerId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== ownerId) throw new AppError("Task not found", 404, "NOT_FOUND");
  const text = `${task.title} ${task.description}`;
  const explicit = normalizeCapabilities(task.capabilities);
  const extracted = extractCapabilities(text);
  const local = (): Understanding => {
    const capabilities = explicit.length ? explicit : extracted;
    return {
      capabilities,
      requirements: { requiredOutputs: capabilities },
      acceptanceCriteria:
        task.acceptanceCriteria ||
        (capabilities.length
          ? `Must cover: ${capabilities.join(", ")}.`
          : "The assigned outputs must be complete and relevant to the task."),
      summary: task.description,
    };
  };
  const supportedByText = (capability: string) => {
    const cap = capability.trim().toLowerCase();
    if (!cap) return false;
    if (extracted.includes(cap) || explicit.includes(cap)) return true;
    const lower = text.toLowerCase();
    if (lower.includes(cap)) return true;
    // Every significant word of the suggested capability must appear in the
    // task, so "technology stack" is rejected for a "technology
    // evaluation" task while "competitor analysis" is accepted verbatim.
    return cap.split(/\s+/).every((word) => word.length < 3 || lower.includes(word));
  };
  const result = explicit.length || !llmConfigured() ? local() : await json<Understanding>([
    { role: "system", content: "You are AgentTrust task-understanding service. Extract only capabilities the task text explicitly asks for; never add architecture, technology stack or roadmap unless the task asks for them. Return JSON with capabilities as a string array, requirements as an object, acceptanceCriteria as a concise string, and summary as a concise string. Do not invent user data." },
    { role: "user", content: JSON.stringify({ title: task.title, description: task.description, existingRequirements: task.requirements, existingCapabilities: task.capabilities, existingAcceptanceCriteria: task.acceptanceCriteria }) },
  ]).catch(() => local());
  // Canonical extracted capabilities always stay, so matching uses the
  // same vocabulary agents register with; supported LLM extras may add.
  const capabilities = explicit.length
    ? explicit
    : normalizeCapabilities([...extracted, ...(result.capabilities || []).filter(supportedByText)]);
  const normalized = {
    capabilities: capabilities.length ? capabilities : local().capabilities,
    requirements: result.requirements && Object.keys(result.requirements).length ? result.requirements : local().requirements,
    acceptanceCriteria: result.acceptanceCriteria || local().acceptanceCriteria,
    summary: result.summary || task.description,
  };
  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.task.update({ where: { id: taskId }, data: { capabilities: normalized.capabilities, requirements: normalized.requirements as never, acceptanceCriteria: normalized.acceptanceCriteria } });
    await tx.taskTimeline.create({ data: { taskId, event: "TASK_UNDERSTOOD", metadata: normalized as never } });
    return saved;
  });
  return { task: updated, understanding: normalized };
}
