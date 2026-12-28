import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("public-agent",()=>{const e=new Engine();const agent=e.createAgent("owner",{name:"Public",capabilities:[],permissions:[]});assert.equal((agent as any).privateKey,undefined)});
