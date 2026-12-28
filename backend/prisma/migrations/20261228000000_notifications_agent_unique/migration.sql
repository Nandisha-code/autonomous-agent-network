-- Idempotent and non-destructive: safe on a database that already
-- has the other tables (created earlier via `prisma db push`), on
-- re-runs, and on a fresh database (missing tables are skipped;
-- scripts/start.mjs baselines this migration after db push there).
-- No data is dropped and no --accept-data-loss is ever needed.

-- 1. Dedupe first: rename duplicate (ownerId, name) agents, keeping
--    the earliest, so the unique index can be created without
--    deleting rows.
DO $$ BEGIN
    IF to_regclass('"Agent"') IS NOT NULL THEN
        UPDATE "Agent" a
        SET name = a.name || ' (' || substr(a.id::text, 1, 6) || ')'
        WHERE a.id IN (
          SELECT id FROM (
            SELECT id, row_number() OVER (
              PARTITION BY "ownerId", lower(name) ORDER BY "createdAt"
            ) AS rn FROM "Agent"
          ) d WHERE rn > 1
        );
    END IF;
END $$;

-- 2. Notification table.
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'info',
    "href" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Notification_userId_read_createdAt_idx"
    ON "Notification"("userId", "read", "createdAt");

DO $$ BEGIN
    IF to_regclass('"User"') IS NOT NULL THEN
        BEGIN
            ALTER TABLE "Notification"
                ADD CONSTRAINT "Notification_userId_fkey"
                FOREIGN KEY ("userId") REFERENCES "User"("id")
                ON DELETE CASCADE ON UPDATE CASCADE;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END IF;
END $$;

-- 3. Unique constraint (after dedupe above).
DO $$ BEGIN
    IF to_regclass('"Agent"') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS "Agent_ownerId_name_key"
            ON "Agent"("ownerId", "name");
    END IF;
END $$;
