// Cold open is the player alone. Priya's own beat still uses scene-core.png.
//   node shot.mjs URL
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const URL = process.argv[2];
const HERE = dirname(fileURLToPath(import.meta.url));
const T = (p, f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);

async function click(p, loc) {
  await loc.scrollIntoViewIfNeeded();
  const r = await loc.boundingBox();
  if (!r) throw new Error("no box");
  await p.mouse.click(r.x + r.width / 2, r.y + Math.min(r.height / 2, r.height - 4));
}
async function whole(p) {
  for (let i = 0; i < 160; i++) {
    const ok = await p.evaluate(() => {
      const el = document.querySelector(".intro-line");
      if (!el) return false;
      const full = el.querySelector(".sr-only")?.textContent ?? "";
      const shown = el.querySelector("[aria-hidden=true]")?.textContent ?? "";
      return full.length > 0 && shown === full;
    });
    if (ok) return;
    await p.waitForTimeout(40);
  }
}

async function cold(p, tag) {
  await p.goto(URL);
  await p.getByTestId("new-shift").waitFor();
  await click(p, p.getByTestId("plant-holt"));
  await click(p, p.getByTestId("new-shift"));
  await p.getByRole("button", { name: "Continue to the desktop" }).click();
  if (tag.endsWith("390")) {
    await p.getByTestId("phone-home").waitFor({ timeout: 8000 });
    await click(p, p.getByTestId("phone-home").getByTestId("start-shift"));
  } else {
    await p.getByTestId("task-start-shift").waitFor({ timeout: 8000 });
    await click(p, p.getByTestId("task-start-shift"));
  }
  await p.waitForTimeout(900);
  await click(p, p.getByTestId("role-transferred"));
  await p.waitForTimeout(700);
  await p.getByRole("button", { name: "Continue" }).first().click();
  await p.waitForTimeout(500);
  for (let i = 0; i < 8; i++) {
    const btn = p.getByTestId("builder-continue");
    if (!(await btn.count())) break;
    await click(p, btn);
    await p.waitForTimeout(400);
  }
  await click(p, p.getByRole("button", { name: "Sign the unit" }));
  await p.waitForTimeout(800);
  const mode = await T(p, "getMode");
  if (mode !== "intro") throw new Error(`cold open mode ${mode}`);
  await whole(p);
  await p.screenshot({ path: join(HERE, `${tag}-cold-open.png`) });
  console.log("cold", tag, mode);
}

async function priya(p, tag) {
  await p.goto(URL);
  await p.getByTestId("new-shift").waitFor();
  await T(p, "bootPlay");
  await p.waitForTimeout(400);
  const ok = await T(p, "setRoomIntro", "priya", 0);
  if (!ok) throw new Error("setRoomIntro priya failed");
  await p.waitForTimeout(500);
  await whole(p);
  const beat = await T(p, "getRoomIntro");
  await p.screenshot({ path: join(HERE, `${tag}-priya-beat.png`) });
  console.log("priya", tag, JSON.stringify(beat));
}

for (const [w, h, tag] of [[1280, 720, "1280"], [390, 844, "390"]]) {
  const profile = `/tmp/cc-core-alone-${tag}`;
  rmSync(profile, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(profile, { viewport: { width: w, height: h } });
  const p = ctx.pages()[0] ?? (await ctx.newPage());
  await cold(p, tag);
  await priya(p, tag);
  await ctx.close();
}
