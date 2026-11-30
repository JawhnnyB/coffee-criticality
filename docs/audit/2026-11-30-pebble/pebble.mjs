// The live pebble bed (HTR-10), played with real input. Setup (labelled): bootPlay for day 1 and openBench for the
// bench screen the trainer desk opens. Everything after that is clicks, held mouse buttons and the board's own readouts:
//   at hot zero power, a startup by short taps on the rod bank and the period inhibit met head-on; at 3 MW, the 2003
//   demonstration (test switch on, blower tripped, the clock at 600×: shut down by feedback, critical again about an
//   hour later); at 3 MW again, a rod pulled 3 cm with the trips bypassed; at full power, the blower turned down to
//   half and back (power follows the flow), the blower tripped with the protection in, the feedwater lost, and a
//   manual scram and reset.
// State is read from the board's screen-reader line (its data attributes), never from hooks; one hook read checks
// the shift's run state is untouched.
//   node docs/audit/2026-11-30-pebble/pebble.mjs 1280x900   (and 390x844)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x900").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => { const l = `${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`; log.push(l); console.error(l); };
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
const z = (ms) => p.waitForTimeout(ms);
const id = (x) => p.locator(`[data-testid='${x}']`);
const click = async (x) => { await id(x).scrollIntoViewIfNeeded(); await id(x).click(); };
const shot = async (name, testId) => { if (testId) await id(testId).scrollIntoViewIfNeeded(); await z(150); await p.screenshot({ path: `${name}-${tag}.png` }); };
async function st() {
  return id("lp-status").evaluate((el) => {
    const d = el.dataset;
    return { t: +d.t, n: +d.n, mw: +d.mw, decay: +d.decay, sur: +d.sur, out: +d.out, inl: +d.in, maxfuel: +d.maxfuel, mod: +d.mod, refl: +d.refl, flow: +d.flow, blowerset: +d.blowerset, blower: d.blower, feed: d.feed, bypass: d.bypass, rods: +d.rods, rccs: +d.rccs, xenon: +d.xenon, rho: +d.rho, scram: d.scram, text: el.textContent };
  });
}
const on = async (lamp) => (await id(`lp-ann-${lamp}`).getAttribute("data-on")) === "yes";
async function press(testId) { await id(testId).scrollIntoViewIfNeeded(); const box = await id(testId).boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); }
const release = () => p.mouse.up();
async function hold(testId, ms) { await press(testId); await z(ms); await release(); }
const speed = (v) => click(`lp-speed-${v}`);
/** Wait (real ms, polling) until a condition on the status holds. */
async function until(pred, ms, every = 120) { const end = Date.now() + ms; let s = await st(); while (!pred(s) && Date.now() < end) { await z(every); s = await st(); } return s; }

await T("bootPlay"); await z(1000); // labelled: straight into day 1
await T("openBench"); await z(700); // labelled: the bench screen the trainer desk opens

// A. the board, switched to the pebble bed
await click("open-live-plant");
const run0 = await T("getRun");
await z(400);
await click("lp-type-pebble"); await z(500);
ok("Live plant opens and switches to the pebble bed board", (await id("live-plant").getAttribute("data-type")) === "pebble" && (await id("lp-map").isVisible()) && /HTR-10/.test(await id("live-plant").innerText()));
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
ok("no sideways scroll", sw <= w, `${sw}px`);
await shot("open", "live-plant");

// B. hot zero power: a startup by taps, then the inhibit
let s = await st();
ok("hot zero power: 1 kW, helium at 250 °C and 30 % flow, the bank about half in, no xenon", Math.abs(s.mw * 1e3 - 1) < 0.01 && Math.abs(s.inl - 250) < 0.5 && Math.abs(s.flow - 30) < 0.1 && s.rods > 100 && s.rods < 125 && s.xenon === 0, `${(s.mw * 1e3).toFixed(2)} kW, rods ${s.rods.toFixed(1)} cm in`);
const r0 = s.rods;
let taps = 0;
for (let k = 0; k < 10; k++) {
  await speed(1);
  await hold("lp-rods-out", 300); taps++;
  await speed(10); // let the prompt jump pass and the period settle
  const tk = (await st()).t;
  s = await until((x) => x.t > tk + 40, 6000);
  if (s.sur > 0.2) break;
}
ok("short taps on Rods OUT put the core on a steady positive period of a minute or two", s.sur > 0.2 && s.sur < 0.87 && s.rods < r0, `${taps} taps, bank ${r0.toFixed(1)} → ${s.rods.toFixed(2)} cm, period ${(26.06 / s.sur).toFixed(0)} s`);
const tb = s.t;
const mb = s.mw;
s = await until((x) => x.t > tb + 240, 30000);
ok("power climbs on that period", s.mw > 3 * mb && !s.scram, `${(mb * 1e3).toFixed(2)} → ${(s.mw * 1e3).toFixed(1)} kW in 4 minutes`);
await speed(1);
// pull hard: the inhibit stops the bank and drops the withdraw signal while OUT is still held
await press("lp-rods-out");
let seen = null;
let rA = null;
for (let k = 0; k < 40 && !seen; k++) { await z(100); if (await on("inhibit")) { seen = await id("lp-rodblock").innerText(); rA = (await st()).rods; } }
await z(1200);
const rB = (await st()).rods;
const pressed = await id("lp-rods-out").getAttribute("aria-pressed");
await release();
ok("withdrawal stops at a 30 s period and the withdraw signal drops while OUT is still held", !!seen && rA !== null && Math.abs(rB - rA) < 1e-6 && pressed === "false", `${(seen ?? "").slice(0, 60)}; rods ${rA?.toFixed(2)} → ${rB.toFixed(2)} with OUT held`);
await shot("inhibit", "lp-annunciators");
const rI = (await st()).rods;
await hold("lp-rods-in", 1500);
s = await until((x) => x.sur < 0, 3000);
ok("Rods IN turns the period negative", s.sur < 0 && s.rods > rI + 1, `bank ${rI.toFixed(2)} → ${s.rods.toFixed(2)} cm, period ${(26.06 / s.sur).toFixed(0)} s`);

