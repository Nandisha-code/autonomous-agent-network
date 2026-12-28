import test from "node:test";import assert from "node:assert";import {Engine} from "../../../src/core/engine";
test("extract only what the task asks for",()=>{const e=new Engine();assert.deepEqual(e.extract("features architecture roadmap"),["product planning","architecture","development planning"]);assert.deepEqual(e.extract("technology evaluation report"),["technology evaluation"])});
