// The live plant, played with real input. Setup (labelled): bootPlay for day 1 and openBench for the bench screen
// the trainer desk opens. Everything after that is clicks, held mouse buttons and the board's own readouts: a
// reactor startup from hot standby (pull rods, block the source range at P-6, ride the startup rate to the point
// of adding heat, load the turbine, block at P-10, rods to automatic), a manual trip and reset, a full-power load
// cut with xenon run forward, and rods yanked at full speed until the protection system steps in. State is read
// from the board's screen-reader line (its data attributes), never from hooks; one hook read checks the shift's
// run state is untouched.
//   node docs/audit/2026-11-28-plant/plant.mjs 1280x900   (and 390x844)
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
const shot = async (name, testId) => { if (testId) await id(testId).scrollIntoViewIfNeeded(); await z(150); await p.screenshot({ path: `${name}-${tag}.png` }); };

/** The board, read from its screen-reader line. */
async function st() {
  return id("lp-status").evaluate((el) => {
    const d = el.dataset;
    const banks = d.banks.split("/").map(Number);
    return { t: +d.t, n: +d.n, sur: +d.sur, tavg: +d.tavg, tref: +d.tref, psig: +d.psig, level: +d.level, load: +d.load, banks, demand: banks[0] + banks[1] + banks[2] + banks[3] - 0, boron: +d.boron, xenon: +d.xenon, rho: +d.rho, trip: d.trip, text: el.textContent };
  });
}
const on = async (ann) => (await id(`lp-ann-${ann}`).getAttribute("data-on")) === "yes";
/** Press and hold a lever with the mouse, as a player would. */
async function hold(testId, ms) {
  await id(testId).scrollIntoViewIfNeeded();
  const box = await id(testId).boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down(); await z(ms); await p.mouse.up();
}
async function waitFor(pred, maxMs, every = 100) {
  for (let t = 0; t < maxMs; t += every) { const s = await st(); if (await pred(s)) return s; await z(every); }
  return st();
}
const speed = (v) => id(`lp-speed-${v}`).click();

await T("bootPlay"); await z(1000); // labelled: straight into day 1
await T("openBench"); await z(700); // labelled: the bench screen the trainer desk opens

// A. open the board from the bench
await id("open-live-plant").first().click();
const run0 = await T("getRun"); // read once now, and again before leaving: the board must not move the shift's run
await z(600);
ok("Live plant opens from the bench", await id("live-plant").isVisible());
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
ok("no sideways scroll", sw <= w, `${sw}px`);
await shot("open", "live-plant");

// B. startup from hot standby
await id("lp-scenario-shutdown").click(); await z(300);
let s = await st();
const counts0 = Number((/source range (\d+) cps/.exec(s.text) ?? [])[1]);
ok("hot standby: banks on the bottom, source range in the low hundreds", s.banks.every((x) => x === 0) && counts0 > 80 && counts0 < 200, `${counts0} cps`);
ok("hot standby sits at 557 °F and 2235 psig", Math.abs(s.tavg * 1.8 + 32 - 557.5) < 1 && Math.abs(s.psig - 2235) < 2);

await speed(60);
// coarse pulls at 60×, reading the counts after each one the way a 1/M plot is taken, until they are 8× up
const cps = (x) => Number((/source range (\d+) cps/.exec(x.text) ?? [])[1]) || 0;
const climb = [];
for (let k = 0; k < 24; k++) {
  await hold("lp-rods-out", 700); await z(1500);
  s = await st();
  climb.push(`${Math.round(s.banks.reduce((a, v) => a + v, 0))}:${cps(s)}`);
  if (cps(s) > 8 * counts0 || s.sur > 0.05 || s.trip) break;
}
note(`1/M approach (bank steps summed : cps): ${climb.join(" ")}`);
await speed(10); await z(1500);
s = await st();
const counts1 = cps(s);
ok("counts rise as the banks come out (subcritical multiplication)", counts1 > 4 * counts0 && !s.trip, `${counts0} → ${counts1} cps at banks ${s.banks.map(Math.round).join("/")}`);

