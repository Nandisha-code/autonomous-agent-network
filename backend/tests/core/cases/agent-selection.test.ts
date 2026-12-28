import test from "node:test";
import assert from "node:assert";
import { Engine } from "../../../src/core/engine";
import {
  extractCapabilities,
  rankCandidates,
  selectTeam,
} from "../../../src/modules/discovery/selection";

const addAgent = (e: Engine, name: string, capabilities: string[], trust = 50) =>
  e.createAgent("demo-owner", {
    name,
    capabilities,
    permissions: ["read-tasks", "collaborate", "write-results"],
    trust,
  });

test("extraction adds nothing by default", () => {
  // "technology evaluation" must not pull in architecture / technology stack,
  // and a vague task gets no invented capabilities.
  const caps = extractCapabilities(
    "Research best AI tools for students, competitor analysis, user needs, technology evaluation report",
  );
  assert.ok(!caps.includes("architecture"), caps.join(","));
  assert.ok(!caps.includes("technology stack"), caps.join(","));
  assert.ok(!caps.includes("development planning"), caps.join(","));
  assert.deepEqual(extractCapabilities("Do something nice for me"), []);
  assert.deepEqual(extractCapabilities("quality assurance plan"), ["quality assurance"]);
});

test("research task selects research agents, not TechArchitect", async () => {
  const e = new Engine();
  addAgent(e, "ResearchAnalyst", ["research", "technology evaluation", "analysis"]);
  addAgent(e, "MarketResearcher", ["market research", "competitor analysis", "user research"]);
  const task = e.createTask(
    "demo-owner",
    "Research Best AI Tools",
    "Research best AI tools for students, competitor analysis, user needs, technology evaluation report.",
  );
  const team = e.discover(task);
  assert.deepEqual(
    team.map((m) => m.name),
    ["ResearchAnalyst", "MarketResearcher", "ProductAnalyst"],
  );
  assert.ok(!team.some((m) => m.name === "TechArchitect"));
  assert.ok(team[0].match > team[2].match);
  assert.match(team[0].reason, /capability 70%/);
  const done = await e.run(task.id);
  assert.equal(done.status, "COMPLETED");
  assert.deepEqual(
    done.team.map((m: any) => m.name),
    ["ResearchAnalyst", "MarketResearcher", "ProductAnalyst"],
  );
});

test("security task selects SecurityAnalyst first", () => {
  const e = new Engine();
  addAgent(e, "SecurityAnalyst", ["security", "vulnerability analysis", "authentication"]);
  const task = e.createTask(
    "demo-owner",
    "Secure Banking Application",
    "Authentication, fraud detection, encryption, audit logs, security testing. Prepare features, architecture and roadmap.",
  );
  const team = e.discover(task);
  const security = team.find((m) => m.name === "SecurityAnalyst");
  assert.ok(security, team.map((m) => m.name).join(","));
  // Highest selection score, even though workflow order puts product first.
  assert.equal(Math.max(...team.map((m) => m.score)), security.score);
  assert.ok(security.matchedCapabilities.includes("security"));
  assert.ok(security.matchedCapabilities.includes("authentication"));
});

test("UI task selects UIDesigner and TestEngineer", () => {
  const e = new Engine();
  addAgent(e, "UIDesigner", ["ui design", "ux design", "wireframes"]);
  addAgent(e, "TestEngineer", ["testing", "automation", "quality assurance"]);
  addAgent(e, "MarketResearcher", ["market research", "competitor analysis", "user research"]);
  const task = e.createTask(
    "demo-owner",
    "Food Delivery App Design",
    "Design UI/UX for a food delivery app with wireframes, user research, testing and quality assurance.",
  );
  const team = e.discover(task);
  assert.deepEqual(
    team.map((m) => m.name),
    ["MarketResearcher", "UIDesigner", "TestEngineer"],
  );
  assert.ok(!team.some((m) => m.name === "TechArchitect"));
});

test("VOXORA task still selects ProductAnalyst, TechArchitect, DevPlanner in order", async () => {
  const e = new Engine();
  addAgent(e, "ResearchAnalyst", ["research", "technology evaluation", "analysis"]);
  const task = e.createTask(
    "demo-owner",
    "VOXORA messaging application",
    "I want to develop a VOXORA messaging application. Prepare its features, technology stack, architecture and development roadmap.",
  );
  assert.deepEqual(
    e.discover(task).map((m) => m.name),
    ["ProductAnalyst", "TechArchitect", "DevPlanner"],
  );
  const done = await e.run(task.id);
  assert.equal(done.status, "COMPLETED");
  assert.match(done.deliverable.summary, /Socket\.IO/);
});

test("zero capability match is ineligible however high the trust", () => {
  const ranked = rankCandidates(
    [
      { id: "1", name: "TrustedButIrrelevant", capabilities: ["architecture"], trust: 100, verified: true, available: true },
      { id: "2", name: "NewResearcher", capabilities: ["research"], trust: 50, verified: false, available: true },
    ],
    ["research"],
  );
  assert.deepEqual(ranked.map((r) => r.name), ["NewResearcher"]);
});

test("capability match outweighs trust in the 70/15/10/5 score", () => {
  const team = selectTeam(
    [
      { id: "1", name: "HighTrustPartial", capabilities: ["research"], trust: 100, verified: true, available: true },
      { id: "2", name: "LowTrustExact", capabilities: ["research", "analysis"], trust: 50, verified: false, available: true },
    ],
    ["research", "analysis"],
    1,
  );
  assert.equal(team[0].name, "LowTrustExact");
  assert.equal(team[0].match, 100);
});

test("team members cover different skills and are distinct", () => {
  const team = selectTeam(
    [
      { id: "1", name: "A", capabilities: ["research", "analysis"], trust: 90, verified: true, available: true },
      { id: "2", name: "B", capabilities: ["research", "analysis"], trust: 89, verified: true, available: true },
      { id: "3", name: "C", capabilities: ["ui design"], trust: 50, verified: false, available: true },
    ],
    ["research", "analysis", "ui design"],
    3,
  );
  assert.equal(new Set(team.map((m) => m.agentId)).size, 3);
  assert.ok(team.some((m) => m.name === "C"), "ui design coverage must be picked over a duplicate");
});
