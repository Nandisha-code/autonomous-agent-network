import { prisma } from "../../config/database";
import { calculate, DEFAULT_BASE_TRUST } from "../reputation/score.engine";

/**
 * Trust per agent from the Trust Passport formula:
 * clamp(baseTrust + sum(event deltas)). baseTrust is the earliest
 * snapshot score (seed/registration starting score), so a stale or
 * wrongly-recalculated later snapshot can never contradict the
 * rewards/penalties shown next to the score.
 */
export async function trustByAgent(agentIds: string[]) {
  const map = new Map<string, number>();
  if (!agentIds.length) return map;
  const [snapshots, events] = await Promise.all([
    prisma.reputationSnapshot.findMany({
      where: { agentId: { in: agentIds } },
      orderBy: { createdAt: "asc" },
      select: { agentId: true, score: true },
    }),
    prisma.reputationEvent.findMany({
      where: { agentId: { in: agentIds } },
      select: { agentId: true, delta: true },
    }),
  ]);
  const base = new Map<string, number>();
  for (const s of snapshots) if (!base.has(s.agentId)) base.set(s.agentId, s.score);
  const delta = new Map<string, number>();
  for (const e of events) delta.set(e.agentId, (delta.get(e.agentId) || 0) + e.delta);
  for (const id of agentIds)
    map.set(id, calculate(base.get(id) ?? DEFAULT_BASE_TRUST, delta.get(id) || 0));
  return map;
}

export async function baseTrustByAgent(agentIds: string[]) {
  const map = new Map<string, number>();
  if (!agentIds.length) return map;
  const snapshots = await prisma.reputationSnapshot.findMany({
    where: { agentId: { in: agentIds } },
    orderBy: { createdAt: "asc" },
    select: { agentId: true, score: true },
  });
  for (const s of snapshots) if (!map.has(s.agentId)) map.set(s.agentId, s.score);
  for (const id of agentIds) if (!map.has(id)) map.set(id, DEFAULT_BASE_TRUST);
  return map;
}

export function presentAgent(agent: any, trust?: number, events: any[] = [], viewerId?: string, baseTrust?: number) {
  const history = events.map((e) => ({
    delta: e.delta,
    reason: e.eventType,
    taskId: e.sourceId,
    createdAt: e.createdAt,
  }));
  const rewards = history.filter((h) => h.delta > 0).reduce((s, h) => s + h.delta, 0);
  const penalties = history.filter((h) => h.delta < 0).reduce((s, h) => s + h.delta, 0);
  const base = baseTrust ?? DEFAULT_BASE_TRUST;
  // When events are known, derive the score from them so the passport
  // equation always adds up; otherwise use the supplied trust value.
  const score = events.length || trust === undefined ? calculate(base, rewards + penalties) : trust;
  return {
    ...agent,
    ownerEmail: agent.owner?.email,
    // Explicit ownership for the UI: CRUD controls only for the owner.
    // Undefined viewer (public read) is never the owner.
    isOwner: Boolean(viewerId && agent.ownerId === viewerId),
    verified: agent.identity?.status === "VERIFIED",
    baseTrust: base,
    trust: score,
    reputationScore: score,
    rewards,
    penalties,
    history,
    permissions: Array.isArray(agent.permissions)
      ? agent.permissions
      : Object.keys(agent.permissions || {}).filter(
          (k) => (agent.permissions as any)[k] === true,
        ),
  };
}

export async function presentAgents(agents: any[], viewerId?: string) {
  const ids = agents.map((a) => a.id);
  const [trust, base, events] = await Promise.all([
    trustByAgent(ids),
    baseTrustByAgent(ids),
    ids.length
      ? prisma.reputationEvent.findMany({
          where: { agentId: { in: ids } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);
  return agents.map((a) =>
    presentAgent(a, trust.get(a.id), events.filter((e: any) => e.agentId === a.id), viewerId, base.get(a.id)),
  );
}
