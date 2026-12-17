// Day 1 into the week. Holt's plant, a PWR, three games, real keys.
//   node week.mjs URL A|B|C
// Labelled setup, printed as setup: lines: warp inside the current room, and setMinutes(840) once the day's jobs are done.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const URL = process.argv[2];
const GAME = (process.argv[3] ?? "").toUpperCase();
const CALL = { A: "P", B: "R", C: "H" }[GAME];
if (!URL || !CALL) {
  console.error("usage: node week.mjs URL A|B|C");
  process.exit(2);
}
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, GAME);
mkdirSync(OUT, { recursive: true });
const shot = (name) => join(OUT, `${GAME}-${name}.png`);

const PROFILE = `/tmp/cc-week-${GAME}`;
rmSync(PROFILE, { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext(PROFILE, { viewport: { width: 1280, height: 720 } });
const p = ctx.pages()[0] ?? (await ctx.newPage());
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 240)));
const out = [];
const check = (ok, what) => {
  out.push(`${ok ? "PASS" : "FAIL"} ${what}`);
  console.log(out[out.length - 1]);
};
const note = (what) => {
  out.push(`     ${what}`);
  console.log(`     ${what}`);
};
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const st = () =>
  p.evaluate(() => {
    const t = window.__controlsTest;
    return { x: t.getX(), y: t.getY(), room: t.getRoom(), mode: t.getMode(), beat: t.getRoomIntro(), time: t.getTimeLabel(), day: t.getDay() };
  });
const click = async (loc) => {
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const r = await loc.boundingBox();
  if (!r) throw new Error("no box");
  await p.mouse.click(r.x + r.width / 2, r.y + Math.min(r.height / 2, r.height - 4));
};
const hold = async (k, ms) => {
  await p.keyboard.down(k);
  await p.waitForTimeout(ms);
  await p.keyboard.up(k);
};
const lineText = () => p.evaluate(() => document.querySelector(".intro-line [aria-hidden=true]")?.textContent ?? "");
const talkText = () => p.evaluate(() => document.querySelector(".dialogue-line [aria-hidden=true]")?.textContent ?? "");

