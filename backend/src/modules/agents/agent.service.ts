import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
const findOwned = async (id: string, ownerId?: string) => {
  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: true,
    },
  });
  if (!agent || (ownerId && agent.ownerId !== ownerId))
    throw new AppError("Agent not found", 404, "NOT_FOUND");
  return agent;
};
export const create = (ownerId: string, data: Record<string, unknown>) =>
  prisma.agent.create({
    data: {
      ...data,
      ownerId,
      capabilities: (data.capabilities || []) as string[],
    } as never,
  });
export const list = (ownerId?: string) =>
  prisma.agent.findMany({
    where: ownerId ? { ownerId } : { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: {
      identity: {
        select: { status: true, keyAlgorithm: true, keyVersion: true },
      },
    },
  });
export const get = (id: string) => findOwned(id);
export async function update(
  id: string,
  ownerId: string,
  data: Record<string, unknown>,
) {
  await findOwned(id, ownerId);
  return prisma.agent.update({ where: { id }, data: data as never });
}
export async function remove(id: string, ownerId: string) {
  await findOwned(id, ownerId);
  await prisma.agent.delete({ where: { id } });
}
export async function setStatus(
  id: string,
  ownerId: string,
  status: "ACTIVE" | "INACTIVE",
) {
  await findOwned(id, ownerId);
  return prisma.agent.update({ where: { id }, data: { status } });
}
export async function owner(id: string) {
  const agent = await findOwned(id);
  return agent.owner;
}
export async function agentTasks(_id: string) {
  return [];
}
export async function activity(_id: string) {
  return [];
}
export async function statistics(id: string) {
  await findOwned(id);
  return {
    tasksCompleted: 0,
    tasksFailed: 0,
    averageRating: 0,
    reputationScore: 0,
  };
}
