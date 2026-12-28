/**
 * Production-safe start.
 *
 * - DATABASE_URL set  -> PostgreSQL is mandatory. Generate the Prisma
 *   client, sync the schema WITHOUT dropping data (`prisma db push`
 *   without --accept-data-loss refuses destructive changes), run the
 *   idempotent seed (upserts only, never deletes), then start.
 *   Any failure exits non-zero instead of silently falling back to the
 *   in-memory demo engine (which loses all data on redeploy).
 * - DATABASE_URL unset + NODE_ENV=production -> fail fast.
 * - DATABASE_URL unset + development -> seeded demo engine.
 */
import { spawn, spawnSync } from "node:child_process";

const isProd =
  process.env.NODE_ENV === "production" || process.env.RENDER === "true";
const hasDb = Boolean(process.env.DATABASE_URL);

function run(label, command, args) {
  console.log(`[start] ${label}: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.status !== 0) {
    console.error(`[start] ${label} failed (exit ${result.status}).`);
    process.exit(result.status || 1);
  }
}

async function dedupeAgentNames() {
  // Rename duplicate (ownerId, name) agents before the unique index is
  // created, keeping the earliest. No rows are deleted.
  try {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 10000,
      max: 1,
    });
    try {
      const { rows } = await pool.query(
        `SELECT to_regclass('"Agent"') AS t`,
      );
      if (!rows[0]?.t) return;
      const renamed = await pool.query(`
        UPDATE "Agent" a
        SET name = a.name || ' (' || substr(a.id::text, 1, 6) || ')'
        WHERE a.id IN (
          SELECT id FROM (
            SELECT id, row_number() OVER (
              PARTITION BY "ownerId", lower(name) ORDER BY "createdAt"
            ) AS rn FROM "Agent"
          ) d WHERE rn > 1
        )`);
      if (renamed.rowCount)
        console.log(`[start] renamed ${renamed.rowCount} duplicate agent(s)`);
    } finally {
      await pool.end().catch(() => undefined);
    }
  } catch (error) {
    console.error(
      `[start] duplicate-agent check failed: ${error.message}. ` +
        "Refusing to start against an unreachable database.",
    );
    process.exit(1);
  }
}

if (!hasDb && isProd) {
  console.error(
    "[start] DATABASE_URL is not set in production. " +
      "Set it to your PostgreSQL (Neon) connection string; " +
      "the in-memory demo engine loses all data on redeploy.",
  );
  process.exit(1);
}

if (hasDb) {
  process.env.AGENTTRUST_MODE = process.env.AGENTTRUST_MODE || "database";
  run("prisma generate", "npx", ["prisma", "generate"]);
  await dedupeAgentNames();
  // Non-destructive schema sync: creates missing tables/indexes
  // (including Notification), preserves every existing row.
  run("prisma db push", "npx", ["prisma", "db", "push"]);
  if (process.env.SEED_ON_START !== "false") {
    run("idempotent seed", "npx", ["tsx", "prisma/seed.ts"]);
  }
}

const server = spawn("npx", ["tsx", "src/server.ts"], {
  stdio: "inherit",
  shell: false,
});
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
