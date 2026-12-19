// Week as a stranger. Real keys and clicks. Read-only hooks for the log only.
// The only setup is setMinutes, labelled, and only once that day's jobs are done.
// No warp. No game-file edits.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync, readdirSync } from "node:fs";

const URL = process.argv.find((a) => a.startsWith("http")) ?? "http://127.0.0.1:8080/";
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
const browser = await chromium.launchPersistentContext("/tmp/cc-returner-d", {
  viewport: { width: 1280, height: 720 },
});
const page = browser.pages()[0] || await browser.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));
page.on("framenavigated", (f) => { if (f === page.mainFrame()) console.log("NAV", page.url()); });

const T = async (f, ...a) => {
  let last;
  for (let i = 0; i < 8; i++) {
    try {
      const v = await page.evaluate(([f, a]) => {
        const t = window.__controlsTest;
        if (!t?.[f]) return null;
        return t[f](...a);
      }, [f, a]);
      if (v !== null && v !== undefined) return v;
    } catch (e) { last = e; }
    await page.waitForTimeout(300);
  }
  if (last) throw last;
  return null;
};
const st = async () => {
  for (let i = 0; i < 10; i++) {
    try {
      const s = await page.evaluate(() => {
        const t = window.__controlsTest;
        if (!t?.getX) return null;
        return {
          x: Math.round(t.getX()), y: Math.round(t.getY()), room: t.getRoom(), mode: t.getMode(),
          beat: t.getRoomIntro(), time: t.getTimeLabel(), obj: t.getObjective(), day: t.getDay(),
          mins: t.getMinutes(), close: t.canClose(), prompt: t.getClosePrompt(),
        };
      });
      if (s) return s;
    } catch { /* the page is between loads */ }
    await page.waitForTimeout(300);
  }
  return { x: 0, y: 0, room: "?", mode: "?", time: "?", obj: "", day: 0, beat: null, close: false };
};
async function snap(why) {
  shotN += 1;
  const name = `f${String(shotN).padStart(2, "0")}-${why}.png`;
  try {
    await page.screenshot({ path: name, timeout: 4000 });
  } catch {
    return "";
  }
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
  dump();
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
  gate: { east: [{ x: 832, y: 144, w: 16, h: 64 }, "corridor"], west: [{ x: 192, y: 144, w: 16, h: 64 }, "cafe"] },
  corridor: {
    north: [{ x: 160, y: 0, w: 64, h: 16 }, "control"],
    south: [{ x: 160, y: 240, w: 64, h: 16 }, "engineering"],
    east: [{ x: 368, y: 96, w: 16, h: 64 }, "breakroom"],
  },
  breakroom: {
    west: [{ x: 0, y: 80, w: 16, h: 64 }, "corridor"],
  },
  engineering: { east: [{ x: 336, y: 96, w: 16, h: 64 }, "maintenance"], north: [{ x: 144, y: 0, w: 64, h: 16 }, "corridor"] },
  maintenance: {
    north: [{ x: 144, y: 0, w: 64, h: 16 }, "reactor"],
    west: [{ x: 0, y: 96, w: 16, h: 64 }, "engineering"],
  },
  reactor: {
    west: [{ x: 0, y: 96, w: 16, h: 64 }, "control"],
    maint: [{ x: 144, y: 240, w: 64, h: 16 }, "maintenance"],
  },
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
  const vertical = door.w > door.h;
  const key = vertical ? (cy < 80 ? "ArrowUp" : "ArrowDown") : cx < 80 ? "ArrowLeft" : "ArrowRight";
  const side = vertical ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  if (room === "breakroom") await walkTo(40, 168, 18);
  const inside = vertical ? { x: cx, y: cy < 80 ? 78 : cy - 28 } : { x: cx < 80 ? 48 : cx - 28, y: cy };
  let s = await walkTo(inside.x, inside.y, 18);
  for (let i = 0; i < 24 && s.room === room && !s.beat && s.mode === "play"; i++) {
    await hold(key, 140);
    if (i % 5 === 4) await hold(side[Math.floor(i / 5) % 2], 70);
    s = await st();
  }
  for (let i = 0; i < 16 && s.room === room && !s.beat && s.mode === "play"; i++) {
    await page.waitForTimeout(70);
    s = await st();
  }
  if (s.room === room) console.log(`door stuck in ${room} at ${s.x},${s.y} facing ${key} door ${Math.round(cx)},${Math.round(cy)}`);
  return s;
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
  await row(`door ${from} to ${to}`, `arrived ${next.room} at ${next.x},${next.y}`, next.room === to || next.beat ? 0 : 2, next.obj);
  await absorb();
  return (await st()).room === to || ((await st()).beat && true);
}
async function go(dest) {
  const want = PATHS[dest];
  if (!want) return to(dest);
  const already = await st();
  if (already.room === dest && already.mode === "play" && !already.beat) return true;
  if (!want.includes(already.room)) return to(dest);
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
  await row("setMinutes", `setup, once the day's jobs are done (${why}). was ${s.time}`, 0, "setMinutes(1000)");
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
  dayTimes.push({ week: weekTag, day: s.day, ms: Date.now() - dayMark, space: daySpace, enter: dayEnter });
  daySpace = 0; dayEnter = 0; dayMark = Date.now();
  await row("next morning", `left day ${s.day}. ${words.slice(0, 100)}`, 0);
  return true;
}

