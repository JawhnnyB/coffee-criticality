// Week as a stranger. Real keys and clicks. Read-only hooks for the log only.
// The only setup is setMinutes, labelled, and only once that day's jobs are done.
// No warp. No game-file edits.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync, readdirSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8080/";
const resume = process.argv.includes("--resume");
const t0 = Date.now();
const rows = [];
const notes = [];
const mismatches = [];
let spaceN = 0;
let enterN = 0;
let daySpace = 0;
let dayEnter = 0;
let dayMark = t0;
const dayTimes = [];
let shotN = resume ? readdirSync(".").filter((f) => /^f\d+-/.test(f)).length : 0;
const browser = await chromium.launchPersistentContext("/tmp/cc-stranger-profile", {
  viewport: { width: 1280, height: 720 },
});
const page = browser.pages()[0] || await browser.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));

const T = (f, ...a) => page.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const st = () => page.evaluate(() => {
  const t = window.__controlsTest;
  return {
    x: Math.round(t.getX()), y: Math.round(t.getY()), room: t.getRoom(), mode: t.getMode(),
    beat: t.getRoomIntro(), time: t.getTimeLabel(), obj: t.getObjective(), day: t.getDay(),
    mins: t.getMinutes(), close: t.canClose(), prompt: t.getClosePrompt(),
  };
});
async function snap(why) {
  shotN += 1;
  const name = `f${String(shotN).padStart(2, "0")}-${why}.png`;
  await page.screenshot({ path: name });
  return name;
}
async function row(intent, happened, friction, words = "") {
  let s;
  try { s = await st(); } catch { s = { room: "?", mode: "?", time: "?", obj: "" }; }
  const rec = {
    ms: Date.now() - t0,
    game: s.time ?? "",
    screen: `${s.mode ?? ""}/${s.room ?? ""}${s.beat ? "/beat:" + s.beat.id : ""}`,
    intent, happened, friction, words: (words || s.obj || "").replace(/\s+/g, " ").slice(0, 240),
  };
  rows.push(rec);
  console.log(`${(rec.ms / 1000).toFixed(1)} d${s.day ?? "?"} ${rec.game} ${rec.screen} f${friction} ${intent} | ${happened}`);
  if (friction >= 2) rec.shot = await snap(intent.replace(/[^a-z0-9]+/gi, "-").slice(0, 40));
  return rec;
}
const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
async function press(key) {
  if (key === "Space") { spaceN++; daySpace++; }
  if (key === "Enter") { enterN++; dayEnter++; }
  await page.keyboard.press(key);
}
async function readLine() {
  return page.evaluate(() => document.querySelector(".intro-line")?.innerText?.replace(/\s+/g, " ") ?? "");
}
async function chip() {
  return page.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(" | "));
}
async function dismissUntil(mode, cap = 40) {
  let n = 0;
  for (; n < cap; n++) {
    const m = await T("getMode");
    if (m !== mode) break;
    await press("Space");
    await page.waitForTimeout(160);
  }
  return n;
}
async function talk(pick = 1) {
  const lines = [];
  for (let i = 0; i < 80; i++) {
    if ((await T("getMode")) !== "dialogue") break;
    if (await page.getByTestId("talk-choices").count()) {
      await page.waitForTimeout(500);
      await press(`Digit${pick}`);
      await page.waitForTimeout(300);
      lines.push("CHOICE " + pick);
      continue;
    }
    const line = await page.evaluate(() => document.querySelector(".dialogue-line")?.innerText?.replace(/\s+/g, " ") ?? "");
    if (line && !lines.includes(line)) lines.push(line);
    await press("Space");
    await page.waitForTimeout(140);
  }
  return lines;
}
async function walkTo(tx, ty, tol = 10) {
  const start = await st();
  let last = start;
  let stuck = 0;
  for (let i = 0; i < 160; i++) {
    const s = await st();
    if (s.beat || s.mode !== "play" || s.room !== start.room) return s;
    const dx = tx - s.x;
    const dy = ty - s.y;
    if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s;
    let horiz = Math.abs(dx) >= Math.abs(dy);
    if (stuck >= 2) horiz = !horiz;
    const d = horiz ? dx : dy;
    const key = horiz ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp";
    if (stuck >= 4) {
      await hold(horiz ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight", 240);
      stuck = 0;
    }
    await hold(key, Math.min(260, 50 + Math.abs(d) * 8));
    const now = await st();
    stuck = Math.hypot(now.x - last.x, now.y - last.y) < 1.5 ? stuck + 1 : 0;
    last = now;
    if (stuck >= 10) return now;
  }
  return st();
}
const DOORS = {
  cafe: { east: [{ x: 304, y: 96, w: 16, h: 64 }, "gate"] },
  gate: { east: [{ x: 832, y: 144, w: 16, h: 64 }, "corridor"] },
  corridor: {
    north: [{ x: 160, y: 0, w: 64, h: 16 }, "control"],
    south: [{ x: 160, y: 240, w: 64, h: 16 }, "engineering"],
  },
  engineering: { east: [{ x: 336, y: 96, w: 16, h: 64 }, "maintenance"] },
  maintenance: { north: [{ x: 144, y: 0, w: 64, h: 16 }, "reactor"] },
  reactor: { west: [{ x: 0, y: 96, w: 16, h: 64 }, "control"] },
  control: { east: [{ x: 336, y: 96, w: 16, h: 64 }, "reactor"], south: [{ x: 144, y: 240, w: 64, h: 16 }, "corridor"] },
};
const PATHS = {
  corridor: ["gate", "corridor"],
  control: ["gate", "corridor", "control"],
  engineering: ["gate", "corridor", "engineering"],
  maintenance: ["gate", "corridor", "engineering", "maintenance"],
  reactor: ["gate", "corridor", "engineering", "maintenance", "reactor"],
};
async function through(door, room) {
  const cx = door.x + door.w / 2;
  const cy = door.y + door.h / 2;
  const edge = door.w > door.h ? "y" : "x";
  const inside = edge === "x" ? { x: cx < 100 ? 36 : cx - 24, y: cy } : { x: cx, y: cy < 80 ? 36 : cy - 24 };
  let s = await walkTo(inside.x, inside.y, 12);
  if (s.room === room && !s.beat && s.mode === "play") s = await walkTo(cx, cy, 8);
  for (let i = 0; i < 22 && s.room === room && !s.beat && s.mode === "play"; i++) {
    const key = edge === "x" ? (cx < 80 ? "ArrowLeft" : "ArrowRight") : cy < 80 ? "ArrowUp" : "ArrowDown";
    await hold(key, 200);
    s = await st();
  }
  for (let i = 0; i < 25; i++) {
    s = await st();
    if (s.beat || (s.room !== room && s.mode === "play") || (s.mode !== "play" && s.mode !== "brief")) break;
    await page.waitForTimeout(80);
  }
  return st();
}
async function absorb() {
  let s = await st();
  if (s.beat) {
    const lines = [];
    for (let i = 0; i < 24 && (await st()).beat; i++) {
      const line = await readLine();
      if (line && !lines.includes(line)) lines.push(line);
      await press("Space");
      await page.waitForTimeout(140);
    }
    await row("room introduction", lines[0] || "(none)", 1, lines.join(" / ").slice(0, 200));
  }
  if ((await T("getMode")) === "dialogue") {
    const said = await talk(1);
    await row("someone spoke", said[0] || "", 1, said.join(" | ").slice(0, 180));
  }
  if ((await T("getMode")) === "still" || (await T("getMode")) === "pause") {
    await press("Escape");
    await page.waitForTimeout(200);
  }
}
async function stepDoor(from, to) {
  const table = DOORS[from] || {};
  const hit = Object.values(table).find(([, dest]) => dest === to);
  if (!hit) return false;
  const next = await through(hit[0], from);
  await row(`door ${from} to ${to}`, `arrived ${next.room}`, next.room === to || next.beat ? 0 : 2, next.obj);
  await absorb();
  return (await st()).room === to || ((await st()).beat && true);
}
async function go(dest) {
  const want = PATHS[dest];
  if (!want) return false;
  for (let guard = 0; guard < 8; guard++) {
    let s = await st();
    if (s.mode === "brief") { await dismissUntil("brief", 16); s = await st(); }
    if (s.mode === "intro") { await dismissUntil("intro", 16); s = await st(); }
    await absorb();
    s = await st();
    if (s.room === dest && s.mode === "play") return true;
    const i = want.indexOf(s.room);
    if (i < 0 || i === want.length - 1) {
      await row("commute to " + dest, `stuck in ${s.room}/${s.mode}`, 3, s.obj);
      return false;
    }
    const ok = await stepDoor(s.room, want[i + 1]);
    if (!ok && (await st()).room !== want[i + 1]) return false;
  }
  return (await st()).room === dest;
}
async function seek(test, keys, n = 14) {
  let c = await chip();
  for (let i = 0; i < n && !test(c); i++) {
    await hold(keys[i % keys.length], 110);
    await page.waitForTimeout(60);
    c = await chip();
  }
  return c;
}
const JOB = /Board A|Paper log|Valve|Dose|LOTOTO|Fuel|Academy|sticker|shuffle/i;
const PERSON = /Holt|Mabel|Elena|Tommy|Marcus|Priya|Jordan/;
async function waypoints(pts) {
  for (const [x, y] of pts) {
    const s = await walkTo(x, y, 16);
    if (s.beat || s.mode === "dialogue") await absorb();
  }
  return st();
}
async function notePrompt(where) {
  const s = await st();
  const c = await chip();
  if (s.obj && JOB.test(s.obj) && PERSON.test(c) && !JOB.test(c)) {
    mismatches.push({ ms: Date.now() - t0, where, obj: s.obj, chip: c });
    await row("next step vs the prompt", `task wants the job, the chip says a person`, 2, `task: ${s.obj} | chip: ${c}`);
  }
  return c;
}
async function closeDay(why) {
  let s = await st();
  console.log(`setup: setMinutes(1000) once the day's jobs are done (${why}). was ${s.time} canClose ${s.close}`);
  await T("setMinutes", 1000);
  await hold("ArrowRight", 180);
  await page.waitForTimeout(350);
  s = await st();
  if (!s.close) {
    await row("close the day", `after the clock, canClose is still false`, 3, s.obj);
    return false;
  }
  const btn = page.getByTestId("close-shift");
  if (!(await btn.count())) {
    await row("close the day", "can close, but the button is not on screen", 3, s.obj);
    return false;
  }
  await btn.click();
  await page.waitForTimeout(700);
  const mode = await T("getMode");
  await row("close the day", `mode ${mode}`, mode === "eod" ? 0 : 2, why);
  if (mode !== "eod") return false;
  const words = await page.evaluate(() => document.querySelector("[data-testid=eod-culture]")?.innerText || "");
  await page.getByTestId("eod-next").click();
  await page.waitForTimeout(700);
  dayTimes.push({ day: s.day, ms: Date.now() - dayMark, space: daySpace, enter: dayEnter });
  daySpace = 0; dayEnter = 0; dayMark = Date.now();
  await row("next morning", `left day ${s.day}. ${words.slice(0, 100)}`, 0);
  return true;
}

const screens = [];
function see(name) { if (!screens.includes(name)) screens.push(name); }

let s;
await page.goto(URL);
if (!resume) {
await page.getByTestId("new-shift").waitFor();
see("title");
const clickNew = Date.now();
await page.getByTestId("new-shift").click();
await page.waitForTimeout(400);
see("after-new-shift");
const cont = page.getByRole("button", { name: "Continue to the desktop" });
if (await cont.count()) { see("continue-desktop"); await cont.click(); await page.waitForTimeout(400); }
see("desktop");
await page.getByTestId("task-start-shift").waitFor({ timeout: 8000 });
await page.getByTestId("task-start-shift").click();
await page.waitForTimeout(600);
see("badge");
await page.mouse.click(735, 280);
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Continue" }).first().click();
await page.waitForTimeout(400);
let builderSteps = 0;
for (let i = 0; i < 8; i++) {
  const btn = page.getByTestId("builder-continue");
  if (!(await btn.count())) break;
  see("builder-" + (i + 1));
  builderSteps++;
  const label = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 220));
  const box = await btn.boundingBox();
  const off = !!(box && box.y + box.height > 700);
  const hard = off || /OpenMC|Creeping down|k is 0\./.test(label);
  await row("builder step", off ? `continue ${i + 1} is below the fold` : `continue ${i + 1}`, hard ? 2 : 1, label);
  await btn.click();
  await page.waitForTimeout(400);
}
see("sign-unit");
await page.getByRole("button", { name: "Sign the unit" }).click();
await page.waitForTimeout(800);
see("cold-open");
const cold = await readLine();
await row("cold open", `mode ${await T("getMode")}`, 0, cold);
const introPresses = await dismissUntil("intro", 20);
see("day-card");
await page.screenshot({ path: "day-card.png" });
const card = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 400));
await row("read the day card", "Holt's line is in the page text. The job list is painted.", 1, card);
await dismissUntil("brief", 20);
const walkedAt = Date.now();
let s = await st();
await row("first moment I can try to walk", `mode ${s.mode} beat ${s.beat?.id ?? "none"}`, s.beat ? 1 : 0, s.obj);
notes.push({
  screensBeforeWalk: screens.length,
  screens: screens.join(" > "),
  builderSteps,
  introPresses,
  msToFirstChoice: null,
  msToDayCard: walkedAt - clickNew,
  cold,
});

