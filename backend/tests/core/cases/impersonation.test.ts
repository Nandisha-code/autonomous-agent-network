import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("impersonation",()=>{const e=new Engine();e.createAgent("owner",{name:"Trusted",capabilities:[],permissions:["collaborate"]});assert.equal(e.attack("impersonation").succeeded,false)});
