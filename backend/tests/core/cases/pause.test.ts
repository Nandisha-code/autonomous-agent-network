import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("pause",()=>{const e=new Engine();const t=e.createTask("demo-owner","VOXORA","features architecture roadmap");e.control(t.id,"pause");assert.equal(t.status,"PAUSED")});
