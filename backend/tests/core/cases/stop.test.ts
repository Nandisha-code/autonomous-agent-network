import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("stop",()=>{const e=new Engine();const t=e.createTask("demo-owner","VOXORA","features architecture roadmap");e.control(t.id,"stop");assert.equal(t.status,"CANCELLED")});
