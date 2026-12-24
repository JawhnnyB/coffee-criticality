#!/usr/bin/env node
/**
 * Is any picture cut off? Builds each of the four plants by clicking through the builder, at several window sizes, and
 * photographs every 3D picture. The outermost ring of pixels must be empty background: a rod, a pebble or a vessel wall
 * touching it means part of the thing is outside the card. It also checks that the plant cards show their whole drawing,
 * that the footer runs the full width of the window, and that nothing scrolls sideways.
 *   PLAY_URL=http://127.0.0.1:8131/ OUT=/tmp/crops node scripts/crop-audit.mjs
 */
import { mkdirSync } from "node:fs";
import { chromium } from "./audit-lib.mjs";

const URL_ = process.env.PLAY_URL || "http://127.0.0.1:8080/";
const OUT = process.env.OUT || "";
const SIZES = (process.env.SIZES || "1560x930,1280x720,390x844").split(",").map((s) => s.split("x").map(Number));
const CARD = { pwr: /^PWR/, bwr: /^BWR/, pebble: /^Pebble/, msr: /^Molten/ };
const KINDS = (process.env.KINDS || "pwr,bwr,pebble,msr").split(",");
if (OUT) mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
let looked = 0;
const faults = [];

for (const [w, h] of SIZES)
  for (const kind of KINDS) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    page.on("pageerror", (e) => faults.push(`${kind} ${w}x${h}: page error ${e.message}`));
    const phone = w < 720;
    const id = (t) => page.getByTestId(t);
    const say = (what) => faults.push(`${kind} ${w}x${h}: ${what}`);
    /** The share of the picture's outer ring that is not background, and its box. */
    const ring = async (loc, name, skip = 0) => {
      if (!(await loc.count())) return;
      // Priya's words type out and push the page down, so wait until the picture stands still.
      for (let was = "", now = "x", n = 0; was !== now && n < 40; n += 1) {
        was = now;
        await loc.first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        now = JSON.stringify(await loc.first().boundingBox());
      }
      const buf = await loc.first().screenshot(OUT ? { path: `${OUT}/${w}-${kind}-${name}.png` } : {});
      looked += 1;
      const bad = await page.evaluate(
        async ([src, inset]) => {
          const im = new Image();
          im.src = `data:image/png;base64,${src}`;
          await im.decode();
          const c = document.createElement("canvas");
          c.width = im.width;
          c.height = im.height;
          const g = c.getContext("2d");
          g.drawImage(im, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          const lit = (x, y) => {
            const i = (y * c.width + x) * 4;
            return Math.abs(d[i] - 16) + Math.abs(d[i + 1] - 12) + Math.abs(d[i + 2] - 20) > 60;
          };
          let n = 0;
          for (let x = inset; x < c.width - inset; x += 1) n += lit(x, inset) + lit(x, c.height - 1 - inset);
          for (let y = inset; y < c.height - inset; y += 1) n += lit(inset, y) + lit(c.width - 1 - inset, y);
          return n;
        },
        [buf.toString("base64"), skip],
      );
      if (bad > 0) say(`${name} touches its edge (${bad} pixels)`);
    };
    const sideways = async (where) => {
      const over = await page.evaluate(() => [...document.querySelectorAll("[data-testid=reactor-builder], [data-testid=design-edit], [data-testid=app-cam], [data-testid=app-coremap], [data-testid=app-results], [data-testid=app-radiation]")].map((e) => e.scrollWidth - e.clientWidth).find((n) => n > 1));
      if (over) say(`${where} runs ${over} px past the side`);
    };
    await page.goto(URL_);
    await page.waitForTimeout(900);
    if (await id("boot-log").count()) await id("boot-log").click();
    // The computer opens last (src/game/deskLock.ts). The Settings switch opens it early, which is what this does.
    await page.evaluate(() => localStorage.setItem("cc.profile", JSON.stringify({ desk: { early: true } })));
    await page.reload();
    await page.waitForTimeout(900);
    if (await id("boot-log").count()) await id("boot-log").click();
    await id("menu-desk").click();
    await id("desktop").waitFor();
    await (phone ? page.getByRole("button", { name: "Reactor Design", exact: true }) : id("icon-design")).first().click();
    await id("reactor-builder").waitFor();
    if (!phone) await id("max-design").click();
    // Four pages: the plant, the heat, the core, the signature.
    for (let i = 0; i < 4; i += 1) {
      if (i === 0) {
        await page.getByRole("button", { name: CARD[kind] }).first().click();
        const shapes = await page.locator("[data-testid=reactor-builder] button img").evaluateAll((els) => els.map((e) => [e.naturalWidth / e.naturalHeight, e.clientWidth / e.clientHeight, getComputedStyle(e).objectFit]));
        if (shapes.length !== 4) say(`${shapes.length} plant cards have a picture`);
        for (const [a, b] of shapes) if (Math.abs(a - b) > 0.05) say(`a plant card shows ${b.toFixed(2)} of a ${a.toFixed(2)} drawing`);
      }
      await page.waitForTimeout(700);
      const foot = await id("builder-foot").boundingBox();
      const host = await id("reactor-builder").boundingBox();
      if (Math.abs(foot.width - host.width) > 1 || Math.abs(foot.y + foot.height - host.y - host.height) > 1) say(`step ${i + 1}: the footer does not reach the window's edges`);
      await sideways(`builder step ${i + 1}`);
      if (i !== 2) await ring(id("core-preview").locator("canvas"), `preview-${i}`, 2);
      if (i === 2) for (const s of ["rod", "assembly", "core"]) await ring(id(`scale3d-${s}`), s, 2);
      if (i === 3) {
        await id("builder-sign").click();
        break;
      }
      // Page three opens away from k = 1 and waits for the stop that holds.
      const stops = i === 2 ? Number(await id("knob").getAttribute("max")) : 0;
      for (const key of ["Home", "ArrowRight"])
        for (let n = 0; n < (key === "Home" ? 1 : stops) && (await id("builder-continue").isDisabled()); n += 1) {
          await id("knob").press(key);
          await page.waitForTimeout(80);
        }
      await id("builder-continue").click();
    }
    // Signed on the desktop, the design stays in the same window.
    await id("design-edit").waitFor();
    await page.waitForTimeout(1500);
    const open = async (title, app) => {
      if (phone) await page.getByRole("button", { name: title, exact: true }).first().click();
      else {
        await id("start-button").click();
        await id("start-menu").getByRole("menuitem", { name: title, exact: true }).click();
      }
      await id(app).waitFor();
      await page.waitForTimeout(1500);
      await sideways(title);
    };
    const close = async (title) => page.getByRole("button", { name: phone ? "Back" : `Close ${title}`, exact: true }).first().click();
    await sideways("the signed design");
    await ring(id("core-preview").locator("canvas"), "signed", 2);
    for (const s of ["rod", "assembly", "core"]) await ring(id(`scale3d-${s}`), `signed-${s}`, 2);
    await close("Reactor Design");
    await open("CORE CAM", "app-cam");
    for (const v of ["angle", "side", "top"]) {
      await id(`cam-view-${v}`).click();
      await page.waitForTimeout(1600);
      await ring(id("cam-3d"), `cam-${v}`);
    }
    await close("CORE CAM");
    for (const [t, a] of [["Core Map", "app-coremap"], ["Results", "app-results"], ["Radiation", "app-radiation"]]) {
      await open(t, a);
      await close(t);
    }
    console.log(`${kind} ${w}x${h}: ${faults.filter((f) => f.startsWith(`${kind} ${w}x${h}`)).length} faults`);
    await page.context().close();
  }
await browser.close();
console.log(`${looked} pictures, ${faults.length} faults`);
for (const f of faults) console.log("  " + f);
process.exit(faults.length ? 1 : 0);
