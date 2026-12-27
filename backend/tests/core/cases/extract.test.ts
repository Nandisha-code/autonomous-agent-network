import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("extract",()=>{const e=new Engine();assert.equal(e.extract("features architecture roadmap").length,3)});
