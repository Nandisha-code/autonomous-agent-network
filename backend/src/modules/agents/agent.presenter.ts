import { prisma } from "../../config/database";

/** Latest reputation score per agent (neutral 50 until first snapshot). */
export async function trustByAgent(agentIds: string[]) {
  const snapshots = agentIds.length
    ? await prisma.reputationSnapshot.findMany({
        where: { agentId: { in: agentIds } },
        orderBy: { createdAt: "desc" },
      })
    : [];
  const map = new Map<string, number>();
  for (const s of snapshots) if (!map.has(s.agentId)) map.set(s.agentId, s.score);
  return map;
}

export function presentAgent(agent: any, trust?: number, events: any[] = []) {
  const score = trust ?? 50;
  const history = events.map((e) => ({
    delta: e.delta,
    reason: e.eventType,
    taskId: e.sourceId,
    createdAt: e.createdAt,
  }));
  return {
    ...agent,
    ownerEmail: agent.owner?.email,
    verified: agent.identity?.status === "VERIFIED",
    trust: score,
    reputationScore: score,
    rewards: history.filter((h) => h.delta > 0).reduce((s, h) => s + h.delta, 0),
    penalties: history.filter((h) => h.delta < 0).reduce((s, h) => s + h.delta, 0),
    history,
    permissions: Array.isArray(agent.permissions)
      ? agent.permissions
      : Object.keys(agent.permissions || {}).filter(
          (k) => (agent.permissions as any)[k] === true,
        ),
  };
}

export async function presentAgents(agents: any[]) {
  const ids = agents.map((a) => a.id);
  const [trust, events] = await Promise.all([
    trustByAgent(ids),
    ids.length
      ? prisma.reputationEvent.findMany({
          where: { agentId: { in: ids } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);
  return agents.map((a) =>
    presentAgent(a, trust.get(a.id), events.filter((e: any) => e.agentId === a.id)),
  );
}