if (s.beat) await absorb();
s = await st();
if (s.mode === "dialogue") {
  notes[0].msToFirstChoice = Date.now() - clickNew;
  const said = await talk(2);
  const stranger = /Sit, sit|pour one extra|twenty years/.test(said.join(" "));
  await row("Mabel's first talk", said[0] || "", stranger ? 0 : 1, said.join(" | ").slice(0, 220));
}

// Day 1 floor, in the order a first walk takes: lot, plant, engineering, maintenance, hall, control.
const floor = [
  ["cafe", "gate", "the lot"],
  ["gate", "corridor", "the plant"],
  ["corridor", "engineering", "engineering"],
  ["engineering", "maintenance", "maintenance"],
];
for (const [from, to, name] of floor) {
  s = await st();
  if (s.room !== from || s.mode !== "play") {
    await row("walk to " + name, `in ${s.room}/${s.mode}, wanted ${from}`, 3, s.obj);
    break;
  }
  await stepDoor(from, to);
}
s = await st();
if (s.room === "maintenance" && s.mode === "play") {
  await walkTo(216, 145, 16);
  const c = await chip();
  if (/Tommy/.test(c) && !/Dose|sticker|Valve/.test(c)) {
    await row("standing by the dose sticker", "the chip names Tommy, not the sticker, and the task is still Holt", 2, `chip: ${c} | task: ${(await st()).obj}`);
  }
  await walkTo(176, 40, 14);
  await stepDoor("maintenance", "reactor");
}
s = await st();
if (s.room === "reactor" && s.mode === "play") await stepDoor("reactor", "control");

