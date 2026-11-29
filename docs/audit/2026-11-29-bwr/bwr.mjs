// The live BWR, played with real input. Setup (labelled): bootPlay for day 1 and openBench for the bench screen the
// trainer desk opens. Everything after that is clicks, held mouse buttons and the board's own readouts:
//   a startup from hot standby (pull the startup groups, watch the SRM counts climb, range the IRMs, reach
//   critical in group 3 and ride the period to the point of adding heat); the IRM rod block met head-on and
//   cleared by ranging up; a power ascension from 1 % (roll and sync the turbine, mode switch to Run); at rated,
//   power moved with recirculation flow along the rod line and with the pressure setpoint; a turbine trip; a
//   recirculation pump trip into natural circulation.
// State is read from the board's screen-reader line (its data attributes), never from hooks; one hook read
// checks the shift's run state is untouched.
//   node docs/audit/2026-11-29-bwr/bwr.mjs 1280x900   (and 390x844)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x900").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => { const l = `${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`; log.push(l); console.error(l); };
const note = (s) => { log.push(`     ${tag} ${s}`); console.error(`     ${s}`); };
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
    return { t: +d.t, n: +d.n, sur: +d.sur, dome: +d.dome, level: +d.level, flow: +d.flow, void: +d.void, irm: +d.irm, range: +d.range, mode: d.mode, demand: +d.demand, steam: +d.steam, turbine: +d.turbine, mwe: +d.mwe, online: d.online, pumps: d.pumps, xenon: +d.xenon, rho: +d.rho, scram: d.scram, text: el.textContent };
  });
}
const on = async (lamp) => (await id(`lp-ann-${lamp}`).getAttribute("data-on")) === "yes";
async function press(testId) { await id(testId).scrollIntoViewIfNeeded(); const box = await id(testId).boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); }
const release = () => p.mouse.up();
async function hold(testId, ms) { await press(testId); await z(ms); await release(); }
const speed = (v) => click(`lp-speed-${v}`);
/** Range the IRMs the way an operator does: up when the needle passes 75/125, down under 15/125. */
async function rangeIrms() { const s = await st(); if (s.mode !== "startup") return; if (s.irm > 75 && s.range < 10) await click("lp-irm-up"); else if (s.irm < 15 && s.range > 1) await click("lp-irm-down"); }

await T("bootPlay"); await z(1000); // labelled: straight into day 1
await T("openBench"); await z(700); // labelled: the bench screen the trainer desk opens

// A. the board, switched to the boiling water reactor
await click("open-live-plant");
const run0 = await T("getRun");
await z(400);
await click("lp-type-bwr"); await z(500);
ok("Live plant opens and switches to the BWR board", (await id("live-plant").getAttribute("data-type")) === "bwr" && (await id("lp-map").isVisible()));
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
ok("no sideways scroll", sw <= w, `${sw}px`);
await shot("open", "live-plant");

// B. startup from hot standby
await click("lp-scenario-shutdown"); await z(300);
let s = await st();
const srmText = async () => (await id("lp-srm").innerText()).match(/([\d.]+(?:×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)?) cps/)?.[1] ?? "?";
const srm0 = Number(await srmText());
ok("hot standby: every rod in, SRMs in the low hundreds, 920 psig, level +37", s.demand === 0 && srm0 > 50 && srm0 < 200 && Math.abs(s.dome - 920) < 3 && Math.abs(s.level - 37) < 1, `${srm0} cps`);
// the first two groups come out in long pulls: far from critical, the counts settle after each one
await speed(60);
const approach = [`0:${srm0}`];
for (let k = 0; k < 2; k++) { await hold("lp-rods-out", 600); await z(1200); s = await st(); approach.push(`${s.demand.toFixed(0)}:${await srmText()}`); }
// then a notch at a time, a minute after each to let the counts settle: subcritical, the period dies away;
// critical, it holds
let crit = false;
for (let k = 0; k < 30 && !crit; k++) {
  await speed(10); await hold("lp-rods-out", 200);
  await speed(60);
  await z(500); await rangeIrms(); const a = (await st()).sur;
  await z(500); await rangeIrms(); s = await st();
  approach.push(`${s.demand.toFixed(0)}:${await srmText()}`);
  if (s.scram) break;
  crit = s.sur > 0.05 && s.sur >= 0.75 * a;
}
note(`approach (notches withdrawn : SRM cps): ${approach.join(" ")}`);
ok("critical on group 3 with the counts climbing notch by notch, and the period holding with the rods still", !s.scram && crit && /group 3/.test(s.text), `${s.demand.toFixed(0)} notches; ` + s.text.split("; ").slice(2, 4).concat(s.text.split("; ").filter((x) => /^rods/.test(x))).join("; "));
await shot("critical", "lp-chart");
// if the period is long, one more notch for a startup rate near half a decade a minute; then ride it up,
// ranging the IRMs as the needle climbs
if (s.sur < 0.2) { await speed(10); await hold("lp-rods-out", 200); }
await speed(60);
let ranged = 0, peak = 0;
for (let k = 0; k < 400; k++) {
  const before = (await st()).range;
  await rangeIrms();
  if ((await st()).range !== before) ranged++;
  s = await st();
  peak = Math.max(peak, s.sur);
  if (s.scram || (s.n > 5e-4 && s.void > 0.2 && s.sur < peak / 3)) break;
  await z(50);
}
s = await st();
ok("IRMs ranged up by hand through the climb, no IRM scram", !s.scram && ranged >= 3 && s.range >= 5, `ranged ${ranged} times, now range ${s.range}, IRM ${s.irm.toFixed(0)}/125`);
ok("point of adding heat: boiling starts, the voids push back and the period turns over with no rod motion", !s.scram && s.n > 5e-4 && s.void > 0.2 && s.sur < peak / 3, `power ${(s.n * 100).toFixed(2)} %, voids ${s.void} %, period ${s.sur.toFixed(2)} DPM (peak ${peak.toFixed(2)})`);
await shot("poah", "lp-chart");

