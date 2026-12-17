// Marks after C's centring fix. Setup hooks, labelled: bootPlay, setResidue, setFlag, warp.
// The verdict is the screenshot, not the emote hook.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8080/";
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const browser = await chromium.launch();

async function page() {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(URL);
  await p.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const setup = async (f, ...a) => {
    log(`setup: ${f}(${a.map((v) => JSON.stringify(v)).join(", ")})`);
    return T(f, ...a);
  };
  return { p, T, setup };
}

const g = await page();
await g.setup("bootPlay");
await g.setup("setResidue", "valve", "hid");
await g.setup("warp", "cafe", 180, 200);
await g.p.waitForTimeout(400);
let m = (await g.T("getLive")).find((n) => n.id === "mabel");
log(`mabel live ${m ? Math.round(m.x) : "?"},${m ? Math.round(m.y) : "?"} emote ${m?.emote}`);
if (m) await g.setup("warp", "cafe", Math.round(m.x + 48), 90);
await g.p.waitForTimeout(900);
m = (await g.T("getLive")).find((n) => n.id === "mabel");
await g.p.screenshot({ path: "./mark-mabel-dots.png" });
log(`mabel at ${m ? Math.round(m.x) : "?"},${m ? Math.round(m.y) : "?"} emote ${m?.emote} (hook is not the verdict)`);

await g.setup("setFlag", "jordanTalked", false);
await g.setup("warp", "breakroom", 140, 200);
await g.p.waitForTimeout(400);
let j = (await g.T("getLive")).find((n) => n.id === "jordan");
log(`jordan live ${j ? Math.round(j.x) : "?"},${j ? Math.round(j.y) : "?"} emote ${j?.emote}`);
if (j) await g.setup("warp", "breakroom", Math.round(j.x - 40), 80);
await g.p.waitForTimeout(900);
j = (await g.T("getLive")).find((n) => n.id === "jordan");
await g.p.screenshot({ path: "./mark-jordan-bang.png" });
log(`jordan at ${j ? Math.round(j.x) : "?"},${j ? Math.round(j.y) : "?"} emote ${j?.emote} (hook is not the verdict)`);

writeFileSync("./marks.txt", lines.join("\n") + "\n");
await browser.close();
console.log("MARKS_EXIT");
