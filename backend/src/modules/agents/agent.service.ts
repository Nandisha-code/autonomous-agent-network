import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { presentAgent, presentAgents } from "./agent.presenter";
import { notifyUser } from "../notifications/notification.service";
const findOwned = async (id: string, ownerId?: string) => {
  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: true,
    },
  });
  if (!agent) throw new AppError("Agent not found", 404, "NOT_FOUND");
  if (ownerId && agent.ownerId !== ownerId)
    throw new AppError("You do not have permission to edit this agent", 403, "FORBIDDEN");
  return agent;
};
export async function create(ownerId: string, data: Record<string, unknown>) {
  const agent = await prisma.agent.create({
    data: {
      ...data,
      ownerId,
      capabilities: (data.capabilities || []) as string[],
    } as never,
    include: { owner: { select: { id: true, name: true, email: true } }, identity: true },
  });
  const result = presentAgent(agent);
  notifyUser(ownerId, "Agent created", `${result.name} was registered successfully.`, "success", "/agents");
  return result;
}
export async function list(ownerId?: string) {
  const agents = await prisma.agent.findMany({
    where: ownerId ? { ownerId } : { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: { select: { status: true, keyAlgorithm: true, keyVersion: true } },
    },
  });
  return presentAgents(agents);
}
export const get = async (id: string) => presentAgent(await findOwned(id));
export async function update(
  id: string,
  ownerId: string,
  data: Record<string, unknown>,
) {
  await findOwned(id, ownerId);
  const updated = await prisma.agent.update({ where: { id }, data: data as never });
  notifyUser(ownerId, "Agent updated", `${updated.name} was updated.`, "info", "/agents");
  return updated;
}
export async function remove(id: string, ownerId: string) {
  await findOwned(id, ownerId);
  await prisma.agent.delete({ where: { id } });
  notifyUser(ownerId, "Agent deleted", "An agent was removed from your workspace.", "warning", "/agents");
}
export async function setStatus(
  id: string,
  ownerId: string,
  status: "ACTIVE" | "INACTIVE",
) {
  await findOwned(id, ownerId);
  const updated = await prisma.agent.update({ where: { id }, data: { status } });
  notifyUser(ownerId, "Agent status changed", `${updated.name} is now ${status.toLowerCase()}.`, "info", "/agents");
  return updated;
}
export async function owner(id: string) {
  const agent = await findOwned(id);
  return agent.owner;
}
export async function agentTasks(id: string) {
  await findOwned(id);
  return prisma.taskAssignment.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
    include: { task: { select: { id: true, title: true, status: true } } },
  });
}
export async function activity(id: string) {
  await findOwned(id);
  return prisma.auditLog.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}
export async function statistics(id: string) {
  const agent = presentAgent(await findOwned(id));
  const [tasksCompleted, tasksFailed, reviews] = await Promise.all([
    prisma.taskAssignment.count({ where: { agentId: id, status: "COMPLETED" } }),
    prisma.taskAssignment.count({ where: { agentId: id, status: "FAILED" } }),
    prisma.review.findMany({ where: { agentId: id, status: "PUBLISHED" }, select: { rating: true } }),
  ]);
  return {
    tasksCompleted,
    tasksFailed,
    averageRating: reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0,
    reputationScore: agent.reputationScore,
  };
}
