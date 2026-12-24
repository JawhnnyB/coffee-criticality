import { b, page, id, snap, talkOut, st, steer, through, words, log, near } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const D = { "cafe>gate":[292,128,"ArrowRight"],"gate>corridor":[815,176,"ArrowRight"],"gate>cafe":[218,176,"ArrowLeft"],"corridor>control":[192,30,"ArrowUp"],"corridor>engineering":[192,228,"ArrowDown"],"corridor>breakroom":[352,128,"ArrowRight"],"corridor>gate":[28,128,"ArrowLeft"],"control>corridor":[176,226,"ArrowDown"],"control>reactor":[322,128,"ArrowRight"],"reactor>control":[28,128,"ArrowLeft"],"reactor>maintenance":[176,226,"ArrowDown"],"engineering>corridor":[176,30,"ArrowUp"],"engineering>maintenance":[322,128,"ArrowRight"],"maintenance>engineering":[28,128,"ArrowLeft"],"maintenance>reactor":[176,30,"ArrowUp"],"breakroom>corridor":[26,112,"ArrowLeft"],"cafe>parlor":[160,226,"ArrowDown"],"parlor>cafe":[192,30,"ArrowUp"] };
const adj = {}; for (const k of Object.keys(D)) { const [a, c] = k.split(">"); (adj[a] ??= []).push(c); }
function path(a, z) { const q = [[a]], seen = new Set([a]); while (q.length) { const p = q.shift(); if (p.at(-1) === z) return p; for (const n of adj[p.at(-1)] || []) if (!seen.has(n)) { seen.add(n); q.push([...p, n]); } } }
async function clear() { for (let i = 0; i < 6; i++) { const s = await st(); if (s.intro || ["dialogue", "brief", "intro", "still"].includes(s.mode)) await talkOut("on the way"); else break; } }
async function go(z) { await clear(); let s = await st(); const p = path(s.room, z); for (let i = 1; i < p.length; i++) { const [x, y, k] = D[p[i - 1] + ">" + p[i]]; await steer(x, y, 10); await clear(); if ((await st()).room === p[i - 1]) await through(k); await clear(); } s = await st(); if (s.room !== z) console.log("!! wanted", z, "at", JSON.stringify(s)); return s; }
const flags = () => page.evaluate(() => window.__controlsTest.getFlags());
const goals = () => page.evaluate(() => (document.querySelector("[data-testid=mission-board]")?.innerText ?? "").replace(/\s+/g, " "));
const next = () => page.evaluate(() => { const t = document.querySelector("[data-testid=instrument]")?.innerText ?? ""; return t.split(/NEXT STEP/i)[1]?.replace(/\s+/g, " ").trim() ?? ""; });
const say = async (l) => { const s = await st(); console.log(`  [${s.day}|${String(Math.floor(s.min / 60)).padStart(2, "0")}:${String(s.min % 60).padStart(2, "0")}|${s.room}|${s.mode}] ${l} | ${await goals()} | NEXT ${await next()}`); };
async function talkTo(who) { // find the person in this room by the prompt
  const pos = await page.evaluate((w) => { const n = window.__controlsTest.getNpcs?.() ?? null; return n; }, who); return pos; }
async function E(x, y, tol = 4) { await steer(x, y, tol); const l = await page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => e.children.length === 0 && /^E - |^E · /.test(e.textContent || "")).map((e) => e.textContent).join("|")); await page.keyboard.press("KeyE"); await page.waitForTimeout(700); return l; }
export { go, clear, flags, goals, next, say, E, path };

const POST = { holt:{control:[[120,140],[112,140],[230,210]],corridor:[[160,140]]}, marcus:{engineering:[[160,150],[200,150]],maintenance:[[232,168],[140,200]]}, priya:{engineering:[[240,150]],control:[[80,150]],reactor:[[64,180],[88,196]]}, tommy:{maintenance:[[208,160],[208,220],[180,160]],breakroom:[[160,150]]}, elena:{control:[[200,150]],gate:[[400,248],[220,248],[400,280]]}, mabel:{cafe:[[210,150]],parlor:[[80,160]]}, jordan:{breakroom:[[140,150]],cafe:[[100,170]],parlor:[[200,170]]} };
const LAST = { holt:"Holt", marcus:"Hale", priya:"Sharma", tommy:"Reyes", elena:"Voss", mabel:"Quinn", jordan:"Peck" };
export async function person(who) { const s = await st(); const spots = POST[who][s.room] || []; 
  for (const [px, py] of spots) for (const [dx, dy, k] of [[0,24,"ArrowUp"],[24,4,"ArrowLeft"],[-24,4,"ArrowRight"],[14,18,"ArrowUp"],[-14,18,"ArrowUp"]]) { await steer(px + dx, py + dy, 5); await page.keyboard.press(k); await page.waitForTimeout(140);
    const t = await words(); if (new RegExp("(Greet|Meet) " + LAST[who], "i").test(t)) { await page.keyboard.press("KeyE"); await page.waitForTimeout(500); if ((await st()).mode === "dialogue") { await talkOut("with " + who); return true; } } }
  console.log("  !! could not reach", who, "in", s.room); return false; }
