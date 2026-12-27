import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("public-agent",()=>{const e=new Engine();assert.equal(e.publicAgent(e.agents[0]).privateKey,undefined)});
