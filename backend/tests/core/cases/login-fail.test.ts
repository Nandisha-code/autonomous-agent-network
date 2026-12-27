import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("login-fail",()=>{const e=new Engine();assert.throws(()=>e.login("demo@agenttrust.local","wrong"))});
