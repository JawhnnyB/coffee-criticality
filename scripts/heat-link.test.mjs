/**
 * The reactor builder's heat page (the owner, 26 December 2026: "why does Delta T across the core not change K-eff on the
 * reactor builder but coolant flow does?", and "I only have PWR as the option to build the reactor").
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-heat-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
const read = (p) => readFileSync(join(root, "src/game", p), "utf8");
writeFileSync(join(dir, "in.ts"), `export * as H from ${g("heatLink.ts")};
export * as X from ${g("plant.ts")};
export * as B from ${g("plantModel/bwr.ts")};
export * as P from ${g("plantModel/model.ts")};
export * as D from ${g("flow/days.ts")};
`);
const out = join(dir, "heat.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" } });
const { H, X, B, P, D } = await import(out);
const KINDS = ["pwr", "bwr", "pebble", "msr"];
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m ?? ""} ${a} is not ${b}`);

test("fix the power, and flow and ΔT are one choice: flow times ΔT never changes", () => {
  for (const type of KINDS) for (const powerMW of [900, 1100, 1300]) {
    const q = (flow) => flow * H.dTAt({ type, powerMW, flow });
    for (const flow of [70, 85, 100, 120]) near(q(flow), q(100), 1e-9, type);
    near(H.dTAt({ type, powerMW, flow: 100 }) / H.dTAt({ type, powerMW: 1100, flow: 100 }), powerMW / 1100, 1e-9);
    // Move either slider and the other one lands where it should.
    for (const flow of [75, 90, 110]) near(H.flowAt(type, powerMW, H.dTAt({ type, powerMW, flow })), flow, 1, type);
  }
});

test("less flow means a warmer core and a lower k, in all four, and more flow the other way", () => {
  for (const type of KINDS) for (const powerMW of [900, 1100, 1300]) {
    const at = (flow) => H.heatEffect({ type, powerMW, flow });
    near(at(100).pcm, 0, 1e-6, type);
    assert.ok(at(80).pcm < -20 && at(70).pcm < at(80).pcm, `${type} ${at(80).pcm}`);
    assert.ok(at(120).pcm > 20, type);
    if (type === "bwr") assert.ok(at(80).steam > at(100).steam && at(100).steam > at(120).steam);
    else assert.ok(at(80).tAvg > at(100).tAvg);
  }
});

test("the size of it is the coefficient the live plants use", () => {
  const e = H.heatEffect({ type: "pwr", powerMW: 1100, flow: 80 });
  near(e.pcm, (P.COEFF.modPcmK + P.COEFF.dopplerPcmK) * (e.tAvg - e.avgFull), 1e-9);
  const b = H.heatEffect({ type: "bwr", powerMW: 1100, flow: 80 });
  near(b.pcm, B.BCOEF.voidPcmPct * (b.steam - b.steamFull), 1e-9);
  // A boiling core at full power and full flow is around 40 percent steam.
  assert.ok(b.steamFull > 30 && b.steamFull < 45, String(b.steamFull));
});

test("every reactor starts in the range Priya asks for, and every size of plant can be brought into it", () => {
  for (const type of KINDS) {
    const p = H.linked(X.withTypeDefaults(X.DEFAULT_PLANT, type));
    assert.ok(H.inBand(p), type);
    assert.equal(p.dT, Math.round(H.dTAt(p)));
    for (const powerMW of [900, 1100, 1300]) assert.ok(Array.from({ length: H.FLOW.hi - H.FLOW.lo + 1 }, (_, i) => H.FLOW.lo + i).some((flow) => H.inBand({ type, powerMW, flow })), `${type} ${powerMW}`);
  }
});

test("Friday opens all four, says which one is running, and a different one waits for the week to change", () => {
  const app = read("GameApp.tsx"), builder = read("ReactorBuilder.tsx");
  const friday = app.slice(app.indexOf('if (ui.kind === "design")'), app.indexOf('if (ui.kind === "design")') + 1800);
  assert.match(friday, /running=\{s\.plant\?\.type/);
  assert.doesNotMatch(friday, /lockType/);
  assert.match(friday, /next: plant/);
  assert.match(builder, /data-testid=\{`type-\$\{o\.id\}`\}/);
  for (const type of KINDS) for (const first of [true, false]) { const t = D.whichReactor(type, first); assert.ok(t.length <= 165, t); assert.match(t, /any of the four/); }
  const pwr = X.withTypeDefaults(X.DEFAULT_PLANT, "pwr"), bwr = X.withTypeDefaults(X.DEFAULT_PLANT, "bwr");
  assert.equal(X.changeOver(pwr), pwr);
  const over = X.changeOver({ ...pwr, next: bwr });
  assert.equal(over.type, "bwr");
  assert.equal(over.next, undefined);
  // It happens in both places a week can end: going on to nights, and starting a new week.
  assert.equal((app.match(/changeOver\((s|was)\.plant\)/g) ?? []).length, 2);
  for (const l of D.SIGNED_NEXT) assert.ok(l.text.length <= 125, l.text);
});

test("the core page still only shows finished runs, and says that the heat page doesn't move them", () => {
  const builder = read("ReactorBuilder.tsx");
  assert.match(builder, /doesn’t move these points/);
  assert.doesNotMatch(builder, /computeKeff/);
  assert.match(builder, /A teaching estimate/);
});
