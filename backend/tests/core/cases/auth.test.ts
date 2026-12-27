import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("auth",()=>{const e=new Engine();assert.ok(e.register("A","a@test.local","password123").accessToken)});
