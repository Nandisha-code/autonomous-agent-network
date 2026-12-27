import test from "node:test";
import assert from "node:assert";
import { validate } from "../../../src/middleware/validate.middleware";
import { searchSchema } from "../../../src/modules/discovery/discovery.validation";
import { decideRuntime, REQUIRED_TABLES } from "../../../src/config/runtime";

test("GET validation passes with no body (discovery/search 400 regression)", () => {
  const req: any = { body: undefined, params: {}, query: {} };
  let error: any;
  validate(searchSchema)(req, {} as any, (e?: any) => { error = e; });
  assert.equal(error, undefined);
});

test("validation error message names the failing field", () => {
  const req: any = { body: undefined, params: {}, query: { limit: "9999" } };
  let error: any;
  validate(searchSchema)(req, {} as any, (e?: any) => { error = e; });
  assert.match(error.message, /limit/);
});

test("runtime: demo mode and missing DATABASE_URL never select database", async () => {
  const prevMode = process.env.AGENTTRUST_MODE;
  const prevUrl = process.env.DATABASE_URL;
  try {
    process.env.AGENTTRUST_MODE = "demo";
    process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/db";
    assert.equal((await decideRuntime()).mode, "demo");
    process.env.AGENTTRUST_MODE = "auto";
    delete process.env.DATABASE_URL;
    assert.equal((await decideRuntime()).mode, "demo");
    process.env.AGENTTRUST_MODE = "database";
    await assert.rejects(() => decideRuntime(), /DATABASE_URL is not set/);
  } finally {
    if (prevMode === undefined) delete process.env.AGENTTRUST_MODE; else process.env.AGENTTRUST_MODE = prevMode;
    if (prevUrl === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = prevUrl;
  }
});

test("required tables cover the reported missing tables", () => {
  for (const t of ["AgentExecution", "Review", "ReputationSnapshot", "SecurityEvent", "AuditLog"]) {
    assert.ok((REQUIRED_TABLES as readonly string[]).includes(t), t);
  }
});
