import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
async function task(id: string, u: string) {
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t || t.ownerId !== u)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return t;
}
export const overview = async () => ({
  agents: await prisma.agent.count(),
  activeAgents: await prisma.agent.count({ where: { status: "ACTIVE" } }),
  tasks: await prisma.task.count(),
  runningTasks: await prisma.task.count({ where: { status: "RUNNING" } }),
  executions: await prisma.agentExecution.count({
    where: { status: "RUNNING" },
  }),
});
export const agents = () =>
  prisma.agent.findMany({
    include: { identity: true },
    orderBy: { updatedAt: "desc" },
  });
export async function executions() {
  const rows = await prisma.agentExecution.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const agentIds = [...new Set(rows.map((row) => row.agentId))];
  const taskIds = [...new Set(rows.map((row) => row.taskId).filter(Boolean))] as string[];
  const [agents, tasks] = await Promise.all([
    prisma.agent.findMany({ where: { id: { in: agentIds } }, select: { id: true, name: true } }),
    prisma.task.findMany({ where: { id: { in: taskIds } }, select: { id: true, title: true } }),
  ]);
  return rows.map((row) => ({ ...row, agentName: agents.find((agent) => agent.id === row.agentId)?.name, taskTitle: tasks.find((task) => task.id === row.taskId)?.title }));
}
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
