import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { Engine } from "../../../src/core/engine";
import { coreApp } from "../../../src/core/routes";
import { extractCapabilities, matchStrength, selectTeam, stemToken } from "../../../src/modules/discovery/selection";
import { calculate } from "../../../src/modules/reputation/score.engine";
import { checkCombinedOutputs, checkOutput } from "../../../src/modules/verification/output.checker";
import { normalizeStringList } from "../../../src/utils/string-list";
import { isMissingSchema, optionalQuery } from "../../../src/utils/db-safe";

/* ---------- unit: utils / selection / score / verification ---------- */
test("unit string-list: split trim dedupe empty", () => {
  assert.deepEqual(normalizeStringList(" a, b ,a,, "), ["a", "b"]);
  assert.deepEqual(normalizeStringList(["x,y", " x "]), ["x", "y"]);
  assert.deepEqual(normalizeStringList(""), []);
});
test("unit score: clamp 0..100", () => {
  assert.equal(calculate(80, 5), 85);
  assert.equal(calculate(98, 5), 100);
  assert.equal(calculate(10, -30), 0);
});
test("unit selection: semantic match, generic words do not match", () => {
  assert.ok(matchStrength("authentication", "JWT token management") > 0);
  assert.ok(matchStrength("documentation", "OpenAPI generation") > 0);
  assert.equal(matchStrength("technology evaluation", "technology stack"), 0);
  assert.equal(stemToken("testing"), stemToken("tests"));
  assert.ok(extractCapabilities("login with JWT and password").includes("authentication"));
  assert.deepEqual(extractCapabilities("hello there friend"), []);
});
test("unit selection: zero-match excluded, distinct team of 3", () => {
  const c = (name: string, caps: string[], trust: number) => ({ id: name, name, capabilities: caps, trust, verified: true, available: true, ownerId: "o" });
  const team = selectTeam([c("A", ["research"], 90), c("B", ["security"], 80), c("C", ["testing"], 70), c("D", ["cooking"], 100)] as any, ["research", "security", "testing"], 3);
  assert.equal(team.length, 3);
  assert.ok(!team.some((m: any) => m.name === "D"));
});
test("unit verification checker", () => {
  const task: any = { acceptanceCriteria: "must include research and security", requirements: {} };
  assert.equal(checkOutput(task, "research and security done").passed, true);
  assert.equal(checkOutput(task, "research only").passed, false);
  assert.equal(checkOutput(task, "").passed, false);
  assert.equal(checkCombinedOutputs(task, ["research part", "security part"]).passed, true);
  assert.deepEqual(checkCombinedOutputs(task, ["research security", ""]).emptyStages, [1]);
});
test("unit db-safe: missing schema only", async () => {
  assert.equal(isMissingSchema({ code: "P2021" }), true);
  assert.equal(isMissingSchema({ code: "P2002" }), false);
  assert.deepEqual(await optionalQuery("t", async () => { throw { code: "P2022" }; }, []), []);
  await assert.rejects(() => optionalQuery(async () => { throw new Error("boom"); }, []));
});

