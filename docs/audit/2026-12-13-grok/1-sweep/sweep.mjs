// Day 1 on one plant and one reactor type. Copied from day1.mjs (13 December).
// Real keys and clicks. Read-only hooks. In-room warps are printed as setup: lines and never change room.
//   node sweep.mjs URL holt|colt pwr|bwr|pebble|msr [390]
// Writes <plant>-<type>.txt and the shots beside this file (or in 390/ for the phone viewport).
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const URL = process.argv[2];
const PLANT = process.argv[3];
const TYPE = process.argv[4];
const PHONE = process.argv[5] === "390";
if (!URL || !["holt", "colt"].includes(PLANT) || !["pwr", "bwr", "pebble", "msr"].includes(TYPE)) {
  console.error("usage: node sweep.mjs URL holt|colt pwr|bwr|pebble|msr [390]");
  process.exit(2);
}
const CALL = {
  "holt-pwr": "P",
  "holt-bwr": "R",
  "holt-pebble": "H",
  "holt-msr": "P",
  "colt-pwr": "R",
  "colt-bwr": "H",
  "colt-pebble": "P",
  "colt-msr": "R",
}[`${PLANT}-${TYPE}`];
const TYPE_NAME = { pwr: "PWR", bwr: "BWR", pebble: "Pebble / TRISO", msr: "MSR / salt" };
const BOSS = PLANT === "colt" ? "Colt" : "Holt";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = PHONE ? join(HERE, "390") : HERE;
mkdirSync(OUT, { recursive: true });
const tag = `${PLANT}-${TYPE}`;
let shotN = 0;
const shot = (what) => {
  shotN += 1;
  return join(OUT, `${tag}-${String(shotN).padStart(2, "0")}-${what}.png`);
};

