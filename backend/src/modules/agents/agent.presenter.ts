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

export function presentAgent(agent: any, trust?: number) {
  const score = trust ?? 50;
  return {
    ...agent,
    ownerEmail: agent.owner?.email,
    verified: agent.identity?.status === "VERIFIED",
    identityStatus: agent.identity?.status || "NOT_REGISTERED",
    identityKeyVersion: agent.identity?.keyVersion || null,
    identityAlgorithm: agent.identity?.keyAlgorithm || null,
    trust: score,
    reputationScore: score,
    permissions: Array.isArray(agent.permissions)
      ? agent.permissions
      : Object.keys(agent.permissions || {}).filter(
          (k) => (agent.permissions as any)[k] === true,
        ),
  };
}

export async function presentAgents(agents: any[]) {
  const trust = await trustByAgent(agents.map((a) => a.id));
  return agents.map((a) => presentAgent(a, trust.get(a.id)));
}