// C. the 2003 demonstration: 3 MW, test switch on, blower tripped
await click("lp-scenario-test"); await z(300);
s = await st();
ok("3 MW test: a third of the flow, outlet about 640 °C, xenon at its 3 MW level", Math.abs(s.mw - 3) < 0.01 && Math.abs(s.flow - 33.3) < 0.2 && s.out > 620 && s.out < 660 && s.xenon < -900, `${s.mw.toFixed(2)} MW, outlet ${s.out.toFixed(0)} °C, xenon ${s.xenon.toFixed(0)} pcm`);
await click("lp-bypass"); await z(150);
ok("test switch on: the bypass lamp lights", (await on("bypass")) && (await st()).bypass === "on");
await click("lp-blower-trip"); await z(200);
s = await st();
ok("blower tripped with the switch on: no scram, the message says so", !s.scram && s.blower === "tripped" && /no scram/.test(await id("lp-msg").innerText()));
await speed(60);
const tl = s.t;
s = await until((x) => x.t > tl + 300, 12000, 40);
const at5 = s;
ok("five minutes on: fission has stopped by itself, power is mostly decay heat", s.mw < 0.3 && !s.scram && s.rho < 0 && (await on("passive")), `${(s.mw * 1e3).toFixed(0)} kW (decay ${(s.decay * 1e3).toFixed(0)}), core ${s.rho.toFixed(0)} pcm`);
await speed(600);
let back = null;
let fisBack = null;
let peak = { mw: 0, t: 0 };
let maxFuel = 0;
for (let k = 0; k < 400; k++) {
  s = await st();
  maxFuel = Math.max(maxFuel, s.maxfuel);
  if (!back && s.t > tl + 600 && s.rho > 0) back = s.t - tl;
  if (!fisBack && s.t > tl + 600 && s.n * 10 > 0.03) fisBack = s.t - tl; // fission back above 1 % of the start
  if (s.t - tl > 1800 && s.t - tl < 6500 && s.mw > peak.mw) peak = { mw: s.mw, t: s.t - tl };
  if (s.t - tl > 4 * 3600) break;
  await z(60);
}
await speed(0);
ok("subcritical for most of an hour, then critical again as the reflector warms and the bed cools", back !== null && back > 2000 && back < 4800 && fisBack !== null && fisBack > 3000 && fisBack < 5000, `reactivity back above zero at ${back?.toFixed(0)} s; fission power back above 1 % of the start at ${fisBack?.toFixed(0)} s (measured recriticality 4075 s)`);
ok("a return peak of a fraction of the start, inside the second hour", peak.mw > 0.3 && peak.mw < 1.5 && peak.t > 2500 && peak.t < 6000, `${peak.mw.toFixed(2)} MW at ${peak.t.toFixed(0)} s (measured about 25 % of the start at 4325 s)`);
ok("four hours on: a couple of hundred kW, carried off by the cavity panels; nothing scrammed; the fuel never near its limit", s.mw > 0.05 && s.mw < 0.3 && s.rccs > 100 && !s.scram && maxFuel < 1230, `${(s.mw * 1e3).toFixed(0)} kW, panels ${s.rccs.toFixed(0)} kW, hottest fuel ${maxFuel.toFixed(0)} °C, t ${(s.t / 3600).toFixed(1)} h`);
await shot("lofc", "lp-chart");
await shot("lofc-map", "lp-map");
void at5;

