// The live MSR, played with real input. Setup (labelled): bootPlay for day 1 and openBench for the bench screen the
// trainer desk opens. Everything after that is clicks, held mouse buttons and the board's own readouts:
//   at zero power, the fuel pump stopped and started (the delayed neutrons it carries off); a startup by hand to
//   about 1 MW, the radiator doors opened to take the heat, and the servo engaged in Run; the load raised to full
//   under the servo and again with the servo out (the salt's temperature doing the steering); the rod withdraw
//   inhibit met head-on; at full load, a fuel pump trip into natural circulation, a load scram, and a drain.
// State is read from the board's screen-reader line (its data attributes), never from hooks; one hook read checks
// the shift's run state is untouched.
//   node docs/audit/2026-11-29-msr/msr.mjs 1280x900   (and 390x844)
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
    return { t: +d.t, n: +d.n, mw: +d.mw, sur: +d.sur, out: +d.out, inl: +d.in, flow: +d.flow, doors: +d.doors, blowers: +d.blowers, qrad: +d.qrad, reg: +d.reg, shim: +d.shim, mode: d.mode, tset: +d.tset, loss: +d.loss, xenon: +d.xenon, rho: +d.rho, scram: d.scram, load: d.load, drain: d.drain, drained: +d.drained, text: el.textContent };
  });
}
const on = async (lamp) => (await id(`lp-ann-${lamp}`).getAttribute("data-on")) === "yes";
async function press(testId) { await id(testId).scrollIntoViewIfNeeded(); const box = await id(testId).boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); }
const release = () => p.mouse.up();
async function hold(testId, ms) { await press(testId); await z(ms); await release(); }
const speed = (v) => click(`lp-speed-${v}`);
/** Wait (real ms, polling) until a condition on the status holds. */
async function until(pred, ms, every = 150) { const end = Date.now() + ms; let s = await st(); while (!pred(s) && Date.now() < end) { await z(every); s = await st(); } return s; }

await T("bootPlay"); await z(1000); // labelled: straight into day 1
await T("openBench"); await z(700); // labelled: the bench screen the trainer desk opens

// A. the board, switched to the molten salt reactor
await click("open-live-plant");
const run0 = await T("getRun");
await z(400);
await click("lp-type-msr"); await z(500);
ok("Live plant opens and switches to the MSR board", (await id("live-plant").getAttribute("data-type")) === "msr" && (await id("lp-map").isVisible()));
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
ok("no sideways scroll", sw <= w, `${sw}px`);
await shot("open", "live-plant");

// B. zero power: the fuel pump and the delayed neutrons
let s = await st();
ok("zero power: 10 W, salt at 1200 °F, pump running, 212 pcm of delayed neutrons carried off", Math.abs(s.mw * 1e6 - 10) < 0.5 && Math.abs(s.out - 1200) < 0.5 && Math.abs(s.loss - 212) < 3 && s.flow > 99, `${(s.mw * 1e6).toFixed(1)} W, loss ${s.loss.toFixed(0)} pcm`);
await speed(10);
await click("lp-fuel-pump");
s = await until((x) => x.t > 60, 12000);
ok("fuel pump stopped: the delayed neutrons stay in the core and power climbs on about a 17 s period", s.sur > 1.2 && s.sur < 1.9 && s.loss < 5 && (await on("fuelpump")), `period ${(26.06 / s.sur).toFixed(1)} s, power ${(s.mw * 1e6).toFixed(0)} W, loss now ${s.loss.toFixed(0)} pcm`);
await shot("pump-stopped", "lp-chart");
await click("lp-fuel-pump");
const t1 = (await st()).t;
s = await until((x) => x.t > t1 + 25, 6000);
ok("fuel pump started again: the precursors are swept out again and the climb stops", Math.abs(s.sur) < 0.4 && s.loss > 200, `period ${fmtP(s.sur)}, loss ${s.loss.toFixed(0)} pcm`);
await shot("pump-started", "lp-map");
function fmtP(sur) { return `${(26.06 / sur).toFixed(0)} s`; }

