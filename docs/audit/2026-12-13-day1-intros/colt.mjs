// Colt's plant: Holt's room beat, his talk and the valve card speak as Colt (coltVoice.ts).
// Setup hooks, labelled: bootPlay (a day-1 shift in the cafe), setFlag plant:colt and intro:holt off (so Holt's beat
// is due again), warp inside the corridor to Control's door and inside Control to Board A. Then real keys.
//   cd docs/audit/2026-12-13-day1-intros && node colt.mjs [URL]   (writes colt.txt and colt-beat.png here)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const out = [];
const check = (ok, what) => {
  out.push(`${ok ? "PASS" : "FAIL"} ${what}`);
  console.log(out[out.length - 1]);
};
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const hold = async (k, ms) => {
  await p.keyboard.down(k);
  await p.waitForTimeout(ms);
  await p.keyboard.up(k);
};
const lineText = () => p.evaluate(() => document.querySelector(".intro-line [aria-hidden=true]")?.textContent ?? "");

await p.goto(URL);
await p.waitForFunction(() => window.__controlsTest);
await T("bootPlay");
await T("setFlag", "plant:colt", true);
await T("setFlag", "intro:holt", false);
await T("setFlag", "elenaTalked", true);
await T("warp", "corridor", 192, 72);
await p.waitForTimeout(500);
for (let i = 0; i < 10 && (await T("getRoom")) === "corridor"; i++) await hold("ArrowUp", 250);
await p.waitForTimeout(900);
const beat = await T("getRoomIntro");
check(beat?.id === "holt", `Control: Holt's beat is due again and plays (${JSON.stringify(beat)})`);
await p.waitForTimeout(1500);
const first = await lineText();
check(/^MR\. RUSSELL COLT: “You must be the core designer/.test(first), `beat: Colt's name and Colt's line: "${first.slice(0, 70)}"`);
await p.screenshot({ path: "colt-beat.png" });
for (let i = 0; i < 40 && (await T("getRoomIntro")); i++) {
  await p.keyboard.press("Space");
  await p.waitForTimeout(200);
}
const talk = await T("getLines");
check(talk.some((l) => /A funny feeling counts/.test(l)) && talk.some((l) => /Shout if they argue/.test(l)) && !talk.some((l) => /Holt/.test(l)), "talk: Colt's question and Colt's Board A line, no Holt");
for (let i = 0; i < 60 && (await T("getMode")) === "dialogue"; i++) {
  if (await p.getByTestId("talk-choices").count()) {
    await p.waitForTimeout(600);
    await p.keyboard.press("Digit1");
  } else await p.keyboard.press("Space");
  await p.waitForTimeout(220);
}
await T("warp", "control", 80, 140);
await p.waitForTimeout(300);
await hold("ArrowUp", 150);
await p.keyboard.press("KeyE");
await p.waitForTimeout(500);
const card = await p.getByTestId("paper-incident").innerText();
check(/Write it up for Colt\./.test(card) && /R writes it up for Colt\./.test(card) && !/Holt/.test(card), "card: Write it up for Colt, and the coach line says Colt");
await p.keyboard.press("KeyR");
await p.waitForTimeout(500);
const scene = await T("getLines");
check(/Colt reads it, then thanks you/.test(scene[0]) && /straight to me/.test(scene[1]) && /hold the flashlight/.test(scene[2]), "report scene in Colt's voice");
check(errs.length === 0, `no page errors (${errs.length})`);
writeFileSync("colt.txt", out.join("\n") + "\n");
await browser.close();