/* ---------- unit: engine edge cases ---------- */
test("unit engine auth edge cases", () => {
  const e = new Engine();
  assert.throws(() => e.register("", "a@b.com", "secret1"), /name/i);
  assert.throws(() => e.register("A", "bad", "secret1"), /valid email/i);
  assert.throws(() => e.register("A", "a@b.com", "123"), /6/);
  const s = e.register("Abc", "ABC@Gmail.com", "secret1");
  assert.ok(s.accessToken);
  assert.throws(() => e.register("Abc2", "abc@gmail.com", "secret1"), /already/i);
  assert.throws(() => e.login("abc@gmail.com", "wrong"), /Invalid/);
  assert.throws(() => e.login("nobody@gmail.com", "secret1"), /Invalid/);
  assert.throws(() => e.login("abc@gmail.com", undefined as any), /Invalid/);
  assert.ok(e.login("abc@gmail.com", "secret1").accessToken);
  assert.throws(() => e.user("Bearer nope"), /Unauthorized/);
  assert.throws(() => e.user(undefined), /Unauthorized/);
});
test("unit engine identity: forged, replay, stale, garbage signature", () => {
  const e = new Engine();
  const [a, b] = e.agents;
  const ts = Date.now();
  const sig = e.sign(a, "hi", "n1", ts);
  assert.equal(e.verify(a.id, "hi", "n1", ts, sig), true);
  assert.equal(e.verify(a.id, "hi", "n1", ts, sig), false); // replay
  assert.equal(e.verify(b.id, "hi", "n2", ts, e.sign(a, "hi", "n2", ts)), false); // impersonation
  assert.equal(e.verify(a.id, "hi", "n3", ts - 10 * 60_000, e.sign(a, "hi", "n3", ts - 10 * 60_000)), false); // stale
  assert.equal(e.verify(a.id, "hi", "n4", ts, "!!!not-base64!!!"), false); // garbage must not throw
  assert.equal(e.verify("missing-id", "hi", "n5", ts, sig), false);
  const pub = e.publicAgent(a);
  assert.equal((pub as any).privateKey, undefined);
});
test("unit engine agents CRUD + ownership + duplicate", () => {
  const e = new Engine();
  const u = e.register("Owner", "owner@test.com", "secret1").user;
  const other = e.register("Other", "other@test.com", "secret1").user;
  const a = e.createAgent(u.id, { name: "MyAgent", capabilities: "research, security", permissions: ["collaborate"] });
  assert.deepEqual(a.capabilities, ["research", "security"]);
  assert.equal(a.isOwner, false);
  assert.throws(() => e.createAgent(u.id, { name: "myagent", capabilities: [] }), /already taken/i);
  assert.throws(() => e.createAgent(u.id, { name: "  ", capabilities: [] }), /required/i);
  assert.throws(() => e.updateAgent(other.id, a.id, { name: "Hacked" }), /owner/i);
  assert.throws(() => e.setAgentStatus(other.id, a.id, "INACTIVE"), /owner/i);
  assert.throws(() => e.deleteAgent(other.id, a.id), /owner/i);
  assert.throws(() => e.setAgentStatus(u.id, a.id, "BANNED"), /ACTIVE or INACTIVE/);
  assert.equal(e.updateAgent(u.id, a.id, { description: "d" }).description, "d");
  assert.equal(e.setAgentStatus(u.id, a.id, "INACTIVE").status, "INACTIVE");
  assert.equal(e.deleteAgent(u.id, a.id).deleted, true);
  assert.throws(() => e.updateAgent(u.id, "missing", {}), /not found/i);
});
test("unit engine task lifecycle + control transitions", async () => {
  const e = new Engine();
  assert.throws(() => e.createTask("demo-owner", "x", "hello friend"), /capabilities/i);
  assert.throws(() => e.createTask("demo-owner", "x", "quantum blockchain synergy", ["quantum"]), /only \d|at least 3/i);
  const t = e.createTask("demo-owner", "VOXORA", "features technology stack architecture development roadmap");
  assert.equal(t.status, "READY");
  assert.throws(() => e.control(t.id, "resume"), /Cannot resume/);
  e.control(t.id, "pause");
  await assert.rejects(() => e.run(t.id), /paused/i);
  e.control(t.id, "resume");
  const done = await e.run(t.id);
  assert.equal(done.status, "COMPLETED");
  assert.equal(done.team.length, 3);
  assert.equal(new Set(done.team.map((m: any) => m.agentId)).size, 3);
  assert.equal(done.messages.length, 3);
  await assert.rejects(() => e.run(t.id), /cannot be run again/);
  assert.throws(() => e.control(t.id, "pause"), /Cannot pause/);
  assert.throws(() => e.control(t.id, "stop"), /Cannot stop/);
  const t2 = e.createTask("demo-owner", "VOXORA2", "features architecture roadmap");
  e.control(t2.id, "stop");
  assert.equal(t2.status, "CANCELLED");
  await assert.rejects(() => e.run(t2.id), /cannot be run again/);
  assert.throws(() => e.approveTask("demo-owner", t2.id), /cancelled/i);
  const t3 = e.createTask("demo-owner", "VOXORA3", "features architecture roadmap");
  assert.throws(() => e.approveTask("demo-owner", t3.id), /Run the task first/);
  assert.throws(() => e.approveTask("someone-else", t3.id), /not found/i);
});
test("unit engine reviews rules", async () => {
  const e = new Engine();
  const u = e.register("Rev", "rev@test.com", "secret1").user;
  const t = e.createTask(u.id, "VOXORA", "features technology stack architecture development roadmap");
  assert.throws(() => e.submitReview(u.id, t.id, e.agents[0].id, 5, "x"), /completed/i);
  await e.run(t.id);
  const member = t.team[0].agentId;
  assert.throws(() => e.submitReview(u.id, t.id, "missing", 5, "x"), /not found/i);
  const outsider = e.createAgent(u.id, { name: "Outsider", capabilities: ["research"] });
  assert.throws(() => e.submitReview(u.id, t.id, outsider.id, 5, "x"), /did not work/i);
  assert.throws(() => e.submitReview(u.id, t.id, member, 0, "x"), /1 and 5/);
  assert.throws(() => e.submitReview(u.id, t.id, member, 9, "x"), /1 and 5/);
  assert.throws(() => e.submitReview(u.id, t.id, member, NaN, "x"), /1 and 5/);
  const r = e.submitReview(u.id, t.id, member, 5, "great");
  assert.equal(r.status, "PUBLISHED");
  assert.throws(() => e.submitReview(u.id, t.id, member, 5, "again"), /already reviewed/i);
  assert.throws(() => e.submitReview("other-user", t.id, member, 5, "x"), /not found/i);
});
test("unit engine attacks all blocked + unknown type rejected", async () => {
  const e = new Engine();
  const t = e.createTask("demo-owner", "VOXORA", "features architecture roadmap");
  await e.run(t.id);
  for (const type of ["impersonation", "fake-reviews", "bad-work"]) {
    const r = e.attack(type);
    assert.equal(r.succeeded, false, type);
    assert.equal(r.status, "BLOCKED");
    assert.ok(r.reputationImpact < 0);
  }
  assert.throws(() => e.attack("nonsense"), /unknown/i);
  assert.equal(e.events.length, 3);
});
test("unit engine profile + password", () => {
  const e = new Engine();
  const u = e.register("Prof", "prof@test.com", "secret1").user;
  assert.equal(e.updateProfile(u.id, { name: "Prof New", bio: "hi" }).name, "Prof New");
  assert.throws(() => e.updateProfile(u.id, { name: "x" }), /name/i);
  assert.throws(() => e.changePassword(u.id, "wrong", "secret2"), /incorrect/i);
  assert.throws(() => e.changePassword(u.id, "secret1", "123"), /6/);
  e.changePassword(u.id, "secret1", "secret2");
  assert.throws(() => e.login("prof@test.com", "secret1"), /Invalid/);
  assert.ok(e.login("prof@test.com", "secret2").accessToken);
});

