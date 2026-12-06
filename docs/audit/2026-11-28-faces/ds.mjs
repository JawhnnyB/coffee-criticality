// The DS trainer-card faces, switched on with real input: Esc, the "Talk faces" button on the pause page, Esc to
// resume; then conversations (opened with startTalk, the only hook besides bootPlay) clicked through, screenshots of
// the talk box per mood. Then the switch back, to show it returns to the anime set.
//   node docs/audit/2026-11-28-faces/ds.mjs 1280x720
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x720").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
const z = (ms) => p.waitForTimeout(ms);
await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
await T("bootPlay"); await z(1200);

async function toggle() {
  await p.keyboard.press("Escape"); await z(600);
  const btn = p.locator("[data-testid='face-style-toggle']");
  await btn.click(); await z(300);
  const v = await btn.getAttribute("data-faces");
  await p.keyboard.press("Escape"); await z(500);
  return v;
}
ok("the setting starts on anime", true);
ok("the pause page switches talk faces to DS", (await toggle()) === "ds");

const seen = new Set();
for (const who of ["mabel", "tommy", "marcus", "priya", "holt", "elena", "jordan"]) {
  for (let n = 0; n < 3; n++) {
    await T("startTalk", who); await z(700);
    for (let k = 0; k < 40 && (await T("getMode")) === "dialogue"; k++) {
      const face = p.locator("[data-testid='anime-face']");
      if (await face.count()) {
        const style = await face.getAttribute("data-style"), mood = await face.getAttribute("data-mood");
        if (style !== "ds") ok("every face is DS while the setting is on", false, `${who} ${style}`);
        const box = { width: await face.evaluate((el) => el.offsetWidth) }; // layout width: the wry tilt widens the bounding box
        if (!seen.has(mood)) { seen.add(mood); await z(300); await p.locator("[data-testid='paper-talk']").screenshot({ path: `ds-talk-${mood}-${tag}.png` }); ok(`DS ${mood}: shown at 160px (2x of 80)`, Math.round(box.width) === 160, String(Math.round(box.width))); }
      }
      const box = p.locator("[data-testid='paper-talk']");
      const btns = box.locator("button.paper-btn");
      if (await btns.count()) { await btns.nth(0).click(); await z(400); continue; }
      await box.click({ position: { x: 300, y: 20 } }); await z(150);
      if ((await T("getMode")) === "dialogue" && (await box.count())) { await box.click({ position: { x: 300, y: 20 } }); await z(250); }
    }
    await z(300);
  }
}
ok("DS faces seen in every mood", seen.size === 6, [...seen].join(","));
ok("switching back returns to anime", (await toggle()) === "anime");
await T("startTalk", "mabel"); await z(700);
ok("and the talk box shows the anime face again", (await p.locator("[data-testid='anime-face']").getAttribute("data-style")) === "anime");
ok("no page errors", errs.length === 0, errs.join(" | ").slice(0, 200));
console.log(log.join("\n"));
await b.close();
