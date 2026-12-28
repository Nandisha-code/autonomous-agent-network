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
 * - Matching is semantic, not just exact-phrase: capabilities are tokenised,
 *   stemmed and mapped to generic domain concepts (synonyms), so
 *   "authentication" matches "JWT token management" / "password hashing" /
 *   "login", and "documentation" matches "OpenAPI specification
 *   generation" / "changelog updates". A character-trigram fallback covers
 *   spelling variants. No agent names are involved; the vocabulary is
 *   generic domain language only. Generic shared words ("technology",
 *   "development", "design") never match on their own, so
 *   "technology evaluation" still does not match "technology stack".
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
  /** Non-exact matches explained, e.g. "authentication via jwt token management". */
  semanticMatches: string[];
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
  // Login / registration / passwords / tokens are authentication work.
  [/\bauthentication\b|\bauthorization\b|\blog ?in\b|\bsign ?(in|up)\b|\bregistration\b|\bpasswords?\b|\bjwt\b|\boauth\b|\bcredentials?\b/, ["authentication"]],
  [/\bvulnerability\b|\bvulnerabilities\b/, ["vulnerability analysis"]],
  [/\bencryption\b/, ["encryption"]],
  [/\bfraud\b/, ["fraud detection"]],
  [/\baudit logs?\b/, ["audit logs"]],
  [/\bapi design\b|\bendpoints?\b|\broutes?\b/, ["api design"]],
  [/\brest api\b/, ["rest api"]],
  [/\bdatabase\b|\bpostgres(ql)?\b|\bmysql\b|\bmongodb\b|\bsql\b/, ["database"]],
  // Development / testing / docs
  [/\broadmap\b/, ["development planning"]],
  [/\bdevelopment planning\b|\bdelivery plan\b/, ["development planning"]],
  [/\bnode(\.js)?\b|\bexpress\b|\bbackend\b|\bserver-side\b/, ["backend development"]],
  [/\bfrontend\b|\breact(?!\s+native)\b|\bangular\b|\bvue\b/, ["frontend development"]],
  [/\bandroid\b|\bios\b|\bflutter\b|\breact native\b|\bmobile app\b/, ["mobile development"]],
  [/\btests?\b|\btesting\b|\btest strategy\b|\bqa\b/, ["testing"]],
  [/\bquality assurance\b/, ["quality assurance"]],
  [/\bautomation\b/, ["automation"]],
  [/\bdocumentation\b|\breadme\b|\bopenapi\b|\bswagger\b|\bchangelog\b/, ["documentation"]],
  [/\bdeploy(ment|ing|ed)?\b|\bci\/cd\b|\brelease pipeline\b/, ["deployment"]],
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
  "backend development": 4, "frontend development": 4, "mobile development": 4,
  database: 4, testing: 4, "quality assurance": 4, automation: 4,
  documentation: 4, "technical writing": 4, deployment: 4,
};
export const capabilityStage = (capability: string) => STAGE[normalize(capability)] ?? 2;

/**
 * Semantic matching. A required capability matches an agent capability at
 * one of these strengths (best wins):
 *   1    exact ("authentication" = "authentication")
 *   0.4  whole-phrase containment ("research" in "market research",
 *        "authentication" in "authentication flow testing")
 *   0.35 same generic domain concept / synonyms ("authentication" ~
 *        "jwt token management", "password hashing", "login";
 *        "documentation" ~ "openapi specification generation",
 *        "changelog updates"; "testing" ~ "postman collection execution")
 *   0.3  shared significant stemmed token ("fraud detection" ~
 *        "fraud controls", "audit logs" ~ "audit logging")
 *   0.25 fuzzy spelling variant (character-trigram similarity)
 * Generic words (technology, development, design, system, user, ...)
 * never match on their own, so "technology evaluation" does not match
 * "technology stack" and "ui design" does not match "system design".
 * The concept vocabulary is generic domain language — no agent names.
 */