function dump() {
  try {
    const csv = ["ms,game,screen,intent,happened,friction,words"];
    for (const r of rows) csv.push([r.ms, r.game, r.screen, r.intent, r.happened, r.friction, `"${(r.words || "").replace(/"/g, "'")}"`].join(","));
    writeFileSync("/tmp/returner-log.csv", csv.join("\n") + "\n");
    writeFileSync("/tmp/returner-notes.json", JSON.stringify({ quotes, mabelTries, dayTimes }, null, 2));
  } catch (e) {
    console.log("dump failed", String(e).slice(0, 120));
  }
}

const screens = [];
function see(name) { if (!screens.includes(name)) screens.push(name); }
const quotes = [];
let mabelTries = [];
let weekTag = 1;
async function cardProps() {
  return page.evaluate(() => {
    const el = document.querySelector("[data-testid=pixel-brief]");
    if (!el) return null;
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
    let f = key ? el[key] : null;
    for (let i = 0; i < 40 && f; i++) {
      const p = f.memoizedProps;
      if (p && typeof p.title === "string" && typeof p.holt === "string" && Array.isArray(p.items)) {
        return { day: p.day, kicker: p.kicker, title: p.title, holt: p.holt, items: p.items, yesterday: p.yesterday ?? null };
      }
      f = f.return;
    }
    return null;
  });
}
async function readCard(tag) {
  await page.waitForTimeout(350);
  const props = await cardProps();
  const holt = await readLine();
  const strip = await page.evaluate(() => document.querySelector("[data-testid=week-strip]")?.innerText?.replace(/\s+/g, " ") ?? "");
  const obj = (await st()).obj || "";
  await page.screenshot({ path: tag + "-card.png" });
  const lines = props
    ? [props.kicker, props.title, props.holt, ...props.items, props.yesterday || "", strip, "next: " + obj].filter(Boolean)
    : [holt, strip, "next: " + obj];
  quotes.push({ who: tag + " card", lines });
  const blob = lines.join(" || ");
  const newbie = /first floor|first week|first day|not a hero|meet them|shoes you have to fill|the new one|Meet the floor|you're new|You are not/i.test(blob);
  await row(tag + " card", newbie ? "a line treats a returner as new" : "card read", newbie ? 2 : 1, blob.slice(0, 240));
  return props;
}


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
  await cont.waitFor({ timeout: 20000 });
  await cont.click();
  await page.waitForTimeout(1200);
  let s = await st();
  await row("resume", `day ${s.day} mode ${s.mode} room ${s.room}`, 0, s.obj);
  if (s.mode === "brief") await dismissUntil("brief", 16);
  if (s.mode === "intro") await dismissUntil("intro", 16);
  if (s.mode === "dialogue") await talk(1);
  if (s.mode === "incident") {
    await press("KeyR");
    await page.waitForTimeout(400);
    if ((await T("getMode")) === "dialogue") await talk(1);
    await row("resume the open card", `mode ${await T("getMode")}`, 1, (await st()).obj);
  }
  if (s.beat) await absorb();
  let ok = 0;
  for (let i = 0; i < 24 && ok < 4; i++) {
    const now = await st();
    const good = now.day >= 1 && (now.mode === "play" || now.mode === "brief" || now.mode === "incident" || now.mode === "dialogue" || now.mode === "academy");
    if (good) ok += 1;
    else {
      ok = 0;
      if (await page.getByTestId("continue-shift").count()) {
        await page.getByTestId("continue-shift").click();
        await page.waitForTimeout(600);
      }
    }
    await page.waitForTimeout(350);
  }
  await row("resume settled", `day ${(await st()).day} mode ${(await st()).mode} room ${(await st()).room}`, (await st()).day >= 1 && (await st()).mode !== "menu" && (await st()).mode !== "splash" ? 0 : 3, (await st()).obj);
  if ((await T("getFlags"))["crew:returning"]) weekTag = 2;
}