async function stand(x, y, why) {
  const room = await T("getRoom");
  await T("warp", room, x, y);
  await p.waitForTimeout(280);
  note(`setup: warp within ${room} to (${x}, ${y}): ${why}`);
}
async function walkTo(tx, ty, tol = 8) {
  const start = await st();
  let last = start;
  let stuck = 0;
  for (let i = 0; i < 90; i++) {
    const s = await st();
    if (s.beat || s.mode !== "play" || s.room !== start.room) return s;
    const dx = tx - s.x;
    const dy = ty - s.y;
    if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s;
    let horiz = Math.abs(dx) > Math.abs(dy);
    if (stuck >= 2) horiz = !horiz;
    const d = horiz ? dx : dy;
    const key = horiz ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp";
    if (stuck >= 8) {
      note(`stuck walking toward (${tx},${ty}) at (${Math.round(s.x)},${Math.round(s.y)}) in ${s.room}`);
      return s;
    }
    await hold(key, Math.min(420, 40 + Math.abs(d) * 8));
    const now = await st();
    stuck = Math.hypot(now.x - last.x, now.y - last.y) < 1.5 ? stuck + 1 : 0;
    last = now;
  }
  return st();
}
async function through(door, room) {
  const cx = door.x + door.w / 2;
  const cy = door.y + door.h / 2;
  const edge = door.w > door.h ? "y" : "x";
  const inside = edge === "x" ? { x: cx < 80 ? 36 : cx - 24, y: cy } : { x: cx, y: cy < 80 ? 36 : cy - 24 };
  let s = await walkTo(inside.x, inside.y, 10);
  if (s.room === room && !s.beat && s.mode === "play") s = await walkTo(cx, cy, 4);
  for (let i = 0; i < 24 && s.room === room && !s.beat && s.mode === "play"; i++) {
    const key = edge === "x" ? (cx < 100 ? "ArrowLeft" : "ArrowRight") : cy < 40 ? "ArrowUp" : "ArrowDown";
    await hold(key, 180);
    s = await st();
  }
  for (let i = 0; i < 24; i++) {
    s = await st();
    if (s.beat || (s.room !== room && s.mode === "play")) break;
    await p.waitForTimeout(80);
  }
  await p.waitForTimeout(250);
  return st();
}
async function clearBeat(label) {
  const s0 = await st();
  if (!s0.beat) return [];
  note(`${label}: beat ${s0.beat.id} at ${s0.time}`);
  await p.screenshot({ path: shot(`d${s0.day}-${s0.beat.id}-beat`) });
  const seen = [];
  for (let i = 0; i < 80; i++) {
    const s = await st();
    if (!s.beat) break;
    const t = await lineText();
    if (t) seen.push(t);
    await p.keyboard.press("Space");
    await p.waitForTimeout(160);
  }
  note(`${label} beat lines: ${[...new Set(seen)].join(" | ")}`);
  return seen;
}
async function clearTalk(label, pick = 1) {
  if ((await T("getMode")) !== "dialogue") return [];
  const who = await p.evaluate(() => {
    const box = document.querySelector(".dialogue-line")?.parentElement;
    return box ? box.innerText.slice(0, 500) : "";
  });
  const hasWho = /poured your cup|talking to the pump|stands up when you come|child seat is still|halfway through a calculation|boots are scuffed|waves at you|came down to meet/.test(who);
  note(`${label} talk open. who-card: ${hasWho ? "YES" : "no"} :: ${who.replace(/\s+/g, " ").slice(0, 180)}`);
  await p.screenshot({ path: shot(`d${(await st()).day}-${label}-talk`) });
  const lines = await T("getLines");
  note(`${label} lines: ${(lines ?? []).join(" || ")}`);
  const blob = (lines ?? []).join(" ");
  if (/valve 14|fourteen/i.test(blob)) {
    const caught = CALL !== "H";
    const saysHid = /keeps hissing|uneasy about valve 14|you hid|initial under the night/i.test(blob);
    const saysCaught = /called me over|called her over|chalked it|was pleased|reads it twice|two different valves|come to get me|disagree on valve 14/i.test(blob);
    if (caught && saysHid) check(false, `catch, but the line tells a hide: ${blob.replace(/\s+/g, " ").slice(0, 160)}`);
    else if (!caught && saysCaught && !saysHid) check(false, `hide, but the line tells a catch: ${blob.replace(/\s+/g, " ").slice(0, 160)}`);
    else note(`valve line fits ${caught ? "catch" : "hide"}`);
  }
  for (let i = 0; i < 80; i++) {
    if ((await T("getMode")) !== "dialogue") break;
    if (await p.getByTestId("talk-choices").count()) {
      await p.waitForTimeout(500);
      await p.keyboard.press(`Digit${pick}`);
      await p.waitForTimeout(350);
      continue;
    }
    await p.keyboard.press("Space");
    await p.waitForTimeout(180);
  }
  return { lines: lines ?? [], hasWho };
}
async function enter(door, from, label) {
  let s = await through(door, from);
  lastArrival = null;
  if (s.beat) {
    lastArrival = s.beat.id;
    await clearBeat(label);
    await clearTalk(label);
    s = await st();
  }
  note(`${label}: now ${s.room} ${s.mode} (${Math.round(s.x)},${Math.round(s.y)}) beat ${lastArrival ?? "none"}`);
  return s;
}

