// Talk faces with feeling, played with real clicks: the face follows each line's mood, flaps its mouth while the
// line types, blinks, and shows the anime mark for warm, soft, sharp and tired; with reduced motion it keeps the right
// face and stays still. The crew list and the scrapbook show the new faces at rest.
//
// Labelled setup only: boot to day 1 (bootPlay); each conversation is opened with startTalk (where you'd walk up and
// press E); clicks on the talk box do the rest. What's on screen is read from the page (data-mood, data-frame,
// data-emote on the face), never from hooks.
//   node docs/audit/2026-11-28-faces/faces.mjs 1280x720
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x720").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const EMOTE = { warm: "sparkle", soft: "heart", sharp: "vein", tired: "sweat" };

async function run(calm) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: calm ? "reduce" : "no-preference" });
  p.setDefaultTimeout(8000);
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  const z = (ms) => p.waitForTimeout(ms);
  await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
  await T("bootPlay"); await z(1200);
  const seen = new Map();      // mood -> { frames:Set, emote, shot }
  let mismatches = 0, lines = 0;
  for (const who of ["mabel", "tommy", "marcus", "priya", "holt", "elena", "jordan"]) {
    for (let n = 0; n < 3; n++) {
      await T("startTalk", who); await z(700);
      for (let k = 0; k < 40 && (await T("getMode")) === "dialogue"; k++) {
        const face = p.locator("[data-testid='anime-face']");
        if (await face.count()) {
          lines++;
          const mood = await face.getAttribute("data-mood");
          const want = await p.locator("[data-testid='paper-talk']").getAttribute("data-line-mood");
          if (want && want !== mood) mismatches++;
          const rec = seen.get(mood) ?? { frames: new Set(), emote: null, shot: false };
          for (let i = 0; i < 6; i++) { rec.frames.add(await face.getAttribute("data-frame")); await z(70); }
          const em = p.locator("[data-testid='face-emote']");
          rec.emote = (await em.count()) ? await em.getAttribute("data-emote") : null;
          if (!rec.shot && !calm) { rec.shot = true; await z(250); await p.locator("[data-testid='paper-talk']").screenshot({ path: `talk-${mood}-${tag}.png` }); }
          seen.set(mood, rec);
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
  const name = calm ? "reduced motion" : "motion";
  ok(`${name}: faces shown on ${lines} lines`, lines > 10);
  if (!calm) {
    ok(`${name}: moods seen`, seen.size >= 4, [...seen.keys()].join(","));
    ok(`${name}: the mouth moves while a line types`, [...seen.values()].some((r) => r.frames.has("talk") && r.frames.has("idle")));
    for (const [mood, r] of seen) ok(`${name}: ${mood} shows its mark`, (EMOTE[mood] ?? null) === r.emote, `${r.emote}`);
  } else {
    ok(`${name}: the face holds still (no mouth flapping)`, [...seen.values()].every((r) => !r.frames.has("talk")));
    ok(`${name}: still the right face for the mood`, seen.size >= 3, [...seen.keys()].join(","));
  }
  ok(`${name}: face mood matches the line's mood`, mismatches === 0, `${mismatches} of ${lines}`);
  if (!calm) {
    await p.keyboard.press("Escape"); await z(600);
    await p.screenshot({ path: `crew-list-${tag}.png` });
    await p.locator("[data-testid='open-scrapbook']").click(); await z(500);
    await p.screenshot({ path: `scrapbook-faces-${tag}.png` });
    ok("crew list and scrapbook show the new faces", (await p.locator("[data-testid='anime-face']").count()) >= 7);
  }
  ok(`${name}: no page errors`, errs.length === 0, errs.join(" | ").slice(0, 200));
  await p.close();
}
await run(false);
await run(true);
console.log(log.join("\n"));
await b.close();
