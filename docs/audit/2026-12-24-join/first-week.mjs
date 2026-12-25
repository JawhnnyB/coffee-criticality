import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b = await chromium.launch({ args: ["--no-sandbox"] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const id = (t) => p.getByTestId(t); const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]); let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "PASS" : "FAIL", n, x); };
for (const [name, stood, decided] of [["Friday's card done, nights not stood", false, true], ["given up part-way", false, false], ["nights stood", true, true]]) {
  await p.goto(process.env.PLAY_URL || "http://127.0.0.1:8131/"); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
  // Labelled setup: a saved first week at its end. Then only real clicks.
  await p.evaluate((d) => localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "military", look: { hoodie: "leaf", hair: "ink", glasses: false } }, campaign: { plant: "holt", transferred: false, holt: { week: 1, standDown: false, standDowns: 0, lastMap: null, decided: d ? { week: 1, verdict: "held" } : null }, colt: { week: 1, standDown: false, standDowns: 0, lastMap: null, decided: null } } })), decided);
  await p.reload(); await p.waitForFunction(() => window.__controlsTest); await T("bootPlay"); await T("setFlag", "flow:on", true); await T("setFlag", "cw:1", true); await T("setDay", 5); if (stood) await T("setFlag", "rot:complete", true); await T("save"); await p.reload(); await p.waitForTimeout(900);
  await id("boot-log").click(); await p.waitForTimeout(500); await id("new-shift").click(); await p.waitForTimeout(500);
  await p.screenshot({ path: `/tmp/flow/first-${stood}-${decided}-ask.png` }); await id("wipe-confirm-yes").click(); await p.waitForTimeout(900);
  const mode = await T("getMode"), prof = await p.evaluate(() => JSON.parse(localStorage.getItem("cc.profile"))), f = await T("getFlags"); await p.screenshot({ path: `/tmp/flow/first-${stood}-${decided}.png` });
  console.log(name, "| mode", mode, "week", prof.campaign.holt.week, "returning", !!f["crew:returning"]);
  ok(name, stood ? prof.campaign.holt.week === 2 && f["crew:returning"] : mode === "setup" && !f["crew:returning"] && prof.campaign.holt.week === 1);
}
await b.close(); process.exit(bad ? 1 : 0);