/** Door the player walks out of, and a clear tile just inside it. Coordinates from content.ts. */
const LINK = {
  cafe: [
    { to: "gate", door: { x: 304, y: 96, w: 16, h: 64 }, stand: [270, 128] },
    { to: "parlor", door: { x: 128, y: 240, w: 64, h: 16 }, stand: [160, 210] },
  ],
  gate: [
    { to: "cafe", door: { x: 192, y: 144, w: 16, h: 64 }, stand: [230, 176] },
    { to: "corridor", door: { x: 832, y: 144, w: 16, h: 64 }, stand: [790, 176] },
  ],
  corridor: [
    { to: "gate", door: { x: 0, y: 96, w: 16, h: 64 }, stand: [40, 128] },
    { to: "control", door: { x: 160, y: 0, w: 64, h: 16 }, stand: [192, 48] },
    { to: "engineering", door: { x: 160, y: 240, w: 64, h: 16 }, stand: [176, 200] },
    { to: "breakroom", door: { x: 368, y: 96, w: 16, h: 64 }, stand: [330, 128] },
  ],
  control: [
    { to: "corridor", door: { x: 144, y: 240, w: 64, h: 16 }, stand: [176, 215] },
    { to: "reactor", door: { x: 336, y: 96, w: 16, h: 64 }, stand: [300, 110] },
  ],
  reactor: [
    { to: "control", door: { x: 0, y: 96, w: 16, h: 64 }, stand: [48, 104] },
    { to: "maintenance", door: { x: 144, y: 240, w: 64, h: 16 }, stand: [176, 210] },
    { to: "breakroom", door: { x: 16, y: 240, w: 48, h: 16 }, stand: [40, 200] },
  ],
  engineering: [
    { to: "corridor", door: { x: 144, y: 0, w: 64, h: 16 }, stand: [168, 48] },
    { to: "maintenance", door: { x: 336, y: 96, w: 16, h: 64 }, stand: [300, 128] },
  ],
  maintenance: [
    // The north door's centre sits in the pipes. The open gap is about x 200–210.
    { to: "reactor", door: { x: 176, y: 0, w: 64, h: 16 }, stand: [205, 110] },
    { to: "engineering", door: { x: 0, y: 96, w: 16, h: 64 }, stand: [40, 140] },
  ],
  breakroom: [
    { to: "corridor", door: { x: 0, y: 80, w: 16, h: 64 }, stand: [40, 112] },
    { to: "reactor", door: { x: 208, y: 0, w: 64, h: 16 }, stand: [230, 40] },
  ],
  parlor: [{ to: "cafe", door: { x: 160, y: 0, w: 64, h: 16 }, stand: [192, 48] }],
};

let lastArrival = null;
let avoidRooms = [];

function route(from, goal, avoid) {
  const banned = new Set(avoid);
  const q = [from];
  const prev = new Map([[from, null]]);
  while (q.length) {
    const at = q.shift();
    if (at === goal) break;
    for (const link of LINK[at] ?? []) {
      if (banned.has(link.to) || prev.has(link.to)) continue;
      prev.set(link.to, at);
      q.push(link.to);
    }
  }
  if (!prev.has(goal)) return null;
  const hops = [];
  for (let at = goal; at !== from; ) {
    const before = prev.get(at);
    hops.push(LINK[before].find((l) => l.to === at));
    at = before;
  }
  hops.reverse();
  return hops;
}

async function go(room, avoid = avoidRooms) {
  for (let n = 0; n < 6; n++) {
    let s = await st();
    if (s.mode !== "play") {
      await clearBeat("mid");
      await clearTalk("mid");
      s = await st();
    }
    if (s.room === room) return s;
    const hops = route(s.room, room, avoid);
    if (!hops || !hops.length) {
      note(`no route ${s.room} -> ${room}`);
      return s;
    }
    const hop = hops[0];
    await stand(hop.stand[0], hop.stand[1], `inside the door to ${hop.to}`);
    await enter(hop.door, s.room, `${s.room}-to-${hop.to}`);
  }
  return st();
}

async function nearPress(x, y, key, why) {
  await stand(x, y, why);
  await hold("ArrowUp", 80);
  await p.keyboard.press(key);
  await p.waitForTimeout(400);
  return st();
}

async function academy() {
  let s = await go("control");
  s = await nearPress(248, 150, "KeyE", "in front of the Academy terminal");
  note(`academy press -> ${s.mode}`);
  if (s.mode !== "academy") {
    s = await nearPress(240, 140, "KeyE", "retry academy, one tile closer");
    note(`academy retry -> ${s.mode}`);
  }
  if ((await T("getMode")) === "academy") {
    const title = await p.getByTestId("academy-title").innerText().catch(() => "");
    note(`academy open: ${title}`);
    await p.screenshot({ path: shot(`d${(await st()).day}-academy`) });
    await click(p.getByTestId("academy-close"));
    await p.waitForTimeout(400);
  }
  check((await T("getFlags")).academy === true || (await T("getMode")) === "play", `academy flag or back in play (mode ${await T("getMode")})`);
}

