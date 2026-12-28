import crypto from "node:crypto";
import { prisma } from "../../config/database";
import { notifyUser } from "../notifications/notification.service";
import { AppError } from "../../utils/app-error";
import { presentAgent, presentAgents } from "./agent.presenter";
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
async function assertNameFree(name: string, exceptId?: string) {
  const clash = await prisma.agent.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  if (clash && clash.id !== exceptId)
    throw new AppError(
      `Agent name "${name}" is already taken. Choose a different name.`,
      409,
      "AGENT_NAME_TAKEN",
    );
}

export async function create(ownerId: string, data: Record<string, unknown>) {
  const name = String(data.name || "").trim();
  if (!name) throw new AppError("Agent name is required", 400, "VALIDATION_ERROR");
  await assertNameFree(name);
  const { publicKey } = crypto.generateKeyPairSync("ed25519");
  const agent = await prisma.$transaction(async (tx) => {
    const created = await tx.agent.create({
      data: {
        ...data,
        name,
        ownerId,
        capabilities: (data.capabilities || []) as string[],
        permissions: (data.permissions || ["read-tasks", "collaborate", "write-results"]) as never,
      } as never,
      include: { owner: { select: { id: true, name: true, email: true } }, identity: true },
    });
    // Verified identity + starting trust, so the agent is immediately
    // eligible for discovery and workflow execution.
    await tx.agentIdentity.create({
      data: {
        agentId: created.id,
        publicKey: publicKey.export({ type: "spki", format: "pem" }).toString(),
        keyAlgorithm: "ed25519",
        status: "VERIFIED",
        verifiedAt: new Date(),
      },
    });
    await tx.reputationSnapshot.create({
      data: { agentId: created.id, score: 80, quality: 80, reviewScore: 80 },
    });
    return tx.agent.findUnique({
      where: { id: created.id },
      include: { owner: { select: { id: true, name: true, email: true } }, identity: true },
    });
  });
  notifyUser(ownerId, "Agent registered", `${name} is verified and ready.`, "success", "/agents");
  return presentAgent(agent, 80, [], ownerId, 80);
}
export async function list(viewerId?: string) {
  // Network directory: every ACTIVE agent (discovery/reviews need other
  // users' agents) plus the viewer's own INACTIVE agents so they can be
  // reactivated. Ownership is flagged per agent for the UI.
  const agents = await prisma.agent.findMany({
    where: viewerId
      ? { OR: [{ status: "ACTIVE" }, { ownerId: viewerId }] }
      : { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: { select: { status: true, keyAlgorithm: true, keyVersion: true } },
    },
  });
  return presentAgents(agents, viewerId);
}
export async function get(id: string, viewerId?: string) {
  const [presented] = await presentAgents([await findOwned(id)], viewerId);
  return presented;
}
export async function update(
  id: string,
  ownerId: string,
  data: Record<string, unknown>,
) {
  await findOwned(id, ownerId);
  if (data.name !== undefined) {
    const name = String(data.name).trim();
    if (!name) throw new AppError("Agent name is required", 400, "VALIDATION_ERROR");
    await assertNameFree(name, id);
    data = { ...data, name };
  }
  const updated = await prisma.agent.update({
    where: { id },
    data: data as never,
    include: { owner: { select: { id: true, name: true, email: true } }, identity: true },
  });
  const [presented] = await presentAgents([updated], ownerId);
  return presented;
}
export async function remove(id: string, ownerId: string) {
  await findOwned(id, ownerId);
  const [assignments, reviews] = await Promise.all([
    prisma.taskAssignment.count({ where: { agentId: id } }),
    prisma.review.count({ where: { agentId: id } }),
  ]);
  if (assignments || reviews) {
    await prisma.agent.update({ where: { id }, data: { status: "INACTIVE" } });
    return {
      deleted: false,
      deactivated: true,
      message: "Agent has task/review history, so it was deactivated instead of deleted.",
    };
  }
  await prisma.$transaction([
    prisma.agentIdentity.deleteMany({ where: { agentId: id } }),
    prisma.reputationSnapshot.deleteMany({ where: { agentId: id } }),
    prisma.agent.delete({ where: { id } }),
  ]);
  return { deleted: true, deactivated: false };
}
export async function setStatus(
  id: string,
  ownerId: string,
  status: "ACTIVE" | "INACTIVE",
) {
  await findOwned(id, ownerId);
  const updated = await prisma.agent.update({
    where: { id },
    data: { status },
    include: { owner: { select: { id: true, name: true, email: true } }, identity: true },
  });
  const [presented] = await presentAgents([updated], ownerId);
  return presented;
}
export async function owner(id: string) {
  const agent = await findOwned(id);
  return agent.owner;
}
export async function agentTasks(id: string) {
  await findOwned(id);
  // TaskAssignment has no `task` relation in the schema; join manually
  // (include:{task} throws Prisma validation -> 500, same bug class as
  // dashboard/tasks).
  const rows = await prisma.taskAssignment.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
  });
  const taskIds = [...new Set(rows.map((r) => r.taskId))];
  const tasks = taskIds.length
    ? await prisma.task.findMany({
        where: { id: { in: taskIds } },
        select: { id: true, title: true, status: true },
      })
    : [];
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  return rows.map((r) => ({ ...r, task: taskById.get(r.taskId) || null }));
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
  const [agent] = await presentAgents([await findOwned(id)]);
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
