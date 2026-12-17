// The other two valve calls (report, hide), Esc skipping a beat, and the beats and card on a phone-sized screen.
// Two new games, played with real input. Read-only hooks as in day1.mjs; one setup hook, labelled: `warp` inside the
// room the player is already in, to stand by a door or Board A. Every room is entered by walking through its door.
//   cd docs/audit/2026-12-13-day1-intros && node branches.mjs [URL]   (writes branches.txt and the shots here)
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync, rmSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const out = [];
const check = (ok, what) => {
  out.push(`${ok ? "PASS" : "FAIL"} ${what}`);
  console.log(out[out.length - 1]);
};
const note = (what) => {
  out.push(`     ${what}`);
  console.log(`     ${what}`);
};

async function game(call) {
  const PROFILE = `/tmp/cc-day1-${call}`;
  rmSync(PROFILE, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, { viewport: { width: 1280, height: 720 } });
  const p = ctx.pages()[0] ?? (await ctx.newPage());
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const st = () =>
    p.evaluate(() => {
      const t = window.__controlsTest;
      return { x: t.getX(), y: t.getY(), room: t.getRoom(), mode: t.getMode(), beat: t.getRoomIntro() };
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
  const stand = async (x, y, why) => {
    const room = await T("getRoom");
    await T("warp", room, x, y);
    await p.waitForTimeout(250);
    note(`[${call}] setup: warp within ${room} to (${x}, ${y}): ${why}`);
  };
  // From a spot just inside a door, walk out through it with one arrow key until the next room (or its beat) is in.
  const out_ = async (key, room) => {
    let s = await st();
    for (let i = 0; i < 25 && s.room === room && s.mode === "play" && !s.beat; i++) {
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
  };
  // Esc skips a beat to the talk in the room.
  const skipBeat = async () => {
    const before = await st();
    await p.waitForTimeout(500);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(400);
    const after = await st();
    return { before, after };
  };
  const talkThrough = async (pick = 1) => {
    for (let i = 0; i < 120; i++) {
      if ((await T("getMode")) !== "dialogue") break;
      if (await p.getByTestId("talk-choices").count()) {
        await p.waitForTimeout(600);
        await p.keyboard.press(`Digit${pick}`);
        await p.waitForTimeout(400);
        continue;
      }
      await p.keyboard.press("Space");
      await p.waitForTimeout(220);
    }
  };

  await p.goto(URL);
  await p.getByTestId("new-shift").waitFor();
  await p.waitForTimeout(500);
  await clickBox(p.getByTestId("new-shift"));
  await p.getByRole("button", { name: "Continue to the desktop" }).click();
  await p.getByTestId("task-start-shift").waitFor({ timeout: 5000 });
  await clickBox(p.getByTestId("task-start-shift"));
  await p.waitForTimeout(1200);
  await p.mouse.click(735, 280);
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
  for (let i = 0; i < 80 && ["intro", "brief"].includes(await T("getMode")); i++) {
    await p.keyboard.press("Space");
    await p.waitForTimeout(220);
  }
  await p.waitForTimeout(400);

  // Cafe: Esc skips Mabel's beat to her talk, which still asks her question.
  let s = await st();
  if (call === "hide") {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(600);
    await p.screenshot({ path: "390-mabel-beat.png" });
    const box = await p.getByTestId("room-intro").boundingBox();
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    check(!!box && box.width <= 390 && wide <= 390, `[phone] the beat fits 390 wide (beat ${Math.round(box?.width ?? -1)}, page ${wide})`);
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.waitForTimeout(400);
  }
  const k = await skipBeat();
  check(k.before.beat?.id === "mabel" && !k.after.beat && k.after.mode === "dialogue", `[${call}] Esc skips Mabel's beat to her talk (${k.after.mode})`);
  const lines = await T("getLines");
  check(lines.some((l) => /What can I get you/.test(l)), `[${call}] the skipped beat's talk still asks her question`);
  await talkThrough(1);
  check(!!(await T("getFlags"))["intro:mabel"], `[${call}] a skipped beat is still marked seen`);

  // Lot (Elena), then the plant door, then north into Control.
  await stand(290, 128, "inside the cafe's east door");
  s = await out_("ArrowRight", "cafe");
  check(s.beat?.id === "elena", `[${call}] lot: Elena's beat`);
  await skipBeat();
  await talkThrough(1);
  await stand(810, 176, "inside the lot's door to the plant");
  s = await out_("ArrowRight", "gate");
  check(s.beat?.id === "door", `[${call}] corridor: the door beat`);
  await skipBeat();
  check((await T("getMode")) === "play", `[${call}] Esc on the door beat goes straight back to walking`);
  await stand(192, 72, "under Control's door");
  s = await out_("ArrowUp", "corridor");
  check(s.beat?.id === "holt", `[${call}] control: Holt's beat`);
  if (call === "hide") {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(600);
    await p.screenshot({ path: "390-holt-beat.png" });
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.waitForTimeout(400);
  }
  await skipBeat();
  await talkThrough(call === "report" ? 2 : 3);

  // Board A: E opens the call card; R or a click on Leave it. (Wait for the talk to hand back to walking first.)
  for (let i = 0; i < 30 && (await T("getMode")) !== "play"; i++) {
    await p.keyboard.press("Space");
    await p.waitForTimeout(200);
  }
  await stand(80, 140, "in front of Board A, left of Holt and the chair");
  await hold("ArrowUp", 150);
  await p.keyboard.press("KeyE");
  await p.waitForTimeout(500);
  check((await T("getMode")) === "incident", `[${call}] board: E opens the call card`);
  if (call === "report") {
    await p.waitForTimeout(400);
    await p.keyboard.press("KeyR");
  } else {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(600);
    const card = await p.getByTestId("paper-incident").boundingBox();
    const btn = await p.getByTestId("call-hide").boundingBox();
    check(!!card && !!btn && btn.y + btn.height <= 844 && card.width <= 390, `[phone] the call card and Leave it fit on screen (button bottom ${Math.round((btn?.y ?? 0) + (btn?.height ?? 0))})`);
    await p.screenshot({ path: "390-valve-card.png" });
    await clickBox(p.getByTestId("call-hide"));
  }
  await p.waitForTimeout(600);
  const scene = await T("getLines");
  check((await T("getMode")) === "dialogue", `[${call}] the call ends in a scene (mode ${await T("getMode")})`);
  if (call === "report") {
    check(/Holt reads it twice/.test(scene[0]) && /time, a place, and what you saw/.test(scene[1]) && /Elena will walk it down/.test(scene[2]), "[report] Holt reads it, thanks you for the time and place, sends Elena");
    await p.screenshot({ path: "14-report-scene.png" });
  } else {
    check(/initial under the night shift's line/.test(scene[0]) && /went quiet there/.test(scene[1]), "[hide] the paper looks tidy, and Jordan notices you went quiet");
    await p.screenshot({ path: "390-hide-scene.png" });
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: "15-hide-scene.png" });
  }
  await talkThrough(1);
  const res = await T("getResidue");
  const fl = await T("getFlags");
  check(res.valve === (call === "hide" ? "hid" : "caught"), `[${call}] Valve 14 residue: ${res.valve}`);
  if (call === "report") check(!!fl.reported && !fl.peered, "[report] counted as a report, not a peer-check");
  if (call === "hide") check(!!fl.hid, "[hide] counted as a hide");
  check(errs.length === 0, `[${call}] no page errors (${errs.length})`);
  if (errs.length) note(errs.join(" / "));
  await ctx.close();
}

await game("report");
await game("hide");
writeFileSync("branches.txt", out.join("\n") + "\n");