async function finishDay1() {
  if ((await T("getMode")) === "dialogue") await talk(1);
  if ((await st()).beat) await absorb();
  let res = await T("getResidue");
  let flags = await T("getFlags");
  if (res.valve === "open") {
    if ((await st()).room !== "control") await to("control");
    if ((await st()).beat) await absorb();
    if ((await T("getMode")) === "dialogue") await talk(1);
    await walkTo(80, 148, 12);
    let c = await seek((t) => /Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    if (!/Board A/.test(c) || /Holt/.test(c)) {
      await walkTo(188, 130, 12);
      c = await seek((t) => /Paper log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    }
    await press("KeyP");
    await page.waitForTimeout(450);
    if ((await T("getMode")) !== "incident") {
      await press("KeyE");
      await page.waitForTimeout(400);
    }
    const cardText = await page.evaluate(() => document.querySelector("[data-testid=paper-incident]")?.innerText?.replace(/\s+/g, " ") || "");
    await row("open valve 14", `mode ${await T("getMode")} chip ${c}`, (await T("getMode")) === "incident" ? 0 : 2, cardText.slice(0, 200) || c);
    if ((await T("getMode")) === "incident") {
      await page.screenshot({ path: "valve-card.png", timeout: 4000 }).catch(() => {});
      await press("KeyP");
      await page.waitForTimeout(400);
      const lines = await talk(1);
      await row("peer-check the valve", lines[0] || (await T("getMode")), 0, lines.join(" | ").slice(0, 200));
    }
  }
  flags = await T("getFlags");
  if (!flags.academy && (await T("getMode")) === "play") {
    if ((await st()).room !== "control") await to("control");
    if ((await T("getMode")) === "dialogue") await talk(1);
    // The console's south edge only counts for about two pixels. Come in from the west gap.
    await waypoints([[190, 186], [190, 104]]);
    let c = await chip();
    for (let i = 0; i < 14 && !/Academy/.test(c) && (await T("getMode")) === "play"; i++) {
      await hold("ArrowRight", 80);
      c = await chip();
    }
    const here = await st();
    if (/Academy/.test(c)) {
      await press("KeyE");
      await page.waitForTimeout(450);
    }
    await row("open Academy", `mode ${await T("getMode")} chip ${c} at ${here.x},${here.y}`, (await T("getMode")) === "academy" ? 0 : 2, (await st()).obj);
    if ((await T("getMode")) === "academy") {
      await press("Escape");
      await page.waitForTimeout(250);
    }
  }
  res = await T("getResidue");
  flags = await T("getFlags");
  const done = (res.valve === "caught" || res.valve === "hid") && !!flags.academy;
  await row("day 1 jobs", `valve ${res.valve} academy ${!!flags.academy} canClose ${await T("canClose")}`, done ? 0 : 2, (await st()).obj);
  if (done) await closeDay("day 1: valve peer-check and Academy opened");
}

async function restOfWeek() {
  const flags0 = await T("getFlags");
  if (flags0["crew:returning"] && (await st()).day === 1) {
    const res0 = await T("getResidue");
    await row(
      "jordan before the jobs",
      `talked ${!!flags0.jordanTalked} valve ${res0?.valve}`,
      0,
      `residue valve ${res0?.valve} tag ${res0?.tag} dose ${res0?.dose} log ${res0?.log}`,
    );
    await greet("jordan");
  }
  if ((await st()).day === 1) await finishDay1();
  // Day 2 lockout.
  if ((await st()).day === 2) {
    if ((await st()).mode === "brief") { if (weekTag === 2) await readCard("w2-day2"); await row("day 2 card", await readLine(), 1, await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 180))); await dismissUntil("brief", 14); }
    if (weekTag === 2 && !(await T("getFlags")).jordanTalked) await greet("jordan");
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
    if ((await st()).mode === "brief") { if (weekTag === 2) await readCard("w2-day3"); await row("day 3 card", await readLine(), 1); await dismissUntil("brief", 14); }
    if (weekTag === 2 && !(await T("getFlags")).jordanTalked) await greet("jordan");
    if (await go("maintenance")) {
      // West door, then north of the solid pipe run, east of the vertical pipe, down onto the sticker.
      if ((await st()).room === "maintenance") await waypoints([[36, 70], [160, 70], [220, 70], [232, 142]]);
      if ((await st()).room !== "maintenance") await go("maintenance");
      const spots = [[232, 142], [220, 148], [240, 140], [210, 136]];
      let c = await chip();
      let here = await st();
      for (const [x, y] of spots) {
        if ((await st()).room !== "maintenance") break;
        if (/Dose|sticker/.test(c) || (await T("getMode")) === "incident") break;
        here = await walkTo(x, y, 8);
        c = await chip();
        if (!/Dose|sticker/.test(c)) {
          await hold("ArrowUp", 50);
          await hold("ArrowLeft", 40);
          c = await chip();
        }
      }
      here = await st();
      if (/Dose|sticker|40/.test(c) || (here.room === "maintenance" && here.x > 200 && here.y < 160)) {
        await press("KeyE");
        await page.waitForTimeout(300);
        if ((await T("getMode")) !== "incident") {
          await press("KeyR");
          await page.waitForTimeout(300);
        }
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
    if ((await st()).mode === "brief") { if (weekTag === 2) await readCard("w2-day4"); await row("day 4 card", await readLine(), 1); await dismissUntil("brief", 14); }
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
      await row("setMinutes", "setup, the log is already handled, so Holt's afternoon can happen", 0, "setMinutes(900)");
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
      if (weekTag === 2) await readCard("w2-day5");
      await row("friday card", await readLine(), 1, await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 240)));
      await dismissUntil("brief", 14);
    }
    const obj = (await st()).obj || "";
    if (/Reactor hall|fuel shuffle/.test(obj)) await row("friday's next step", weekTag === 2 ? "week 2 next step still talks like a shuffle" : "the task names the reactor hall", weekTag === 2 ? 2 : 1, obj);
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
      await row("setMinutes", "setup, Friday's map can close", 0, "setMinutes(1000)");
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
}

