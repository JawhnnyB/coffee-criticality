// Day 1 with the introductions as room transitions, played with real input from a new game.
// Keyboard and mouse for every choice, line and door. Read-only hooks: getRoom, getMode, getX, getY, getRoomIntro,
// getLines, getFlags, getTimeLabel, getNpcs, getObjective, getResidue. One setup hook, labelled where used: `warp`
// inside the room the player is already in, to stand by a door or an object (the walker can't plan around pipes).
// It never changes room, so every room is still entered by walking through its door with the arrow keys.
//   cd docs/audit/2026-12-13-day1-intros && node day1.mjs [URL]   (writes result.txt and the shots here)
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync, rmSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const PROFILE = "/tmp/cc-day1-profile";
rmSync(PROFILE, { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext(PROFILE, { viewport: { width: 1280, height: 720 } });
const p = ctx.pages()[0] ?? (await ctx.newPage());
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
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
    return { x: t.getX(), y: t.getY(), room: t.getRoom(), mode: t.getMode(), beat: t.getRoomIntro(), time: t.getTimeLabel() };
  });
const clickBox = async (loc) => {
  const r = await loc.boundingBox();
  await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
};
const hold = async (k, ms) => {
  await p.keyboard.down(k);
  await p.waitForTimeout(ms);
  await p.keyboard.up(k);
};
const lineText = () => p.evaluate(() => document.querySelector(".intro-line [aria-hidden=true]")?.textContent ?? "");
const talkText = () => p.evaluate(() => document.querySelector(".dialogue-line [aria-hidden=true]")?.textContent ?? document.querySelector(".dialogue-line")?.textContent ?? "");

