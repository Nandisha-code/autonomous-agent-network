import { prisma } from "../../config/database";
import { presentAgents, trustByAgent } from "../agents/agent.presenter";
import { optionalQuery } from "../../utils/db-safe";

export async function overview(ownerId: string) {
  const [totalAgents, activeAgents, totalTasks, runningTasks, completedTasks, executions, securityIncidents, recentActivity, agents] =
    await Promise.all([
      prisma.agent.count(),
      prisma.agent.count({ where: { status: "ACTIVE" } }),
      prisma.task.count({ where: { ownerId } }),
      prisma.task.count({ where: { ownerId, status: "RUNNING" } }),
      prisma.task.count({ where: { ownerId, status: "COMPLETED" } }),
      optionalQuery("dashboard executions", () => prisma.agentExecution.count({ where: { status: "RUNNING" } }), 0),
      optionalQuery("dashboard security", () => prisma.securityEvent.count({ where: { status: "OPEN" } }), 0),
      optionalQuery("dashboard activity", () => prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }), []),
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
  // NOTE: TaskAssignment has no `agent` relation in the Prisma schema,
  // so `include: { agent }` throws a Prisma validation error (the
  // production 500 on GET /dashboard/tasks once any task existed).
  // Join agents manually instead; optional tables degrade to [] if
  // they have not been migrated yet.
  const [assignments, messages] = await Promise.all([
    optionalQuery("dashboard assignments", () =>
      prisma.taskAssignment.findMany({
        where: { taskId: { in: ids } },
        orderBy: { createdAt: "asc" },
      }), []),
    optionalQuery("dashboard messages", () =>
      prisma.agentMessage.findMany({
        where: { taskId: { in: ids } },
        orderBy: { createdAt: "asc" },
      }), []),
  ]);
  const agentIds = [...new Set(assignments.map((a) => a.agentId))];
  const agentRows = agentIds.length
    ? await optionalQuery("dashboard assignment agents", () =>
        prisma.agent.findMany({
          where: { id: { in: agentIds } },
          select: { id: true, name: true, capabilities: true, ownerId: true },
        }), [])
    : [];
  const agentById = new Map(agentRows.map((a) => [a.id, a]));
  return rows.map((task) => {
    const team = assignments
      .filter((a) => a.taskId === task.id)
      .map((a) => ({
        agentId: a.agentId,
        name: agentById.get(a.agentId)?.name || "Agent",
        ownerId: agentById.get(a.agentId)?.ownerId,
        isOwner: agentById.get(a.agentId)?.ownerId === ownerId,
        capability:
          /cover (.+?) for this task/.exec(a.instructions || "")?.[1] ||
          agentById.get(a.agentId)?.capabilities[0] ||
          "",
        status: a.status,
      }));
    const result = (task.result || {}) as any;
    const summary =
      result?.evaluation?.summary ||
      (Array.isArray(result?.outputs)
        ? result.outputs.map((o: any) => o.output?.text || JSON.stringify(o.output)).join("\n")
        : undefined);
    const needsReview =
      task.status !== "COMPLETED" &&
      task.status !== "CANCELLED" &&
      Array.isArray(result?.outputs) &&
      result.outputs.length > 0 &&
      result?.evaluation?.approved === false;
    return {
      ...task,
      needsReview,
      verificationSummary: result?.evaluation?.summary,
      verificationApproved: result?.evaluation?.approved,
      acceptanceCriteria: task.acceptanceCriteria ? [task.acceptanceCriteria] : [],
      team,
      progress: task.status === "COMPLETED" ? 100 : team.length ? Math.round((team.filter((m) => m.status === "COMPLETED").length / team.length) * 100) : 0,
      deliverable: summary ? { summary } : undefined,
      messages: messages
        .filter((m) => m.taskId === task.id)
        .map((m) => ({ id: m.id, agentId: m.senderAgentId, agentName: agentById.get(m.senderAgentId)?.name || "Agent", content: m.content, createdAt: m.createdAt })),
    };
  });
}

export const activity = (_ownerId: string) =>
  prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
