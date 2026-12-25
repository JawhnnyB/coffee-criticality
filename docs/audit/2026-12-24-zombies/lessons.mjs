// Goes through the lessons in the real game, in a real browser, pressing real keys and a real pointer, with a picture of every step.
// Start the game first: npx vite dev --host 127.0.0.1 --port 8080
//   node docs/audit/2026-12-24-zombies/lessons.mjs rods,horde [ph]
import { chromium, open, cab } from "./lib.mjs";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../../../scripts/cabs-lessons.mjs", import.meta.url), "utf8").replace(/import \{ pathToFileURL.*\n/, "").replace(/import \{ load \}.*\n/, "").replace(/if \(import\.meta\.url ===[\s\S]*$/, "");
const OUT = process.env.OUT ?? "/tmp"; const [,, ids = "rods", phone = ""] = process.argv, ph = phone === "ph";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const id of ids.split(",")) {
  const page = await open(b, { phone: ph }), w = (ms) => page.waitForTimeout(ms), tag = `${OUT}/${ph ? "ph-" : ""}${id}`;
  await cab(page, id); await w(700); await page.screenshot({ path: `${tag}-0.png` });
  await page.getByTestId("cab-learn").click(); await w(350);
  await page.evaluate(async ([src]) => {
    const g = (f) => import(`/src/game/cabs/${f}.ts`), P = await import(URL.createObjectURL(new Blob([src], { type: "text/javascript" }))), M = { hordeWorldM: await g("hordeWorld"), golfM: await g("golf"), plotM: await g("plot") };
    window.__learn = P.learners(M); window.__go = false; let last = performance.now(), step = -1, t = 0, held = false, keys = {}; const c = document.querySelector('[data-testid="cab-canvas"]'), G = await g("games"), D = (G.CAB_GAMES[window.__cab().id] ?? G.PRACTICE[window.__cab().id]);
    const ev = (i) => { const r = c.getBoundingClientRect(); return { clientX: r.left + (i.mx / D.w) * r.width, clientY: r.top + (i.my / D.h) * r.height, bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", buttons: held ? 1 : 0 }; }, key = (code, d) => window.dispatchEvent(new KeyboardEvent(d ? "keydown" : "keyup", { code, key: code, bubbles: true, cancelable: true })), want = (code, on) => { if (!!keys[code] !== on) { keys[code] = on; key(code, on); } };
    const clear = (i) => { if (held) { if (held === "k") key("Space", false); else c.dispatchEvent(new PointerEvent("pointerup", ev(i))); held = false; } for (const k in keys) want(k, false); };
    const loop = (now) => { requestAnimationFrame(loop); const q = window.__cab(), dt = Math.min(0.05, (now - last) / 1000); last = now; const i = { mx: 160, my: 90, on: false, held: false, hit: false, ax: 0, ay: 0, key: null, use: false, pointer: false }; if (q.phase !== "learn" || !window.__go || document.querySelector('[data-testid="cab-coach"][data-good]')) { clear(i); t = 0; return; } if (q.step !== step) { step = q.step; t = 0; } t += dt; const f = window.__learn[q.id][step]; if (!f) { clear(i); return; } f(q.s, i, t);
      if (i.pointer && i.on) c.dispatchEvent(new PointerEvent("pointermove", ev(i)));
      if (i.hit && !held) { held = i.pointer ? "p" : "k"; if (held === "k") key("Space", true); else c.dispatchEvent(new PointerEvent("pointerdown", ev(i))); if (!i.held) i.held = false; }
      else if (i.held && !held) { held = i.pointer ? "p" : "k"; if (held === "k") key("Space", true); else c.dispatchEvent(new PointerEvent("pointerdown", ev(i))); }
      else if (!i.held && held) { if (held === "k") key("Space", false); else c.dispatchEvent(new PointerEvent("pointerup", ev(i))); held = false; }
      want("ArrowRight", i.ax > 0.3); want("ArrowLeft", i.ax < -0.3); want("ArrowDown", i.ay > 0.3); want("ArrowUp", i.ay < -0.3); want("KeyE", !!i.use); if (i.key) { key(i.key, true); key(i.key, false); } };
    requestAnimationFrame(loop);
  }, [src]);
  const st = () => page.evaluate(() => { const c = document.querySelector('[data-testid="cab-coach"]'); return { step: c ? Number(c.dataset.step) : -1, good: !!c?.dataset.good, read: !!document.querySelector('[data-testid="cab-coach-next"]') }; });
  let seen = -1, t0 = Date.now(), took = [];
  while (Date.now() - t0 < 100000) {
    const q = await st(); if (q.step < 0) break;
    if (q.step !== seen && !q.good) { seen = q.step; took.push(Math.round((Date.now() - t0) / 1000)); await page.evaluate(() => (window.__go = false)); await w(420); await page.screenshot({ path: `${tag}-${seen + 1}.png` }); await page.evaluate(() => (window.__go = true)); if (q.read) { await page.getByTestId("cab-coach-next").click(); } }
    await w(90);
  }
  await w(400); await page.screenshot({ path: `${tag}-end.png` });
  console.log(id, "steps seen", seen + 1, "at", took.join(","), "ended on", await page.evaluate(() => window.__cab?.().phase ?? "gone"), "learn again?", await page.getByTestId("cab-learn").count(), "errs", page.errs.length, page.errs[0] ?? ""); await page.close();
}
await b.close();