// short pulls at 10× until the startup rate settles between 0.3 and 1 DPM
let pulls = 0;
for (; pulls < 90; pulls++) {
  s = await st();
  if (s.sur > 0.3 || s.trip) break;
  await hold("lp-rods-out", 250); await z(1500);
}
s = await st();
ok("rods pulled to a positive startup rate", s.sur > 0.3 && s.sur < 1.5 && !s.trip, `${pulls} pulls, SUR ${s.sur} DPM, D ${Math.round(s.banks[3])} steps, ρ ${s.rho} pcm`);
await shot("startup-sur", "lp-chart");

// P-6 lights; block the source range before its 10⁵ cps trip
s = await waitFor(async () => on("p6"), 60000);
ok("P-6 lights in the intermediate range", await on("p6"), `power ${s.n.toExponential(2)}, SUR ${s.sur}, trip '${s.trip}'`);
const blockSrEnabled = await id("lp-block-sr").isEnabled();
if (blockSrEnabled) await id("lp-block-sr").click();
await z(300);
s = await st();
ok("Block SR is offered at P-6 and taken", blockSrEnabled && (await on("srblk")) && /source range blocked/.test(s.text) && !s.trip);

// ride it to the point of adding heat: the startup rate turns over by itself
await speed(60);
s = await waitFor(async (x) => x.n > 0.004 && x.sur < 0.08, 90000, 200);
ok("startup rate turns over at the point of adding heat", s.n > 0.004 && s.sur < 0.08 && !s.trip, `power ${(s.n * 100).toFixed(2)} %, SUR ${s.sur}, Tavg ${(s.tavg * 1.8 + 32).toFixed(1)} °F`);
await shot("poah", "lp-chart");

// load the turbine to 10 %, pull rods to hold Tavg on Tref
await speed(10);
for (let i = 0; i < 10; i++) { await id("lp-load-up1").click(); await z(60); }
for (let k = 0; k < 80; k++) {
  s = await st();
  if (s.load >= 9.9 && Math.abs(s.tavg - s.tref) * 1.8 < 1.5) break;
  if ((s.tavg - s.tref) * 1.8 < -1) await hold("lp-rods-out", 150);
  await z(700);
}
s = await st();
ok("turbine at 10 %, Tavg held on Tref by hand", s.load >= 9.9 && Math.abs(s.tavg - s.tref) * 1.8 < 2 && !s.trip, `power ${(s.n * 100).toFixed(1)} %, Tavg−Tref ${((s.tavg - s.tref) * 1.8).toFixed(2)} °F`);

// on to 20 %: P-10 comes in on the way; block IR and PR-low before 25 %
await id("lp-load-up10").click();
s = await waitFor(async () => on("p10"), 120000, 200);
const irEnabled = await id("lp-block-ir").isEnabled();
await id("lp-block-ir").click(); await z(300);
ok("P-10 lights and Block IR/PR-lo is taken", (await on("p10")) && irEnabled && (await on("irblk")), `power ${(s.n * 100).toFixed(1)} %`);
s = await waitFor(async (x) => x.load >= 19.9, 120000, 200);
await id("lp-auto").click(); await z(200);
ok("rods to automatic above C-5", await on("auto"));
await speed(60);
s = await waitFor(async (x) => Math.abs(x.tavg - x.tref) * 1.8 < 1.5 && x.t > 0, 60000, 300);
await z(4000);
s = await st();
ok("automatic rods hold Tavg within the 1.5 °F deadband at 20 %", Math.abs(s.tavg - s.tref) * 1.8 < 1.6 && !s.trip, `Tavg−Tref ${((s.tavg - s.tref) * 1.8).toFixed(2)} °F, power ${(s.n * 100).toFixed(1)} %, pressure ${s.psig} psig, level ${s.level} %`);
await shot("load20", "live-plant");
await shot("load20-readouts", "lp-tavg");

