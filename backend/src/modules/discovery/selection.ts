/**
 * Shared agent-selection logic for the demo engine, DB discovery and DB
 * workflow orchestration.
 *
 * Rules (no agent names are hard-coded anywhere):
 * - Required capabilities come only from the task text (or an explicit
 *   user-supplied list). Nothing is added by default: a research task does
 *   not gain "architecture" / "technology stack" just for mentioning
 *   "technology evaluation".
 * - Score = capability match 70% + trust 15% + verified identity 10% +
 *   availability 5%. An agent matching zero required capabilities is
 *   ineligible, however high its trust is.
 * - The team is the top 3 distinct agents, picked greedily so each new
 *   member covers required skills the team does not cover yet, then
 *   ordered by workflow stage (research -> product -> design ->
 *   architecture/security -> development/testing).
 */

export type SelectionCandidate = {
  id: string;
  name: string;
  capabilities: string[];
  trust?: number;
  verified?: boolean;
  available?: boolean;
};

export type SelectionEntry<T extends SelectionCandidate = SelectionCandidate> = {
  agent: T;
  agentId: string;
  name: string;
  /** Primary capability this member is responsible for in the workflow. */
  capability: string;
  matchedCapabilities: string[];
  missingCapabilities: string[];
  /** Capability match percentage (matched / required). */
  match: number;
  /** Weighted selection score, 0-100. */
  score: number;
  trust: number;
  verified: boolean;
  reason: string;
};

const normalize = (value: string) => value.trim().toLowerCase();
export const normalizeCapabilities = (values: string[] = []) => [
  ...new Set(values.map(normalize).filter(Boolean)),
];

/**
 * Keyword rules in workflow-stage order. Each rule fires only when the task
 * text actually asks for that kind of work. Note the deliberate absences:
 * "technology" alone, "application/app", "plan" and "development" alone do
 * not pull in architecture or planning capabilities.
 */
const EXTRACTION_RULES: [RegExp, string[]][] = [
  // Research / analysis
  [/\bmarket research\b/, ["market research"]],
  [/\bcompetitor( analysis|s)?\b/, ["competitor analysis"]],
  [/\buser (research|needs|interviews?)\b/, ["user research"]],
  [/\b(technology|tech) evaluation\b|\bevaluat\w+ technolog/, ["technology evaluation"]],
  [/(?<!user |market )\bresearch\b/, ["research"]],
  [/\bdata analysis\b/, ["data analysis"]],
  [/(?<!competitor |vulnerability |business |process |data )\banalys(is|e|ing)\b/, ["analysis"]],
  // Product
  [/\bbusiness analysis\b/, ["business analysis"]],
  [/\bfeatures?\b|\bproduct (planning|requirements|specification)\b/, ["product planning"]],
  [/\brequirements?\b/, ["requirements"]],
  // Design
  [/\bui design\b|\buser interface\b|\bui\b/, ["ui design"]],
  [/\bux design\b|\buser experience\b|\bux\b/, ["ux design"]],
  [/\bwireframes?\b/, ["wireframes"]],
  // Architecture / security / APIs
  [/\barchitecture\b/, ["architecture"]],
  [/\bsystem design\b/, ["system design"]],
  [/\b(technology|tech) stack\b/, ["technology stack"]],
  [/\bsecurity\b|\bsecure\b/, ["security"]],
  [/\bauthentication\b|\bauthorization\b/, ["authentication"]],
  [/\bvulnerability\b|\bvulnerabilities\b/, ["vulnerability analysis"]],
  [/\bencryption\b/, ["encryption"]],
  [/\bfraud\b/, ["fraud detection"]],
  [/\baudit logs?\b/, ["audit logs"]],
  [/\bapi design\b/, ["api design"]],
  [/\brest api\b/, ["rest api"]],
  // Development / testing / docs
  [/\broadmap\b/, ["development planning"]],
  [/\bdevelopment planning\b|\bdelivery plan\b/, ["development planning"]],
  [/\btesting\b|\btest strategy\b|\bqa\b/, ["testing"]],
  [/\bquality assurance\b/, ["quality assurance"]],
  [/\bautomation\b/, ["automation"]],
  [/\bdocumentation\b|\breadme\b/, ["documentation"]],
  [/\btechnical writing\b/, ["technical writing"]],
  [/\bcoding\b|\bcode generation\b/, ["coding"]],
];

/** Extract required capabilities from task title + description only. */
export function extractCapabilities(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found: string[] = [];
  for (const [pattern, capabilities] of EXTRACTION_RULES) {
    if (pattern.test(lower)) found.push(...capabilities);
  }
  return normalizeCapabilities(found);
}

/** Workflow stage per capability; unknown capabilities run in the middle. */
const STAGE: Record<string, number> = {
  "market research": 0, "competitor analysis": 0, "user research": 0,
  "technology evaluation": 0, research: 0, "data analysis": 0, analysis: 0,
  "business analysis": 1, "product planning": 1, requirements: 1,
  "ui design": 2, "ux design": 2, wireframes: 2,
  architecture: 3, "system design": 3, "technology stack": 3,
  security: 3, authentication: 3, "vulnerability analysis": 3,
  encryption: 3, "fraud detection": 3, "audit logs": 3,
  "api design": 3, "rest api": 3,
  "development planning": 4, roadmap: 4, delivery: 4, coding: 4,
  testing: 4, "quality assurance": 4, automation: 4,
  documentation: 4, "technical writing": 4,
};
export const capabilityStage = (capability: string) => STAGE[normalize(capability)] ?? 2;

/**
 * A required capability matches an agent capability when they are equal or
 * one contains the other as a whole phrase ("research" matches
 * "market research"). Partial word overlap does not match, so
 * "technology evaluation" never matches "technology stack".
 */
