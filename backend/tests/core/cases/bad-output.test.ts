import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("bad-output",()=>{const e=new Engine();assert.equal(e.verifyOutput(e.createTask("demo-owner","VOXORA","features architecture roadmap"),"done").approved,false)});
