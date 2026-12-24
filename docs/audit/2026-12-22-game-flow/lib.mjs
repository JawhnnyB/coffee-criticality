import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
export const OUT = process.env.OUT || "/tmp/flow/d1";
import { mkdirSync } from "node:fs"; mkdirSync(OUT, { recursive: true });
export const b = await chromium.launch({ args: ["--no-sandbox"] });
import { existsSync } from "node:fs"; const SS = process.env.STATE; export const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ...(SS && existsSync(SS) ? { storageState: SS } : {}) }); export const page = await ctx.newPage(); export const keep = (f) => ctx.storageState({ path: f });
page.on("pageerror", (e) => console.log("ERR", e.message));
export const id = (t) => page.getByTestId(t);
const t0 = Date.now(); let n = 0; export const log = [];
export async function st() { return page.evaluate(() => { const t = window.__controlsTest; if (!t) return {}; return { mode: t.getMode(), room: t.getRoom(), x: Math.round(t.getX()), y: Math.round(t.getY()), day: t.getDay(), min: Math.round(t.getMinutes()), intro: t.getRoomIntro?.()?.id ?? t.getRoomIntro?.() ?? null }; }); }
export async function words() { return page.evaluate(() => { let s = ""; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e || !e.offsetParent || /SCRIPT|STYLE/.test(e.tagName)) continue; if (e.closest("[data-testid=plant-taskbar],[aria-label=Taskbar],.sr-only")) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue; s += " " + w.currentNode.textContent; } return s.replace(/\s+/g, " ").trim(); }); }
export async function snap(label, shot = true) { const s = await st(); const w = await words(); n++; const row = { n, t: ((Date.now() - t0) / 1000).toFixed(0), label, ...s, words: w.split(" ").length, text: w.slice(0, 260) }; log.push(row); console.log(`${String(n).padStart(2)} ${row.t}s [${s.mode ?? "-"}|${s.room ?? "-"}|d${s.day ?? "-"} ${s.min ?? "-"}] ${label} · ${row.words}w · ${w.slice(0, 200)}`); if (shot) await page.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}-${label.replace(/[^a-z0-9]+/gi, "-")}.png` }); return w; }
export async function talkOut(label, pick = 0) { // read every card, count them
  let cards = 0, tw = 0, last = "";
  for (let i = 0; i < 80; i++) { const s = await st(); if (!s.intro && !["dialogue", "intro", "brief", "still"].includes(s.mode)) break;
    const w = await words(); if (w !== last) { cards++; tw += w.split(" ").length; last = w; }
    const c = page.locator("[data-testid=talk-choices] button"); if (await c.count()) { await page.waitForTimeout(500); await page.keyboard.press("Digit" + (pick + 1)); await page.waitForTimeout(500); continue; }
    await page.keyboard.press("Space"); await page.waitForTimeout(330); }
  console.log(`     talk "${label}": ${cards} screens, about ${tw} words shown`); return { cards, tw };
}
export async function steer(tx, ty, tol = 6) { const start = (await st()).room; let stuck = 0; for (let i = 0; i < 160; i++) { const s = await st(); if (s.intro || s.mode === "dialogue") { await talkOut("on the way"); continue; } if (s.room !== start || s.mode !== "play") return s; const dx = tx - s.x, dy = ty - s.y; if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s; let h = Math.abs(dx) > Math.abs(dy); if (stuck >= 2) h = !h; const d = h ? dx : dy; const k = h ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp"; if (stuck >= 4) { const q = h ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight"; await page.keyboard.down(q); await page.waitForTimeout(260); await page.keyboard.up(q); stuck = 0; } await page.keyboard.down(k); await page.waitForTimeout(Math.min(260, 50 + Math.abs(d) * 10)); await page.keyboard.up(k); const m = await st(); stuck = Math.hypot(m.x - s.x, m.y - s.y) < 1.5 ? stuck + 1 : 0; } return st(); }
export async function through(k) { const from = (await st()).room; for (let i = 0; i < 25; i++) { await page.keyboard.down(k); await page.waitForTimeout(200); await page.keyboard.up(k); if ((await st()).room !== from) break; } await page.waitForTimeout(700); return st(); }
export const near = () => page.evaluate(() => (document.querySelector("[data-testid=near-label]")?.textContent ?? ""));
