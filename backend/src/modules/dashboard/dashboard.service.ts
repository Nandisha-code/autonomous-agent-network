import { prisma } from "../../config/database";

export async function overview(ownerId: string) {
  const ownerAgents = await prisma.agent.findMany({ where: { ownerId }, select: { id: true } });
  const agentIds = ownerAgents.map((agent) => agent.id);
  const [totalAgents, activeAgents, totalTasks, runningTasks, completedTasks, executions, securityIncidents, recentActivity] = await Promise.all([
    prisma.agent.count({ where: { ownerId } }),
    prisma.agent.count({ where: { ownerId, status: "ACTIVE" } }),
    prisma.task.count({ where: { ownerId } }),
    prisma.task.count({ where: { ownerId, status: "RUNNING" } }),
    prisma.task.count({ where: { ownerId, status: "COMPLETED" } }),
    prisma.agentExecution.count({ where: { agentId: { in: agentIds }, status: "RUNNING" } }),
    prisma.securityEvent.count({ where: { agentId: { in: agentIds }, status: "OPEN" } }),
    prisma.auditLog.findMany({ where: { actorId: ownerId }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const reputation = await prisma.reputationSnapshot.findMany({ where: { agentId: { in: agentIds } }, orderBy: { createdAt: "desc" }, take: 100 });
  const trustScore = reputation.length ? Math.round((reputation.reduce((sum, item) => sum + item.score, 0) / reputation.length) * 10) / 10 : 0;
  return { totalAgents, activeAgents, totalTasks, runningTasks, completedTasks, activeExecutions: executions, securityIncidents, trustScore, recentActivity };
}

export const agents = (ownerId: string) => prisma.agent.findMany({ where: { ownerId }, orderBy: { updatedAt: "desc" }, include: { identity: { select: { status: true } } } });
export const tasks = (ownerId: string) => prisma.task.findMany({ where: { ownerId }, orderBy: { updatedAt: "desc" }, take: 100 });
export const activity = (ownerId: string) => prisma.auditLog.findMany({ where: { actorId: ownerId }, orderBy: { createdAt: "desc" }, take: 100 });
