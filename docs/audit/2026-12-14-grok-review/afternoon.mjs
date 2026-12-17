// Row 2's afternoon line, and the maintenance door the way the brief describes it.
import { chromium } from "/workspace/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const PLAY = process.argv[2] ?? "http://127.0.0.1:8080/";
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function game() {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(PLAY);
  await p.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const setup = async (f, ...a) => { log(`setup: ${f}(${a.map((v) => JSON.stringify(v)).join(", ")})`); return T(f, ...a); };
  const hold = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
  const talk = async () => {
    for (let i = 0; i < 80; i++) {
      if ((await T("getMode")) !== "dialogue") break;
      if (await p.getByTestId("talk-choices").count()) { await p.waitForTimeout(500); await p.keyboard.press("Digit1"); }
      else await p.keyboard.press("Space");
      await p.waitForTimeout(180);
    }
  };
  return { p, T, setup, hold, talk };
}

{
  const g = await game();
  await g.setup("bootPlay");
  await g.setup("setFlag", "holtTalked", true);
  await g.setup("setFlag", "elenaTalked", true);
  await g.setup("warp", "control", 172, 127);
  await g.p.waitForTimeout(400);
  await g.p.keyboard.press("KeyP");
  await g.p.waitForTimeout(500);
  await g.p.keyboard.press("KeyR");
  await g.p.waitForTimeout(400);
  await g.talk();
  await g.setup("setFlag", "academy", true);
  await g.setup("setFlag", "plantEntered", true);
  await g.setup("setFlag", "priyaTalked", true);
  await g.setup("warp", "gate", 600, 248);
  await g.p.waitForTimeout(400);
  const el = (await g.T("getLive")).find((n) => n.id === "elena");
  log(`elena ${JSON.stringify(el)}`);
  if (el) {
    await g.setup("warp", "gate", Math.round(el.x + 24), Math.round(el.y));
    await g.hold("ArrowLeft", 80);
    await g.p.keyboard.press("KeyE");
    await g.p.waitForTimeout(400);
    await g.talk();
  }
  await g.p.waitForTimeout(500);
  const morning = await g.T("getObjective");
  log(`morning objective: ${morning}`);
  log("setup: setMinutes(840)");
  await g.T("setMinutes", 840);
  await g.p.waitForTimeout(900);
  const aft = await g.T("getObjective");
  const card = await g.p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText.replace(/\s+/g, " ") ?? "");
  log(`after 840 objective: ${aft}`);
  log(`after 840 card: ${card}`);
  const ok = aft === "Find Holt. Afternoon check-in." && !/Sit with Mabel/.test(aft);
  log(`${ok ? "PASS" : "FAIL"} afternoon next step`);
  await g.p.close();
}

{
  const g = await game();
  await g.setup("bootPlay");
  // Door on the south wall of the hall. Stand in the middle of it and walk down once.
  await g.setup("warp", "reactor", 176, 220);
  await g.p.waitForTimeout(300);
  const before = { room: await g.T("getRoom"), x: await g.T("getX"), y: await g.T("getY") };
  await g.hold("ArrowDown", 700);
  await g.p.waitForTimeout(400);
  const down = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`down from hall ${JSON.stringify(before)} -> ${JSON.stringify(down)}`);
  await g.hold("ArrowUp", 700);
  await g.p.waitForTimeout(400);
  const back = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`back up ${JSON.stringify(back)}`);
  // Again, then walk straight down inside maintenance and see where the vertical pipe stops us.
  if (back.room !== "maintenance") {
    await g.setup("warp", "reactor", 176, 220);
    await g.hold("ArrowDown", 900);
    await g.p.waitForTimeout(300);
  }
  const entered = await g.T("getRoom");
  const y0 = Math.round(await g.T("getY"));
  await g.hold("ArrowDown", 1600);
  await g.p.waitForTimeout(200);
  const stopped = { room: await g.T("getRoom"), x: Math.round(await g.T("getX")), y: Math.round(await g.T("getY")) };
  log(`straight down from y ${y0} in ${entered} stops at ${JSON.stringify(stopped)}`);
  // Pipe west of the door: stand under the door and walk left.
  await g.setup("warp", "maintenance", 150, 40);
  await g.p.waitForTimeout(200);
  const x0 = Math.round(await g.T("getX"));
  await g.hold("ArrowLeft", 1200);
  const x1 = Math.round(await g.T("getX"));
  log(`west of the door: x ${x0} -> ${x1} (a block means it barely moves)`);
  await g.p.close();
}

writeFileSync(new URL("./afternoon.txt", import.meta.url).pathname, lines.join("\n") + "\n");
await browser.close();