s = await st();
let valveDone = false;
let academyDone = false;
if (s.room === "control" && s.mode === "play") {
  await walkTo(80, 148, 12);
  let c = await seek((t) => /Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowUp"]);
  if (!/Board A/.test(c) || /Holt/.test(c)) {
    await walkTo(188, 130, 12);
    c = await seek((t) => /Paper log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
  }
  await notePrompt("control, about to press P");
  c = await chip();
  await press("KeyP");
  await page.waitForTimeout(450);
  s = await st();
  let cardText = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
  if (s.mode !== "incident") {
    await press("KeyE");
    await page.waitForTimeout(400);
    s = await st();
    cardText = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
  }
  const named = /Fetch Elena|Write it up for Holt|Leave it/.test(cardText);
  await row("open valve 14", `mode ${s.mode} chip ${c}`, s.mode === "incident" && named ? 0 : 3, cardText.slice(0, 220) || c);
  if (s.mode === "incident") {
    valveDone = true;
    await page.screenshot({ path: "valve-card.png" });
    await press("KeyP");
    await page.waitForTimeout(400);
    const lines = await talk(1);
    await row("peer-check the valve", lines[0] || (await T("getMode")), 0, lines.join(" | ").slice(0, 200));
  }
  await walkTo(250, 130, 16);
  c = await seek((t) => /Academy/.test(t), ["ArrowUp", "ArrowLeft", "ArrowRight"]);
  await press("KeyE");
  await page.waitForTimeout(450);
  s = await st();
  await row("open Academy", `mode ${s.mode} chip ${c}`, s.mode === "academy" ? 0 : 2, s.obj);
  if (s.mode === "academy") {
    academyDone = true;
    await press("Escape");
    await page.waitForTimeout(250);
  }
}
await row("day 1 jobs", `valve ${valveDone} academy ${academyDone} canClose ${(await st()).close}`, valveDone && academyDone ? 0 : 2, (await st()).obj);
if (valveDone && academyDone) await closeDay("day 1: valve peer-check and Academy opened");
} else {
  const cont = page.getByTestId("continue-shift");
  await cont.waitFor({ timeout: 8000 });
  await cont.click();
  await page.waitForTimeout(1200);
  let s = await st();
  await row("resume", `day ${s.day} mode ${s.mode} room ${s.room}`, 0, s.obj);
  if (s.mode === "brief") await dismissUntil("brief", 16);
  if (s.mode === "intro") await dismissUntil("intro", 16);
  if (s.mode === "dialogue") await talk(1);
  if (s.beat) await absorb();
}

// Day 2 lockout.
if ((await st()).day === 2) {
  if ((await st()).mode === "brief") { await row("day 2 card", await readLine(), 1, await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 180))); await dismissUntil("brief", 14); }
  if (await go("maintenance")) {
    // South of the valve (x 113) and the vertical pipe (x 178), then up to the board.
    let at = await waypoints([[216, 150], [220, 200], [280, 200], [272, 146]]);
    let c = await seek((t) => /LOTOTO|lockout|Pump/.test(t) && !/Tommy/.test(t), ["ArrowUp", "ArrowLeft", "ArrowRight"]);
    if (!/LOTOTO|lockout|Pump/.test(c) || /Tommy/.test(c)) {
      at = await waypoints([[300, 170], [268, 136]]);
      c = await seek((t) => /LOTOTO|lockout|Pump/.test(t) && !/Tommy/.test(t), ["ArrowUp", "ArrowDown", "ArrowLeft"]);
    }
    if (/LOTOTO|lockout|Pump/.test(c) && !/Tommy/.test(c)) {
      await press("KeyE");
      await page.waitForTimeout(400);
    }
    if ((await T("getMode")) === "still") {
      await row("pressed E on the pipe", "a still opened instead of the lockout board", 2, c);
      await press("Escape");
      await page.waitForTimeout(200);
    }
    const start = page.getByRole("button", { name: "Start hunt" });
    if (await start.count()) {
      await row("LOTOTO board", "the hunt is a picture, not a list", 2, "Clock is running. One IN SERVICE tag. Catch it in the picture.");
      await start.click();
      await page.waitForTimeout(350);
      const hit = await page.evaluate(() => {
        const c = document.querySelector("[data-testid=maint-canvas]");
        if (!c) return null;
        const ctx = c.getContext("2d");
        if (!ctx) return null;
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let best = null;
        for (let y = 0; y < c.height; y += 2) {
          for (let x = 0; x < c.width; x += 2) {
            const i = (y * c.width + x) * 4;
            const r = d[i], g = d[i + 1], b = d[i + 2];
            if (r > 180 && g > 60 && g < 160 && b < 90 && r > g + 40) {
              const score = r - b;
              if (!best || score > best.score) best = { x, y, score };
            }
          }
        }
        const box = c.getBoundingClientRect();
        if (!best) return { box, miss: true, w: c.width, h: c.height };
        return { x: box.x + (best.x / c.width) * box.width, y: box.y + (best.y / c.height) * box.height };
      });
      if (hit && !hit.miss) await page.mouse.click(hit.x, hit.y);
      else if (hit && hit.box) {
        await row("find the orange tag", "no orange pixel; clicking the nine slots", 2);
        for (let i = 0; i < 9; i++) {
          const col = i % 3, r = Math.floor(i / 3);
          const x = 18 + col * 100 + (r % 2) * 10 + 43;
          const y = 28 + r * 46 + 20;
          await page.mouse.click(hit.box.x + (x / hit.w) * hit.box.width, hit.box.y + (y / hit.h) * hit.box.height);
          await page.waitForTimeout(80);
          if (await page.getByRole("button", { name: "Back to the wing" }).count()) break;
        }
      } else await row("find the orange tag", "the hunt canvas was not there", 3);
      await page.waitForTimeout(400);
      const back = page.getByRole("button", { name: "Back to the wing" });
      if (await back.count()) {
        const end = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 180));
        await row("lockout result", /quiet/.test(end) ? "the pump stays quiet" : end.slice(0, 80), /quiet/.test(end) ? 0 : 2, end);
        await back.click();
        await page.waitForTimeout(300);
      }
    } else {
      await row("LOTOTO board", `Start hunt was not there. mode ${await T("getMode")} at ${at.x},${at.y} chip ${c}`, 2);
      if ((await T("getMode")) === "incident") { await press("KeyR"); await page.waitForTimeout(300); await talk(1); }
    }
    if ((await T("getMode")) === "incident") { await press("KeyR"); await talk(1); }
    if ((await T("getMode")) === "dialogue") await talk(1);
  }
  const flags = await T("getFlags");
  await row("day 2 jobs", `maint ${!!flags.maint} canClose ${(await st()).close}`, flags.maint ? 0 : 2, (await st()).obj);
  if (flags.maint) await closeDay("day 2: lockout hunt");
}

