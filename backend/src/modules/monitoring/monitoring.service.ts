import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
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
      prisma.agentExecution.count({ where: { status: "FAILED" } }),
      prisma.agentExecution.count({ where: { status: "RUNNING" } }),
      prisma.agentExecution.count({ where: { status: "COMPLETED" } }),
      prisma.agentExecution.count({ where: { status: "FAILED" } }),
      prisma.agentMessage.count(),
      prisma.securityEvent.count(),
      prisma.auditLog.count(),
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