// C. a startup by hand to about 1 MW, then Run
await click("lp-scenario-zero"); await z(300);
await speed(10);
let pulls = 0;
for (let k = 0; k < 30; k++) {
  s = await st();
  if (s.sur > 0.4) break;
  await hold("lp-reg-out", 250); pulls++;
  await z(1500);
}
s = await st();
ok("regulating rod pulled in short bursts to a startup period of a minute or so", s.sur > 0.4 && s.sur < 2.6 && !s.scram, `${pulls} pulls, reg ${s.reg.toFixed(1)} in, period ${fmtP(s.sur)}`);
await speed(60);
s = await until((x) => x.mw > 0.3 || !!x.scram, 20000);
// heat with nowhere to go: open the doors a little on natural draft and let the salt settle the power
let raises = 0;
for (let k = 0; k < 12; k++) {
  s = await st();
  if (s.mw > 1.1 && Math.abs(s.sur) < 0.15) break;
  if (s.qrad < 1.2) { await speed(10); await hold("lp-doors-up", 600); raises++; await speed(60); }
  await z(2500);
}
s = await st();
ok("radiator doors raised on natural draft: power settles where the radiator takes the heat", !s.scram && s.mw > 0.8 && s.mw < 2 && Math.abs(s.mw - s.qrad) / s.mw < 0.25, `${s.mw.toFixed(2)} MW against ${s.qrad.toFixed(2)} MW at the radiator, doors ${s.doors.toFixed(0)} % after ${raises} raises, outlet ${s.out.toFixed(0)} °F`);
await click("lp-mode-run"); await z(200);
s = await st();
ok("Run: the servo takes the regulating rod", s.mode === "run" && (await on("servo")), (await id("lp-msg").innerText().catch(() => "")).slice(0, 80));
const tr = (await st()).t;
s = await until((x) => x.t > tr + 600, 15000);
ok("the servo brings the core outlet to 1210 °F and holds it", Math.abs(s.out - 1210) < 6 && !s.scram, `outlet ${s.out.toFixed(1)} °F at ${s.mw.toFixed(2)} MW, reg ${s.reg.toFixed(1)} in`);
await shot("run-1mw", "lp-chart");

// D. raise the load under the servo
await click("lp-scenario-low"); await z(300);
await speed(10);
await click("lp-blowers-2");
await hold("lp-doors-up", 7000);
await speed(60);
const td = (await st()).t;
let dev = 0;
for (let k = 0; k < 40; k++) { s = await st(); dev = Math.max(dev, Math.abs(s.out - 1210)); if (s.t > td + 900) break; await z(250); }
ok("load raised to full under the servo: power follows the radiator, the outlet holds", s.mw > 6.5 && dev < 12 && s.mode === "run", `${s.mw.toFixed(2)} MW, doors ${s.doors.toFixed(0)} %, outlet within ${dev.toFixed(1)} °F, reg ${s.reg.toFixed(1)} in`);
await shot("servo-full", "lp-chart");

// E. the same without the servo: the salt does the steering
await click("lp-scenario-low"); await z(300);
await click("lp-mode-start"); await z(150);
const reg0 = (await st()).reg;
await speed(10);
await click("lp-blowers-2");
await hold("lp-doors-up", 7000);
await speed(60);
const te = (await st()).t;
let lo = 1e9, hi = 0;
for (let k = 0; k < 40; k++) { s = await st(); lo = Math.min(lo, s.out); hi = Math.max(hi, s.out); if (s.t > te + 600) break; await z(250); }
ok("load raised with the servo out: power follows with no rod moving", s.mw > 5.5 && Math.abs(s.reg - reg0) < 1e-6 && s.mode === "start", `${s.mw.toFixed(2)} MW, reg ${s.reg.toFixed(2)} in (was ${reg0.toFixed(2)}), outlet ${lo.toFixed(0)}–${hi.toFixed(0)} °F`);
await shot("no-servo", "lp-chart");

