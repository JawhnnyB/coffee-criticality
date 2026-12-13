// Part 3. Every door, two starts, real arrow keys, six seconds, at most two keys.
// One order: onto the door's center line, then into the door. Stop if a key sticks.
// Warp only places the start. rows.json and doors.md are this run.
//   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node doors.mjs http://127.0.0.1:8080/
import { chromium } from "/opt/app-template/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const PAGE = process.argv[2] ?? "http://127.0.0.1:8080/";
const OUT = new URL(".", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const TILE = 16;
const WALL = 48;
const t = (x, y, w, h) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });

const rooms = {
  cafe: { w: 20 * TILE, h: 16 * TILE, doors: [
    { to: "gate", label: "Lot", rect: t(19, 6, 1, 4) },
    { to: "parlor", label: "Parlor", rect: t(8, 15, 4, 1) },
  ]},
  parlor: { w: 24 * TILE, h: 16 * TILE, doors: [
    { to: "cafe", label: "Cafe", rect: t(10, 0, 4, 1) },
  ]},
  gate: { w: 96 * TILE, h: 40 * TILE, doors: [
    { to: "cafe", label: "Cafe", rect: t(12, 9, 1, 4) },
    { to: "corridor", label: "Hall", rect: t(52, 9, 1, 4) },
  ]},
  corridor: { w: 24 * TILE, h: 16 * TILE, doors: [
    { to: "gate", label: "Lot", rect: t(0, 6, 1, 4) },
    { to: "control", label: "Control", rect: t(10, 0, 4, 1) },
    { to: "engineering", label: "Eng", rect: t(10, 15, 4, 1) },
    { to: "breakroom", label: "Break", rect: t(23, 6, 1, 4) },
  ]},
  control: { w: 22 * TILE, h: 16 * TILE, doors: [
    { to: "corridor", label: "Hall", rect: t(9, 15, 4, 1) },
    { to: "reactor", label: "Core", rect: t(21, 6, 1, 4) },
  ]},
  engineering: { w: 22 * TILE, h: 16 * TILE, doors: [
    { to: "corridor", label: "Hall", rect: t(9, 0, 4, 1) },
    { to: "maintenance", label: "Maint", rect: t(21, 6, 1, 4) },
  ]},
  breakroom: { w: 18 * TILE, h: 14 * TILE, doors: [
    { to: "corridor", label: "Hall", rect: t(0, 5, 1, 4) },
    { to: "reactor", label: "Core", rect: t(13, 0, 4, 1) },
  ]},
  reactor: { w: 22 * TILE, h: 16 * TILE, doors: [
    { to: "control", label: "Control", rect: t(0, 6, 1, 4) },
    { to: "breakroom", label: "Break", rect: t(1, 15, 3, 1) },
    { to: "maintenance", label: "Maint", rect: t(9, 15, 4, 1) },
  ]},
  maintenance: { w: 22 * TILE, h: 16 * TILE, doors: [
    { to: "reactor", label: "Core", rect: t(9, 0, 4, 1) },
    { to: "engineering", label: "Eng", rect: t(0, 6, 1, 4) },
  ]},
};

function sideOf(room, rect) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (rect.w <= rect.h) return cx < room.w / 2 ? "w" : "e";
  return cy < room.h / 2 ? "n" : "s";
}
function spawnInside(roomId, fromId) {
  const dest = rooms[roomId];
  const d = dest.doors.find((x) => x.to === fromId);
  if (!d) return { x: dest.w / 2, y: Math.max(WALL + 28, dest.h / 2) };
  const pad = 22;
  const cx = d.rect.x + d.rect.w / 2;
  const cy = d.rect.y + d.rect.h / 2;
  const side = sideOf(dest, d.rect);
  if (side === "n") return { x: cx, y: d.rect.y + d.rect.h + pad };
  if (side === "s") return { x: cx, y: Math.max(WALL + 20, d.rect.y - pad) };
  if (side === "w") return { x: d.rect.x + d.rect.w + pad, y: cy };
  return { x: d.rect.x - pad, y: cy };
}
function aim(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}
function keyFor(door, x, y) {
  const cx = door.rect.x + door.rect.w / 2;
  const cy = door.rect.y + door.rect.h / 2;
  const vertical = door.rect.w <= door.rect.h;
  const h = cx - x > 8 ? "ArrowRight" : cx - x < -8 ? "ArrowLeft" : null;
  const v = cy - y > 8 ? "ArrowDown" : cy - y < -8 ? "ArrowUp" : null;
  return (vertical ? [v, h] : [h, v]).filter(Boolean);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));
await page.goto(PAGE, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__controlsTest);
await page.evaluate(() => window.__controlsTest.bootPlay());
await page.waitForTimeout(400);

const T = (f, ...a) => page.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const st = () => page.evaluate(() => {
  const t = window.__controlsTest;
  return { x: Math.round(t.getX()), y: Math.round(t.getY()), room: t.getRoom(), mode: t.getMode() };
});

async function place(room, x, y) {
  await T("warp", room, x, y);
  await page.waitForTimeout(120);
  let s = await st();
  if (s.mode !== "play") {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
    s = await st();
  }
  return s;
}

