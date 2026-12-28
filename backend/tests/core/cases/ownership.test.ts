import test from "node:test";
import assert from "node:assert/strict";
import { Engine } from "../../../src/core/engine";

test("tasks are visible only to their owner", () => {
  const engine = new Engine();
  const own = engine.createTask("owner-a", "Own task", "features");
  engine.createTask("owner-b", "Other task", "features");

  assert.deepEqual(engine.tasks.filter((task) => task.ownerId === "owner-a"), [own]);
  assert.equal(engine.ownedTask(own.id, "owner-a").id, own.id);
  assert.throws(() => engine.ownedTask(own.id, "owner-b"), /Forbidden/);
});

test("task mutations reject another user's task", async () => {
  const engine = new Engine();
  const task = engine.createTask("owner-a", "Own task", "features");

  await assert.rejects(() => engine.run(task.id, "owner-b"), /Forbidden/);
  assert.throws(() => engine.control(task.id, "stop", "owner-b"), /Forbidden/);
});

test("agents remain public but edits and deletes require ownership", () => {
  const engine = new Engine();
  const agent = engine.createAgent("owner-a", { name: "Public agent" });

  assert.equal(engine.publicAgent(engine.agents[0]).name, "Public agent");
  assert.throws(() => engine.updateAgent("owner-b", agent.id, { name: "Changed" }), /Forbidden/);
  assert.throws(() => engine.removeAgent("owner-b", agent.id), /Forbidden/);
  assert.equal(engine.updateAgent("owner-a", agent.id, { name: "Changed" }).name, "Changed");
});
