#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { canSkipAhead } from "../src/game/skipAhead.ts";
import { UI } from "../src/game/uiStrings.ts";

// Minimal state shape for the pure function
const base = () => ({
  period: "morning",
  flags: {},
  objective: "",
  day: 1,
  shuffleDone: false,
});

test("false at the start of day 1", () => {
  assert.equal(canSkipAhead(base()), false);
});

test("true with jobsDoneEarly in the morning", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  assert.equal(canSkipAhead(s), true);
});

test("false once it is afternoon", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  s.period = "afternoon";
  assert.equal(canSkipAhead(s), false);
});

test("false on a night rotation", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  s.flags["rot:nights"] = true;
  assert.equal(canSkipAhead(s), false);
});

test("true on Friday after Priya has seen the map", () => {
  const s = base();
  s.day = 5;
  s.shuffleDone = true;
  s.flags.priyaMap = true;
  assert.equal(canSkipAhead(s), true);
});

test("false on Friday before the map", () => {
  const s = base();
  s.day = 5;
  s.shuffleDone = true;
  assert.equal(canSkipAhead(s), false);
});