async function walk(room, keys) {
  const t0 = Date.now();
  let held = null;
  const release = async () => {
    if (held) { await page.keyboard.up(held); held = null; }
  };
  let phase = 0;
  let last = await st();
  let stillSince = Date.now();
  let stuck = null;
  while (Date.now() - t0 < 6000) {
    const s = await st();
    if (s.room !== room) {
      await release();
      return { reached: true, ms: Date.now() - t0, x: s.x, y: s.y, why: "through" };
    }
    const moved = Math.hypot(s.x - last.x, s.y - last.y);
    if (moved < 1.2) {
      if (held && Date.now() - stillSince > 650) stuck = { x: s.x, y: s.y };
    } else {
      stillSince = Date.now();
      stuck = null;
    }
    last = s;
    const target = keys.target;
    const dx = target.x - s.x;
    const dy = target.y - s.y;
    if (Math.hypot(dx, dy) < 10 && phase === 0 && keys.list.length > 1) phase = 1;
    const horiz = keys.list[0] === "ArrowLeft" || keys.list[0] === "ArrowRight";
    if (phase === 0 && keys.list[1] && ((horiz && Math.abs(dx) < 8) || (!horiz && Math.abs(dy) < 8))) phase = 1;
    const want = keys.list[phase] || keys.list[0];
    if (want !== held) {
      await release();
      if (want) { await page.keyboard.down(want); held = want; }
    }
    await page.waitForTimeout(70);
  }
  await release();
  const s = await st();
  const why = s.room !== room ? "through" : stuck ? "stuck" : "time";
  return { reached: s.room !== room, ms: Date.now() - t0, x: s.x, y: s.y, why, stuck };
}

const rows = [];
let n = 0;
for (const [room, spec] of Object.entries(rooms)) {
  for (const door of spec.doors) {
    const target = aim(door.rect);
    const starts = [];
    const others = spec.doors.filter((d) => d !== door);
    if (others.length === 0) starts.push({ name: "entry", ...spawnInside(room, door.to) });
    for (const o of others) starts.push({ name: `from-${o.to}`, ...spawnInside(room, o.to) });
    starts.push({ name: "middle", x: spec.w / 2, y: spec.h / 2 });
    for (const start of starts) {
      n += 1;
      const placed = await place(room, start.x, start.y);
      const keys = keyFor(door, placed.x, placed.y);
      const label = `${room}-to-${door.to}-${start.name}`;
      const orders = [keys];
      const tries = [];
      let result = null;
      for (const order of orders) {
        if (tries.length) await place(room, start.x, start.y);
        result = await walk(room, { list: order, target });
        tries.push({
          keys: order.map((k) => k.replace("Arrow", "")).join(" then "),
          reached: result.reached, ms: result.ms, x: result.x, y: result.y, why: result.why,
        });
        if (result.reached) break;
      }
      if (!result.reached) await page.screenshot({ path: `${OUT}${label}.png` });
      const row = {
        room, door: `${door.label} → ${door.to}`, to: door.to, start: start.name,
        from: { x: Math.round(start.x), y: Math.round(start.y) },
        keys: tries.map((t) => `${t.keys} ${t.reached ? "yes" : t.why} ${t.ms}ms @${t.x},${t.y}`).join(" | "),
        reached: tries.some((t) => t.reached), ms: tries[0].ms, end: { x: result.x, y: result.y },
        why: result.reached ? "through" : tries.map((t) => t.why).join("+"),
        shot: result.reached ? "" : `${label}.png`,
        tries,
      };
      rows.push(row);
      console.log(`${String(n).padStart(2)} ${label} ${row.keys} ${result.reached ? "REACH" : result.why} ${result.ms}ms @${result.x},${result.y}`);
    }
  }
}

// The dose sticker, from the west door of maintenance. Not a door. Confirm C's third hold-up.
{
  const start = spawnInside("maintenance", "engineering");
  const target = { x: 225 + 7, y: 129 + 7 };
  await place("maintenance", start.x, start.y);
  const keys = ["ArrowRight"];
  const result = await walk("maintenance", { list: keys, target });
  const near = Math.hypot(result.x - target.x, result.y - target.y) < 28;
  if (!near) await page.screenshot({ path: `${OUT}maintenance-dose-from-engineering.png` });
  rows.push({
    room: "maintenance", door: "dose sticker (not a door)", to: "dose", start: "from-engineering",
    from: { x: Math.round(start.x), y: Math.round(start.y) },
    keys: keys.map((k) => k.replace("Arrow", "")).join(" then "),
    reached: near, ms: result.ms, end: { x: result.x, y: result.y },
    why: near ? "beside" : result.why, shot: near ? "" : "maintenance-dose-from-engineering.png",
  });
  console.log(`dose ${near ? "BESIDE" : result.why} @${result.x},${result.y}`);
}

writeFileSync(`${OUT}rows.json`, JSON.stringify({ errs, rows }, null, 2));
console.log("page errors", errs.length);
await browser.close();
