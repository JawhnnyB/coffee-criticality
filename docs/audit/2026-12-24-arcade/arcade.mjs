// Plays the cabinets in the real game, in a real browser, with the players from scripts/cabs-players.mjs pressing real
// keys and a real pointer. Start the game first: npx vite dev --host 127.0.0.1 --port 8080
//
//   node docs/audit/2026-12-24-arcade/arcade.mjs bowl,golf            desktop, one run each, pictures in $OUT
//   node docs/audit/2026-12-24-arcade/arcade.mjs fish ph good 4,9 120  phone size, a good player, when to look, how long to wait
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const AT = { catch: [32, 124.6], delay: [96, 124.6], rods: [160, 124.6], load: [224, 124.6], phys: [288, 124.6], pebble: [352, 124.6], fish: [32, 204.6], golf: [96, 204.6], bowl: [160, 204.6], horde: [224, 204.6], plot: [288, 204.6], floor: [352, 204.6] };
async function open(b, { phone = false, expose = {} } = {}) {
  const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
  page.errs = []; page.on("pageerror", (e) => page.errs.push(e.message));
  for (const [file, subs] of Object.entries(expose)) await page.route(new RegExp(file.replace(".", "\\.")), async (r) => { const q = await r.fetch(); let t = await q.text(); for (const [a, c] of subs) { if (!t.includes(a)) console.log("NOT FOUND", file, a); t = t.replaceAll(a, c); } r.fulfill({ response: q, body: t }); });
  await page.goto("http://127.0.0.1:8080/", { timeout: 120000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 1, decided: null }, colt: { week: 1, decided: null } } })); });
  await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(400);
  page.T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]); await page.T("bootPlay"); await page.waitForTimeout(500); return page;
}
async function cab(page, id) { await page.T("warp", "parlor", ...AT[id]); await page.waitForTimeout(400); await page.keyboard.press("KeyE"); await page.waitForTimeout(600); return page.T("getMode"); }
const ROOT = new URL("../../../", import.meta.url), OUT = process.env.OUT ?? "/tmp/arcade"; mkdirSync(OUT, { recursive: true });
const src = readFileSync(new URL("scripts/cabs-players.mjs", ROOT), "utf8");
const [,, ids = "bowl", phone = "", who = "ok", shotsAt = "3,9,18,30", most = "150", level = "1"] = process.argv;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const id of ids.split(",")) {
  const page = await open(b, { phone: phone === "ph" }), w = (ms) => page.waitForTimeout(ms), tag = `${phone === "ph" ? "ph" : "dt"}2-${id}`;
  if (level !== "1") { await page.T("setFlag", `cab:${id}:2`, true); if (level === "3") await page.T("setFlag", `cab:${id}:3`, true); }
  const mode = await cab(page, id); await w(500);
  await page.screenshot({ path: `${OUT}/${tag}-ready.png` });
  if (!(await page.getByTestId("cab-start").count())) { console.log(id, "no start", mode); continue; }
  await page.getByTestId("cab-start").click(); await w(200);
  await page.evaluate(async ([src, id, who]) => {
    const P = await import(URL.createObjectURL(new Blob([src], { type: "text/javascript" }))), g = (f) => import(`/src/game/cabs/${f}.ts`);
    const M = { levels: await import("/src/game/cabLevels.ts"), loadRules: await import("/src/game/loadRules.ts") }; for (const n of ["games", "kit", "golf", "bowl", "fish", "plot", "catch", "rods", "pebble", "horde", "load", "phys"]) M[`${n}M`] = await g(n);
    const def = M.gamesM.CAB_GAMES[id], think = P.bots(M).make[id]({ ...P.WHO[who], pad: "ontouchstart" in window }, Math.random), i = P.idle(), c = document.querySelector('[data-testid="cab-canvas"]'); let last = performance.now(), owed = 0, held = false, keys = {};
    const at = () => { const r = c.getBoundingClientRect(); return { clientX: r.left + (i.mx / def.w) * r.width, clientY: r.top + (i.my / def.h) * r.height, bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", buttons: held ? 1 : 0 }; };
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, key: code, bubbles: true, cancelable: true }));
    const want = (code, on) => { if (!!keys[code] !== on) { keys[code] = on; key(code, on); } };
    const loop = (now) => { const q = window.__cab(); if (q.phase !== "play") { for (const k in keys) want(k, false); if (q.phase === "done") return; } owed = Math.min(0.1, owed + (now - last) / 1000); last = now;
      while (owed >= 1 / 60 && window.__cab().phase === "play") { owed -= 1 / 60; i.hit = false; i.key = null; think(q.s, i, q.s.t); const byKey = !i.pointer;
        if (i.pointer && i.on) c.dispatchEvent(new PointerEvent("pointermove", at()));
        if (i.hit && !held) { held = true; if (byKey) key("Space", true); else c.dispatchEvent(new PointerEvent("pointerdown", at())); held = byKey ? "k" : "p"; if (i.held === false || id === "bowl" || id === "plot" || id === "catch" || id === "load" || id === "pebble") i.held = false; }
        else if (id === "horde" && i.held && !held) { held = "k"; key("Space", true); }
        if (!i.held && held && !i.hit) { if (held === "k") key("Space", false); else c.dispatchEvent(new PointerEvent("pointerup", at())); held = false; }
        if (id === "fish" && i.held && !held) { held = "p"; c.dispatchEvent(new PointerEvent("pointerdown", at())); }
        want("ArrowRight", i.ax > 0.3); want("ArrowLeft", i.ax < -0.3); want("ArrowDown", i.ay > 0.3); want("ArrowUp", i.ay < -0.3); if (i.key) { key(i.key, true); key(i.key, false); } }
      requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }, [src, id, who]);
  const t0 = Date.now(), marks = shotsAt.split(",").map(Number); let n = 0;
  while (Date.now() - t0 < Number(most) * 1000) { const ph = await page.evaluate(() => window.__cab().phase); if (n < marks.length && Date.now() - t0 > marks[n] * 1000) { await page.screenshot({ path: `${OUT}/${tag}-${++n}.png` }); } if (ph === "done") break; await w(120); }
  await w(1500); await page.screenshot({ path: `${OUT}/${tag}-end.png` });
  const done = await page.getByTestId("cab-done").count() ? await page.getByTestId("cab-done").getAttribute("data-score") : null, coins = done === null ? null : await page.getByTestId("cab-paid").getAttribute("data-tokens");
  console.log(id, mode, "score", done, "tokens", coins, Math.round((Date.now() - t0) / 1000) + "s", "errs", page.errs.length, page.errs[0] ?? ""); await page.close();
}
await b.close();
