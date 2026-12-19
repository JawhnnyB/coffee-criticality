// Days 1–5 on one plant. Real keys. Log only friction 2–3 and screens whose words are not the PWR week's.
// setMinutes only after that day's job. No game-file edits. Room introductions are part of the walk: Space through them.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync } from "node:fs";

const PLANT = process.argv[2];
const BUTTON = { bwr: /BWR/, msr: /MSR|salt/i, pebble: /Pebble/ };
if (!BUTTON[PLANT]) throw new Error("plant must be bwr, msr, or pebble");
const URL = process.argv.find((a) => a.startsWith("http")) ?? "http://127.0.0.1:8080/";
const RESUME = process.argv.includes("--resume");
const DIR = `/tmp/cc-plant-${PLANT}`;
const SHOTS = `/tmp/cc-shots-${PLANT}`;
if (!RESUME) rmSync(DIR, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const rows = [];
const shots = [];

const WRONG = {
  bwr: /pressurizer|steam generator|\bSG\b|CRDM|rods from above|16 MPa|this site is a PWR|fuel assemblies|shuffle this in a week|Friday shuffle|fuel shuffle desk|program the fuel shuffle/i,
  pebble: /pressurizer|CRDM|rods from above|fuel assembl|control rod drive|this site is a PWR|16 MPa|loading sheet|shuffle this in a week|4\.5% — this site|Friday shuffle|fuel shuffle desk|program the fuel shuffle/i,
  msr: /pressurizer|steam generator|CRDM|fuel assembl|rods come out|rods from above|this site is a PWR|loading sheet|16 MPa|water chemistry|4\.5% — this site|Friday shuffle|fuel shuffle desk|program the fuel shuffle/i,
};

const browser = await chromium.launchPersistentContext(DIR, { viewport: { width: 1280, height: 720 } });
const page = browser.pages()[0] || await browser.newPage();
page.on("pageerror", (e) => console.log("PAGE", String(e).slice(0, 160)));

const T = async (f, ...a) => {
  for (let i = 0; i < 8; i++) {
    try {
      const v = await page.evaluate(([f, a]) => window.__controlsTest?.[f]?.(...a) ?? null, [f, a]);
      if (v !== null && v !== undefined) return v;
    } catch { /* between loads */ }
    await page.waitForTimeout(250);
  }
  return null;
};
const st = async () => {
  for (let i = 0; i < 8; i++) {
    try {
      const s = await page.evaluate(() => {
        const t = window.__controlsTest;
        if (!t?.getX) return null;
        return {
          x: Math.round(t.getX()), y: Math.round(t.getY()), room: t.getRoom(), mode: t.getMode(),
          day: t.getDay(), time: t.getTimeLabel(), obj: t.getObjective(), close: t.canClose(),
          beat: t.getRoomIntro()?.id ?? "",
        };
      });
      if (s) return s;
    } catch { /* */ }
    await page.waitForTimeout(250);
  }
  return { x: 0, y: 0, room: "?", mode: "?", day: 0, time: "?", obj: "", close: false, beat: "" };
};
async function body() {
  return page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 1100));
}
async function chip() {
  return page.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(" | "));
}
async function card() {
  return page.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText?.replace(/\s+/g, " ") ?? "");
}
function dump() {
  const csv = ["ms,game,screen,intent,happened,friction,words"];
  for (const r of rows) csv.push([r.ms, r.game, r.screen, r.intent, r.happened, r.friction, `"${(r.words || "").replace(/"/g, "'")}"`].join(","));
  writeFileSync(`/tmp/plant-${PLANT}.csv`, csv.join("\n") + "\n");
  writeFileSync(`/tmp/plant-${PLANT}.json`, JSON.stringify({ plant: PLANT, rows, shots }, null, 2));
}
async function row(intent, happened, friction, words = "") {
  const s = await st();
  const rec = { ms: Date.now() - t0, game: s.time, screen: `${s.mode}/${s.room}`, intent, happened, friction, words: (words || s.obj || "").replace(/\s+/g, " ").slice(0, 360) };
  rows.push(rec);
  console.log(`${(rec.ms / 1000).toFixed(1)} d${s.day} ${rec.screen} f${friction} ${intent} | ${happened}`);
  if (friction >= 2) {
    const name = `${PLANT}-${rows.length}-${intent.replace(/[^a-z0-9]+/gi, "-").slice(0, 28)}.png`;
    await page.screenshot({ path: `${SHOTS}/${name}`, timeout: 4000 }).catch(() => {});
  }
  dump();
}
async function noteWords(intent, text) {
  const hit = WRONG[PLANT].exec(text || "");
  shots.push({ intent, hit: hit ? hit[0] : "", text: (text || "").slice(0, 700) });
  if (hit) await row(intent, `PWR words on ${PLANT}: ${hit[0]}`, 2, text);
  else console.log(`ok ${intent}`);
}
const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
const press = async (k) => page.keyboard.press(k);
async function dismiss(mode, cap = 16) {
  for (let n = 0; n < cap; n++) {
    if ((await T("getMode")) !== mode) break;
    await press("Space");
    await page.waitForTimeout(150);
  }
}
async function absorb() {
  for (let guard = 0; guard < 5; guard++) {
    const beat = await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null);
    if (beat) {
      const lines = [];
      for (let i = 0; i < 30 && (await page.evaluate(() => window.__controlsTest?.getRoomIntro?.())); i++) {
        const line = await page.evaluate(() => document.querySelector(".intro-line")?.innerText?.replace(/\s+/g, " ") ?? "");
        if (line && !lines.includes(line)) lines.push(line);
        await press("Space");
        await page.waitForTimeout(160);
      }
      console.log("intro", (lines[0] || beat.id || "").slice(0, 140));
      await noteWords(`intro ${beat.id || ""}`, lines.join(" / "));
      continue;
    }
    if ((await T("getMode")) === "dialogue") {
      const said = [];
      for (let i = 0; i < 70; i++) {
        if ((await T("getMode")) !== "dialogue") break;
        if (await page.getByTestId("talk-choices").count()) {
          await page.waitForTimeout(220);
          await press("Digit1");
          await page.waitForTimeout(200);
          continue;
        }
        const line = await page.evaluate(() => document.querySelector(".dialogue-line")?.innerText?.replace(/\s+/g, " ") ?? "");
        if (line && !said.includes(line)) said.push(line);
        await press("Space");
        await page.waitForTimeout(120);
      }
      console.log("talk", (said[0] || "").slice(0, 120));
      await noteWords("someone spoke", said.join(" | "));
      continue;
    }
    const mode = await T("getMode");
    if (mode === "still" || mode === "pause") { await press("Escape"); await page.waitForTimeout(150); continue; }
    break;
  }
}
async function walkTo(tx, ty, tol = 10) {
  const start = await st();
  let last = start, stuck = 0, best = Math.hypot(tx - start.x, ty - start.y);
  for (let i = 0; i < 80; i++) {
    const s = await st();
    if (s.beat || s.mode !== "play" || s.room !== start.room) return s;
    const dx = tx - s.x, dy = ty - s.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s;
    if (dist + 8 < best) best = dist;
    else if (i > 18 && dist > best - 12) return s;
    let horiz = Math.abs(dx) >= Math.abs(dy);
    if (stuck >= 2) horiz = !horiz;
    const d = horiz ? dx : dy;
    const key = horiz ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp";
    if (stuck >= 4) { await hold(horiz ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight", 180); stuck = 0; }
    await hold(key, Math.min(220, 40 + Math.abs(d) * 6));
    const now = await st();
    stuck = Math.hypot(now.x - last.x, now.y - last.y) < 1.5 ? stuck + 1 : 0;
    last = now;
    if (stuck >= 8) return now;
  }
  return st();
}
const DOORS = {
  cafe: { east: [{ x: 304, y: 96, w: 16, h: 64 }, "gate"] },
  gate: { east: [{ x: 832, y: 144, w: 16, h: 64 }, "corridor"], west: [{ x: 192, y: 144, w: 16, h: 64 }, "cafe"] },
  corridor: { north: [{ x: 160, y: 0, w: 64, h: 16 }, "control"], south: [{ x: 160, y: 240, w: 64, h: 16 }, "engineering"] },
  engineering: { east: [{ x: 336, y: 96, w: 16, h: 64 }, "maintenance"], north: [{ x: 144, y: 0, w: 64, h: 16 }, "corridor"] },
  maintenance: { north: [{ x: 144, y: 0, w: 64, h: 16 }, "reactor"], west: [{ x: 0, y: 96, w: 16, h: 64 }, "engineering"] },
  reactor: { west: [{ x: 0, y: 96, w: 16, h: 64 }, "control"], maint: [{ x: 144, y: 240, w: 64, h: 16 }, "maintenance"] },
  control: { east: [{ x: 336, y: 96, w: 16, h: 64 }, "reactor"], south: [{ x: 144, y: 240, w: 64, h: 16 }, "corridor"] },
};
async function through(door, room) {
  const cx = door.x + door.w / 2, cy = door.y + door.h / 2;
  const vertical = door.w > door.h;
  const key = vertical ? (cy < 80 ? "ArrowUp" : "ArrowDown") : cx < 80 ? "ArrowLeft" : "ArrowRight";
  const side = vertical ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  if (room === "cafe") await walkTo(152, 140, 18);
  const inside = vertical ? { x: cx, y: cy < 80 ? 70 : cy - 28 } : { x: cx < 100 ? 48 : cx - 28, y: cy };
  let s = await walkTo(inside.x, inside.y, 16);
  if (s.beat || s.mode !== "play") return s;
  for (let i = 0; i < 26 && s.room === room && !s.beat && s.mode === "play"; i++) {
    await hold(key, 160);
    if (i % 5 === 4) await hold(side[Math.floor(i / 5) % 2], 80);
    s = await st();
  }
  if (s.room === room) console.log(`stuck ${room} at ${s.x},${s.y} mode ${s.mode} beat ${s.beat} facing ${key}`);
  return s;
}
async function to(dest) {
  for (let guard = 0; guard < 12; guard++) {
    let s = await st();
    if (s.mode === "brief") { await noteWords(`day ${s.day} card`, await body()); await dismiss("brief", 12); continue; }
    if (s.mode === "intro") { await noteWords("cold open", await body()); await dismiss("intro", 16); continue; }
    await absorb();
    s = await st();
    if (s.room === dest && s.mode === "play" && !s.beat) return true;
    const q = [[s.room]];
    const seen = new Set([s.room]);
    let path = null;
    while (q.length) {
      const pth = q.shift();
      const at = pth[pth.length - 1];
      if (at === dest) { path = pth; break; }
      for (const pair of Object.values(DOORS[at] || {})) {
        if (!seen.has(pair[1])) { seen.add(pair[1]); q.push(pth.concat(pair[1])); }
      }
    }
    if (!path || path.length < 2) { console.log(`no path ${s.room} -> ${dest} mode ${s.mode}`); return false; }
    const hit = Object.values(DOORS[path[0]] || {}).find((p) => p[1] === path[1]);
    if (!hit) return false;
    console.log(`door ${path[0]} -> ${path[1]} from ${s.x},${s.y}`);
    await through(hit[0], path[0]);
    await absorb();
    if ((await st()).room !== path[1] && guard > 8) return false;
  }
  return (await st()).room === dest;
}
async function seek(test, keys, n = 14) {
  let c = await chip();
  for (let i = 0; i < n && !test(c) && (await T("getMode")) === "play"; i++) {
    await hold(keys[i % keys.length], 110);
    await page.waitForTimeout(50);
    c = await chip();
  }
  return c;
}
async function closeDay(why, mins = 1000) {
  const s = await st();
  await row("setMinutes", `setup after the job (${why}). was ${s.time}`, 0, `setMinutes(${mins})`);
  await T("setMinutes", mins);
  await hold("ArrowRight", 140);
  const btn = page.getByTestId("close-shift");
  if (!(await btn.count())) { await row("close", "button missing", 3, (await st()).obj); return false; }
  await btn.click();
  await page.waitForTimeout(600);
  if ((await T("getMode")) !== "eod") { await row("close", `mode ${await T("getMode")}`, 2, why); return false; }
  await page.getByTestId("eod-next").click();
  await page.waitForTimeout(500);
  await row("next morning", `left ${why}`, 0, (await st()).obj);
  return true;
}
async function setRange(id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.querySelector(`[data-testid="${id}"]`);
    if (!el) return;
    const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value");
    desc?.set?.call(el, String(value));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, [id, value]);
}
async function finishDesk() {
  await noteWords("friday desk", `${await T("getMode")} || ${await chip()} || ${await body()}`);
  for (let i = 0; i < 12; i++) {
    const n = page.getByTestId("tip-node-" + i);
    if (await n.count()) await n.click({ timeout: 1000 }).catch(() => {});
  }
  const pass = page.getByTestId("pass-slider");
  if (await pass.count()) {
    await setRange("pass-slider", 15);
    await setRange("burnup-slider", 90);
  }
  const feed = page.getByTestId("salt-feed");
  if (await feed.count()) {
    await setRange("salt-feed", 2.2);
    await setRange("salt-sparge", 0.55);
    await setRange("salt-cleanup", 0.01);
  }
  await page.waitForTimeout(200);
  const sign = page.locator("[data-testid$='-sign']").first();
  if (await sign.count() && await sign.isEnabled()) await sign.click();
  else await row("friday sign", "sign stayed disabled", 2, await body());
  await page.waitForTimeout(400);
}

await page.goto(URL);
await page.waitForTimeout(4500);
if (RESUME) {
  let found = false;
  for (let i = 0; i < 20 && !found; i++) {
    if (await page.getByTestId("continue-shift").count()) found = true;
    else await page.waitForTimeout(400);
  }
  const btn = page.getByTestId("continue-shift");
  const disabled = found ? await btn.isDisabled() : true;
  console.log("continue", found, "disabled", disabled, (await body()).slice(0, 180));
  if (!found || disabled) { await browser.close(); process.exit(1); }
  await btn.click();
  await page.waitForTimeout(800);
  console.log("resumed", JSON.stringify(await st()));
} else {
await page.getByTestId("new-shift").click();
await page.waitForTimeout(400);
const desk = page.getByRole("button", { name: "Continue to the desktop" });
if (await desk.count()) { await desk.click(); await page.waitForTimeout(300); }
await page.getByTestId("task-start-shift").click();
await page.waitForTimeout(400);
await page.mouse.click(735, 280);
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Continue" }).first().click();
await page.waitForTimeout(300);

for (let i = 0; i < 8; i++) {
  const cont = page.getByTestId("builder-continue");
  const sign = page.getByRole("button", { name: "Sign the unit" });
  if (await page.getByRole("button", { name: BUTTON[PLANT] }).count()) {
    await page.getByRole("button", { name: BUTTON[PLANT] }).first().click();
    await page.waitForTimeout(200);
  }
  const text = await body();
  await noteWords(`builder ${i + 1}`, text);
  if (await sign.count() && !(await cont.count())) { await sign.click(); break; }
  if (!(await cont.count())) break;
  await cont.click();
  await page.waitForTimeout(250);
}
await page.waitForTimeout(600);
if ((await T("getMode")) === "intro") { await noteWords("cold open", await body()); await dismiss("intro", 18); }
if ((await T("getMode")) === "brief") { await noteWords("day 1 card", await body()); await dismiss("brief", 12); }
}

async function hallWords() {
  if (!(await to("reactor"))) { await row("hall", `could not reach the reactor from ${(await st()).room}`, 3); return; }
  await noteWords("reactor hall", `${await chip()} || ${await card()} || ${await body()}`);
  await press("KeyE");
  await page.waitForTimeout(300);
  if ((await T("getMode")) === "still") {
    await noteWords("hall still", await body());
    await press("Escape");
  }
}

if ((await st()).day <= 1) {
if ((await st()).mode === "brief") await dismiss("brief", 8);
await hallWords();
if (await to("control")) {
  await walkTo(80, 148, 14);
  let c = await seek((t) => /Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowUp"]);
  if (!/Board A/.test(c) || /Holt/.test(c)) {
    await walkTo(188, 130, 12);
    c = await seek((t) => /Paper log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
  }
  console.log("valve chip", c, "at", JSON.stringify(await st()));
  await press("KeyP");
  await page.waitForTimeout(400);
  if ((await T("getMode")) !== "incident") { await press("KeyE"); await page.waitForTimeout(300); }
  if ((await T("getMode")) === "incident") {
    await noteWords("valve card", await body());
    await press("KeyP");
    await page.waitForTimeout(300);
    await absorb();
  } else await row("valve", `mode ${await T("getMode")} chip ${c} at ${(await st()).x},${(await st()).y}`, 2, (await st()).obj);
  await walkTo(190, 186, 16);
  await walkTo(190, 104, 12);
  c = await seek((t) => /Academy/.test(t), ["ArrowRight", "ArrowUp", "ArrowRight"]);
  if (/Academy/.test(c)) { await press("KeyE"); await page.waitForTimeout(300); }
  if ((await T("getMode")) === "academy") { await noteWords("academy", await body()); await press("Escape"); }
  else await row("academy", `chip ${await chip()} at ${(await st()).x},${(await st()).y}`, 2, (await st()).obj);
}
{
  const res = await T("getResidue");
  const flags = await T("getFlags");
  if ((res?.valve === "caught" || res?.valve === "hid") && flags?.academy) await closeDay("day 1 valve and academy");
  else await row("day 1", `valve ${res?.valve} academy ${!!flags?.academy} room ${(await st()).room}`, 3, (await st()).obj);
}
}

if ((await st()).day === 2) {
  if ((await st()).mode === "brief") { await noteWords("day 2 card", await body()); await dismiss("brief", 10); }
  if (await to("maintenance")) {
    await absorb();
    await walkTo(40, 72, 12);
    console.log("lane a", JSON.stringify(await st()));
    await walkTo(240, 72, 14);
    console.log("lane b", JSON.stringify(await st()));
    await walkTo(262, 112, 12);
    console.log("lane c", JSON.stringify(await st()));
    if ((await st()).x < 220) {
      await hold("ArrowUp", 700);
      await hold("ArrowRight", 1800);
      await hold("ArrowDown", 350);
      console.log("lane hold", JSON.stringify(await st()));
    }
    let c = await seek((t) => /LOTOTO|lockout|Pump/.test(t) && !/Tommy/.test(t), ["ArrowUp", "ArrowLeft", "ArrowRight"]);
    if (!/LOTOTO|lockout|Pump/.test(c)) {
      await walkTo(300, 170, 14);
      await walkTo(268, 136, 12);
      c = await seek((t) => /LOTOTO|lockout|Pump/.test(t) && !/Tommy/.test(t), ["ArrowUp", "ArrowDown", "ArrowLeft"]);
    }
    console.log("lockout chip", c, JSON.stringify(await st()));
    if (/LOTOTO|lockout|Pump/.test(c) && !/Tommy/.test(c)) {
      await press("KeyE");
      await page.waitForTimeout(400);
    }
    if ((await T("getMode")) === "dialogue") await absorb();
    if ((await T("getMode")) === "still") { await press("Escape"); await page.waitForTimeout(150); }
    const start = page.getByRole("button", { name: "Start hunt" });
    if (await start.count()) {
      await noteWords("lockout board", await body());
      await start.click();
      await page.waitForTimeout(200);
      const hit = await page.evaluate(() => {
        const c = document.querySelector("[data-testid=maint-canvas]");
        if (!c) return null;
        const ctx = c.getContext("2d");
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let best = null;
        for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
          const i = (y * c.width + x) * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if (r > 180 && g > 60 && g < 160 && b < 90 && r > g + 40) {
            const score = r - b;
            if (!best || score > best.score) best = { x, y, score };
          }
        }
        const box = c.getBoundingClientRect();
        if (!best) return null;
        return { x: box.x + (best.x / c.width) * box.width, y: box.y + (best.y / c.height) * box.height };
      });
      if (hit) await page.mouse.click(hit.x, hit.y);
      await page.waitForTimeout(300);
      const back = page.getByRole("button", { name: "Back to the wing" });
      if (await back.count()) { await noteWords("lockout result", await body()); await back.click(); }
    } else await row("lockout", `no hunt. chip ${await chip()} mode ${await T("getMode")}`, 2);
  }
  if ((await T("getFlags"))?.maint) await closeDay("day 2 lockout");
  else await row("day 2", "maint not done", 3, (await st()).obj);
}

if ((await st()).day === 3) {
  if ((await st()).mode === "brief") { await noteWords("day 3 card", await body()); await dismiss("brief", 10); }
  if (await to("maintenance")) {
    await absorb();
    for (const [x, y] of [[36, 70], [160, 70], [220, 70], [232, 142]]) {
      if ((await st()).room !== "maintenance") break;
      await walkTo(x, y, 14);
    }
    let c = await seek((t) => /Dose|sticker/.test(t) && !/Tommy/.test(t), ["ArrowUp", "ArrowLeft", "ArrowDown"]);
    console.log("dose chip", c, JSON.stringify(await st()));
    if (/Dose|sticker/.test(c)) {
      await press("KeyE");
      await page.waitForTimeout(250);
      if ((await T("getMode")) !== "incident") { await press("KeyR"); await page.waitForTimeout(250); }
    }
    if ((await T("getMode")) === "incident") {
      await noteWords("dose card", await body());
      const report = page.getByTestId("call-report");
      if (await report.count()) await report.click();
      else await press("KeyR");
      await page.waitForTimeout(400);
      await absorb();
    } else await row("dose", `chip ${c} at ${(await st()).x},${(await st()).y} mode ${await T("getMode")}`, 2);
  }
  const res = await T("getResidue");
  if (res?.dose === "caught" || res?.dose === "hid") await closeDay("day 3 dose");
  else await row("day 3", `dose ${res?.dose}`, 3);
}

if ((await st()).day === 4) {
  if ((await st()).mode === "brief") { await noteWords("day 4 card", await body()); await dismiss("brief", 10); }
  if (await to("control")) {
    await absorb();
    await walkTo(188, 130, 14);
    const c = await seek((t) => /log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    console.log("log chip", c, JSON.stringify(await st()));
    if (/log|Board/.test(c) && !/Holt/.test(c)) await press("KeyE");
    await page.waitForTimeout(250);
    if ((await T("getMode")) !== "incident") { await press("KeyR"); await page.waitForTimeout(250); }
    if ((await T("getMode")) === "incident") {
      await noteWords("log card", await body());
      const report = page.getByTestId("call-report");
      if (await report.count()) await report.click();
      else await press("KeyR");
      await page.waitForTimeout(400);
      await absorb();
    } else if ((await T("getMode")) === "dialogue") await absorb();
    else await row("log", `chip ${c} mode ${await T("getMode")}`, 2);
  }
  const res = await T("getResidue");
  if (res?.log === "caught" || res?.log === "hid") await closeDay("day 4 log");
  else await row("day 4", `log ${res?.log}`, 3);
}

if ((await st()).day === 5) {
  if ((await st()).mode === "brief") { await noteWords("day 5 card", await body()); await dismiss("brief", 10); }
  await noteWords("friday next step", `${await card()} || chip ${await chip()} || obj ${(await st()).obj}`);
  if (await to("engineering")) {
    await absorb();
    await walkTo(96, 150, 16);
    let c = await seek((t) => /desk|shuffle|TIP|Fuel|pebble|salt/i.test(t) && !/Marcus|Priya/.test(t), ["ArrowUp", "ArrowLeft", "ArrowRight"]);
    await noteWords("desk chip", c);
    if (/desk|shuffle|TIP|Fuel|pebble|salt/i.test(c)) await press("KeyE");
    await page.waitForTimeout(500);
    if ((await T("getMode")) === "dialogue") { await absorb(); await press("KeyE"); await page.waitForTimeout(400); }
    if ((await T("getMode")) === "shuffle") await finishDesk();
    else await row("friday desk", `mode ${await T("getMode")} chip ${await chip()} at ${(await st()).x},${(await st()).y}`, 2);
  }
  if ((await T("getFlags"))?.shuffle) await closeDay("day 5 desk");
  else await row("day 5", `desk did not finish. mode ${await T("getMode")}`, 3, await body());
}

console.log("PLANT_DONE", PLANT, "rows", rows.length, "day", (await st()).day, "mode", await T("getMode"));
dump();
writeFileSync(`notes-${PLANT}.json`, JSON.stringify({ plant: PLANT, shots, final: await st() }, null, 2));
for (const name of readdirSync(SHOTS)) copyFileSync(`${SHOTS}/${name}`, name);
await browser.close();
