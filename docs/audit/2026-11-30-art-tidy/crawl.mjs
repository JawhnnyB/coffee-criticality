// Crawl the game through its screens with the labelled test hooks, recording every asset request and every failure.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const out = process.argv[2] ?? "crawl.json";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1100, height: 720 } });
p.setDefaultTimeout(6000);
const reqs = new Set(), bad = [], errs = [];
p.on("request", (r) => { const u = new URL(r.url()); if (/^\/(art|nightwatch)\//.test(u.pathname)) reqs.add(u.pathname); });
p.on("response", (r) => { const u = new URL(r.url()); if (r.status() >= 400) bad.push(`${r.status()} ${u.pathname}`); });
p.on("requestfailed", (r) => bad.push(`failed ${new URL(r.url()).pathname}`));
p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const z = (ms) => p.waitForTimeout(ms);
await p.goto(process.env.CC_URL ?? "http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => { try { return window.__controlsTest[fn](...args); } catch (e) { return "ERR " + e; } }, [f, a]);
const step = async (label, fn, wait = 500) => { try { await fn(); await z(wait); } catch (e) { errs.push(`${label}: ${String(e).slice(0, 120)}`); } };
await z(1500);
// menu, paintings viewer, intro tableaux
await step("menu", () => T("begin"), 800);
for (const name of ["Paintings", "paintings", "Gallery"]) {
  const btn = p.getByRole("button", { name: new RegExp(name, "i") }).first();
  if (await btn.count()) { await btn.click().catch(() => {}); await z(500); for (let i = 0; i < 7; i++) { await p.getByRole("button", { name: /next|›|→/i }).first().click().catch(() => {}); await z(250); } await p.keyboard.press("Escape"); await z(300); break; }
}
for (let i = 0; i < 12; i++) await step("intro " + i, () => T("setIntro", i, 0), 300);
await step("boot", () => T("bootPlay"), 1500);
// every room, with both bosses' art loaded by the plant swap later
const rooms = ["cafe", "parlor", "corridor", "control", "engineering", "breakroom", "reactor", "maintenance", "gate"];
for (const r of rooms) await step("travel " + r, () => T("travel", r), 1200);
// every still
let stillsShown = 0;
const ids = ["lake","cafe","culture","peer","gate","corridor","control","reactor","engineering","breakroom","maintenance","window_lake","window_control","window_reactor","pwr","bwr","pebble","msr","msr_fhr","msr_fast","mural_catch","mural_criticality","mural_openmc","alara","scales","shuffle","export","dt","barriers","star","comms","delayed","period","six","feedback","xenon","reactivity","lototo","verify","conservative","scores"];
for (const id of ids) {
  await step("still " + id, () => T("openStillId", id), 600);
  const back = p.locator("[data-testid='still-stage'] button", { hasText: "Back" });
  if (await back.count()) { stillsShown++; await back.click().catch(() => {}); await z(250); }
}
await step("travel cafe", () => T("travel", "cafe"), 600);
// talk with each person
for (const n of ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"]) { await step("talk " + n, () => T("startTalk", n), 900); await p.keyboard.press("Escape").catch(() => {}); await z(200); }
// Academy pages
for (let i = 0; i < 40; i++) await step("academy " + i, () => T("setAcademy", i), 250);
await step("travel parlor", () => T("travel", "parlor"), 600);
// desk and its apps
await step("desk", () => T("openDesk"), 1200);
for (const m of ["trainer", "builder", "nuclear", "news", "outage", "monitor", "scrapbook", "prizes", "codex", "night", "nightwatch", "academy", "catch", "delay", "lototo", "shuffle", "physics", "maint", "horde"]) { await step("deskLaunch " + m, () => T("deskLaunch", m), 700); await p.keyboard.press("Escape").catch(() => {}); await z(200); await T("openDesk"); await z(300); }
// arcade cabinets
for (const c of ["catch", "delay", "rods", "load", "phys", "pebble", "fish", "golf", "bowl", "horde", "plot", "floor", "lototo"]) { await step("cab " + c, () => T("openCab", c), 700); await p.keyboard.press("Escape").catch(() => {}); await z(200); }
await step("bench", () => T("openBench"), 1000);
await step("ending", () => T("beginEnding"), 1500);
writeFileSync(out, JSON.stringify({ requested: [...reqs].sort(), bad, errs, stillsShown }, null, 1));
console.log("stills shown", stillsShown, "requested", reqs.size, "bad", bad.length, "errors", errs.length);
await b.close();