// D. a rod pulled 3 cm at 3 MW with the trips bypassed, the blower tripped when power passes 120 %
await click("lp-scenario-test"); await z(300);
await speed(1);
await click("lp-bypass"); await z(100);
const rp = (await st()).rods;
const tp0 = (await st()).t;
await hold("lp-rods-out", 3000); // 3 cm, no inhibit with the switch on
await click("lp-blower-trip");
let pk = 0;
s = await st();
const tripAt = s.t - tp0;
const pulled = rp - s.rods;
for (let k = 0; k < 400; k++) {
  s = await st();
  pk = Math.max(pk, s.mw);
  if (s.t - tp0 > 40) break;
  await z(50);
}
ok("rod pulled 3 cm with the trips bypassed: no inhibit, power runs up, the blower tripped as the rod stops", pulled > 2.5 && pk > 5 && s.blower === "tripped" && !s.scram, `bank ${rp.toFixed(1)} → ${s.rods.toFixed(1)} cm, blower tripped at ${tripAt.toFixed(1)} s, peak ${pk.toFixed(2)} MW`);
await speed(60);
const tq = s.t;
s = await until((x) => x.t > tq + 400, 10000);
ok("with the rod still out, feedback has turned the power round", s.mw < 0.45 && !s.scram, `${(s.mw * 1e3).toFixed(0)} kW at ${(s.t - tp0).toFixed(0)} s`);
await shot("rod-pull", "lp-chart");

// E. full power: power follows the helium
await click("lp-scenario-full"); await z(300);
s = await st();
ok("full power: 10 MW, 250 °C in, about 690 °C out, about 200 kW to the panels", Math.abs(s.mw - 10) < 0.01 && Math.abs(s.inl - 250) < 0.5 && s.out > 680 && s.out < 705 && s.rccs > 150 && s.rccs < 250, `outlet ${s.out.toFixed(1)} °C, hottest fuel ${s.maxfuel.toFixed(0)} °C, panels ${s.rccs.toFixed(0)} kW, bank ${s.rods.toFixed(1)} cm in`);
const rodsFull = s.rods;
await speed(10);
await hold("lp-blower-down", 2500);
s = await st();
ok("Blower − held: the speed set comes down", s.blowerset < 60 && s.blowerset > 40, `set ${s.blowerset.toFixed(0)} %`);
await speed(60);
const tf = s.t;
s = await until((x) => x.t > tf + 1800, 30000);
ok("with no rod moved, power settles near half and the outlet stays near 700 °C", s.mw > 4 && s.mw < 6.5 && Math.abs(s.out - 692) < 20 && Math.abs(s.rods - rodsFull) < 1e-6 && !s.scram, `${s.mw.toFixed(2)} MW at ${s.flow.toFixed(0)} % flow, outlet ${s.out.toFixed(0)} °C`);
await shot("follow-flow", "lp-chart");
await speed(10);
await hold("lp-blower-up", 2500);
await speed(60);
const tu = (await st()).t;
s = await until((x) => x.t > tu + 1800, 30000);
ok("Blower + back to full: power comes back up with it", s.mw > 9 && s.mw < 11 && !s.scram, `${s.mw.toFixed(2)} MW at ${s.flow.toFixed(0)} % flow`);

// F. full power, protection in: the blower trips
await click("lp-scenario-full"); await z(300);
await speed(1);
await click("lp-blower-trip");
s = await until((x) => !!x.scram, 3000);
ok("blower tripped at power with the protection in: an immediate scram", s.scram === "blower tripped at power" && (await on("scram")) && /Reactor scram/.test(await id("lp-msg").innerText()), s.scram);
await z(9000); // at 1×: the bank takes 8 s to fall
s = await st();
ok("the bank is all the way in", s.rods >= 219.99 && s.rho < -5000, `rods ${s.rods.toFixed(1)}, core ${s.rho.toFixed(0)} pcm`);
await shot("blower-scram", "lp-annunciators");
await click("lp-reset"); await z(200);
s = await st();
ok("reset: the scram clears and the rods stay in", !s.scram && s.rods >= 219.99 && /stay in/.test(await id("lp-msg").innerText()));

// G. full power: the feedwater lost
await click("lp-scenario-full"); await z(300);
await click("lp-feed"); await z(100);
ok("feedwater off: the lamp lights", (await on("feed")) && (await st()).feed === "off");
await speed(10);
const tw = (await st()).t;
s = await until((x) => !!x.scram, 15000);
ok("the helium comes back hot and the core inlet trip scrams the reactor", s.scram === "core inlet above 350 °C" && s.t - tw < 120, `${s.scram} at ${(s.t - tw).toFixed(0)} s`);
await shot("feed-lost", "lp-chart");

// H. manual scram
await click("lp-scenario-full"); await z(300);
await click("lp-scram"); await z(200);
ok("manual scram", (await st()).scram === "manual");

// I. back to the bench, nothing else touched
await click("lp-back"); await z(300);
const run1 = await T("getRun");
ok("back to the bench; the shift's run state is untouched", JSON.stringify(run0) === JSON.stringify(run1));
ok("no console errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(log.join("\n"));
