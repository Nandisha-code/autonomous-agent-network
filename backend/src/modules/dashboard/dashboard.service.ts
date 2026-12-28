import { prisma } from "../../config/database";
import { presentAgents, trustByAgent } from "../agents/agent.presenter";

export async function overview(ownerId: string) {
  const [totalAgents, activeAgents, totalTasks, runningTasks, completedTasks, executions, securityIncidents, recentActivity, agents] =
    await Promise.all([
      prisma.agent.count(),
      prisma.agent.count({ where: { status: "ACTIVE" } }),
      prisma.task.count({ where: { ownerId } }),
      prisma.task.count({ where: { ownerId, status: "RUNNING" } }),
      prisma.task.count({ where: { ownerId, status: "COMPLETED" } }),
      prisma.agentExecution.count({ where: { status: "RUNNING" } }),
      prisma.securityEvent.count({ where: { status: "OPEN" } }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
      prisma.agent.findMany({ where: { status: "ACTIVE" }, select: { id: true } }),
    ]);
  const trust = await trustByAgent(agents.map((a) => a.id));
  const scores = agents.map((a) => trust.get(a.id) ?? 50);
  const trustScore = scores.length
    ? Math.round((scores.reduce((s, v) => s + v, 0) / scores.length) * 10) / 10
    : 0;
  return { totalAgents, activeAgents, totalTasks, runningTasks, completedTasks, activeExecutions: executions, securityIncidents, trustScore, recentActivity };
}

export async function agents() {
  const rows = await prisma.agent.findMany({
    where: { status: "ACTIVE" },
    orderBy: { updatedAt: "desc" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: { select: { status: true } },
    },
  });
  return presentAgents(rows);
}

export async function tasks(ownerId: string) {
  const rows = await prisma.task.findMany({
    where: { ownerId },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  if (!rows.length) return [];
  const ids = rows.map((t) => t.id);
  const [assignments, messages] = await Promise.all([
    prisma.taskAssignment.findMany({
      where: { taskId: { in: ids } },
      orderBy: { createdAt: "asc" },
      include: { agent: { select: { id: true, name: true, capabilities: true } } },
    }),
    prisma.agentMessage.findMany({
      where: { taskId: { in: ids } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return rows.map((task) => {
    const team = assignments
      .filter((a) => a.taskId === task.id)
      .map((a) => ({
        agentId: a.agentId,
        name: a.agent.name,
        capability: a.agent.capabilities[0] || "",
        status: a.status,
      }));
    const result = (task.result || {}) as any;
    const summary =
      result?.evaluation?.summary ||
      (Array.isArray(result?.outputs)
        ? result.outputs.map((o: any) => o.output?.text || JSON.stringify(o.output)).join("\n")
        : undefined);
    return {
      ...task,
      acceptanceCriteria: task.acceptanceCriteria ? [task.acceptanceCriteria] : [],
      team,
      progress: task.status === "COMPLETED" ? 100 : team.length ? Math.round((team.filter((m) => m.status === "COMPLETED").length / team.length) * 100) : 0,
      deliverable: summary ? { summary } : undefined,
      messages: messages
        .filter((m) => m.taskId === task.id)
        .map((m) => ({ id: m.id, agentId: m.senderAgentId, agentName: assignments.find((a) => a.agentId === m.senderAgentId)?.agent.name || "Agent", content: m.content, messageType: m.messageType, createdAt: m.createdAt })),
    };
  });
}

export const activity = (_ownerId: string) =>
  prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