async function valveCall() {
  await go("control");
  let s = await nearPress(96, 150, "KeyP", "in front of Board A");
  if (s.mode !== "incident") s = await nearPress(80, 140, "KeyE", "board with E");
  note(`board -> ${s.mode}`);
  if ((await T("getMode")) !== "incident") {
    check(false, "valve card did not open");
    return;
  }
  const card = await p.getByTestId("paper-incident").innerText();
  note(`valve card: ${card.replace(/\s+/g, " ").slice(0, 400)}`);
  check(/valve 14/i.test(card), "valve card names Valve 14");
  await p.screenshot({ path: shot("d1-valve-card") });
  await p.keyboard.press(`Key${CALL}`);
  await p.waitForTimeout(500);
  const lines = await T("getLines");
  note(`call ${CALL} lines: ${(lines ?? []).join(" || ")}`);
  await p.screenshot({ path: shot("d1-valve-scene") });
  await clearTalk("valve-scene");
  const res = await T("getResidue");
  note(`residue after call: ${JSON.stringify(res)}`);
  const want = CALL === "H" ? "hid" : "caught";
  check(res.valve === want, `valve residue is ${want} (got ${res.valve})`);
}

async function boardShot(tag) {
  await go("control");
  // North of the chair, east of Board A, so the headline plate and the paper log are both in frame.
  await stand(200, 100, "where Board A and the paper log are on screen");
  await p.screenshot({ path: shot(tag) });
}

async function hunt() {
  await go("maintenance");
  let s = await nearPress(272, 136, "KeyE", "on the LOTOTO board's feet");
  note(`maint board -> ${s.mode}`);
  if ((await T("getMode")) !== "maint") {
    s = await nearPress(264, 120, "KeyE", "retry, inside the board's reach");
    note(`maint retry -> ${s.mode}`);
  }
  if ((await T("getMode")) !== "maint") {
    check(false, "LOTOTO hunt did not open");
    return;
  }
  await p.screenshot({ path: shot("d2-lototo-brief") });
  await click(p.getByRole("button", { name: "Start hunt" }));
  await p.getByTestId("maint-canvas").waitFor();
  const box = await p.getByTestId("maint-canvas").boundingBox();
  // Nine tags. Click each centre. The lie is a random slot.
  for (let i = 0; i < 9; i++) {
    if ((await T("getMode")) !== "maint") break;
    const endBtn = p.getByRole("button", { name: "Back to the wing" });
    if (await endBtn.count()) break;
    const c = i % 3;
    const r = Math.floor(i / 3);
    const x = 18 + c * 100 + (r % 2) * 10 + 43;
    const y = 28 + r * 46 + 20;
    await p.mouse.click(box.x + (x / 320) * box.width, box.y + (y / 180) * box.height);
    await p.waitForTimeout(120);
  }
  await p.screenshot({ path: shot("d2-lototo-end") });
  const back = p.getByRole("button", { name: "Back to the wing" });
  if (await back.count()) await click(back);
  await p.waitForTimeout(400);
  const res = await T("getResidue");
  note(`after hunt residue ${JSON.stringify(res)} mode ${await T("getMode")}`);
  if ((await T("getMode")) === "incident") {
    note("hunt missed; the lockout card opened");
    await p.keyboard.press("KeyR");
    await p.waitForTimeout(400);
    await clearTalk("lototo-card");
  }
}