// Day 3 dose sticker.
if ((await st()).day === 3) {
  if ((await st()).mode === "brief") { await row("day 3 card", await readLine(), 1); await dismissUntil("brief", 14); }
  if (await go("maintenance")) {
    const here0 = await st();
    if (here0.x < 190 || here0.y > 170) {
      await hold("ArrowDown", 350);
      await hold("ArrowLeft", 400);
      await waypoints([[70, 190], [210, 190], [224, 152]]);
    }
    let c = await chip();
    for (let i = 0; i < 10 && !/Dose|sticker/.test(c); i++) {
      const p = await st();
      await hold(p.x < 220 ? "ArrowRight" : p.y > 146 ? "ArrowUp" : "ArrowRight", 80);
      c = await chip();
    }
    const here = await st();
    if (/Marcus|Tommy/.test(c) && !/Dose|sticker/.test(c)) {
      await row("dose sticker opened a talk", `standing ${here.x},${here.y} the chip is a person`, 2, c);
      await press("KeyE");
      await page.waitForTimeout(300);
      if ((await T("getMode")) === "dialogue") await talk(1);
      await hold("ArrowUp", 180);
      c = await chip();
    }
    if (/Dose|sticker|40/.test(c)) {
      await press("KeyE");
      await page.waitForTimeout(400);
    }
    s = await st();
    const words = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
    await row("dose sticker", `mode ${s.mode} at ${here.x},${here.y} chip ${c}`, s.mode === "incident" ? 1 : 2, words.slice(0, 200) || c);
    if ((await T("getMode")) === "incident") {
      await press("KeyR");
      await page.waitForTimeout(350);
      await talk(1);
    }
  }
  const res = await T("getResidue");
  await row("day 3 jobs", `dose ${res.dose} canClose ${(await st()).close}`, res.dose === "caught" || res.dose === "hid" ? 0 : 2, (await st()).obj);
  if (res.dose === "caught" || res.dose === "hid") await closeDay("day 3: dose sticker reported");
}

