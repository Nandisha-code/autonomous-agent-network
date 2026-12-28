/**
 * Production-safe start. Never uses `--accept-data-loss`.
 *
 * Why not plain `prisma db push`? Adding the Agent(ownerId, name)
 * unique constraint makes Prisma demand `--accept-data-loss`, even
 * though nothing is dropped. So the order here is:
 *
 *   1. `prisma generate`
 *   2. Dedupe agents first: rename duplicate (ownerId, name) rows
 *      (earliest kept, nothing deleted) so the unique index can be
 *      created safely.
 *   3. Apply the idempotent safe SQL from
 *      prisma/migrations/20261228000000_notifications_agent_unique/
 *      (Notification table/index/FK + Agent unique index, all
 *      IF NOT EXISTS / duplicate-guarded), then record it with
 *      `prisma migrate resolve --applied` so `prisma migrate deploy`
 *      stays clean on future deploys.
 *   4. `prisma db push` WITHOUT --accept-data-loss only to create
 *      any other missing tables/columns. With the unique index and
 *      Notification already in place it no longer asks for
 *      --accept-data-loss; if real destructive drift ever appears it
 *      refuses and we fail fast instead of dropping data.
 *   5. Idempotent seed (upserts only), then start the server.
 *
 * Fresh/empty database: steps 2-3 are skipped (no User/Agent table
 * yet), db push creates the full schema, then the migration is
 * baselined as applied.
 *
 * DATABASE_URL unset + production -> fail fast (demo engine loses
 * data on redeploy). Unset + development -> seeded demo engine.
 */
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MIGRATION = "20261228000000_notifications_agent_unique";
const here = dirname(fileURLToPath(import.meta.url));

const isProd =
  process.env.NODE_ENV === "production" || process.env.RENDER === "true";
const hasDb = Boolean(process.env.DATABASE_URL);

function run(label, command, args, { allowFail = false } = {}) {
  console.log(`[start] ${label}: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.status !== 0 && !allowFail) {
    console.error(`[start] ${label} failed (exit ${result.status}).`);
    process.exit(result.status || 1);
  }
  return result.status === 0;
}

async function tableExists(pool, name) {
  const { rows } = await pool.query(`SELECT to_regclass($1) AS t`, [
    `"${name}"`,
  ]);
  return Boolean(rows[0]?.t);
}

async function prepareDatabase() {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
    max: 1,
  });
  try {
    const hasUser = await tableExists(pool, "User");
    const hasAgent = await tableExists(pool, "Agent");

    if (hasAgent) {
      // Dedupe BEFORE the unique index: rename, never delete.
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
    }

    let migrationRecorded = false;
    if (await tableExists(pool, "_prisma_migrations")) {
      const { rows } = await pool.query(
        `SELECT 1 FROM "_prisma_migrations"
         WHERE migration_name = $1 AND finished_at IS NOT NULL`,
        [MIGRATION],
      );
      migrationRecorded = rows.length > 0;
    }

    if (hasUser && hasAgent) {
      // Safe, idempotent SQL: Notification table + unique index.
      const sql = readFileSync(
        join(here, "..", "prisma", "migrations", MIGRATION, "migration.sql"),
        "utf8",
      );
      await pool.query(sql);
      console.log("[start] safe SQL applied (Notification + unique index)");
    }
    return { fresh: !hasUser, migrationRecorded };
  } finally {
    await pool.end().catch(() => undefined);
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

  let state;
  try {
    state = await prepareDatabase();
  } catch (error) {
    console.error(
      `[start] database preparation failed: ${error.message}. ` +
        "Refusing to start against an unreachable/unsafe database.",
    );
    process.exit(1);
  }

  // Creates missing tables/columns only. No --accept-data-loss:
  // destructive drift fails the deploy instead of dropping rows.
  run("prisma db push (non-destructive)", "npx", ["prisma", "db", "push"]);

  if (!state.migrationRecorded) {
    // Baseline: the migration's SQL was applied above (or created by
    // db push on a fresh DB), so record it instead of re-running it.
    run(
      "baseline migration",
      "npx",
      ["prisma", "migrate", "resolve", "--applied", MIGRATION],
      { allowFail: true },
    );
  }
  // Future migrations (if any are added) apply normally.
  run("prisma migrate deploy", "npx", ["prisma", "migrate", "deploy"], {
    allowFail: true,
  });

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
