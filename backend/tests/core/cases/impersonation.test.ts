import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("impersonation",()=>{const e=new Engine();assert.equal(e.attack("impersonation").succeeded,false)});
