import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { optionalQuery } from "../../utils/db-safe";
async function task(id: string, u: string) {
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t || t.ownerId !== u)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return t;
}
export const overview = async () => {
  const [agents, activeAgents, tasks, runningTasks, completedTasks, failedTasks, executions, successful, failed, messages, blockedAttacks, events] =
    await Promise.all([
      prisma.agent.count(),
      prisma.agent.count({ where: { status: "ACTIVE" } }),
      prisma.task.count(),
      prisma.task.count({ where: { status: "RUNNING" } }),
      prisma.task.count({ where: { status: "COMPLETED" } }),
      optionalQuery("monitoring failed executions", () => prisma.agentExecution.count({ where: { status: "FAILED" } }), 0),
      optionalQuery("monitoring running executions", () => prisma.agentExecution.count({ where: { status: "RUNNING" } }), 0),
      optionalQuery("monitoring completed executions", () => prisma.agentExecution.count({ where: { status: "COMPLETED" } }), 0),
      optionalQuery("monitoring failed executions", () => prisma.agentExecution.count({ where: { status: "FAILED" } }), 0),
      optionalQuery("monitoring messages", () => prisma.agentMessage.count(), 0),
      optionalQuery("monitoring security events", () => prisma.securityEvent.count(), 0),
      optionalQuery("monitoring audit logs", () => prisma.auditLog.count(), 0),
    ]);
  return {
    agents, activeAgents, tasks, runningTasks, completedTasks,
    failedTasks, executions, successful, failed, messages,
    blockedAttacks, events,
  };
};
export const agents = () =>
  prisma.agent.findMany({
    include: { identity: true },
    orderBy: { updatedAt: "desc" },
  });
export async function taskDetails(id: string, u: string) {
  await task(id, u);
  return {
    task: await prisma.task.findUnique({ where: { id } }),
    assignments: await prisma.taskAssignment.findMany({
      where: { taskId: id },
    }),
    executions: await prisma.agentExecution.findMany({
      where: { taskId: id },
      orderBy: { createdAt: "desc" },
    }),
    timeline: await prisma.taskTimeline.findMany({
      where: { taskId: id },
      orderBy: { createdAt: "asc" },
    }),
  };
}
export async function activity(id: string, u: string) {
  const a = await prisma.agent.findUnique({ where: { id } });
  if (!a || a.ownerId !== u)
    throw new AppError("Agent not found", 404, "NOT_FOUND");
  return prisma.agentExecution.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
  });
}
export async function control(
  id: string,
  u: string,
  status: "PAUSED" | "CANCELLED" | "RUNNING",
) {
  await task(id, u);
  return prisma.task.update({
    where: { id },
    data: {
      status,
      ...(status === "CANCELLED"
        ? { cancelledAt: new Date() }
        : status === "PAUSED"
          ? { pausedAt: new Date() }
          : {}),
    },
  });
}
export const approvals = async () => [];

/**
 * GET /monitoring/executions (also /runtime/executions).
 * This route did not exist in DB mode, so the request fell through
 * and production returned an error instead of data. Returns the
 * caller's executions: runs on their tasks or by their agents,
 * enriched with agent/task names. Missing optional tables degrade
 * to an empty list instead of a 500.
 */
export async function executions(ownerId: string) {
  const [ownTasks, ownAgents] = await Promise.all([
    prisma.task.findMany({ where: { ownerId }, select: { id: true, title: true } }),
    prisma.agent.findMany({ where: { ownerId }, select: { id: true, name: true } }),
  ]);
  const taskIds = ownTasks.map((t) => t.id);
  const agentIds = ownAgents.map((a) => a.id);
  if (!taskIds.length && !agentIds.length) return [];
  const rows = await optionalQuery("monitoring executions", () =>
    prisma.agentExecution.findMany({
      where: { OR: [{ taskId: { in: taskIds } }, { agentId: { in: agentIds } }] },
      orderBy: { createdAt: "desc" },
      take: 100,
    }), []);
  const taskTitle = new Map(ownTasks.map((t) => [t.id, t.title]));
  const agentName = new Map(ownAgents.map((a) => [a.id, a.name]));
  const missingAgents = [...new Set(rows.map((r) => r.agentId).filter((id) => !agentName.has(id)))];
  if (missingAgents.length) {
    const extra = await optionalQuery("monitoring execution agents", () =>
      prisma.agent.findMany({ where: { id: { in: missingAgents } }, select: { id: true, name: true } }), []);
    for (const a of extra) agentName.set(a.id, a.name);
  }
  return rows.map((r) => ({
    ...r,
    agentName: agentName.get(r.agentId) || "Agent",
    taskTitle: r.taskId ? taskTitle.get(r.taskId) || null : null,
  }));
}
