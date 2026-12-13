// Feel fixes, checked with real input from a new game. Setup hooks (labelled where used): warp for the Holt check.
// Updated 13 Dec 2026 for the day-1 room introductions (docs/audit/2026-12-13-day1-intros): steps 4 to 8 follow the
// new opening; what each step checks is unchanged.
//   node docs/audit/2026-12-12-feel/feel.mjs [URL]   (writes result.txt and shots to the current folder)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync, rmSync } from "node:fs";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const PROFILE = "/tmp/cc-feel-profile";
rmSync(PROFILE, { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext(PROFILE, { viewport: { width: 1280, height: 720 } });
const p = ctx.pages()[0] ?? (await ctx.newPage());
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const out = [];
const check = (ok, what) => { out.push(`${ok ? "PASS" : "FAIL"} ${what}`); console.log(out[out.length - 1]); };
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const clickBox = async (loc) => { const r = await loc.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return r; };
const hold = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };

await p.goto(URL);
await p.getByTestId("new-shift").waitFor();
await p.waitForTimeout(500);

// 1. Title: Continue with no save looks pressed-out.
const cont = await p.getByTestId("continue-shift").evaluate((e) => [e.disabled, getComputedStyle(e).opacity]);
check(cont[0] && Number(cont[1]) < 0.6, `title: Continue with no save is disabled and dimmed (opacity ${cont[1]})`);
await p.screenshot({ path: "title.png" });

// 2. Desktop: the way into the shift is on the taskbar.
await clickBox(p.getByTestId("new-shift"));
await p.getByRole("button", { name: "Continue to the desktop" }).click();
await p.getByTestId("task-start-shift").waitFor({ timeout: 5000 }).catch(() => {});
const tb = await p.getByTestId("task-start-shift").boundingBox().catch(() => null);
check(!!tb && tb.y + tb.height <= 720, "desktop: Start shift is on the taskbar, on screen, without opening Start");
await p.screenshot({ path: "desktop.png" });
await clickBox(p.getByTestId("task-start-shift"));
await p.waitForTimeout(1200);

// 3. Builder: Continue is on screen at every step without scrolling.
await p.mouse.click(735, 280); // badge: Transferred engineer
await p.waitForTimeout(900);
await p.getByRole("button", { name: "Continue" }).first().click();
await p.waitForTimeout(700);
let steps = 0;
let allVisible = true;
for (let i = 0; i < 6; i++) {
  const btn = p.getByTestId("builder-continue");
  if (!(await btn.count())) break;
  const r = await btn.boundingBox();
  const visible = !!r && r.y >= 0 && r.y + r.height <= 720;
  const stepName = await p.evaluate(() => document.body.innerText.match(/PRIYA · (\d)\/7/)?.[1] ?? "?");
  console.log(`  step ${stepName}: Continue at y ${Math.round(r?.y ?? -1)}–${Math.round((r?.y ?? 0) + (r?.height ?? 0))}`);
  if (!visible) allVisible = false;
  if (i === 1) await p.screenshot({ path: "builder-step.png" });
  await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  steps += 1;
  await p.waitForTimeout(700);
}
check(allVisible && steps >= 4, `builder: Continue on screen at ${steps} steps, clicked where it was drawn`);
const sign = p.getByRole("button", { name: "Sign the unit" });
const sr = await sign.boundingBox();
check(!!sr && sr.y + sr.height <= 720, "builder: Sign the unit on screen");
await p.mouse.click(sr.x + sr.width / 2, sr.y + sr.height / 2);
await p.waitForTimeout(500);

// 4. Intro (since 13 Dec: a silent cold open, then Mabel's beat as the way into the cafe). The speaker's name is on
// screen at once; the player's lines say YOU.
const lineText = () => p.evaluate(() => document.querySelector(".intro-line [aria-hidden=true]")?.textContent ?? "");
const beatOn = () => p.evaluate(() => window.__controlsTest.getRoomIntro());
await p.waitForTimeout(1200);
const first = await lineText();
check(!!first && !/^[A-Z .]+: /.test(first), `intro: the cold open is the player's narration, no name in front: "${first.slice(0, 40)}"`);
for (let i = 0; i < 60 && (await T("getMode")) !== "play"; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(160); }
check((await T("getMode")) === "play", "intro: Space alone carries the player through to the cafe");
await p.waitForTimeout(500);
const npcLine = await lineText();
check(npcLine.startsWith("DR. MABEL QUINN: "), `intro: Mabel's name is whole as her line starts: "${npcLine.slice(0, 30)}"`);
let you = "";
for (let i = 0; i < 12 && !you.startsWith("YOU: "); i++) { await p.keyboard.press("Space"); await p.waitForTimeout(300); you = await lineText(); }
await p.waitForTimeout(900);
you = await lineText();
check(you.startsWith("YOU: You're retired"), `intro: the player's reply says YOU: "${you.slice(0, 40)}"`);
await p.screenshot({ path: "intro-you.png" });

// 5 and 6. Mabel's talk carries on in the cafe with her question: mashing Space stops at the answers; S then Enter
// picks the second.
for (let i = 0; i < 40 && (await beatOn()); i++) { await p.keyboard.press("Space"); await p.waitForTimeout(180); }
for (let i = 0; i < 24; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(120); }
const atChoices = await p.getByTestId("talk-choices").count();
const picked = await p.evaluate(() => Object.keys(window.__controlsTest.getFlags()).filter((k) => k.startsWith("choice:")));
check(atChoices === 1 && picked.length === 0, `talk: 24 Space presses at 120 ms stop at the answers, none picked (${picked.join(",") || "none"})`);
await p.screenshot({ path: "choices.png" });
await p.waitForTimeout(600);
await p.keyboard.press("KeyS");
await p.waitForTimeout(600);
await p.keyboard.press("Enter");
await p.waitForTimeout(300);
const picked2 = await p.evaluate(() => Object.keys(window.__controlsTest.getFlags()).filter((k) => k.startsWith("choice:")));
check(picked2.length === 1, `talk: S then Enter picked one answer (${picked2.join(",")})`);
for (let i = 0; i < 12 && (await T("getMode")) === "dialogue"; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(300); }
await p.waitForTimeout(300);
const saved = await p.evaluate(() => Object.keys(localStorage).filter((k) => /save/i.test(k)).map((k) => localStorage.getItem(k) ?? "").some((v) => v.includes("mabelTalked")));
check(saved, "talk: the save holds the talk as soon as it ends (it used to wait up to a minute)");
// The prompt names her by the name people use.
await hold("ArrowUp", 900);
await hold("ArrowRight", 900);
let near = "";
for (let i = 0; i < 14; i++) {
  near = await p.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "));
  if (/MABEL/i.test(near)) break;
  await hold(i % 2 ? "ArrowLeft" : "ArrowUp", 140);
}
check(/GREET MABEL/i.test(near), `cafe: prompt reads "${near.trim()}" (was "Meet Quinn")`);
await p.screenshot({ path: "cafe-prompt.png" });

// On the way east, Elena's beat and the plant door's beat play; Esc skips each to the room.
const skipBeats = async () => {
  for (let i = 0; i < 4; i++) {
    if (!(await beatOn()) && (await T("getMode")) !== "dialogue") return;
    await p.waitForTimeout(400);
    if (await beatOn()) { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
    for (let k = 0; k < 40 && (await T("getMode")) === "dialogue"; k++) {
      if (await p.getByTestId("talk-choices").count()) { await p.waitForTimeout(600); await p.keyboard.press("Digit1"); }
      else await p.keyboard.press("Space");
      await p.waitForTimeout(250);
    }
  }
};

// 7. Corridor: in from the lot along the runner, no lamp in the way; the task card fades over the player.
// Setup hooks (labelled): warp inside the cafe to its east door, and inside the lot to the plant door; each door is
// then walked through with D.
await T("warp", "cafe", 290, 128);
await p.waitForTimeout(300);
for (let i = 0; i < 12 && (await T("getRoom")) === "cafe"; i++) await hold("KeyD", 250);
await p.waitForTimeout(700);
await skipBeats();
await T("warp", "gate", 810, 176);
await p.waitForTimeout(300);
for (let i = 0; i < 12 && (await T("getRoom")) === "gate"; i++) await hold("KeyD", 250);
await p.waitForTimeout(700);
await skipBeats();
await p.waitForTimeout(300);
const inAt = [Math.round(await T("getX")), Math.round(await T("getY"))];
const fade = await p.getByTestId("instrument").evaluate((e) => getComputedStyle(e).opacity);
await p.screenshot({ path: "corridor-in.png" });
check(Number(fade) < 0.5, `corridor: the task card fades while the player stands under it (opacity ${fade}, player at ${inAt})`);
await hold("KeyD", 1500);
const along = Math.round(await T("getX"));
check(along > 140, `corridor: walking east along the runner from the lot door reaches x ${along} (the lamp stopped it at 59)`);
await p.waitForTimeout(300);
const back = await p.getByTestId("instrument").evaluate((e) => getComputedStyle(e).opacity);
check(Number(back) > 0.9, `corridor: the card comes back once the player walks out (opacity ${back})`);

// 8. Holt at the board. Setup hook (labelled): warp next to the board where Holt stands at this hour. Arriving plays
// his beat (since 13 Dec); Esc and his talk, then the prompt checks.
await T("warp", "control", 136, 139);
await p.waitForTimeout(900);
await skipBeats();
await p.waitForTimeout(400);
await hold("KeyW", 60);
await p.waitForTimeout(300);
const facingBoard = await p.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "));
await hold("KeyA", 60);
await p.waitForTimeout(300);
const facingHolt = await p.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "));
await p.screenshot({ path: "holt-prompt.png" });
check(/BOARD A/i.test(facingBoard) && /HOLT/i.test(facingHolt), `control: facing the board "${facingBoard.trim()}", facing Holt "${facingHolt.trim()}"`);
await p.keyboard.press("KeyE");
await p.waitForTimeout(500);
const talk = await p.evaluate(() => [window.__controlsTest.getMode(), document.querySelector("[data-testid=paper-talk]")?.innerText.includes("Holt")]);
check(talk[0] === "dialogue" && talk[1], `control: E facing Holt opens Holt's talk (${talk[0]})`);

check(errs.length === 0, `page errors: ${errs.length}${errs[0] ? " — " + errs[0] : ""}`);
await ctx.close();
writeFileSync("result.txt", out.join("\n") + "\n");