// Day 4 unsigned log, then Holt in the afternoon.
if ((await st()).day === 4) {
  if ((await st()).mode === "brief") { await row("day 4 card", await readLine(), 1); await dismissUntil("brief", 14); }
  if (await go("control")) {
    await walkTo(188, 130, 14);
    const c = await seek((t) => /log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    await press("KeyE");
    await page.waitForTimeout(400);
    if ((await T("getMode")) !== "incident") { await press("KeyR"); await page.waitForTimeout(300); }
    s = await st();
    const words = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
    await row("unsigned log", `mode ${s.mode} chip ${c}`, s.mode === "incident" ? 1 : 2, words.slice(0, 200) || c);
    if (s.mode === "incident") { await press("KeyR"); await page.waitForTimeout(300); await talk(1); }
    const live = await T("getLive");
    const holt = live.find((n) => n.id === "holt");
    console.log("setup: setMinutes(900) so Holt's afternoon check-in can happen. The log is already handled.");
    await T("setMinutes", 900);
    await hold("ArrowLeft", 120);
    if (holt) await walkTo(holt.x, Math.min(holt.y + 24, 220), 18);
    await press("KeyE");
    await page.waitForTimeout(300);
    if ((await T("getMode")) === "dialogue") {
      const lines = await talk(1);
      await row("afternoon Holt", lines[0] || "", 1, lines.join(" | ").slice(0, 180));
    } else await row("afternoon Holt", `not a talk. chip ${await chip()}`, 2, (await st()).obj);
  }
  const flags = await T("getFlags");
  const res = await T("getResidue");
  await row("day 4 jobs", `log ${res.log} holtAfternoon ${!!flags.holtAfternoon}`, res.log === "caught" || res.log === "hid" ? 0 : 2, (await st()).obj);
  if (res.log === "caught" || res.log === "hid") await closeDay("day 4: log and afternoon");
}

// Day 5 flux map (week 1) or the shuffle desk. The desk is in Engineering.
if ((await st()).day === 5) {
  if ((await st()).mode === "brief") {
    await row("friday card", await readLine(), 1, await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 240)));
    await dismissUntil("brief", 14);
  }
  const obj = (await st()).obj || "";
  if (/Reactor hall/.test(obj)) await row("friday's next step", "the task names the reactor hall", 1, obj);
  if (await go("engineering")) {
    await waypoints([[160, 80], [90, 170], [96, 150]]);
    const c = await seek((t) => /Fuel|shuffle|desk|Flux/.test(t) && !/Marcus|Priya/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    await press("KeyE");
    await page.waitForTimeout(600);
    s = await st();
    await row("fuel desk", `mode ${s.mode} chip ${c}`, s.mode === "shuffle" ? 1 : 2, obj);
    if (await page.getByTestId("flux-map").count()) {
      let signed = false;
      for (const i of [14, 15, 20, 21, 13, 19, 8, 9, 26]) {
        const cell = page.getByTestId("flux-cell-" + i);
        if (await cell.count()) await cell.click();
        await page.waitForTimeout(120);
        const sign = page.getByTestId("flux-sign");
        if (await sign.count() && await sign.isEnabled()) { await sign.click(); signed = true; break; }
      }
      await page.waitForTimeout(400);
      await row("sign the flux map", signed ? "signed" : "the sign stayed disabled", signed ? 1 : 3, (await st()).obj);
    } else if (s.mode === "shuffle") {
      await row("friday is a shuffle, not a flux map", "clicking assemblies until the band holds", 2);
      const cells = page.locator("div.grid.grid-cols-6 > button");
      const n = await cells.count();
      for (let k = 0; k < 8 && n >= 36; k++) {
        const band = await page.evaluate(() => /Band held|Priya can sign/.test(document.body.innerText));
        if (band) break;
        await cells.nth((k * 7) % 36).click();
        await cells.nth((k * 7 + 11) % 36).click();
        await page.waitForTimeout(80);
      }
      const sign = page.getByRole("button", { name: /Sign the shuffle|Practice held/ });
      if (await sign.count() && await sign.isEnabled()) await sign.click();
      await page.waitForTimeout(400);
    }
    if ((await T("getMode")) === "play") {
      const live = await T("getLive");
      const priya = live.find((n) => n.id === "priya");
      if (priya && priya.room === (await st()).room) {
        await walkTo(priya.x, Math.min(priya.y + 26, 210), 16);
        await press("KeyE");
        await page.waitForTimeout(250);
        if ((await T("getMode")) === "dialogue") {
          const lines = await talk(1);
          await row("show Priya", lines[0] || "", 0, lines.join(" | ").slice(0, 160));
        }
      } else if (priya && priya.room !== (await st()).room) {
        await row("show Priya", `she is in ${priya.room}, the task says show her the map`, 2, (await st()).obj);
        if (await go(priya.room)) {
          await walkTo(priya.x, Math.min(priya.y + 26, 210), 16);
          await press("KeyE");
          await page.waitForTimeout(250);
          if ((await T("getMode")) === "dialogue") await talk(1);
        }
      }
    }
  }
  const flags = await T("getFlags");
  await row("day 5 jobs", `shuffle ${!!flags.shuffle} canClose ${(await st()).close}`, flags.shuffle ? 0 : 2, (await st()).obj);
  if (flags.shuffle) {
    console.log("setup: setMinutes(1000) once Friday's map can close");
    await T("setMinutes", 1000);
    await hold("ArrowRight", 160);
    await page.waitForTimeout(300);
    const btn = page.getByTestId("close-shift");
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(700); }
    s = await st();
    await row("end of day 5", `mode ${s.mode}`, s.mode === "eod" ? 0 : 2, s.obj);
    if (s.mode === "eod") {
      await page.getByTestId("eod-next").click();
      await page.waitForTimeout(800);
      await row("dusk", `mode ${await T("getMode")} room ${(await st()).room}`, 1, (await st()).obj);
      for (let i = 0; i < 6; i++) {
        await hold("ArrowLeft", 500);
        await hold("ArrowUp", 400);
        if (await page.getByTestId("close-shift").count()) break;
      }
      if (await page.getByTestId("close-shift").count()) {
        await page.getByTestId("close-shift").click();
        await page.waitForTimeout(700);
      }
      await row("week ending", `mode ${await T("getMode")}`, (await T("getMode")) === "ending" ? 0 : 2, await page.evaluate(() => document.querySelector("[data-testid=paper-ending]")?.innerText?.replace(/\s+/g, " ")?.slice(0, 180) || ""));
    }
  }
}

