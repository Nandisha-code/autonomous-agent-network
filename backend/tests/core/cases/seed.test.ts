import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("new engine starts empty",()=>{const e=new Engine();assert.equal(e.agents.length,0);assert.equal(e.tasks.length,0)});
