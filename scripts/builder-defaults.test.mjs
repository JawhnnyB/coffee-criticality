#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { withTypeDefaults, DEFAULT_PLANT } from "../src/game/plant.ts";
import { computeKeff } from "../src/game/nuclearLab.ts";
import { verdictWords } from "../src/game/nuclearLab.ts";

const types = ["pwr", "bwr", "pebble", "msr"];

test("all four types hold after withTypeDefaults", () => {
  for (const t of types) {
    const p = withTypeDefaults(DEFAULT_PLANT, t);
    const k = computeKeff(p);
    const v = verdictWords(k.kCore, k.kInf);
    assert.ok(v.startsWith("Holds"), `${t}: ${v}`);
  }
});

test("pebble then PWR resets enrich and burnup", () => {
  const pebble = withTypeDefaults(DEFAULT_PLANT, "pebble");
  const pwr = withTypeDefaults(pebble, "pwr");
  assert.equal(pwr.enrich, 4.5);
  assert.equal(pwr.burnupMWd_kg, 0);
});

test("sign rule is false outside 0.95-1.05 and true inside", () => {
  const signOk = (k) => !(k > 1.05 || k < 0.95);
  assert.equal(signOk(0.94), false);
  assert.equal(signOk(1.06), false);
  assert.equal(signOk(0.97), true);
  assert.equal(signOk(1.0), true);
});
