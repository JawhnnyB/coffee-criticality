// Extra checks the brief asks for that C's scripts do not cover on their own.
// Real keys for walks, the valve call and talks. Setup hooks are printed as "setup:" lines:
// bootPlay, setFlag, setMinutes, setDay, setResidue, warp.
import { chromium } from "/workspace/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const PLAY = process.argv[2] ?? "http://127.0.0.1:8080/";
const OUT = new globalThis.URL("./eyes/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function page(w, h) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));
  await p.goto(PLAY);
  await p.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const setup = async (f, ...a) => {
    log(`setup: ${f}(${a.map((v) => JSON.stringify(v)).join(", ")})`);
    return T(f, ...a);
  };
  const hold = async (k, ms) => {
    await p.keyboard.down(k);
    await p.waitForTimeout(ms);
    await p.keyboard.up(k);
  };
  return { p, T, setup, hold, errs };
}

async function talkThrough(g) {
  const said = [];
  for (let i = 0; i < 40; i++) {
    if ((await g.T("getMode")) !== "dialogue") break;
    for (const l of await g.T("getLines")) if (!said.includes(l)) said.push(l);
    if (await g.p.getByTestId("talk-choices").count()) {
      await g.p.waitForTimeout(600);
      await g.p.keyboard.press("Digit1");
    } else await g.p.keyboard.press("Space");
    await g.p.waitForTimeout(200);
  }
  return said;
}

for (const [w, h, tag] of [[1280, 720, "desk"], [390, 844, "phone"]]) {
  const g = await page(w, h);
  await g.setup("bootPlay");
  await g.setup("setRoomIntro", "jordan", 0);
  await g.p.waitForTimeout(300);
  await g.p.keyboard.press("Space");
  await g.p.waitForTimeout(400);
  await g.p.screenshot({ path: `${OUT}/jordan-${tag}.png` });
  const box = await g.p.evaluate(() => {
    const host = document.querySelector("[data-testid=room-intro]");
    const cv = host.querySelector("canvas").getBoundingClientRect();
    const line = host.querySelector(".intro-line").getBoundingClientRect();
    const scale = cv.width / 384;
    const text = host.querySelector(".intro-line")?.innerText?.replace(/\s+/g, " ") ?? "";
    return {
      top: +((line.top - cv.top) / scale).toFixed(1),
      bottom: +((line.bottom - cv.top) / scale).toFixed(1),
      text,
    };
  });
  log(`jordan ${tag}: line rows ${box.top}–${box.bottom} (panel inner bottom 206) "${box.text.slice(0, 140)}"`);
  log(`${box.bottom <= 206 && box.top >= 140 ? "PASS" : "FAIL"} jordan ${tag}: line inside the panel, title band left clear`);
  log(`${g.errs.length === 0 ? "PASS" : "FAIL"} jordan ${tag}: page errors ${g.errs.length}`);
  await g.p.close();
}

{
  const g = await page(1280, 720);
  await g.setup("bootPlay");
  await g.setup("setFlag", "holtTalked", true);
  await g.setup("setFlag", "elenaTalked", true);
  await g.setup("warp", "control", 172, 127);
  await g.p.waitForTimeout(400);
  await g.p.keyboard.press("KeyP");
  await g.p.waitForTimeout(500);
  log(`valve card mode ${await g.T("getMode")}`);
  await g.p.keyboard.press("KeyR");
  await g.p.waitForTimeout(500);
  await talkThrough(g);
  await g.setup("setFlag", "academy", true);
  await g.setup("setFlag", "plantEntered", true);
  await g.setup("setFlag", "priyaTalked", true);
  await g.setup("setFlag", "tommyTalked", true);
  await g.setup("setFlag", "marcusTalked", true);
  await g.setup("setFlag", "jordanTalked", true);
  await g.setup("warp", "gate", 600, 248);
  await g.p.waitForTimeout(400);
  const el = (await g.T("getLive")).find((n) => n.id === "elena");
  if (el) await g.setup("warp", "gate", Math.round(el.x + 24), Math.round(el.y));
  await g.p.waitForTimeout(300);
  await g.hold("ArrowLeft", 80);
  await g.p.keyboard.press("KeyE");
  await g.p.waitForTimeout(400);
  log(`after E on Elena, mode ${await g.T("getMode")}`);
  await talkThrough(g);
  await g.hold("ArrowLeft", 250);
  await g.p.waitForTimeout(300);
  const obj = await g.T("getObjective");
  const shown = await g.p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText.replace(/\s+/g, " ") ?? "");
  log(`next step before 11:00: "${obj}"`);
  log(`task card: "${shown.slice(0, 240)}"`);
  const morningOk = !/Sit with Mabel/.test(shown) && /Walk the floor\. Look\. Afternoon check-in with Holt at 14:00/.test(shown + " " + obj);
  log(`${morningOk ? "PASS" : "FAIL"} next step before afternoon is the walk-the-floor line, not Sit with Mabel`);
  await g.setup("setMinutes", 840);
  await g.hold("ArrowRight", 400);
  await g.p.waitForTimeout(400);
  const aft = await g.T("getObjective");
  const shown2 = await g.p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText.replace(/\s+/g, " ") ?? "");
  log(`next step at 14:00: "${aft}"`);
  log(`task card at 14:00: "${shown2.slice(0, 240)}"`);
  log(`${(aft + shown2).includes("Find Holt. Afternoon check-in.") ? "PASS" : "FAIL"} after setMinutes(840) the next step is Find Holt`);
  await g.p.screenshot({ path: `${OUT}/next-step-1400.png` });
  await g.p.close();
}

