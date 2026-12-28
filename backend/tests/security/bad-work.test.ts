import test from "node:test";import assert from "node:assert/strict";import {Engine} from "../../src/core/engine";
test("bad work blocked, lazy agent penalized",()=>{const e=new Engine();const r=e.attack("bad-work");assert.equal(r.succeeded,false);assert.equal(r.reputationImpact,-15);const lazy=e.agents.find(a=>a.id===r.attackerId)!;assert.equal(lazy.trust,35)});
