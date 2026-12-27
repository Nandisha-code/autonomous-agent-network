import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("seed",()=>{const e=new Engine();assert.equal(e.agents.length,3)});