const PROFILE = `/tmp/cc-sweep-${tag}${PHONE ? "-390" : ""}`;
rmSync(PROFILE, { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext(PROFILE, {
  viewport: PHONE ? { width: 390, height: 844 } : { width: 1280, height: 720 },
});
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
const click = async (loc) => {
  await loc.scrollIntoViewIfNeeded();
  const r = await loc.boundingBox();
  if (!r) throw new Error("no box for click");
  await p.mouse.click(r.x + r.width / 2, r.y + Math.min(r.height / 2, r.height - 4));
};
const hold = async (k, ms) => {
  await p.keyboard.down(k);
  await p.waitForTimeout(ms);
  await p.keyboard.up(k);
};
const lineText = () => p.evaluate(() => document.querySelector(".intro-line [aria-hidden=true]")?.textContent ?? "");
const talkText = () => p.evaluate(() => document.querySelector(".dialogue-line [aria-hidden=true]")?.textContent ?? document.querySelector(".dialogue-line")?.textContent ?? "");
const lineFit = () =>
  p.evaluate(() => {
    const el = document.querySelector(".intro-line");
    if (!el) return null;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 0;
    const lines = lh ? Math.round(el.scrollHeight / lh) : 0;
    const full = el.querySelector(".sr-only")?.textContent ?? "";
    const shown = el.querySelector("[aria-hidden=true]")?.textContent ?? "";
    return { lines, h: el.scrollHeight, lh, whole: full.length > 0 && shown === full, text: full.slice(0, 140) };
  });
async function talkWhole() {
  for (let i = 0; i < 160; i++) {
    const done = await p.evaluate(() => {
      const el = document.querySelector(".dialogue-line");
      if (!el) return false;
      const full = el.querySelector(".sr-only")?.textContent ?? "";
      const shown = el.querySelector("[aria-hidden=true]")?.textContent ?? "";
      return full.length > 0 && shown === full;
    });
    if (done) return;
    await p.waitForTimeout(40);
  }
}
async function waitWhole() {
  for (let i = 0; i < 160; i++) {
    const f = await lineFit();
    if (f?.whole) return f;
    await p.waitForTimeout(40);
  }
  return lineFit();
}

async function stand(x, y, why) {
  const room = await T("getRoom");
  await T("warp", room, x, y);
  await p.waitForTimeout(250);
  note(`setup: warp within ${room} to (${x}, ${y}): ${why}`);
}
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
  for (let i = 0; i < 20; i++) {
    s = await st();
    if (s.beat || (s.room !== room && s.mode === "play")) break;
    await p.waitForTimeout(100);
  }
  await p.waitForTimeout(300);
  return st();
}
async function beatThrough(what) {
  const seen = [];
  const first = await waitWhole();
  if (first) {
    seen.push(first.text);
    note(`fit ${what}: ${first.lines} lines, whole ${first.whole}`);
    check(first.lines > 0 && first.lines <= 2, `${what}: first line fits in two lines (${first.lines})`);
  }
  if (what) await p.screenshot({ path: shot(what) });
  for (let i = 0; i < 80; i++) {
    const s = await st();
    if (!s.beat && (await T("getMode")) !== "intro") break;
    seen.push(await lineText());
    await p.keyboard.press("Space");
    await p.waitForTimeout(180);
    seen.push(await lineText());
  }
  return [...new Set(seen.filter(Boolean))];
}
async function talkThrough(pick = 1, what) {
  const seen = [];
  if ((await T("getMode")) === "dialogue") seen.push(...(await T("getLines")));
  let shotDone = false;
  for (let i = 0; i < 120; i++) {
    if ((await T("getMode")) !== "dialogue") break;
    const t = await talkText();
    if (t && !seen.includes(t)) seen.push(t);
    if (await p.getByTestId("talk-choices").count()) {
      if (what && !shotDone) {
        await talkWhole();
        await p.screenshot({ path: shot(what) });
        shotDone = true;
      }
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
function holtLeak(label, text) {
  if (PLANT !== "colt") return;
  const hit = /Holt/.test(text);
  check(!hit, `${label}: no "Holt" in the text`);
  if (hit) note(`${label} still says Holt`);
}

// ---------------------------------------------------------------------------------------------------------------
try {
note(`run ${tag} call ${CALL} viewport ${PHONE ? "390x844" : "1280x720"}`);
await p.goto(URL);
await p.getByTestId("new-shift").waitFor();
await p.waitForTimeout(400);
await click(p.getByTestId(`plant-${PLANT}`));
await p.waitForTimeout(300);
await click(p.getByTestId("new-shift"));
await p.getByRole("button", { name: "Continue to the desktop" }).click();
if (PHONE) {
  // The phone lands on the home screen. Start shift is there, not on the taskbar.
  await p.getByTestId("phone-home").waitFor({ timeout: 8000 });
  await click(p.getByTestId("phone-home").getByTestId("start-shift"));
} else {
  await p.getByTestId("task-start-shift").waitFor({ timeout: 8000 });
  await click(p.getByTestId("task-start-shift"));
}
await p.waitForTimeout(1200);
await click(p.getByTestId("role-transferred"));
await p.waitForTimeout(900);
await p.getByRole("button", { name: "Continue" }).first().click();
await p.waitForTimeout(700);
// That Continue is the builder's first step, so Plant type is already on screen.
// (A second builder-continue here would skip the type and land on Power.)
const heading = (await p.locator("h2").first().innerText().catch(() => "")).trim();
note(`builder heading: ${heading}`);
if (!/plant type/i.test(heading)) {
  await click(p.getByTestId("builder-continue"));
  await p.waitForTimeout(500);
}
await click(p.getByRole("button", { name: TYPE_NAME[TYPE] }));
await p.waitForTimeout(400);
for (let i = 0; i < 8; i++) {
  const btn = p.getByTestId("builder-continue");
  if (!(await btn.count())) break;
  await click(btn);
  await p.waitForTimeout(500);
}
await click(p.getByRole("button", { name: "Sign the unit" }));
await p.waitForTimeout(1400);
const signed = await T("getPlant");
note(`signed type ${signed?.type ?? "?"}`);
check(signed?.type === TYPE, `builder: the signed unit is a ${TYPE} (got ${signed?.type})`);

check((await T("getMode")) === "intro", "cold open: the builder leads into the intro card");
const open1 = await waitWhole();
check(!!open1?.text && !/^[A-Z .]+: /.test(open1.text), `cold open: narration with no speaker in front: "${(open1?.text ?? "").slice(0, 60)}"`);
if (open1) note(`fit cold-open: ${open1.lines} lines`);
check((open1?.lines ?? 9) <= 2, `cold open: first line fits in two lines (${open1?.lines})`);
await p.screenshot({ path: shot("cold-open") });
const coldLines = await beatThrough(null);
note(`cold open lines: ${coldLines.join(" | ")}`);
check((await T("getMode")) === "brief", "cold open: then the day card");
for (let i = 0; i < 40 && (await T("getMode")) === "brief"; i++) {
  await p.keyboard.press("Space");
  await p.waitForTimeout(200);
}
await p.waitForTimeout(400);

let s = await st();
check(s.room === "cafe" && s.beat?.id === "mabel", `cafe: Mabel's beat is on screen as play starts (${JSON.stringify(s.beat)})`);
const lead = await waitWhole();
check(/^DR\. MABEL QUINN: /.test(lead?.text ?? ""), `cafe: her name leads her line: "${(lead?.text ?? "").slice(0, 50)}"`);
const before = await st();
await hold("ArrowUp", 700);
await p.waitForTimeout(400);
const after = await st();
check(before.x === after.x && before.y === after.y && before.time === after.time, `cafe: the world waits under the beat (x ${before.x}->${after.x}, clock ${before.time}->${after.time})`);
check((await p.getByTestId("shift-bar").count()) === 0, "cafe: no shift bar under the beat");
const mabelBeat = await beatThrough("mabel-beat");
note(`Mabel's beat: ${mabelBeat.join(" | ")}`);
s = await st();
check(s.mode === "dialogue", `cafe: the beat hands over to the talk (mode ${s.mode})`);
const mabelLines = await T("getLines");
check(/north wall/.test(mabelLines[0] ?? "") && mabelLines.some((l) => /night operator/.test(l)), "cafe: Mabel carries on with the chalk wall and the night operator");
const whoCard = await p.evaluate(() => document.body.innerText.includes("She poured your cup before you reached the counter."));
check(!whoCard, "cafe: no who-card on the carried-on talk");
check((await p.getByTestId("shift-bar").count()) === 1, "cafe: the shift bar is back for the talk");
const mabelSeen = await talkThrough(2, "mabel-question");
check(!!(await T("getFlags"))["choice:mabel-catch"] && !!(await T("getFlags")).mabelTalked, "cafe: picked 2; Mabel met");
check((await T("getMode")) === "play" && !(await st()).beat, "cafe: back to walking, beat does not replay");

s = await through({ x: 304, y: 96, w: 16, h: 64 }, "cafe");
check(s.room === "gate" && s.beat?.id === "elena", `lot: Elena's beat (${s.room}, ${JSON.stringify(s.beat)})`);
const elenaBeat = await beatThrough("elena-beat");
check(elenaBeat.some((l) => /handovers are where things slip/.test(l)), "lot: Elena says handovers are where things slip");
const elenaSeen = await talkThrough(1, "elena-question");
check(elenaSeen.some((l) => /Thirty seconds from the door/.test(l)), "lot: Elena says where she'll be");

s = await through({ x: 832, y: 144, w: 16, h: 64 }, "gate");
check(s.room === "corridor" && s.beat?.id === "door", `corridor: the door beat (${JSON.stringify(s.beat)})`);
const doorBeat = await beatThrough("door-beat");
note(`door beat: ${doorBeat.join(" | ")}`);
await p.waitForTimeout(300);
check((await T("getMode")) === "play", "corridor: the door beat ends with no talk");

s = await through({ x: 160, y: 240, w: 64, h: 16 }, "corridor");
check(s.room === "engineering" && s.beat?.id === "marcus", `engineering: Marcus's beat (${JSON.stringify(s.beat)})`);
const marcusBeat = await beatThrough("marcus-beat");
check(marcusBeat.some((l) => /don't pick the polite one/.test(l)), "engineering: Marcus: don't pick the polite one");
const marcusSeen = await talkThrough(1, "marcus-question");
check(marcusSeen.some((l) => /forty/.test(l)), "engineering: his question is the two numbers");

s = await through({ x: 336, y: 96, w: 16, h: 64 }, "engineering");
check(s.room === "maintenance" && s.beat?.id === "tommy", `maintenance: Tommy's beat (${JSON.stringify(s.beat)})`);
const tommyBeat = await beatThrough("tommy-beat");
note(`Tommy: ${tommyBeat.join(" | ")}`);
await talkThrough(2, "tommy-question");
check(!!(await T("getFlags"))["choice:tommy-where"], "maintenance: Tommy's talk carries on");
await stand(212, 150, "below the dose sticker, out of Tommy's reach");
await hold("ArrowUp", 90);
await p.keyboard.press("KeyE");
await p.waitForTimeout(400);
const waitToast = await p.evaluate(() => document.body.innerText);
const bossWait = new RegExp(`${BOSS} hasn't handed you Board A yet`);
check(bossWait.test(waitToast) && (await T("getMode")) === "play", `maintenance: E at the sticker before ${BOSS} says so and opens nothing`);
holtLeak("sticker toast", waitToast);
await p.screenshot({ path: shot("wait-board") });

await stand(205, 110, "under the north door, right of the pipe run");
s = await through({ x: 176, y: 0, w: 64, h: 16 }, "maintenance");
check(s.room === "reactor" && s.beat?.id === "priya", `reactor: Priya's beat (${JSON.stringify(s.beat)})`);
const priyaBeat = await beatThrough("priya-beat");
check(priyaBeat.some((l) => /has to leave/.test(l)), "reactor: Priya: every bit of it has to leave");
await talkThrough(1, "priya-question");
check(!!(await T("getFlags"))["choice:priya-walk"], "reactor: picked Yes. Show me the real thing.");
check((await T("getNpcs")).includes("priya"), "reactor: Priya is still in the hall after the talk");

await stand(40, 104, "inside the west door, between the cabinet and the valve");
s = await through({ x: 0, y: 96, w: 16, h: 40 }, "reactor");
check(s.room === "control" && s.beat?.id === "holt", `control: the director's beat (${JSON.stringify(s.beat)})`);
const bossBeat = await beatThrough("holt-beat");
note(`director beat: ${bossBeat.join(" | ")}`);
holtLeak("director beat", bossBeat.join("\n"));
if (PLANT === "colt") {
  check(bossBeat.some((l) => /core designer/.test(l) && /Welcome/.test(l)), "colt: his first line welcomes the core designer");
}
const bossSeen = await talkThrough(1, "holt-question");
check(bossSeen.some((l) => /Board A is yours this morning/.test(l)), "control: he ends on Board A");
holtLeak("director talk", bossSeen.join("\n"));
check(/Board A/.test(await T("getObjective")), "control: the task is the board");

await stand(80, 140, "in front of Board A");
await hold("ArrowUp", 150);
await p.keyboard.press("KeyP");
await p.waitForTimeout(500);
check((await T("getMode")) === "incident", `board: P opens the call card (mode ${await T("getMode")})`);
const card = await p.getByTestId("paper-incident").innerText();
note(`card: ${card.replace(/\s+/g, " ").slice(0, 400)}`);
check(new RegExp(`P · Fetch Elena\\.`).test(card), "board: Fetch Elena");
check(new RegExp(`R · Write it up for ${BOSS}\\.`).test(card), `board: Write it up for ${BOSS}`);
check(/H · Leave it\./.test(card), "board: Leave it");
holtLeak("valve card", card);
await p.screenshot({ path: shot("valve-card") });
await p.waitForTimeout(300);
await p.keyboard.press(`Key${CALL}`);
await p.waitForTimeout(500);
check((await T("getMode")) === "dialogue", `call ${CALL}: ends in a scene (mode ${await T("getMode")})`);
const endLines = await T("getLines");
note(`ending: ${endLines.join(" | ")}`);
holtLeak("ending", endLines.join("\n"));
if (CALL === "P") {
  check(endLines.some((l) => /Elena comes in/.test(l)) && endLines.some((l) => /Two different valves/.test(l)), "peer: Elena comes in and reads it");
} else if (CALL === "R") {
  check(endLines.some((l) => /reads it twice/.test(l)) && endLines.some((l) => /Valve 14/.test(l)), "report: he reads it twice and names Valve 14");
} else {
  check(endLines.some((l) => /went quiet/.test(l)) && endLines.some((l) => /Valve 14 keeps hissing/.test(l)), "hide: the paper looks tidy and Jordan noticed");
}
await talkWhole();
await p.screenshot({ path: shot("ending") });
await talkThrough(1);
const res = await T("getResidue");
const want = CALL === "H" ? "hid" : "caught";
check(res.valve === want && (await T("getMode")) === "play", `call ${CALL}: valve ${res.valve} (want ${want}), back to walking`);
if (CALL === "P") check(!!(await T("getFlags")).elenaSecondEyes, "peer: Elena's second-eyes flag is set");

await stand(176, 215, "above the south door");
s = await through({ x: 144, y: 240, w: 64, h: 16 }, "control");
check(s.room === "corridor" && !s.beat, `corridor again: no beat the second time (${JSON.stringify(s.beat)})`);
await stand(340, 128, "inside the east door");
s = await through({ x: 368, y: 96, w: 16, h: 64 }, "corridor");
check(s.room === "breakroom" && s.beat?.id === "jordan", `break room: Jordan's beat (${JSON.stringify(s.beat)})`);
const jordanBeat = await beatThrough("jordan-beat");
note(`Jordan: ${jordanBeat.join(" | ")}`);
const jordanSeen = await talkThrough(1, "jordan-question");
note(`Jordan talk: ${jordanSeen.join(" | ")}`);
const met = await T("getFlags");
const all = ["mabel", "elena", "holt", "marcus", "jordan", "tommy"].every((id) => met[`${id}Talked`]) && ["mabel", "elena", "door", "holt", "marcus", "jordan", "priya", "tommy"].every((id) => met[`intro:${id}`]);
check(all, "day 1: everyone met once, every beat marked seen");
const kind = await p.evaluate(() => document.body.innerText);
note(`plant type on screen tail: ${TYPE}`);
check(errs.length === 0, `no page errors (${errs.length})`);
if (errs.length) note(errs.join(" / "));
} catch (e) {
  const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
  note(`CRASH ${msg}`);
  check(false, `run crashed: ${msg}`);
  try { await p.screenshot({ path: shot("crash") }); } catch { /* page may be gone */ }
} finally {
  writeFileSync(join(OUT, `${tag}.txt`), out.join("\n") + "\n");
  await ctx.close();
}
if (out.some((l) => l.startsWith("FAIL"))) process.exitCode = 1;