async function dose(key) {
  await go("maintenance");
  await stand(232, 136, "on the dose sticker");
  await p.keyboard.press("KeyE");
  await p.waitForTimeout(400);
  let s = await st();
  note(`dose press -> ${s.mode} at ${Math.round(s.x)},${Math.round(s.y)}`);
  if (s.mode !== "incident") {
    await stand(210, 145, "closer to the sticker");
    await p.keyboard.press("KeyE");
    await p.waitForTimeout(400);
    s = await st();
    note(`dose E -> ${s.mode}`);
  }
  if ((await T("getMode")) === "incident") {
    const card = await p.getByTestId("paper-incident").innerText();
    note(`dose card: ${card.replace(/\s+/g, " ").slice(0, 280)}`);
    await p.screenshot({ path: shot("d3-dose-card") });
    await p.keyboard.press(`Key${key}`);
    await p.waitForTimeout(400);
    await clearTalk("dose");
  } else check(false, "dose card did not open");
}

async function talkNear(id) {
  const live = await T("getLive");
  const n = (live ?? []).find((x) => x.id === id);
  if (!n) {
    note(`${id} is not on the floor`);
    return;
  }
  note(`${id} is in ${n.room} at ${n.x},${n.y} emote ${n.emote}`);
  await go(n.room);
  if ((await T("getRoom")) !== n.room) return;
  await stand(n.x - 6, n.y + 2, `beside ${id}`);
  await p.keyboard.press("KeyE");
  await p.waitForTimeout(400);
  if ((await T("getMode")) !== "dialogue") {
    await p.keyboard.press("KeyE");
    await p.waitForTimeout(300);
  }
  if ((await T("getMode")) === "dialogue") return clearTalk(id);
  note(`${id}: E did not open a talk (mode ${await T("getMode")})`);
  return null;
}

async function closeDay(n) {
  const can = await T("canClose");
  note(`day ${n} canClose before the clock: ${can} objective ${(await T("getObjective")) ?? ""}`);
  note("setup: setMinutes(840) — the day's jobs are done, K needs the afternoon");
  await T("setMinutes", 840);
  const can2 = await T("canClose");
  note(`day ${n} canClose at 14:00: ${can2} clock ${await T("getTimeLabel")}`);
  check(can2 === true, `day ${n}: K is allowed at 14:00`);
  await p.keyboard.press("KeyK");
  await p.waitForTimeout(600);
  const mode = await T("getMode");
  note(`day ${n} after K: ${mode}`);
  if (mode !== "eod") {
    check(false, `day ${n}: K did not close (mode ${mode})`);
    return;
  }
  const log = await T("getWeekLog");
  note(`week log at close of day ${n}: ${JSON.stringify(log)}`);
  const eod = await p.getByTestId("paper-eod").innerText();
  note(`eod card: ${eod.replace(/\s+/g, " ").slice(0, 500)}`);
  await p.screenshot({ path: shot(`d${n}-eod`) });
  await click(p.getByTestId("eod-next"));
  await p.waitForTimeout(700);
  const mode2 = await T("getMode");
  note(`after clock-out: ${mode2} day ${await T("getDay")}`);
  if (mode2 === "brief") {
    let holt = "";
    for (let i = 0; i < 12; i++) {
      holt = await lineText();
      if (holt.length > 12) break;
      await p.waitForTimeout(150);
    }
    const res = await T("getResidue");
    const day = await T("getDay");
    const prev = day - 1;
    const how = prev === 1 ? res.valve : prev === 2 ? res.tag : prev === 3 ? res.dose : "open";
    const yest =
      how === "hid" && prev === 1 ? "Yesterday you hid. The paper still disagrees with the board."
      : how === "hid" && prev === 2 ? "Yesterday you hid. The tag is still up."
      : how === "hid" && prev === 3 ? "Yesterday you hid. The sticker still says 40."
      : how === "caught" && prev === 1 ? "Yesterday the board and the paper agreed."
      : how === "caught" && prev === 2 ? "Yesterday the tag came down."
      : how === "caught" && prev === 3 ? "Yesterday someone said 40 out loud."
      : "(quiet)";
    note(`morning brief day ${day}: ${holt}`);
    note(`yesterday expected from residue ${how}: ${yest}`);
    await p.screenshot({ path: shot(`d${day}-brief`) });
    for (let i = 0; i < 30 && (await T("getMode")) === "brief"; i++) {
      if (await p.getByTestId("brief-walk").count()) {
        await click(p.getByTestId("brief-walk"));
      } else await p.keyboard.press("Space");
      await p.waitForTimeout(200);
    }
    await p.waitForTimeout(400);
  }
}