/* ---------- functional: HTTP all modules (demo engine) ---------- */
let base = "";
let server: any;
before(async () => {
  server = coreApp.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server?.close());

async function call(method: string, path: string, body?: any, token?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, json, data: json.data };
}

test("functional health + 404 + unauthorized", async () => {
  assert.equal((await call("GET", "/api/health")).status, 200);
  const nf = await call("GET", "/api/v1/nope");
  assert.equal(nf.status, 404);
  assert.equal(nf.json.error.code, "NOT_FOUND");
  assert.equal((await call("GET", "/api/v1/tasks")).status, 401);
  assert.equal((await call("GET", "/api/v1/tasks", undefined, "bad-token")).status, 401);
});

test("functional full flow: auth agents discovery task run reviews reputation security notifications dashboard monitoring", async () => {
  // auth
  const reg = await call("POST", "/api/v1/auth/register", { name: "Func User", email: `func-${Date.now()}@test.com`, password: "secret1" });
  assert.equal(reg.status, 201);
  const token = reg.data.accessToken;
  assert.equal((await call("POST", "/api/v1/auth/register", { name: "X", email: reg.data.user.email, password: "secret1" })).status, 400);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: reg.data.user.email, password: "wrong" })).status, 400);
  assert.equal((await call("GET", "/api/v1/auth/me", undefined, token)).data.email, reg.data.user.email);
  assert.equal((await call("GET", "/api/v1/users/me", undefined, token)).status, 200);
  assert.equal((await call("PATCH", "/api/v1/users/me", { bio: "builder" }, token)).data.bio, "builder");

  // agents
  const agents0 = await call("GET", "/api/v1/agents", undefined, token);
  assert.ok(agents0.data.length >= 3);
  assert.ok(agents0.data.every((a: any) => a.privateKey === undefined));
  const created = await call("POST", "/api/v1/agents", { name: `FuncAgent-${Date.now()}`, capabilities: "research, analysis", permissions: ["collaborate"] }, token);
  assert.equal(created.status, 201);
  const dup = await call("POST", "/api/v1/agents", { name: created.data.name, capabilities: [] }, token);
  assert.equal(dup.status, 400);
  assert.match(dup.json.message, /already taken/i);
  assert.equal((await call("PATCH", `/api/v1/agents/${created.data.id}`, { description: "updated" }, token)).data.description, "updated");
  assert.equal((await call("PATCH", `/api/v1/agents/${created.data.id}/status`, { status: "INACTIVE" }, token)).data.status, "INACTIVE");
  assert.equal((await call("PATCH", `/api/v1/agents/${created.data.id}/status`, { status: "ACTIVE" }, token)).data.status, "ACTIVE");

  // task validation + creation + privacy
  assert.equal((await call("POST", "/api/v1/tasks", { title: "only" }, token)).status, 400);
  assert.equal((await call("POST", "/api/v1/tasks", { title: "x", description: "hello friend" }, token)).status, 400);
  const task = await call("POST", "/api/v1/tasks", { title: "VOXORA messaging app", description: "Prepare features, technology stack, architecture and development roadmap" }, token);
  assert.equal(task.status, 201);
  const taskId = task.data.id;
  const reg2 = await call("POST", "/api/v1/auth/register", { name: "Other", email: `other-${Date.now()}@test.com`, password: "secret1" });
  assert.equal((await call("POST", `/api/v1/tasks/${taskId}/run`, {}, reg2.data.accessToken)).status, 400); // not owner
  assert.equal((await call("GET", "/api/v1/tasks", undefined, reg2.data.accessToken)).data.length, 0);

  // discovery
  const disc = await call("GET", `/api/v1/discovery/search?taskId=${taskId}`, undefined, token);
  assert.equal(disc.status, 200);
  assert.equal(disc.data.length, 3);
  assert.ok(disc.data.every((m: any) => m.reason && m.agent));
  assert.equal((await call("GET", "/api/v1/discovery/search?capabilities=research,security,testing", undefined, token)).status, 200);
  assert.equal((await call("GET", "/api/v1/discovery/search", undefined, reg2.data.accessToken)).status, 200);

  // pause/resume/run
  assert.equal((await call("POST", `/api/v1/tasks/${taskId}/pause`, {}, token)).data.status, "PAUSED");
  assert.equal((await call("POST", `/api/v1/tasks/${taskId}/run`, {}, token)).status, 400);
  assert.equal((await call("POST", `/api/v1/tasks/${taskId}/resume`, {}, token)).data.status, "READY");
  const ran = await call("POST", `/api/v1/tasks/${taskId}/run`, {}, token);
  assert.equal(ran.status, 200);
  assert.ok(["COMPLETED", "FAILED"].includes(ran.data.status));
  if (ran.data.status === "FAILED") {
    const approved = await call("POST", `/api/v1/tasks/${taskId}/approve`, {}, token);
    assert.equal(approved.data.status, "COMPLETED");
  }
  assert.equal((await call("POST", `/api/v1/tasks/${taskId}/run`, {}, token)).status, 400); // rerun completed

  // assignments / orchestration / communication / verification
  const assignments = await call("GET", `/api/v1/tasks/${taskId}/assignments`, undefined, token);
  assert.equal(assignments.data.length, 3);
  assert.equal((await call("GET", `/api/v1/orchestration/tasks/${taskId}`, undefined, token)).data.id, taskId);
  const msgs = await call("GET", `/api/v1/communications/tasks/${taskId}/messages`, undefined, token);
  assert.equal(msgs.data.length, 3);
  const ver = await call("GET", `/api/v1/verification/tasks/${taskId}`, undefined, token);
  assert.equal(ver.status, 200);
  assert.ok(Array.isArray(ver.data.checks));

  // reviews submit + visible + duplicate blocked
  const memberId = assignments.data.find((m: any) => !m.isOwner)?.agentId || assignments.data[0].agentId;
  const review = await call("POST", "/api/v1/reviews", { taskId, agentId: memberId, rating: 5, comment: "great work" }, token);
  assert.equal(review.status, 201, JSON.stringify(review.json));
  const reviews = await call("GET", "/api/v1/reviews", undefined, token);
  assert.ok(reviews.data.some((r: any) => r.id === review.data.id && r.comment === "great work"));
  assert.equal((await call("POST", "/api/v1/reviews", { taskId, agentId: memberId, rating: 5, comment: "again" }, token)).status, 400);

  // reputation / dashboard / monitoring / runtime / audit
  const board = await call("GET", "/api/v1/reputation/leaderboard", undefined, token);
  assert.ok(board.data.length >= 3);
  assert.ok(board.data[0].trust >= board.data[board.data.length - 1].trust);
  const overview = await call("GET", "/api/v1/dashboard/overview", undefined, token);
  assert.ok(overview.data.completedTasks >= 1);
  assert.ok((await call("GET", "/api/v1/dashboard/tasks", undefined, token)).data.some((t: any) => t.id === taskId));
  assert.ok((await call("GET", "/api/v1/dashboard/agents", undefined, token)).data.length >= 3);
  assert.equal((await call("GET", "/api/v1/monitoring/executions", undefined, token)).status, 200);
  assert.equal((await call("GET", "/api/v1/runtime/executions", undefined, token)).status, 200);
  assert.equal((await call("GET", "/api/v1/runtime/overview", undefined, token)).status, 200);
  assert.equal((await call("GET", `/api/v1/runtime/agents/${memberId}/history`, undefined, token)).status, 200);
  assert.ok((await call("GET", "/api/v1/audit-logs", undefined, token)).data.length > 0);

  // security attacks
  for (const type of ["impersonation", "fake-reviews", "bad-work"]) {
    const atk = await call("POST", `/api/v1/security/attacks/${type}`, {}, token);
    assert.equal(atk.status, 200, type);
    assert.equal(atk.data.succeeded, false, type);
  }
  assert.equal((await call("POST", "/api/v1/security/attacks/nonsense", {}, token)).status, 400);
  assert.ok((await call("GET", "/api/v1/security/events", undefined, token)).data.length >= 3);

  // notifications
  const notifs = await call("GET", "/api/v1/notifications", undefined, token);
  assert.equal(notifs.status, 200);
  const items = notifs.data.items || notifs.data.notifications || notifs.data;
  assert.ok(Array.isArray(items) && items.length > 0, JSON.stringify(notifs.data).slice(0, 200));
  if (items[0]?.id) assert.equal((await call("PATCH", `/api/v1/notifications/${items[0].id}/read`, {}, token)).status, 200);
  assert.equal((await call("POST", "/api/v1/notifications/read-all", {}, token)).status, 200);

  // demo task + stop + delete agent
  const demo = await call("POST", "/api/v1/tasks/demo", {}, token);
  assert.equal(demo.status, 201);
  assert.ok(["COMPLETED", "FAILED"].includes(demo.data.status));
  const t2 = await call("POST", "/api/v1/tasks", { title: "VOXORA stop", description: "features architecture roadmap" }, token);
  assert.equal((await call("POST", `/api/v1/tasks/${t2.data.id}/stop`, {}, token)).data.status, "CANCELLED");
  assert.equal((await call("DELETE", `/api/v1/agents/${created.data.id}`, undefined, token)).status, 200);

  // password change
  assert.equal((await call("POST", "/api/v1/users/me/password", { currentPassword: "wrong", newPassword: "secret2" }, token)).status, 400);
  assert.equal((await call("POST", "/api/v1/users/me/password", { currentPassword: "secret1", newPassword: "secret2" }, token)).status, 200);
  assert.equal((await call("POST", "/api/v1/auth/login", { email: reg.data.user.email, password: "secret2" })).status, 200);
});
