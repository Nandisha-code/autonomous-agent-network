import { Pool } from "pg";

/**
 * Runtime mode selection.
 *
 * AGENTTRUST_MODE=demo      -> always the seeded in-memory engine.
 * AGENTTRUST_MODE=database  -> always PostgreSQL/Prisma; fail fast with a
 *                              clear message if the schema is not migrated.
 * AGENTTRUST_MODE=auto      -> (default) PostgreSQL when DATABASE_URL is set
 *                              AND every table from prisma/schema.prisma
 *                              exists; otherwise the seeded demo engine, so a
 *                              fresh clone / unmigrated database still runs
 *                              every API instead of returning 500s.
 */
export type RuntimeMode = "demo" | "database";
export interface RuntimeDecision {
  mode: RuntimeMode;
  reason: string;
  missingTables: string[];
}

/** Every model table declared in prisma/schema.prisma. */
export const REQUIRED_TABLES = [
  "User",
  "Task",
  "TaskTimeline",
  "TaskResult",
  "TaskAssignment",
  "WorkflowPlan",
  "AgentExecution",
  "ExecutionLog",
  "AgentMessage",
  "ReputationEvent",
  "Verification",
  "AssignmentVerification",
  "Review",
  "ReputationSnapshot",
  "SecurityEvent",
  "AuditLog",
  "Session",
  "PasswordResetToken",
  "EmailVerificationToken",
  "Agent",
  "AgentIdentity",
  "IdentityChallenge",
  "Notification",
] as const;

export const MIGRATE_HINT =
  "Run `npm run db:setup` in backend/ (prisma generate + migrate deploy/dev + seed), " +
  "or set AGENTTRUST_MODE=demo to use the seeded in-memory engine.";

export async function probeDatabase(
  connectionString: string,
): Promise<{ ok: boolean; missingTables: string[]; error?: string }> {
  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
    max: 1,
  });
  try {
    const { rows } = await pool.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [[...REQUIRED_TABLES]],
    );
    const present = new Set(rows.map((r) => r.table_name));
    const missingTables = REQUIRED_TABLES.filter((t) => !present.has(t));
    return { ok: missingTables.length === 0, missingTables };
  } catch (error) {
    return {
      ok: false,
      missingTables: [...REQUIRED_TABLES],
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await pool.end().catch(() => undefined);
  }
}

export const isProduction = () =>
  process.env.NODE_ENV === "production" || process.env.RENDER === "true";

export async function decideRuntime(): Promise<RuntimeDecision> {
  const requested = (process.env.AGENTTRUST_MODE || "auto").toLowerCase();
  const url = process.env.DATABASE_URL;
  if (requested === "demo") {
    if (isProduction() && url) {
      throw new Error(
        "AGENTTRUST_MODE=demo is not allowed in production with DATABASE_URL set: " +
          "the in-memory engine loses all data on redeploy. Use AGENTTRUST_MODE=database.",
      );
    }
    return { mode: "demo", reason: "AGENTTRUST_MODE=demo", missingTables: [] };
  }
  if (!url) {
    if (isProduction()) {
      throw new Error(
        "DATABASE_URL is not set in production. Set it to your PostgreSQL " +
          "connection string; the demo engine loses all data on redeploy.",
      );
    }
    if (requested === "database") {
      throw new Error(
        `AGENTTRUST_MODE=database but DATABASE_URL is not set. ${MIGRATE_HINT}`,
      );
    }
    return {
      mode: "demo",
      reason: "DATABASE_URL not set; using seeded demo engine",
      missingTables: [],
    };
  }
  const probe = await probeDatabase(url);
  if (probe.ok) {
    return { mode: "database", reason: "all Prisma tables present", missingTables: [] };
  }
  const detail = probe.error
    ? `database unreachable (${probe.error})`
    : `missing tables: ${probe.missingTables.join(", ")}`;
  // DATABASE_URL is set: PostgreSQL is mandatory. Never silently fall
  // back to the in-memory engine, or every redeploy loses all data.
  throw new Error(
    `DATABASE_URL is set but the database is not ready: ${detail}. ${MIGRATE_HINT}`,
  );
}