const GENERIC_WORDS = [
  "technology", "tech", "development", "design", "system", "user", "users",
  "management", "engineering", "software", "application", "app", "platform",
  "service", "services", "solution", "solutions", "support", "general",
  "advanced", "capability", "capabilities", "agent", "agents", "work",
  "task", "tasks", "flow", "environment", "configuration", "generation",
  "integration", "handling", "update", "updates", "check", "checks",
  "verification", "specification", "analysis", "planning", "the", "and", "for", "with",
];

/** Light stemming: testing->test, documentation->document, endpoints->endpoint. */
export function stemToken(token: string): string {
  let word = token.toLowerCase();
  if (word === "nodejs") return "node";
  if (word.length > 4 && word.endsWith("ies")) word = `${word.slice(0, -3)}y`;
  else if (word.length > 6 && word.endsWith("ation")) word = word.slice(0, -5);
  else if (word.length > 5 && word.endsWith("ing")) {
    word = word.slice(0, -3);
    if (/(.)\1$/.test(word)) word = word.slice(0, -1); // scanning -> scan
    else if (/[^aeiou][aeiou][^aeiouwxy]$/.test(word)) word = `${word}e`; // routing -> route
  } else if (word.length > 5 && word.endsWith("ment")) word = word.slice(0, -4);
  else if (word.length > 4 && word.endsWith("es")) word = word.slice(0, -2);
  else if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) word = word.slice(0, -1);
  return word;
}

/** Generic words in both raw and stemmed form (development -> develop). */
const GENERIC_TOKENS = new Set([
  ...GENERIC_WORDS,
  ...GENERIC_WORDS.map(stemToken),
]);

export function capabilityTokens(value: string): string[] {
  return normalize(value)
    .replace(/node\.js/g, "nodejs")
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean)
    .map(stemToken);
}

/**
 * Generic domain concepts and the words that signal them. Both the
 * required capability and an agent capability are mapped to concepts;
 * sharing a concept is a semantic match. Trigger words are stemmed the
 * same way as capability tokens.
 */
const CONCEPT_TRIGGERS: Record<string, string[]> = {
  auth: ["auth", "authentication", "authorization", "login", "logout", "signin", "signup", "registration", "register", "password", "credential", "credentials", "jwt", "oauth", "session", "token", "hashing", "hash", "bcrypt", "sso", "otp"],
  security: ["security", "secure", "vulnerability", "vulnerabilities", "owasp", "threat", "threats", "penetration", "pentest", "firewall", "malware", "phishing"],
  documentation: ["documentation", "docs", "doc", "openapi", "swagger", "readme", "changelog", "manual", "documenting"],
  api: ["api", "endpoint", "endpoints", "route", "routes", "routing", "rest", "http", "https", "webhook", "webhooks", "gateway", "graphql", "grpc"],
  backend: ["backend", "node", "nodejs", "express", "server", "nestjs", "django", "flask", "spring", "laravel", "rails", "fastapi", "php"],
  frontend: ["frontend", "react", "angular", "vue", "html", "css", "browser", "svelte"],
  database: ["database", "db", "sql", "postgres", "postgresql", "mysql", "mongodb", "redis", "sqlite", "prisma"],
  testing: ["test", "tests", "testing", "qa", "postman", "validation", "validate", "validating", "jest", "cypress", "playwright", "selenium"],
  quality: ["quality", "qa"],
  automation: ["automation", "automated", "automating", "pipeline", "ci", "cd"],
  deployment: ["deployment", "deploy", "deploying", "deployed", "release", "staging", "hosting", "docker", "kubernetes"],
  devops: ["devops", "docker", "kubernetes", "aws", "azure", "gcp", "cloud", "terraform", "pipeline", "ci", "cd"],
  research: ["research", "researcher", "researchers", "competitor", "competitors", "survey", "surveys"],
  analysis: ["analysis", "analyst", "analytics", "analyse", "analyze"],
  product: ["product", "feature", "features", "requirement", "requirements", "backlog", "prioritization"],
  planning: ["planner", "roadmap", "delivery", "milestone", "milestones", "schedule", "scheduling", "sprint"],
  architecture: ["architecture", "architectural", "microservices", "scalability", "infrastructure", "distributed"],
  stack: ["stack"],
  ui: ["ui", "ux", "interface", "wireframe", "wireframes", "figma", "prototype", "prototyping", "mockup", "mockups"],
  data: ["data", "dataset", "datasets", "etl", "warehouse"],
  ai: ["ai", "ml", "llm", "embedding", "embeddings", "rag", "nlp", "chatbot", "chatbots"],
  mobile: ["mobile", "android", "ios", "flutter", "kotlin", "swift"],
  fraud: ["fraud", "fraudulent", "scam", "scams"],
  encryption: ["encryption", "encrypt", "encrypted", "cryptography", "cipher", "hashing", "hash"],
  audit: ["audit", "auditing", "logging", "logs", "log", "traceability"],
  writing: ["writing", "writer", "content", "copywriting", "blog", "article", "articles"],
  marketing: ["marketing", "seo", "campaign", "campaigns", "branding", "brand", "advertising"],
  finance: ["finance", "financial", "accounting", "payment", "payments", "billing", "invoice", "invoices"],
  coding: ["coding", "code", "programming", "programmer", "implementation", "implement", "implementing"],
};

