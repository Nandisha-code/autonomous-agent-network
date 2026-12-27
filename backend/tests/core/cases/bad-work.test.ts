import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("bad-work",()=>{const e=new Engine();assert.equal(e.attack("bad-work").succeeded,false)});