// F. the rod withdraw inhibit, met head-on at zero power
await click("lp-scenario-zero"); await z(300);
await speed(1);
await press("lp-reg-out");
let seen = "";
let lamp = false;
const both = () => p.evaluate(() => ({ text: document.querySelector("[data-testid='lp-rodblock']")?.textContent ?? "", lamp: document.querySelector("[data-testid='lp-ann-inhibit']")?.getAttribute("data-on") === "yes" }));
for (let k = 0; k < 600 && !seen; k++) { const x = await both(); if (/period under 10 s/.test(x.text)) { seen = x.text; lamp = x.lamp; } else await z(40); }
const r1 = (await st()).reg; await z(800); const r2 = (await st()).reg;
const pressed = await id("lp-reg-out").getAttribute("aria-pressed");
await release();
// once the rod stops the period lengthens past 10 s and the inhibit clears; the dropped signal keeps the rod still
ok("withdrawal stops at a 10 s period and the withdraw signal drops while OUT is still held", !!seen && lamp && Math.abs(r2 - r1) < 1e-6 && pressed === "false", `${seen.slice(0, 50)}; reg ${r1.toFixed(2)} → ${r2.toFixed(2)} with OUT still held`);
await shot("inhibit", "lp-annunciators");
await click("lp-scram"); await z(1300); // at 1×: the rods take 0.8 s to fall
ok("manual scram drops all three rods", (await st()).scram === "manual" && (await st()).reg < 0.01);

// G. full load: fuel pump trip
await click("lp-scenario-full"); await z(300);
s = await st();
ok("full load: about 7.5 MW, doors open, both blowers, servo holding 1210 °F", s.mw > 7 && s.mw < 8.2 && Math.abs(s.out - 1210) < 0.5 && s.mode === "run" && s.blowers === 2, `${s.mw.toFixed(2)} MW, xenon ${s.xenon.toFixed(0)} pcm`);
await speed(10);
await click("lp-fuel-pump");
const tg = (await st()).t;
let pk = 0;
for (let k = 0; k < 80; k++) { s = await st(); pk = Math.max(pk, s.out); if (s.t > tg + 600) break; await z(s.t - tg > 60 ? 0 : 100); if (s.t - tg > 60) await speed(60); }
ok("fuel pump trip: the servo drops out, natural circulation carries the heat, the outlet stays under 1300 °F", s.mode === "start" && !s.scram && pk < 1300 && s.flow > 8 && (await on("natcirc")), `flow ${s.flow.toFixed(1)} %, ${s.mw.toFixed(2)} MW, outlet peaked ${pk.toFixed(0)} °F`);
await shot("pump-trip", "lp-chart");

// H. full load: load scram
await click("lp-scenario-full"); await z(300);
await speed(10);
await click("lp-load-scram");
const th = (await st()).t;
s = await until((x) => x.t > th + 15, 4000);
ok("load scram: the radiator doors drop shut within seconds", s.doors < 1 && (await on("loadscram")), `doors ${s.doors.toFixed(0)} % ${(s.t - th).toFixed(0)} s after`);
await speed(60);
s = await until((x) => x.t > th + 300, 8000);
ok("with nowhere to put the heat, the salt warms and power falls away", s.mw < 1.5 && !s.scram && s.out < 1300, `${s.mw.toFixed(2)} MW, outlet ${s.out.toFixed(0)} °F`);

// I. full load: drain
await click("lp-scenario-full"); await z(300);
await click("lp-drain"); await z(200);
s = await st();
ok("drain: rods drop, pump stops, the freeze valve starts to thaw", s.scram === "manual" && s.drain === "thawing" && (await on("drain")), (await id("lp-msg").innerText().catch(() => "")).slice(0, 90));
await speed(60);
s = await until((x) => x.drained >= 100, 25000);
ok("five minutes to thaw, then the salt drains to the tanks and the core is far subcritical", s.drained >= 100 && s.rho < -30000 && s.t > 300 + 590, `drained at ${s.t.toFixed(0)} s, core ${Math.round(s.rho)} pcm`);
await shot("drained", "lp-map");

// J. back to the bench, nothing else touched
await click("lp-back"); await z(300);
const run1 = await T("getRun");
ok("back to the bench; the shift's run state is untouched", JSON.stringify(run0) === JSON.stringify(run1));
ok("no console errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log(log.join("\n"));
