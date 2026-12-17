// The fixes from C's review of Grok's day-1 sweep (14 December 2026), checked in the game.
// Real keys for every walk, talk and call. Setup hooks, labelled where used and printed as "setup:" lines: bootPlay
// (a day-1 morning shift in the café, every room introduction already seen), setFlag, setResidue, and warp to place the
// player. Read-only hooks: getRoom, getMode, getX, getY, getLines, getObjective, getLive, getFlags.
//   cd docs/audit/2026-12-14-fixes && node fixes.mjs [URL]   (writes result.txt and the shots here)
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const browser = await chromium.launch();
const out = [];
const check = (ok, what) => {
  out.push(`${ok ? "PASS" : "FAIL"} ${what}`);
  console.log(out[out.length - 1]);
};
const note = (what) => {
  out.push(`     ${what}`);
  console.log(`     ${what}`);
};

async function game(size = { width: 1280, height: 720 }) {
  const p = await browser.newPage({ viewport: size });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(URL);
  await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const setup = async (f, ...a) => {
    note(`setup: ${f}(${a.map((v) => JSON.stringify(v)).join(", ")})`);
    return T(f, ...a);
  };
  const hold = async (k, ms) => {
    await p.keyboard.down(k);
    await p.waitForTimeout(ms);
    await p.keyboard.up(k);
  };
  const talkThrough = async (pick = 1) => {
    const lines = [];
    for (let i = 0; i < 80; i++) {
      if ((await T("getMode")) !== "dialogue") break;
      for (const l of await T("getLines")) if (!lines.includes(l)) lines.push(l);
      if (await p.getByTestId("talk-choices").count()) {
        await p.waitForTimeout(600);
        await p.keyboard.press(`Digit${pick}`);
      } else await p.keyboard.press("Space");
      await p.waitForTimeout(220);
    }
    return lines;
  };
  return { p, T, setup, hold, talkThrough, errs };
}

// 1. Elena thanks you for calling her over only when you did (P). After a report (R), Holt sent her.
for (const call of ["report", "peer"]) {
  const g = await game();
  await g.setup("bootPlay");
  await g.setup("setFlag", "holtTalked", true);
  await g.setup("setFlag", "elenaTalked", true);
  await g.setup("warp", "control", 172, 127);
  await g.p.waitForTimeout(400);
  await g.p.keyboard.press("KeyP");
  await g.p.waitForTimeout(600);
  check((await g.T("getMode")) === "incident", `[${call}] P at Board A opens the call card`);
  await g.p.waitForTimeout(400);
  await g.p.keyboard.press(call === "report" ? "KeyR" : "KeyP");
  await g.p.waitForTimeout(600);
  await g.talkThrough();
  if (call === "report") {
    // The rest of the morning's jobs, so the next step falls through to the end of the list (checked after the talk).
    await g.setup("setFlag", "academy", true);
    await g.setup("setFlag", "plantEntered", true);
    await g.setup("setFlag", "priyaTalked", true);
  }
  // Elena is in the lot on day 1 (after a catch she moves along it). Stand beside her, face her, press E.
  await g.setup("warp", "gate", 600, 248);
  await g.p.waitForTimeout(500);
  const el = (await g.T("getLive")).find((n) => n.id === "elena");
  await g.setup("warp", "gate", Math.round(el.x + 24), Math.round(el.y));
  await g.p.waitForTimeout(500);
  await g.hold("ArrowLeft", 60);
  await g.p.keyboard.press("KeyE");
  await g.p.waitForTimeout(500);
  note(`[${call}] after E beside Elena: mode ${await g.T("getMode")}`);
  const lines = await g.talkThrough();
  const thanks = lines.some((l) => /calling me over/.test(l));
  check(call === "report" ? !thanks : thanks, `[${call}] Elena ${call === "report" ? "does not thank you for calling her over" : "thanks you for calling her over"}: "${(lines[0] ?? "").slice(0, 70)}"`);
  check(g.errs.length === 0, `[${call}] no page errors (${g.errs.length})`);

  // 2. Once the day's jobs are done before the afternoon, the next step is not the first job again.
  if (call === "report") {
    await g.p.waitForTimeout(400);
    const obj = await g.T("getObjective");
    check(!/Sit with Mabel/.test(obj) && /14:00/.test(obj), `next step after the morning's jobs: "${obj}"`);
    const shown = await g.p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText.replace(/\s+/g, " ") ?? "");
    check(/Afternoon check-in with Holt at 14:00/i.test(shown), "the task card shows it");
  }
  await g.p.close();
}

// 3. The marks over heads sit just above the person: Mabel's dots after a hide, Jordan's "!" before you've met him.
{
  const g = await game();
  await g.setup("bootPlay");
  await g.setup("setResidue", "valve", "hid");
  await g.setup("warp", "cafe", 262, 110);
  await g.p.waitForTimeout(1500);
  const m = (await g.T("getLive")).find((n) => n.id === "mabel");
  check(m?.emote === "dots", `Mabel's mark after a hide is the dots (${m?.emote})`);
  await g.p.screenshot({ path: "mark-mabel-dots.png" });
  await g.setup("setFlag", "jordanTalked", false);
  await g.setup("warp", "breakroom", 200, 200);
  await g.p.waitForTimeout(1500);
  const j = (await g.T("getLive")).find((n) => n.id === "jordan");
  check(j?.emote === "bang", `Jordan's mark before you meet him is "!" (${j?.emote})`);
  await g.p.screenshot({ path: "mark-jordan-bang.png" });
  note("mark-*.png: the mark sits a few pixels above the head (it used to float a head and a half higher)");
  check(g.errs.length === 0, `marks: no page errors (${g.errs.length})`);
  await g.p.close();
}

// 4. Doors: the maintenance door to the reactor hall, and the reactor hall's door to Control.
{
  const g = await game();
  await g.setup("bootPlay");
  await g.setup("warp", "maintenance", 160, 112);
  await g.p.waitForTimeout(500);
  for (let i = 0; i < 12 && (await g.T("getRoom")) === "maintenance"; i++) await g.hold("ArrowUp", 250);
  await g.p.waitForTimeout(500);
  check((await g.T("getRoom")) === "reactor", `maintenance: holding Up from under the door crosses the low pipe into the reactor hall (${await g.T("getRoom")})`);
  for (const y of [100, 145]) {
    await g.setup("warp", "reactor", 130, y);
    await g.p.waitForTimeout(500);
    for (let i = 0; i < 12 && (await g.T("getRoom")) === "reactor"; i++) await g.hold("ArrowLeft", 250);
    await g.p.waitForTimeout(500);
    check((await g.T("getRoom")) === "control", `reactor hall: holding Left at y ${y} reaches Control (${await g.T("getRoom")})`);
  }
  await g.setup("warp", "reactor", 130, 128);
  await g.p.waitForTimeout(500);
  await g.hold("ArrowLeft", 1500);
  note(`reactor hall: holding Left on the door's centre line stops at the valve post, x ${Math.round(await g.T("getX"))} (it stands in front of the door; step round it)`);
  check(g.errs.length === 0, `doors: no page errors (${g.errs.length})`);
  await g.p.close();
}

writeFileSync("result.txt", out.join("\n") + "\n");
await browser.close();
