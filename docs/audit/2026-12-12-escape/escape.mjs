// Escape in a cabinet: the pause card opens, Escape resumes, and Leave gets out with keys alone.
//   node docs/audit/2026-12-12-escape/escape.mjs [URL]   (shots and result.txt go to the current folder)
// Setup hooks (labelled): bootPlay, then openCab to stand at a cabinet. Everything checked is real keys.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const URL = process.argv[2] ?? process.env.CC_URL ?? "http://127.0.0.1:8093/";
const b = await chromium.launch();
const lines = [];
let ok = true;
const check = (name, cond, detail = "") => { lines.push(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!cond) ok = false; };
for (const [w, h, cabs] of [[1280, 720, ["fish", "rods", "catch", "bowl", "delay"]], [390, 844, ["fish"]]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  const mode = () => T("getMode");
  await T("bootPlay"); await p.waitForFunction(() => window.__controlsTest.getMode() === "play");
  for (const cab of cabs) {
    await T("openCab", cab); await p.waitForTimeout(300);
    const m0 = await mode();
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    const up = await p.getByTestId("hold-pause").count();
    const hasLeave = await p.getByTestId("hold-leave").count();
    const focus0 = await p.evaluate(() => document.activeElement?.dataset?.testid ?? null);
    await p.keyboard.press("Space"); await p.waitForTimeout(150); // presses Resume (focused); the cabinet must not see Space
    const afterSpace = { mode: await mode(), up: await p.getByTestId("hold-pause").count() };
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    const re = await p.getByTestId("hold-pause").count();
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    const shut = { up: await p.getByTestId("hold-pause").count(), mode: await mode() };
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    if (w === 1280 && cab === "fish") await p.screenshot({ path: `card-${w}.png` });
    await p.keyboard.press("ArrowRight"); await p.waitForTimeout(80);
    const focus1 = await p.evaluate(() => document.activeElement?.dataset?.testid ?? null);
    await p.keyboard.press("Enter"); await p.waitForTimeout(300);
    const m1 = await mode();
    const gone = (await p.getByTestId("hold-pause").count()) === 0;
    check(`${w} ${cab}: Escape opens the card with Leave`, up === 1 && hasLeave === 1 && focus0 === "hold-resume", `mode ${m0}, focus ${focus0}`);
    check(`${w} ${cab}: Space on the card resumes, cabinet stays`, afterSpace.mode === m0 && afterSpace.up === 0);
    check(`${w} ${cab}: Escape reopens, Escape again resumes`, re === 1 && shut.up === 0 && shut.mode === m0);
    check(`${w} ${cab}: arrow then Enter leaves`, focus1 === "hold-leave" && gone && m1 === "play", `focus ${focus1}, now ${m1}`);
    if (w === 390) await p.screenshot({ path: `left-${w}.png` });
  }
  check(`${w}: no page errors`, errs.length === 0, errs[0] ?? "");
  await p.close();
}
await b.close();
writeFileSync("result.txt", lines.join("\n") + "\n");
console.log(lines.join("\n"));
process.exit(ok ? 0 : 1);