async function peopleLines(day, skip = []) {
  note(`--- lines on day ${day} ---`);
  const skipSet = new Set(skip);
  for (const id of ["mabel", "elena", "holt", "jordan", "tommy", "marcus", "priya"]) {
    if (skipSet.has(id)) {
      const n = (await T("getLive") ?? []).find((x) => x.id === id);
      note(`${id} not visited. room ${n?.room ?? "?"} emote ${n?.emote ?? "?"}`);
      continue;
    }
    const spoke = await talkNear(id);
    if (id === "marcus" && GAME === "C" && day === 2) {
      check(lastArrival === "marcus", `game C day 2: Marcus's beat on the first visit to engineering (${lastArrival})`);
    }
  }
  const live = await T("getLive");
  note(`floor: ${JSON.stringify(live)}`);
  const mabel = (live ?? []).find((x) => x.id === "mabel");
  const jordan = (live ?? []).find((x) => x.id === "jordan");
  if (CALL === "H") {
    check(mabel?.emote === "dots", `after the hide, Mabel's cup shows the dots (${mabel?.emote})`);
    check(jordan?.room === "breakroom", `after the hide, Jordan is in the break room (${jordan?.room})`);
  } else {
    check(mabel?.emote !== "dots", `no hide, so Mabel's cup is not the dots (${mabel?.emote})`);
  }
  if ((await T("getRoom")) !== "cafe" && !avoidRooms.includes("cafe")) await go("cafe");
  await p.screenshot({ path: shot(`d${day}-cafe`) });
}

