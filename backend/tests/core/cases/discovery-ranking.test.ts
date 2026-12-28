import test from "node:test";
import assert from "node:assert/strict";
import { rankAgents } from "../../../src/modules/discovery/matching.engine";

test("security tasks rank SecurityAnalyst and select distinct eligible agents", () => {
  const ranked = rankAgents([
    { id: "general", name: "Generalist", description: "", agentType: "general", capabilities: ["planning"], permissions: ["collaborate"], status: "ACTIVE", trust: 99, identity: { status: "VERIFIED" } },
    { id: "security", name: "SecurityAnalyst", description: "Threat modeling and security review", agentType: "security", capabilities: ["security", "threat modeling", "risk analysis"], permissions: ["collaborate"], status: "ACTIVE", trust: 80, identity: { status: "VERIFIED" } },
    { id: "auditor", name: "SecurityAuditor", description: "Security audit", agentType: "security", capabilities: ["security", "audit"], permissions: ["collaborate"], status: "ACTIVE", trust: 70, identity: { status: "VERIFIED" } },
    { id: "offline", name: "OfflineSecurity", description: "", agentType: "security", capabilities: ["security"], permissions: ["collaborate"], status: "INACTIVE", trust: 100, identity: { status: "VERIFIED" } },
  ], { capabilities: ["security", "threat modeling"] });

  const selected = ranked.slice(0, 3);
  assert.equal(selected[0].agent.name, "SecurityAnalyst");
  assert.equal(new Set(selected.map((entry) => entry.agent.id)).size, selected.length);
  assert.ok(!selected.some((entry) => entry.agent.name === "OfflineSecurity"));
});