// C. manual trip and reset
await id("lp-trip").click(); await z(400);
s = await st();
const msg = await id("lp-msg").innerText();
ok("TRIP drops the rods and says why", (await on("trip")) && s.trip === "manual" && /manual/.test(msg), msg);
await speed(10); await z(22000);
s = await st();
ok("power falls on the −1/3 DPM tail", s.sur < -0.25 && s.sur > -0.45, `SUR ${s.sur} DPM`);
await shot("trip", "lp-chart");
await id("lp-reset").click(); await z(300);
s = await st();
ok("reset clears the trip; the shutdown banks withdraw", !s.trip && !(await on("trip")), (await id("lp-msg").count()) ? await id("lp-msg").innerText() : "");

// D. full power: a 20 % load cut on automatic, then the clock run forward for xenon
await id("lp-scenario-hfp").click(); await z(300);
s = await st();
ok("full power: 100 %, 587 °F, 2235 psig, xenon −2700 pcm", Math.abs(s.n - 1) < 0.002 && Math.abs(s.tavg * 1.8 + 32 - 587.3) < 0.3 && Math.abs(s.xenon + 2700) < 1, s.text);
await id("lp-auto").click();
await id("lp-load-down10").click(); await id("lp-load-down10").click();
await speed(60); await z(28000);
s = await st();
ok("load cut to 80 % on automatic: Tavg on program, pressure back near 2235", Math.abs(s.tavg - s.tref) * 1.8 < 1.6 && Math.abs(s.load - 80) < 0.1 && Math.abs(s.psig - 2235) < 20 && !s.trip,
  `Tavg−Tref ${((s.tavg - s.tref) * 1.8).toFixed(2)} °F, power ${(s.n * 100).toFixed(1)} %, ${s.psig} psig, D ${Math.round(s.banks[3])}`);
const xe0 = s.xenon;
const st0D = s.banks[3];
await speed(600); await z(30000);
s = await st();
const d0 = Math.round(st0D);
ok("xenon builds in after the cut and automatic rods withdraw to follow it", s.xenon < xe0 - 20 && s.banks[3] > d0 && !s.trip, `${(s.t / 3600).toFixed(1)} h: xenon ${xe0} → ${s.xenon} pcm, D ${d0} → ${Math.round(s.banks[3])}, Tavg−Tref ${((s.tavg - s.tref) * 1.8).toFixed(2)} °F`);
if (s.banks[3] >= 227.5) note("the rods ran out of worth before the xenon peak: past this point the operator dilutes, which the board leaves to the player");
await shot("xenon", "lp-rho");

// E. yank rods at full speed from just critical: bank D still has ~400 pcm to give. The intermediate range's
// C-1 rod stop at 20 % halts the withdrawal before the 25 % trip, and feedback holds the power there.
await id("lp-scenario-hzp").click(); await z(300);
await speed(600);
await hold("lp-rods-out", 1500);
await z(1500);
s = await st();
const stopText = await id("lp-rodstop").innerText();
ok("rods yanked out at 600× are halted by the C-1 rod stop, short of the 25 % trip", !s.trip && (await on("rodstop")) && /C-1/.test(stopText) && s.n > 0.18 && s.n < 0.25,
  `power ${(s.n * 100).toFixed(1)} %, D ${Math.round(s.banks[3])} steps; "${stopText}"`);
await shot("yank", "lp-annunciators");

// F. the shift's run state is untouched, and Bench goes back
const run1 = await T("getRun");
await id("lp-back").click(); await z(400);
ok("back to the bench, and the board never moved the shift's run", (await id("open-live-plant").count()) > 0 && JSON.stringify(run0) === JSON.stringify(run1), `${JSON.stringify(run0)} vs ${JSON.stringify(run1)}`);
ok("no console errors", errs.length === 0, errs.join(" | "));
console.log(log.join("\n"));
await b.close();