{
  const g = await page(1280, 720);
  await g.setup("bootPlay");
  await g.setup("setResidue", "valve", "hid");
  await g.setup("warp", "cafe", 180, 200);
  await g.p.waitForTimeout(400);
  let m = (await g.T("getLive")).find((n) => n.id === "mabel");
  if (m) await g.setup("warp", "cafe", Math.round(m.x), Math.round(m.y + 70));
  await g.p.waitForTimeout(900);
  m = (await g.T("getLive")).find((n) => n.id === "mabel");
  await g.p.screenshot({ path: `${OUT}/mark-mabel.png` });
  log(`mabel at ${m ? Math.round(m.x) : "?"},${m ? Math.round(m.y) : "?"} emote ${m?.emote} (hook is not the verdict)`);
  await g.setup("setFlag", "jordanTalked", false);
  await g.setup("warp", "breakroom", 140, 200);
  await g.p.waitForTimeout(400);
  let j = (await g.T("getLive")).find((n) => n.id === "jordan");
  if (j) await g.setup("warp", "breakroom", Math.round(j.x), Math.min(200, Math.round(j.y + 55)));
  await g.p.waitForTimeout(900);
  j = (await g.T("getLive")).find((n) => n.id === "jordan");
  await g.p.screenshot({ path: `${OUT}/mark-jordan.png` });
  log(`jordan at ${j ? Math.round(j.x) : "?"},${j ? Math.round(j.y) : "?"} emote ${j?.emote} (hook is not the verdict)`);
  await g.p.close();
}

{
  const g = await page(1280, 720);
  await g.setup("bootPlay");
  await g.setup("setDay", 2);
  await g.p.waitForTimeout(900);
  await g.p.screenshot({ path: `${OUT}/day2-brief.png` });
  const holt = await g.p.evaluate(() => document.querySelector("[data-testid=pixel-brief] .intro-line")?.innerText?.replace(/\s+/g, " ") ?? "");
  log(`day 2 brief holt line: "${holt.slice(0, 180)}" mode ${await g.T("getMode")}`);
  await g.p.close();
}

{
  const g = await page(1280, 720);
  await g.setup("bootPlay");
  await g.setup("warp", "reactor", 176, 200);
  await g.p.waitForTimeout(300);
  await g.hold("ArrowDown", 3500);
  await g.p.waitForTimeout(300);
  const into = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`maint door down: ${into.room} ${into.x},${into.y}`);
  log(`${into.room === "maintenance" ? "PASS" : "FAIL"} one key down from the reactor hall enters maintenance`);
  await g.hold("ArrowUp", 3500);
  await g.p.waitForTimeout(300);
  const back = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`maint door up: ${back.room} ${back.x},${back.y}`);
  log(`${back.room === "reactor" ? "PASS" : "FAIL"} one key up from maintenance returns to the reactor hall`);

  await g.setup("warp", "maintenance", 176, 28);
  await g.hold("ArrowDown", 2200);
  const stopped = { x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")), room: await g.T("getRoom") };
  log(`straight down from the door: ${stopped.room} ${stopped.x},${stopped.y} depth ${stopped.y - 16}`);
  log(`${stopped.room === "maintenance" && stopped.y > 60 && stopped.y < 120 ? "PASS" : "FAIL"} stops at the vertical pipe about 70 px in`);

  await g.setup("warp", "maintenance", 96, 50);
  await g.hold("ArrowDown", 1800);
  const west = { x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`west pipe: stopped at ${west.x},${west.y}`);
  log(`${west.y < 90 ? "PASS" : "FAIL"} the pipe west of the door still blocks`);

  await g.setup("warp", "reactor", 160, 100);
  await g.hold("ArrowLeft", 3000);
  const above = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")) };
  log(`left above the valve post: ${above.room} x ${above.x}`);
  log(`${above.room === "control" ? "PASS" : "FAIL"} walk left above the valve post reaches Control`);
  await g.setup("warp", "reactor", 160, 150);
  await g.hold("ArrowLeft", 3000);
  const below = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")) };
  log(`left below the valve post: ${below.room} x ${below.x}`);
  log(`${below.room === "control" ? "PASS" : "FAIL"} walk left below the valve post reaches Control`);
  await g.setup("warp", "reactor", 160, 124);
  await g.hold("ArrowLeft", 2000);
  const post = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`left on the post: ${post.room} ${post.x},${post.y}`);
  log(`${post.room === "reactor" && post.x > 70 ? "PASS" : "FAIL"} the valve post itself still blocks`);
  log(`${g.errs.length === 0 ? "PASS" : "FAIL"} doors page errors ${g.errs.length}`);
  await g.p.close();
}

writeFileSync(`${OUT}/eyes.txt`, lines.join("\n") + "\n");
await browser.close();
console.log("EYES_EXIT");