// B2. the IRM rod block met head-on: from 1 %, hold OUT without ranging
await click("lp-scenario-heating"); await z(300);
await speed(10);
await press("lp-rods-out");
let seen = "";
for (let k = 0; k < 200 && !seen; k++) { const t = await id("lp-rodblock").innerText(); if (/IRM upscale/.test(t)) seen = t; else await z(100); }
const d1 = (await st()).demand; await z(1000); const d2 = (await st()).demand;
await release();
ok("the IRM upscale rod block comes in at 108/125 and drops the withdraw signal while OUT is still held", !!seen && Math.abs(d2 - d1) < 0.01 && (await id("lp-rods-out").getAttribute("aria-pressed")) === "false", `${seen}; demand ${d1.toFixed(2)} → ${d2.toFixed(2)} over the next 10 s`);
await shot("irm-block", "lp-annunciators");
await click("lp-irm-up"); await z(300);
ok("ranging up clears it", !(await on("irmup")) && !(await on("rodblock")) && !(await st()).scram);

// C. power ascension from 1 %: roll the turbine, mode switch to Run
await click("lp-scenario-heating"); await z(300);
await speed(10);
for (let k = 0; k < 200; k++) {
  s = await st();
  if (s.scram || s.n > 0.08) break;
  await rangeIrms();
  if (s.sur < 0.4) await hold("lp-rods-out", 300);
  await z(400);
}
s = await st();
ok("rods pulled toward 8 % with the IRMs kept on scale", !s.scram && s.n > 0.05, `power ${(s.n * 100).toFixed(1)} %, IRM range ${s.range}`);
await click("lp-sync"); await z(800);
s = await st();
ok("turbine rolled and synced; the generator picks up the steam", s.online === "yes" && s.mwe > 10, `${s.mwe} MWe`);
await click("lp-mode-run"); await z(400);
s = await st();
ok("mode switch to Run with the APRMs on scale; IRMs bypassed", s.mode === "run" && !s.scram && (await id("lp-irm").innerText()).includes("bypassed"));
await shot("run", "lp-annunciators");

// D. at rated: power follows flow along the rod line; pressure raises power; a turbine trip
await click("lp-scenario-full"); await z(400);
await speed(10);
for (let i = 0; i < 4; i++) { await click("lp-flow-down5"); await z(60); }
await z(9000);
s = await st();
ok("recirculation flow down to 80 %: power slides down the rod line", !s.scram && Math.abs(s.flow - 80) < 1 && s.n > 0.83 && s.n < 0.93, `${(s.n * 100).toFixed(1)} % power at ${s.flow.toFixed(0)} % flow`);
await shot("rodline", "lp-map");
for (let i = 0; i < 4; i++) { await click("lp-flow-up5"); await z(60); }
await z(9000);
const s0 = await st();
for (let i = 0; i < 3; i++) { await click("lp-press-up"); await z(60); }
await z(6000);
s = await st();
ok("pressure setpoint up 15 psi: the dome follows and power rises (the voids collapse, then boiling harder brings them back)", !s.scram && s.dome > s0.dome + 10 && s.n > s0.n + 0.005, `${(s0.n * 100).toFixed(1)} → ${(s.n * 100).toFixed(1)} %, dome ${s0.dome} → ${s.dome} psig, voids ${s0.void} → ${s.void} %`);
await click("lp-scenario-full"); await z(400);
await speed(1); await z(1500);
await click("lp-trip-turbine");
let pmax = 0;
for (let k = 0; k < 30; k++) { const x = await st(); pmax = Math.max(pmax, x.dome); await z(200); }
s = await st();
ok("turbine trip: stop-valve scram, the pressure spike, the bypass and SRVs", s.scram === "turbine stop valve closure" && pmax > 1043, `peak ${pmax.toFixed(0)} psig; ${await id("lp-msg").innerText()}`);
await shot("turbine-trip", "lp-chart");
await speed(10); await z(6000);
s = await st();
ok("level shrinks after the scram, and the feedwater brings it back", s.level > -38, `level ${s.level.toFixed(0)} in`);

// E. recirculation pumps trip at rated: natural circulation
await click("lp-scenario-full"); await z(400);
await speed(10);
await click("lp-pumps"); await z(3000);
s = await st();
const early = `${(s.n * 100).toFixed(0)} % at ${s.flow.toFixed(0)} % flow`;
ok("recirculation pumps trip: the pumps coast down to natural circulation near 30 % flow, no scram", !s.scram && s.flow > 24 && s.flow < 34 && s.n > 0.3 && s.n < 0.45 && (await on("rpt")), `${early} after ${s.t.toFixed(0)} s`);
await speed(60); await z(6000);
s = await st();
ok("then, as the feedwater heaters lose their extraction steam, colder feedwater pushes power up into the stability corner", !s.scram && s.n > 0.42 && s.n < 0.5 && (await on("stab")), `${early} → ${(s.n * 100).toFixed(0)} % at ${s.flow.toFixed(0)} % flow, stability lamp ${(await on("stab")) ? "on" : "off"}`);
await shot("natural-circulation", "lp-map");

// F. the shift's run is untouched; back to the bench
const run1 = await T("getRun");
await click("lp-back"); await z(400);
ok("back to the bench, and the board never moved the shift's run", (await id("open-live-plant").count()) > 0 && JSON.stringify(run0) === JSON.stringify(run1));
ok("no console errors", errs.length === 0, errs.join(" | "));
console.log(log.join("\n"));
await b.close();
