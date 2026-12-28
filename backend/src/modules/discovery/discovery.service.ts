import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { rankAgents } from "./matching.engine";
import { trustByAgent } from "../agents/agent.presenter";
type DiscoveryInput = {
  capabilities?: string[];
  permissions?: string[];
  search?: string;
  limit?: number;
};
const agentSelect = {
  id: true,
  name: true,
  description: true,
  agentType: true,
  capabilities: true,
  permissions: true,
  status: true,
  identity: { select: { status: true } },
} as const;
const limit = (value?: number) => Math.min(Math.max(value || 20, 1), 100);
async function candidates() {
  const agents = await prisma.agent.findMany({
    where: { status: "ACTIVE" },
    select: agentSelect,
  });
  const trust = await trustByAgent(agents.map((agent) => agent.id));
  return agents.map((agent) => ({
    ...agent,
    trust: trust.get(agent.id) ?? 50,
    verified: agent.identity?.status === "VERIFIED",
  }));
}
export async function search(input: DiscoveryInput) {
  const ranked = rankAgents(await candidates(), input).slice(0, limit(input.limit));
  return ranked.map((r) => ({
    ...r,
    agentId: r.agent.id,
    name: r.agent.name,
    trust: r.agent.trust ?? 50,
    match: r.match,
    reason: r.reason,
  }));
}
export async function match(
  userId: string,
  input: DiscoveryInput & { taskId?: string },
) {
  let resolved = input;
  if (input.taskId) {
    const task = await prisma.task.findUnique({ where: { id: input.taskId } });
    if (!task || task.ownerId !== userId)
      throw new AppError("Task not found", 404, "NOT_FOUND");
    const requirements =
      task.requirements &&
      typeof task.requirements === "object" &&
      !Array.isArray(task.requirements)
        ? (task.requirements as Record<string, unknown>)
        : {};
    resolved = {
      ...input,
      capabilities: input.capabilities?.length
        ? input.capabilities
        : task.capabilities,
      permissions: input.permissions?.length
        ? input.permissions
        : Array.isArray(requirements.permissions)
          ? requirements.permissions.map(String)
          : [],
    };
  }
  return search(resolved);
}
export const recommended = (
  userId: string,
  input: DiscoveryInput & { taskId?: string },
) => match(userId, input);
export async function capabilities() {
  const agents = await prisma.agent.findMany({
    where: { status: "ACTIVE" },
    select: { capabilities: true },
  });
  return [...new Set(agents.flatMap((agent) => agent.capabilities))].sort();
}
export async function similar(agentId: string, input: { limit?: number }) {
  const source = await prisma.agent.findUnique({
    where: { id: agentId },
    select: agentSelect,
  });
  if (!source) throw new AppError("Agent not found", 404, "NOT_FOUND");
  return rankAgents(
    (await candidates()).filter((agent) => agent.id !== source.id),
    { capabilities: source.capabilities },
  ).slice(0, limit(input.limit));
}
export async function refresh(
  userId: string,
  input: DiscoveryInput & { taskId?: string },
) {
  const results = await match(userId, input);
  return {
    refreshedAt: new Date().toISOString(),
    count: results.length,
    results,
  };
}