export function capabilityMatches(required: string, owned: string): boolean {
  const want = normalize(required);
  const have = normalize(owned);
  if (!want || !have) return false;
  return have === want || ` ${have} `.includes(` ${want} `) || ` ${want} `.includes(` ${have} `);
}

export function matchedCapabilities(required: string[], owned: string[]): string[] {
  return required.filter((capability) => owned.some((cap) => capabilityMatches(capability, cap)));
}

/**
 * Match credit per required capability: 1 for an exact capability, 0.25 for
 * a containment match, so a specialist ("user research") outranks a
 * generalist ("research") for the same requirement.
 */
export function matchCredit(required: string[], owned: string[]): number {
  return required.reduce((sum, capability) => {
    if (owned.some((cap) => normalize(cap) === normalize(capability))) return sum + 1;
    return owned.some((cap) => capabilityMatches(capability, cap)) ? sum + 0.25 : sum;
  }, 0);
}

/** Weighted score: capability 70, trust 15, verified 10, availability 5. */
export function selectionScore(candidate: SelectionCandidate, required: string[]) {
  const matched = matchedCapabilities(required, candidate.capabilities);
  const capabilityRatio = required.length ? matchCredit(required, candidate.capabilities) / required.length : 0;
  const trust = Math.max(0, Math.min(100, candidate.trust ?? 50));
  const score =
    capabilityRatio * 70 +
    (trust / 100) * 15 +
    (candidate.verified ? 10 : 0) +
    (candidate.available === false ? 0 : 5);
  return { matched, capabilityRatio, trust, score: Math.round(score * 10) / 10 };
}

function toEntry<T extends SelectionCandidate>(
  candidate: T,
  required: string[],
  primary: string,
): SelectionEntry<T> {
  const { matched, capabilityRatio, trust, score } = selectionScore(candidate, required);
  const match = Math.round(capabilityRatio * 100);
  return {
    agent: candidate,
    agentId: candidate.id,
    name: candidate.name,
    capability: primary,
    matchedCapabilities: matched,
    missingCapabilities: required.filter((capability) => !matched.includes(capability)),
    match,
    score,
    trust,
    verified: Boolean(candidate.verified),
    reason:
      `Matched ${matched.join(", ") || "no required capability"} ` +
      `(${match}% capability match, score ${score}: capability 70% + trust ${trust} 15% + ` +
      `${candidate.verified ? "verified identity" : "unverified identity"} 10% + ` +
      `${candidate.available === false ? "unavailable" : "available"} 5%)`,
  };
}

/**
 * Rank every eligible candidate. Zero capability match is ineligible when
 * capabilities are required; with no required capabilities this is a plain
 * browse ranking by trust/verified/availability.
 */
export function rankCandidates<T extends SelectionCandidate>(
  candidates: T[],
  requiredCapabilities: string[],
): SelectionEntry<T>[] {
  const required = normalizeCapabilities(requiredCapabilities);
  return candidates
    .map((candidate) => {
      const { matched } = selectionScore(candidate, required);
      return toEntry(candidate, required, matched[0] ?? candidate.capabilities[0] ?? "general");
    })
    .filter((entry) => required.length === 0 || entry.matchedCapabilities.length > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.matchedCapabilities.length - a.matchedCapabilities.length ||
        b.trust - a.trust ||
        a.name.localeCompare(b.name),
    );
}

/**
 * Pick the top `size` distinct agents covering different required skills:
 * each pick maximises newly covered capabilities first (weighted the same
 * 70/15/10/5), then the team is returned in workflow-stage order.
 */
export function selectTeam<T extends SelectionCandidate>(
  candidates: T[],
  requiredCapabilities: string[],
  size = 3,
): SelectionEntry<T>[] {
  const required = normalizeCapabilities(requiredCapabilities);
  if (!required.length) return [];
  const pool = rankCandidates(candidates, required);
  const covered = new Set<string>();
  const picked: { entry: SelectionEntry<T>; order: number }[] = [];

  while (picked.length < size && pool.length) {
    let bestIndex = -1;
    let bestValue = -Infinity;
    pool.forEach((entry, index) => {
      const newlyCovered = entry.matchedCapabilities.filter((cap) => !covered.has(cap));
      // Same weights, but the capability component rewards covering skills
      // the team does not have yet, so members complement each other.
      const value =
        (matchCredit(newlyCovered, entry.agent.capabilities) / required.length) * 70 +
        (entry.trust / 100) * 15 +
        (entry.verified ? 10 : 0) +
        (entry.agent.available === false ? 0 : 5);
      if (value > bestValue) {
        bestValue = value;
        bestIndex = index;
      }
    });
    const [entry] = pool.splice(bestIndex, 1);
    const newlyCovered = entry.matchedCapabilities.filter((cap) => !covered.has(cap));
    const exactCovered = newlyCovered.filter((cap) =>
      entry.agent.capabilities.some((owned) => normalize(owned) === cap),
    );
    const exactMatched = entry.matchedCapabilities.filter((cap) =>
      entry.agent.capabilities.some((owned) => normalize(owned) === cap),
    );
    entry.capability = exactCovered[0] ?? exactMatched[0] ?? newlyCovered[0] ?? entry.matchedCapabilities[0];
    // Only exact matches count as covering a skill; a containment match
    // ("research" for "user research") leaves room for a specialist.
    exactCovered.forEach((cap) => covered.add(cap));
    picked.push({ entry, order: picked.length });
  }

  return picked
    .sort(
      (a, b) =>
        capabilityStage(a.entry.capability) - capabilityStage(b.entry.capability) ||
        a.order - b.order,
    )
    .map(({ entry }) => entry);
}