/** Multi-word phrases that signal a concept their tokens alone do not. */
const CONCEPT_PHRASES: [string, string][] = [
  ["system design", "architecture"],
  ["machine learning", "ai"],
  ["react native", "mobile"],
  ["social media", "marketing"],
  ["rate limiting", "security"],
  ["quality assurance", "quality"],
  ["quality assurance", "testing"],
  ["technology stack", "stack"],
  ["development planning", "planning"],
  ["tech stack", "stack"],
];

const STEMMED_TRIGGERS = new Map<string, Set<string>>(
  Object.entries(CONCEPT_TRIGGERS).map(([concept, words]) => [
    concept,
    new Set(words.map(stemToken)),
  ]),
);

export function capabilityConcepts(value: string): Set<string> {
  const tokens = new Set(capabilityTokens(value));
  const concepts = new Set<string>();
  for (const [concept, triggers] of STEMMED_TRIGGERS) {
    if ([...triggers].some((trigger) => tokens.has(trigger))) concepts.add(concept);
  }
  const phrase = ` ${normalize(value)} `;
  for (const [text, concept] of CONCEPT_PHRASES) {
    if (phrase.includes(` ${text} `) || phrase.includes(` ${text}`)) concepts.add(concept);
  }
  return concepts;
}

/**
 * Concepts that define a required capability: those signalled by its
 * first word (plus phrase concepts). "product planning" is defined by
 * product, so "development planning" does not match it through the
 * shared secondary word; "backend development" is defined by backend.
 * When the first word signals nothing ("user research", "development
 * planning"), every concept of the phrase counts.
 */
export function primaryConcepts(value: string): Set<string> {
  const all = capabilityConcepts(value);
  const first = capabilityTokens(value)[0];
  const primary = new Set<string>();
  if (first) {
    for (const [concept, triggers] of STEMMED_TRIGGERS) {
      if (triggers.has(first)) primary.add(concept);
    }
  }
  const phrase = ` ${normalize(value)} `;
  for (const [text, concept] of CONCEPT_PHRASES) {
    if (phrase.includes(` ${text} `) || phrase.includes(` ${text}`)) primary.add(concept);
  }
  return primary.size ? primary : all;
}

function trigrams(word: string): Set<string> {
  const padded = `  ${word} `;
  const grams = new Set<string>();
  for (let i = 0; i + 3 <= padded.length; i++) grams.add(padded.slice(i, i + 3));
  return grams;
}

function fuzzyTokenMatch(a: string, b: string): boolean {
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 3) return false;
  const gramsA = trigrams(a);
  const gramsB = trigrams(b);
  const shared = [...gramsA].filter((gram) => gramsB.has(gram)).length;
  return (2 * shared) / (gramsA.size + gramsB.size) >= 0.7;
}