await restOfWeek();


async function settle() {
  if ((await T("getMode")) === "dialogue") await talk(1);
  if ((await st()).beat) await absorb();
  const mode = await T("getMode");
  if (mode === "still" || mode === "pause") {
    await press("Escape");
    await page.waitForTimeout(200);
  }
}
async function to(dest) {
  await settle();
  let here = (await st()).room;
  if (here === dest && (await T("getMode")) === "play") return true;
  const q = [[here]];
  const seen = new Set([here]);
  let path = null;
  while (q.length) {
    const pth = q.shift();
    const at = pth[pth.length - 1];
    if (at === dest) { path = pth; break; }
    for (const pair of Object.values(DOORS[at] || {})) {
      const next = pair[1];
      if (!seen.has(next)) { seen.add(next); q.push(pth.concat(next)); }
    }
  }
  if (!path) {
    await row("commute to " + dest, "no door path from " + here, 3);
    return false;
  }
  for (let i = 0; i < path.length - 1; i++) {
    await settle();
    const now = await st();
    if (now.room !== path[i]) {
      await row("commute to " + dest, `left the path in ${now.room}, wanted ${path[i]}`, 3, now.obj);
      return false;
    }
    await stepDoor(path[i], path[i + 1]);
    await settle();
    if ((await st()).room !== path[i + 1]) return false;
  }
  return (await st()).room === dest;
}
async function mabelTen() {
  const m0 = (await T("getLive")).find((n) => n.id === "mabel");
  if (!m0) { await row("mabel ten", "she is not on the floor", 3); return; }
  if ((await st()).room !== m0.room) {
    if (!(await to(m0.room))) return;
  }
  const spots = [
    [0, -22, "ArrowDown", "north"],
    [-16, -14, "ArrowDown", "northwest"],
    [-22, 0, "ArrowRight", "west"],
    [22, 2, "ArrowLeft", "east"],
    [14, -16, "ArrowDown", "northeast"],
    [0, 22, "ArrowUp", "south, into the chair"],
    [0, 30, "ArrowUp", "thirty south, the morning spot"],
    [-20, 12, "ArrowRight", "southwest"],
    [16, 14, "ArrowLeft", "southeast"],
    [0, -8, "ArrowDown", "just north, a tap"],
  ];
  let first = null;
  for (let i = 0; i < spots.length; i++) {
    const [dx, dy, face, name] = spots[i];
    const live = (await T("getLive")).find((n) => n.id === "mabel") || m0;
    if ((await st()).room !== live.room && !(await to(live.room))) break;
    if ((await T("getMode")) !== "play") await settle();
    await walkTo(live.x + dx, live.y + dy, 8);
    await hold(face, 90);
    await page.waitForTimeout(220);
    const here = await st();
    const c = await chip();
    const dist = Math.round(Math.hypot(here.x - live.x, here.y - live.y));
    if (i === 9) await press("KeyE");
    else await hold("KeyE", 180);
    await page.waitForTimeout(420);
    const opened = (await T("getMode")) === "dialogue";
    let lines = [];
    if (opened) {
      lines = await T("getLines");
      if (!first) {
        first = lines;
        quotes.push({ who: "mabel", lines, at: `${here.x},${here.y}`, chip: c, try: i + 1 });
        await page.screenshot({ path: "week2-mabel.png" });
      }
      await talk(1);
    }
    const greetChip = /Greet Mabel|Meet Mabel/.test(c);
    const friction = opened ? 0 : greetChip ? 3 : 2;
    mabelTries.push({ i: i + 1, name, x: here.x, y: here.y, face, chip: c, dist, opened, key: i === 9 ? "tap" : "hold" });
    await row(
      `mabel try ${i + 1} ${name}`,
      `${opened ? "talk opened" : greetChip ? "chip said greet and E did nothing" : "talk did not open"} at ${here.x},${here.y} dist ${dist}`,
      friction,
      `chip: ${c}`,
    );
  }
  if (first) await row("Mabel week 2", "first talk that opened", 0, first.join(" | ").slice(0, 240));
}
async function greet(id) {
  if ((await st()).mode === "splash" || (await st()).mode === "menu") {
    if (await page.getByTestId("continue-shift").count()) {
      await page.getByTestId("continue-shift").click();
      await page.waitForTimeout(700);
    }
  }
  await settle();
  const n = (await T("getLive")).find((x) => x.id === id);
  if (!n) { await row("greet " + id, "not placed", 2); return; }
  if ((await st()).room !== n.room && !(await to(n.room))) {
    await row("greet " + id, `could not reach ${n.room} from ${(await st()).room}`, 2, (await st()).obj);
    return;
  }
  const live = (await T("getLive")).find((x) => x.id === id) || n;
  if (id === "jordan" && live.room === "breakroom") {
    // The kettle sits on the straight line from the west door to his feet.
    const here0 = await st();
    if (here0.y < 165) await waypoints([[36, 176], [live.x, 176]]);
    else await walkTo(live.x, 176, 10);
    await hold("ArrowUp", 100);
  } else {
    await walkTo(live.x, Math.max(24, live.y - 18), 12);
    await hold("ArrowDown", 80);
  }
  await page.waitForTimeout(180);
  let c = await chip();
  if (!/Greet|Meet/.test(c)) {
    await walkTo(Math.max(20, live.x - 20), live.y, 10);
    await hold("ArrowRight", 80);
    await page.waitForTimeout(160);
    c = await chip();
  }
  if (!/Greet|Meet/.test(c)) c = await seek((t) => /Greet|Meet/.test(t), ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"], 10);
  const here = await st();
  await hold("KeyE", 180);
  await page.waitForTimeout(450);
  if ((await T("getMode")) !== "dialogue") {
    await row("greet " + id, `no talk at ${here.x},${here.y}`, 2, `chip: ${c}`);
    return;
  }
  const lines = await T("getLines");
  quotes.push({ who: id, lines, at: `${here.x},${here.y}`, chip: c });
  try { writeFileSync("/tmp/returner-quotes-w2.json", JSON.stringify(quotes, null, 2)); } catch { /* keep the row */ }
  const mem = lines.filter((l) => /valve|tag|lock|dose|sticker|forty|log|last week|came back|your cup|welcome back|first day|new one|first week/i.test(l));
  await row("greet " + id, mem.length ? "a line remembers, or treats you as new" : "talk opened", 1, lines.join(" | ").slice(0, 240));
  await talk(1);
}

if (weekTag < 2) {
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
  weekTag = 2;
  dayMark = Date.now();
  daySpace = 0;
  dayEnter = 0;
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
    const label = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 180));
    await row("week 2 builder", `continue ${i + 1}`, /OpenMC|Creeping down|k is 0\./.test(label) ? 2 : 1, label);
    await btn.click();
    await page.waitForTimeout(300);
  }
  await page.getByRole("button", { name: "Sign the unit" }).click();
  await page.waitForTimeout(900);
  let mode2 = await T("getMode");
  if (mode2 === "intro") {
    await page.waitForTimeout(500);
    mode2 = await T("getMode");
  }
  await page.screenshot({ path: "week2-cold.png" });
  if (mode2 === "intro") {
    await row("week 2 cold open", "the cold open plays", 0, await readLine());
    await dismissUntil("intro", 16);
    mode2 = await T("getMode");
  }
  if (mode2 === "brief") {
    await row("week 2 cold open", "skipped. A returning week goes straight to the morning card. On purpose, not a defect.", 0, await readLine());
    await readCard("w2-day1");
    await dismissUntil("brief", 16);
  }
  s = await st();
  const introOn = !!s.beat;
  await row("week 2 can walk", introOn ? `a room introduction played: ${s.beat.id}` : `no introduction. room ${s.room} day ${s.day}`, introOn ? 2 : 0, s.obj);
  await page.screenshot({ path: "week2-walk.png" });
  if (s.beat) await absorb();
  if ((await T("getMode")) === "dialogue") await talk(1);

  await mabelTen();
  for (const id of ["elena", "marcus", "priya", "tommy", "holt", "jordan"]) await greet(id);

  let valveDone = false;
  let academyDone = false;
  if (await to("control")) {
    if ((await st()).beat) await row("week 2 room intro", (await st()).beat.id, 2);
    await walkTo(80, 148, 12);
    let c = await seek((t) => /Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowUp"]);
    if (!/Board A/.test(c) || /Holt/.test(c)) {
      await walkTo(188, 130, 12);
      c = await seek((t) => /Paper log|Board A/.test(t) && !/Holt/.test(t), ["ArrowUp", "ArrowLeft", "ArrowUp"]);
    }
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
    await row("week 2 valve card", named ? "still names the three calls" : `card missing. chip ${c}`, s.mode === "incident" && named ? 1 : 2, cardText.slice(0, 220) || c);
    await page.screenshot({ path: "week2-valve.png" });
    if (s.mode === "incident") {
      valveDone = true;
      await press("KeyP");
      await page.waitForTimeout(400);
      const lines = await talk(1);
      quotes.push({ who: "week 2 valve peer", lines });
      await row("week 2 peer the valve", lines[0] || (await T("getMode")), 0, lines.join(" | ").slice(0, 200));
    }
    await walkTo(250, 130, 16);
    c = await seek((t) => /Academy/.test(t), ["ArrowUp", "ArrowLeft", "ArrowRight"]);
    await press("KeyE");
    await page.waitForTimeout(450);
    s = await st();
    await row("week 2 academy", `mode ${s.mode} chip ${c}`, s.mode === "academy" ? 0 : 2, s.obj);
    if (s.mode === "academy") {
      academyDone = true;
      await press("Escape");
      await page.waitForTimeout(250);
    }
  }
  await row("week 2 day 1 jobs", `valve ${valveDone} academy ${academyDone} canClose ${(await st()).close}`, valveDone && academyDone ? 0 : 2, (await st()).obj);
  if (valveDone && academyDone) await closeDay("week 2 day 1: valve peer-check and Academy opened");
  await restOfWeek();
}
} else {
  await row("return week left as it stands", `mode ${await T("getMode")} day ${(await st()).day}`, 0, "already the return week; not opening another");
}

notes.push({ dayTimes, spaceN, enterN, mismatches, quotes, mabelTries, errs, screensBeforeWalk: screens.length, final: await st().catch(() => null) });
const csv = ["ms,game,screen,intent,happened,friction,words"];
for (const r of rows) csv.push([r.ms, r.game, r.screen, r.intent, r.happened, r.friction, `"${(r.words || "").replace(/"/g, "'")}"`].join(","));
writeFileSync("log.csv", csv.join("\n") + "\n");
writeFileSync("notes.json", JSON.stringify(notes, null, 2));
console.log("WEEK_DONE rows", rows.length, "friction3", rows.filter((r) => r.friction >= 3).length, "errs", errs.length, "day", (notes.at(-1).final || {}).day, "mode", (notes.at(-1).final || {}).mode);
await browser.close();