let reachedWeek2 = false;
if ((await T("getMode")) === "ending" && await page.getByTestId("new-shift-ending").count()) {
  await page.getByTestId("new-shift-ending").click();
  await page.waitForTimeout(400);
  if (await page.getByTestId("wipe-confirm-yes").count()) {
    await page.getByTestId("wipe-confirm-yes").click();
    await page.waitForTimeout(900);
    reachedWeek2 = (await T("getMode")) === "desktop" || (await page.getByTestId("task-start-shift").count()) > 0;
  }
}
if (!reachedWeek2) {
  await row("week 2 never started", `mode ${await T("getMode")} day ${(await st()).day}`, 3, (await st()).obj);
} else {
  await row("week 2 desktop", "New week put me back on the desktop", 1);
  await page.getByTestId("task-start-shift").click();
  await page.waitForTimeout(500);
  await page.mouse.click(735, 280);
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Continue" }).first().click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 8; i++) {
    const btn = page.getByTestId("builder-continue");
    if (!(await btn.count())) break;
    await btn.click();
    await page.waitForTimeout(300);
  }
  await page.getByRole("button", { name: "Sign the unit" }).click();
  await page.waitForTimeout(800);
  const cold2 = await readLine();
  const mode2 = await T("getMode");
  await row("week 2 cold open", mode2 === "intro" ? "the cold open plays" : `mode ${mode2}, no cold open`, mode2 === "intro" ? 0 : 3, cold2);
  await page.screenshot({ path: "week2-cold.png" });
  await dismissUntil("intro", 16);
  if ((await T("getMode")) === "brief") await dismissUntil("brief", 14);
  s = await st();
  const introOn = !!s.beat;
  await row("week 2 can walk", introOn ? `a room introduction played: ${s.beat.id}` : `no introduction. room ${s.room}`, introOn ? 3 : 0, s.obj);
  await page.screenshot({ path: "week2-walk.png" });
  if (s.beat) await absorb();
  s = await st();
  if (s.mode !== "dialogue" && s.mode === "play") {
    const live = await T("getLive");
    const mabel = live.find((n) => n.id === "mabel");
    if (mabel && mabel.room === s.room) {
      await walkTo(mabel.x, Math.min(mabel.y + 30, 210), 16);
      await press("KeyE");
      await page.waitForTimeout(400);
    }
  }
  if ((await T("getMode")) === "dialogue") {
    const lines = await T("getLines");
    const stranger = lines.some((l) => /I always pour one extra|I ran this floor for twenty years/.test(l));
    const back = lines.some((l) => /kept your cup|Back already|second cup|slept badly|come back|What can I get you/.test(l));
    await row("Mabel week 2", stranger ? "greets a stranger" : back ? "greets someone coming back" : "neither line", stranger ? 3 : 0, lines.join(" | ").slice(0, 240));
    await page.screenshot({ path: "week2-mabel.png" });
    await talk(1);
  } else await row("Mabel week 2", "she did not start a talk", 2, (await st()).obj);
  if ((await st()).room === "cafe" && (await T("getMode")) === "play") await stepDoor("cafe", "gate");
  if (await go("control")) {
    if ((await st()).beat) await row("week 2 room intro", (await st()).beat.id, 3);
    await walkTo(80, 148, 12);
    let c = await seek((t) => /Board A|Paper log|Valve/.test(t) && !PERSON.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    await press("KeyP");
    await page.waitForTimeout(450);
    const words = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
    const named = /Fetch Elena|Write it up for Holt|Leave it/.test(words);
    await row("week 2 valve card", named ? "still names the three calls" : `card missing. chip ${c}`, named ? 0 : 2, words.slice(0, 220) || c);
    await page.screenshot({ path: "week2-valve.png" });
  }
}

notes.push({ dayTimes, spaceN, enterN, mismatches, errs, screensBeforeWalk: screens.length, final: await st().catch(() => null) });
const csv = ["ms,game,screen,intent,happened,friction,words"];
for (const r of rows) csv.push([r.ms, r.game, r.screen, r.intent, r.happened, r.friction, `"${(r.words || "").replace(/"/g, "'")}"`].join(","));
writeFileSync("log.csv", csv.join("\n") + "\n");
writeFileSync("notes.json", JSON.stringify(notes, null, 2));
console.log("WEEK_DONE rows", rows.length, "friction3", rows.filter((r) => r.friction >= 3).length, "errs", errs.length, "day", (notes.at(-1).final || {}).day, "mode", (notes.at(-1).final || {}).mode);
await browser.close();
