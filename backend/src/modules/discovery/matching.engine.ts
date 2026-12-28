type AgentCandidate = {
  id: string;
  name: string;
  description: string | null;
  agentType: string;
  capabilities: string[];
  permissions: unknown;
  status: string;
  trust?: number;
  owner?: { id: string; name: string; email: string } | null;
  identity?: { status: string } | null;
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
export function rankAgents(agents: AgentCandidate[], input: MatchInput) {
  const wanted = normalized(input.capabilities);
  const required = normalized(input.permissions);
  const search = input.search?.trim().toLowerCase();
  return agents
    .filter(
      (agent) =>
        agent.status === "ACTIVE" &&
        permissionAllows(agent.permissions, ["collaborate"]) &&
        permissionAllows(agent.permissions, required),
    )
    .filter(
      (agent) =>
        !search ||
        [
          agent.name,
          agent.description || "",
          agent.agentType,
          ...agent.capabilities,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search),
    )
    .map((agent) => {
      const available = normalized(agent.capabilities);
      const matchedCapabilities = wanted.filter((capability) =>
        available.includes(capability),
      );
      const missingCapabilities = wanted.filter(
        (capability) => !available.includes(capability),
      );
      const capabilityScore = wanted.length ? matchedCapabilities.length / wanted.length : 0;
      const trustScore = Math.max(0, Math.min(100, agent.trust ?? 50));
      const score = Math.round(capabilityScore * 70 + (trustScore / 100) * 30);
      return {
        agent,
        score,
        matchedCapabilities,
        missingCapabilities,
        eligible: wanted.length === 0 || matchedCapabilities.length > 0,
      };
    })
    .filter((match) => match.eligible)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.matchedCapabilities.length - a.matchedCapabilities.length ||
        (b.agent.trust ?? 50) - (a.agent.trust ?? 50),
    );
}
