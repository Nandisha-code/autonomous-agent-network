import { rankCandidates } from "./selection";

type AgentCandidate = {
  id: string;
  name: string;
  description: string | null;
  agentType: string;
  capabilities: string[];
  permissions: unknown;
  status: string;
  trust?: number;
  verified?: boolean;
};
export type MatchInput = {
  capabilities?: string[];
  permissions?: string[];
  search?: string;
};
const normalized = (values: string[] = []) =>
  values.map((value) => value.trim().toLowerCase()).filter(Boolean);
function permissionAllows(value: unknown, required: string[]) {
  if (!required.length) return true;
  if (Array.isArray(value)) return required.every((p) => value.map(String).map((v) => v.toLowerCase()).includes(p));
  if (!value || typeof value !== "object") return false;
  const permissions = value as Record<string, unknown>;
  return required.every(
    (permission) =>
      permissions[permission] === true ||
      (Array.isArray(permissions[permission]) &&
        permissions[permission].some(
          (item) =>
            String(item).toLowerCase() === "true" ||
            String(item).toLowerCase() === permission,
        )),
  );
}
function isAvailable(agent: AgentCandidate) {
  if (agent.status !== "ACTIVE") return false;
  const permissions = agent.permissions;
  if (permissions && typeof permissions === "object" && !Array.isArray(permissions)) {
    const value = permissions as Record<string, unknown>;
    if (value.available === false || value.canCollaborate === false || value.allowCollaboration === false)
      return false;
  }
  return true;
}

/**
 * Rank agents for the required capabilities with the shared selection
 * scoring (capability 70% + trust 15% + verified 10% + availability 5%).
 * Agents matching zero required capabilities are ineligible.
 */
export function rankAgents(agents: AgentCandidate[], input: MatchInput) {
  const required = normalized(input.permissions);
  const search = input.search?.trim().toLowerCase();
  const pool = agents
    .filter((agent) => agent.status === "ACTIVE" && permissionAllows(agent.permissions, required))
    .filter(
      (agent) =>
        !search ||
        [agent.name, agent.description || "", agent.agentType, ...agent.capabilities]
          .join(" ")
          .toLowerCase()
          .includes(search),
    )
    .map((agent) => ({ ...agent, available: isAvailable(agent) }));
  return rankCandidates(pool, input.capabilities ?? []).map((entry) => ({
    agent: entry.agent,
    score: entry.score,
    match: entry.match,
    matchedCapabilities: entry.matchedCapabilities,
    missingCapabilities: entry.missingCapabilities,
    eligible: true,
    reason: entry.reason,
  }));
}
