import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("discovery",()=>{const e=new Engine();assert.equal(e.discover(e.createTask("demo-owner","VOXORA","features architecture roadmap")).length,3)});