try {
  note(`game ${GAME} call ${CALL}`);
  await p.goto(URL);
  await p.getByTestId("new-shift").waitFor();
  let typed = false;
  for (let attempt = 0; attempt < 3 && !typed; attempt++) {
    if (await p.getByTestId("new-shift").count()) {
      await click(p.getByTestId("plant-holt"));
      await click(p.getByTestId("new-shift"));
      await p.getByRole("button", { name: "Continue to the desktop" }).click();
      await p.getByTestId("task-start-shift").waitFor({ timeout: 8000 });
      await click(p.getByTestId("task-start-shift"));
      await p.waitForTimeout(900);
      await click(p.getByTestId("role-transferred"));
      await p.waitForTimeout(600);
      await p.getByRole("button", { name: "Continue" }).first().click();
      await p.waitForTimeout(500);
    }
    const heading = (await p.locator("h2").first().innerText().catch(() => "")).trim();
    note(`builder: ${heading}`);
    if (!/plant type/i.test(heading)) {
      const cont = p.getByTestId("builder-continue");
      if (await cont.count()) {
        await click(cont);
        await p.waitForTimeout(400);
      }
    }
    const pwr = p.getByRole("button", { name: /^PWR/ });
    if (await pwr.count()) {
      try {
        await pwr.click({ timeout: 6000 });
        typed = true;
      } catch (err) {
        note(`PWR click missed (${String(err).slice(0, 80)})`);
      }
    }
    if (!typed) {
      note(`plant type not on screen, attempt ${attempt + 1}`);
      await p.goto(URL);
      await p.getByTestId("new-shift").waitFor();
    }
  }
  if (!typed) throw new Error("plant type step never showed PWR");
  for (let i = 0; i < 8; i++) {
    const btn = p.getByTestId("builder-continue");
    if (!(await btn.count())) break;
    await click(btn);
    await p.waitForTimeout(350);
  }
  await click(p.getByRole("button", { name: "Sign the unit" }));
  await p.waitForTimeout(1200);
  check((await T("getPlant"))?.type === "pwr", "signed a PWR at Holt's plant");

  // Day 1 brief
  for (let i = 0; i < 40 && (await T("getMode")) === "intro"; i++) {
    await p.keyboard.press("Space");
    await p.waitForTimeout(150);
  }
  check((await T("getMode")) === "brief", "day 1 brief");
  note(`day 1 holt line: ${await lineText()}`);
  await p.screenshot({ path: shot("d1-brief") });
  for (let i = 0; i < 20 && (await T("getMode")) === "brief"; i++) {
    if (await p.getByTestId("brief-walk").count()) await click(p.getByTestId("brief-walk"));
    else await p.keyboard.press("Space");
    await p.waitForTimeout(200);
  }
  await p.waitForTimeout(400);
  let s = await st();
  check(s.beat?.id === "mabel", `cafe opens on Mabel (${JSON.stringify(s.beat)})`);
  await clearBeat("mabel");
  await clearTalk("mabel", 2);

  await go("gate");
  check(lastArrival === "elena", `lot: Elena's beat (${lastArrival})`);
  await go("corridor");
  check(lastArrival === "door", `plant door beat (${lastArrival})`);
  if (GAME !== "C") {
    await go("engineering");
    check(lastArrival === "marcus", `engineering: Marcus's beat (${lastArrival})`);
    await go("maintenance");
    check(lastArrival === "tommy", `maintenance: Tommy's beat (${lastArrival})`);
    await go("reactor");
    check(lastArrival === "priya", `reactor: Priya's beat (${lastArrival})`);
    await go("control");
    check(lastArrival === "holt", `control: Holt's beat (${lastArrival})`);
  } else {
    avoidRooms = ["engineering", "maintenance", "breakroom"];
    await go("control");
    check(lastArrival === "holt", `control: Holt's beat, without the other wings (${lastArrival})`);
  }
  await academy();
  await valveCall();
  await boardShot("d1-board");
  if (GAME !== "C") {
    avoidRooms = [];
    await go("breakroom");
    check(lastArrival === "jordan", `break room: Jordan's beat (${lastArrival})`);
  } else {
    note("game C day 1 does not enter engineering, maintenance, or the break room");
  }
  await peopleLines(1, GAME === "C" ? ["jordan", "tommy", "marcus"] : []);
  await closeDay(1);
  if ((await T("getDay")) !== 2) throw new Error("day 1 did not close");

  // Day 2
  s = await st();
  note(`day 2 start room ${s.room} mode ${s.mode} clock ${s.time}`);
  if (GAME === "C") {
    avoidRooms = ["engineering", "breakroom"];
    await go("maintenance");
    s = await st();
    check(s.room === "maintenance" && lastArrival === "tommy", `game C day 2: Tommy's beat on the first visit (${s.room}, ${lastArrival})`);
    avoidRooms = ["breakroom"];
  } else avoidRooms = [];
  await hunt();
  await academy();
  await peopleLines(2, GAME === "C" ? ["jordan"] : []);
  await closeDay(2);
  if ((await T("getDay")) !== 3) throw new Error("day 2 did not close");

  // Day 3
  avoidRooms = [];
  if (GAME === "C") {
    await go("breakroom");
    s = await st();
    check(s.room === "breakroom" && !lastArrival, `game C day 3: Jordan has no beat (${s.room}, ${lastArrival})`);
    const spoke = await talkNear("jordan");
    check(spoke?.hasWho === true, "game C day 3: Jordan's ordinary talk opens with his who-card");
  }
  await dose("R");
  await go("engineering");
  await talkNear("marcus");
  await peopleLines(3);
  await boardShot("d3-board");
  const log = await T("getWeekLog");
  note(`final week log: ${JSON.stringify(log)}`);
  const res = await T("getResidue");
  note(`final residue: ${JSON.stringify(res)}`);
  check(errs.length === 0, `no page errors (${errs.length})`);
  if (errs.length) note(errs.join(" / "));
} catch (e) {
  note(`SCRIPT ERROR ${e?.stack ?? e}`);
  check(false, "script finished");
  try { await p.screenshot({ path: shot("error") }); } catch { /* page may be gone */ }
}
writeFileSync(join(OUT, "log.txt"), out.join("\n") + "\n");
await ctx.close();