/** Labelled setup: stand at (x, y) in the room the player is already in. */
async function stand(x, y, why) {
  const room = await T("getRoom");
  await T("warp", room, x, y);
  await p.waitForTimeout(250);
  note(`setup: warp within ${room} to (${x}, ${y}): ${why}`);
}
/** Walk toward (tx, ty) with the arrow keys. Stops when a beat starts, the mode changes or the room changes. */
async function walkTo(tx, ty, tol = 6) {
  const start = await st();
  let last = start;
  let stuck = 0;
  for (let i = 0; i < 160; i++) {
    const s = await st();
    if (s.beat || s.mode !== "play" || s.room !== start.room) return s;
    const dx = tx - s.x;
    const dy = ty - s.y;
    if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s;
    let horiz = Math.abs(dx) > Math.abs(dy);
    if (stuck >= 2) horiz = !horiz;
    const d = horiz ? dx : dy;
    const key = horiz ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp";
    const ms = Math.min(260, 50 + Math.abs(d) * 10);
    if (stuck >= 4) {
      // Round a corner: a short sidestep, then try again.
      await hold(horiz ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight", 260);
      stuck = 0;
    }
    await hold(key, ms);
    const now = await st();
    stuck = Math.hypot(now.x - last.x, now.y - last.y) < 1.5 ? stuck + 1 : 0;
    last = now;
  }
  return st();
}
/** Walk through a door: to its centre, then on past the edge, until the room changes or a beat starts. */
async function through(door, room) {
  const cx = door.x + door.w / 2;
  const cy = door.y + door.h / 2;
  const edge = door.w > door.h ? "y" : "x";
  const inside = edge === "x" ? { x: cx < 100 ? 30 : cx - 22, y: cy } : { x: cx, y: cy < 100 ? 30 : cy - 22 };
  let s = await walkTo(inside.x, inside.y, 8);
  if (s.room === room && !s.beat) s = await walkTo(cx, cy, 3);
  for (let i = 0; i < 20 && s.room === room && !s.beat && s.mode === "play"; i++) {
    const key = edge === "x" ? (cx < 100 ? "ArrowLeft" : "ArrowRight") : cy < 100 ? "ArrowUp" : "ArrowDown";
    await hold(key, 200);
    s = await st();
  }
  // The transition fades; the beat starts once the new room is in.
  for (let i = 0; i < 20; i++) {
    s = await st();
    if (s.beat || (s.room !== room && s.mode === "play")) break;
    await p.waitForTimeout(100);
  }
  await p.waitForTimeout(300);
  return st();
}
/** Read a room beat to its end with Space; returns every text the line box showed (whole lines among them). */
async function beatThrough(shot) {
  const seen = [];
  for (let i = 0; i < 80; i++) {
    const s = await st();
    if (!s.beat) break;
    seen.push(await lineText());
    await p.keyboard.press("Space");
    await p.waitForTimeout(180);
    seen.push(await lineText());
    if (shot && i === 2) await p.screenshot({ path: shot });
  }
  return [...new Set(seen.filter(Boolean))];
}
/** Read a talk to its end with Space, picking `pick` (1–3) at the question. Returns the talk's lines. */
async function talkThrough(pick = 1, shot) {
  const seen = [];
  if ((await T("getMode")) === "dialogue") seen.push(...(await T("getLines")));
  for (let i = 0; i < 120; i++) {
    if ((await T("getMode")) !== "dialogue") break;
    const t = await talkText();
    if (t && !seen.includes(t)) seen.push(t);
    if (await p.getByTestId("talk-choices").count()) {
      if (shot) await p.screenshot({ path: shot });
      await p.waitForTimeout(600);
      await p.keyboard.press(`Digit${pick}`);
      await p.waitForTimeout(400);
      continue;
    }
    await p.keyboard.press("Space");
    await p.waitForTimeout(220);
  }
  return seen;
}

// ---------------------------------------------------------------------------------------------------------------
await p.goto(URL);
await p.getByTestId("new-shift").waitFor();
await p.waitForTimeout(500);
await clickBox(p.getByTestId("new-shift"));
await p.getByRole("button", { name: "Continue to the desktop" }).click();
await p.getByTestId("task-start-shift").waitFor({ timeout: 5000 });
await clickBox(p.getByTestId("task-start-shift"));
await p.waitForTimeout(1200);
await p.mouse.click(735, 280); // badge: Transferred engineer
await p.waitForTimeout(900);
await p.getByRole("button", { name: "Continue" }).first().click();
await p.waitForTimeout(700);
for (let i = 0; i < 8; i++) {
  const btn = p.getByTestId("builder-continue");
  if (!(await btn.count())) break;
  await clickBox(btn);
  await p.waitForTimeout(600);
}
await clickBox(p.getByRole("button", { name: "Sign the unit" }));
await p.waitForTimeout(1400);

// 1. Cold open: one silent card, the player's narration, no one speaking.
check((await T("getMode")) === "intro", "cold open: the builder leads into the intro card");
const open1 = await lineText();
check(!!open1 && !/^[A-Z .]+: /.test(open1), `cold open: narration with no speaker in front: "${open1.slice(0, 60)}"`);
await p.screenshot({ path: "1-cold-open.png" });
let introPresses = 0;
for (; introPresses < 60 && (await T("getMode")) === "intro"; introPresses++) {
  await p.keyboard.press("Space");
  await p.waitForTimeout(250);
}
check((await T("getMode")) === "brief", `cold open: done in ${introPresses} Space presses (two lines), then the day card`);
for (let i = 0; i < 40 && (await T("getMode")) === "brief"; i++) {
  await p.keyboard.press("Space");
  await p.waitForTimeout(200);
}
await p.waitForTimeout(400);

// 2. Cafe: Mabel's beat plays as the way into the room, the world waits, then the talk carries on in the cafe.
let s = await st();
check(s.room === "cafe" && s.beat?.id === "mabel", `cafe: Mabel's beat is on screen as play starts (${JSON.stringify(s.beat)})`);
const lead = await lineText();
check(/^DR\. MABEL QUINN: /.test(lead), `cafe: her name leads her line: "${lead.slice(0, 50)}"`);
const before = await st();
await hold("ArrowUp", 700);
await p.waitForTimeout(800);
const after = await st();
check(before.x === after.x && before.y === after.y && before.time === after.time, `cafe: the world waits under the beat (x ${before.x}->${after.x}, clock ${before.time}->${after.time})`);
const barUnder = await p.getByTestId("shift-bar").count();
check(barUnder === 0, "cafe: no shift bar under the beat, so nothing can be launched mid-beat");
await p.screenshot({ path: "2-mabel-beat.png" });
const mabelBeat = await beatThrough();
note(`Mabel's beat: ${mabelBeat.length} lines`);
s = await st();
check(s.mode === "dialogue", `cafe: the beat hands over to the talk in the room (mode ${s.mode})`);
const mabelLines = await T("getLines");
check(/north wall/.test(mabelLines[0]) && mabelLines.some((l) => /night operator/.test(l)), `cafe: Mabel carries on with the chalk wall and the night operator`);
const whoCard = await p.evaluate(() => document.body.innerText.includes("She poured your cup before you reached the counter."));
check(!whoCard, "cafe: no who-card on the carried-on talk (she was just introduced)");
check((await p.getByTestId("shift-bar").count()) === 1, "cafe: the shift bar is back for the talk in the room");
const mabelSeen = await talkThrough(2, "3-mabel-question.png");
const flags1 = await T("getFlags");
check(!!flags1["choice:mabel-catch"] && !!flags1.mabelTalked && !!flags1["intro:mabel"], "cafe: picked 2 (Why didn't he stop?); Mabel met, beat marked seen");
note(`Mabel's reply: "${mabelSeen.find((l) => /carrying something/.test(l)) ?? "?"}"`);
check((await T("getMode")) === "play", "cafe: back to walking");
s = await st();
check(!s.beat, "cafe: the beat does not play again after the talk");

// 3. The lot: Elena's beat on the way in.
s = await through({ x: 304, y: 96, w: 16, h: 64 }, "cafe");
check(s.room === "gate" && s.beat?.id === "elena", `lot: Elena's beat plays on the way in (${s.room}, ${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "4-elena-beat.png" });
const elenaBeat = await beatThrough();
check(elenaBeat.some((l) => /handovers are where things slip/.test(l)), "lot: Elena says handovers are where things slip");
const elenaSeen = await talkThrough(1);
check(elenaSeen.some((l) => /Thirty seconds from the door/.test(l)), "lot: Elena says where she'll be (the lot, thirty seconds from the door)");

// 4. The plant door: the threshold beat, narration only, no talk after.
s = await through({ x: 832, y: 144, w: 16, h: 64 }, "gate");
check(s.room === "corridor" && s.beat?.id === "door", `corridor: the door beat plays on the way into the plant (${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "5-door-beat.png" });
await beatThrough();
await p.waitForTimeout(300);
check((await T("getMode")) === "play", "corridor: the door beat ends in the corridor, no talk");

// 5. Engineering: Marcus.
s = await through({ x: 160, y: 240, w: 64, h: 16 }, "corridor");
check(s.room === "engineering" && s.beat?.id === "marcus", `engineering: Marcus's beat (${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "6-marcus-beat.png" });
const marcusBeat = await beatThrough();
check(marcusBeat.some((l) => /don't pick the polite one/.test(l)), "engineering: Marcus: when two gauges argue, don't pick the polite one");
const marcusSeen = await talkThrough(1);
check(marcusSeen.some((l) => /forty/.test(l)), "engineering: his question is the two numbers");

// 6. Maintenance: Tommy. Then Valve 14's sticker before Holt: the board isn't yours yet.
s = await through({ x: 336, y: 96, w: 16, h: 64 }, "engineering");
check(s.room === "maintenance" && s.beat?.id === "tommy", `maintenance: Tommy's beat (${JSON.stringify(s.beat)})`);
await beatThrough();
await talkThrough(2);
check(!!(await T("getFlags"))["choice:tommy-where"], "maintenance: Tommy's talk carries on; picked Where's the wrong card?");
await stand(212, 150, "below the dose sticker, out of Tommy's reach (pipes and Tommy wall it off from the door)");
await hold("ArrowUp", 90);
note(`at the sticker (${Math.round((await st()).x)}, ${Math.round((await st()).y)}), prompt: ${(await p.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "))).trim()}`);
await p.keyboard.press("KeyE");
await p.waitForTimeout(400);
const waitToast = await p.evaluate(() => document.body.innerText);
const sawWait = /Holt hasn't handed you Board A yet/.test(waitToast);
const stillPlay = (await T("getMode")) === "play";
check(sawWait && stillPlay, `maintenance: E at the sticker before Holt says so and opens nothing (toast ${sawWait}, mode ${await T("getMode")})`);
await p.screenshot({ path: "7-wait-holt.png" });

// 7. Reactor hall: Priya, met where the heat is.
await stand(205, 110, "under the north door, right of the pipe run");
s = await through({ x: 176, y: 0, w: 64, h: 16 }, "maintenance");
check(s.room === "reactor" && s.beat?.id === "priya", `reactor: Priya's beat (${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "8-priya-beat.png" });
const priyaBeat = await beatThrough();
check(priyaBeat.some((l) => /has to leave/.test(l)), "reactor: Priya: every bit of it has to leave");
await talkThrough(1);
check(!!(await T("getFlags"))["choice:priya-walk"], "reactor: picked Yes. Show me the real thing.");
const priyaStill = (await T("getNpcs")).includes("priya");
check(priyaStill, "reactor: Priya is still in the hall after the talk (she doesn't vanish to her desk)");

// 8. Control: Holt's beat, his question, then Board A.
await stand(40, 104, "inside the west door, between the cabinet and the valve");
s = await through({ x: 0, y: 96, w: 16, h: 40 }, "reactor");
check(s.room === "control" && s.beat?.id === "holt", `control: Holt's beat (${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "9-holt-beat.png" });
await beatThrough();
const holtSeen = await talkThrough(1, "10-holt-question.png");
check(holtSeen.some((l) => /Board A is yours this morning/.test(l)), "control: Holt ends on Board A: read it against the paper log");
const obj = await T("getObjective");
check(/Board A/.test(obj), `control: the task is the board now: "${obj}"`);

// 9. Board A: P opens the call card (it used to settle it at once); the card names Elena and Holt.
await stand(80, 140, "in front of Board A, left of Holt and the chair");
await hold("ArrowUp", 150);
const near = await p.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "));
note(`at the board, prompt: ${near.trim()}`);
await p.keyboard.press("KeyP");
await p.waitForTimeout(500);
check((await T("getMode")) === "incident", `board: P opens the call card instead of settling it (mode ${await T("getMode")})`);
const card = await p.getByTestId("paper-incident").innerText();
check(/P · Fetch Elena\./.test(card) && /R · Write it up for Holt\./.test(card) && /H · Leave it\./.test(card), "board: the card names the people: Fetch Elena, Write it up for Holt, Leave it");
check(/P fetches Elena\. R writes it up for Holt\. H leaves it\./.test(card), "board: the coach line says the same");
await p.screenshot({ path: "11-valve-card.png" });
await p.waitForTimeout(400);
await p.keyboard.press("KeyP");
await p.waitForTimeout(500);
check((await T("getMode")) === "dialogue", `peer: the call ends in a scene, not a toast (mode ${await T("getMode")})`);
const peerLines = await T("getLines");
check(peerLines.length === 3 && /Elena comes in/.test(peerLines[0]) && /Two different valves/.test(peerLines[1]), "peer: Elena comes in and reads it with you");
const toastLeft = await p.evaluate(() => document.body.innerText.includes("You pull Elena in. Two sets of eyes."));
check(!toastLeft, "peer: the old toast does not repeat the scene");
await p.screenshot({ path: "12-peer-scene.png" });
await talkThrough(1);
const res = await T("getResidue");
check(res.valve === "caught" && (await T("getMode")) === "play", `peer: Valve 14 caught, back to walking (${res.valve})`);
const fl = await T("getFlags");
check(!!fl.elenaSecondEyes, "peer: Elena's second-eyes flag is set, as before");

// 10. Break room: Jordan. Control -> corridor -> break room.
await stand(176, 215, "above the south door");
s = await through({ x: 144, y: 240, w: 64, h: 16 }, "control");
check(s.room === "corridor" && !s.beat, `corridor again: no beat the second time (${JSON.stringify(s.beat)})`);
await stand(340, 128, "inside the east door");
s = await through({ x: 368, y: 96, w: 16, h: 64 }, "corridor");
check(s.room === "breakroom" && s.beat?.id === "jordan", `break room: Jordan's beat (${JSON.stringify(s.beat)})`);
await p.screenshot({ path: "13-jordan-beat.png" });
await beatThrough();
await talkThrough(1);
const met = await T("getFlags");
const all = ["mabel", "elena", "holt", "marcus", "jordan", "tommy"].every((id) => met[`${id}Talked`]) && ["mabel", "elena", "door", "holt", "marcus", "jordan", "priya", "tommy"].every((id) => met[`intro:${id}`]);
check(all, "day 1: everyone met once, every beat marked seen in the save flags");

// 11. Esc skips a beat to its talk; checked on reload is not possible (all met), so it is checked in branches.mjs.
check(errs.length === 0, `no page errors (${errs.length})`);
if (errs.length) note(errs.join(" / "));
writeFileSync("result.txt", out.join("\n") + "\n");
await ctx.close();