/** Strength 0-1 of one owned capability against one required capability. */
export function matchStrength(required: string, owned: string): number {
  const want = normalize(required);
  const have = normalize(owned);
  if (!want || !have) return 0;
  if (have === want) return 1;
  if (` ${have} `.includes(` ${want} `) || ` ${want} `.includes(` ${have} `)) return 0.4;
  const wantConcepts = primaryConcepts(want);
  const haveConcepts = capabilityConcepts(have);
  if ([...wantConcepts].some((concept) => haveConcepts.has(concept))) return 0.35;
  const wantTokens = capabilityTokens(want).filter((token) => !GENERIC_TOKENS.has(token));
  const haveTokens = capabilityTokens(have).filter((token) => !GENERIC_TOKENS.has(token));
  if (wantTokens.some((token) => haveTokens.includes(token))) return 0.3;
  if (wantTokens.some((token) => haveTokens.some((other) => fuzzyTokenMatch(token, other)))) return 0.25;
  return 0;
}

export function capabilityMatches(required: string, owned: string): boolean {
  return matchStrength(required, owned) > 0;
}

export function matchedCapabilities(required: string[], owned: string[]): string[] {
  return required.filter((capability) => owned.some((cap) => capabilityMatches(capability, cap)));
}

/** Owned capabilities that semantically (not exactly) cover a requirement. */
export function semanticMatches(required: string[], owned: string[]): string[] {
  const notes: string[] = [];
  for (const capability of required) {
    if (owned.some((cap) => normalize(cap) === normalize(capability))) continue;
    const via = owned.filter((cap) => matchStrength(capability, cap) > 0).slice(0, 3);
    if (via.length) notes.push(`${capability} via ${via.join(", ")}`);
  }
  return notes;
}

/**
 * Match credit per required capability: the best single strength, plus
 * 0.1 for each additional owned capability covering the same requirement
 * (capped at 0.9), so an agent with JWT + password-hashing evidence
 * outranks one with a single passing mention. Exact stays 1, so a
 * specialist ("user research") still outranks a generalist ("research").
 */
export function matchCredit(required: string[], owned: string[]): number {
  return required.reduce((sum, capability) => {
    const strengths = owned
      .map((cap) => matchStrength(capability, cap))
      .filter((strength) => strength > 0);
    if (!strengths.length) return sum;
    const best = Math.max(...strengths);
    if (best >= 1) return sum + 1;
    return sum + Math.min(0.9, best + 0.1 * (strengths.length - 1));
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
  const semantic = semanticMatches(required, candidate.capabilities);
  return {
    agent: candidate,
    agentId: candidate.id,
    name: candidate.name,
    capability: primary,
    matchedCapabilities: matched,
    semanticMatches: semantic,
    missingCapabilities: required.filter((capability) => !matched.includes(capability)),
    match,
    score,
    trust,
    verified: Boolean(candidate.verified),
    reason:
      `Matched ${matched.join(", ") || "no required capability"} ` +
      `(${match}% capability match, score ${score}: capability 70% + trust ${trust} 15% + ` +
      `${candidate.verified ? "verified identity" : "unverified identity"} 10% + ` +
      `${candidate.available === false ? "unavailable" : "available"} 5%)` +
      (semantic.length ? ` Semantic: ${semantic.join("; ")}.` : ""),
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
      // the team does not have yet, so members complement each other. A
      // small total-relevance term breaks ties toward the agent with the
      // strongest overall semantic evidence for this task.
      const value =
        (matchCredit(newlyCovered, entry.agent.capabilities) / required.length) * 70 +
        (matchCredit(required, entry.agent.capabilities) / required.length) * 7 +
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
    // Primary responsibility: the newly covered capability this agent
    // matches most strongly (exact > containment > semantic).
    const strongest = (caps: string[]) =>
      [...caps].sort(
        (a, b) =>
          matchCredit([b], entry.agent.capabilities) - matchCredit([a], entry.agent.capabilities),
      )[0];
    entry.capability =
      strongest(newlyCovered) ?? strongest(entry.matchedCapabilities) ?? entry.matchedCapabilities[0];
    // A strong match (exact, or several semantic signals) covers the
    // skill; a weak single semantic/containment match does not block a
    // specialist for that skill from joining the team.
    newlyCovered
      .filter((cap) => matchCredit([cap], entry.agent.capabilities) >= 0.5)
      .forEach((cap) => covered.add(cap));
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
