#!/usr/bin/env node
/**
 * Can every word be read? Opens every desktop app at several window sizes and checks each visible piece of text for:
 *   size      under 13 px (under 10 px for the 3x5 label face, which is capitals on its own grid)
 *   contrast  under 4.5:1 against the nearest solid background behind it
 *   cut       a box that hides part of its own text
 * Hooks set the stage only (a signed unit, a room, the cabinets found, the outage open); apps open by clicking the
 * Start menu. The title, setup, a room, a talk and a running night are checked too.
 *   PLAY_URL=http://127.0.0.1:8131/ OUT=/tmp/shots node scripts/readable-audit.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "./audit-lib.mjs";

/** Monday's screens (src/game/flow), in order. Flags are set by hook to stand in each beat; the panels are pressed. */
async function monday(page, { id, hook, look }) {
  const space = async (n) => {
    for (let i = 0; i < n; i++) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(330);
    }
  };
  const resume = async () => {
    await hook(() => window.__controlsTest.save());
    await page.reload();
    await page.waitForTimeout(900);
    if (await id("boot-log").count()) await id("boot-log").click();
    await id("continue-shift").click();
    await page.waitForTimeout(700);
  };
  const set = (names) => page.evaluate((list) => list.forEach((n) => window.__controlsTest.setFlag(n, true)), names);
  await space(4);
  await look("Mabels wall");
  await set(["flow:cup", "mabelTalked", "flow:met:elena", "elenaTalked", "flow:met:holt", "holtTalked", "plantEntered", "flow:look:board"]);
  await resume();
  // Mabel hands you the letter once her wall is done.
  await look("Letter");
  await id("letter-begin").click();
  await page.waitForTimeout(500);
  await hook(() => window.__controlsTest.warp("control", 192, 116));
  await page.waitForTimeout(500);
  await look("Notebook");
  await page.keyboard.press("KeyE");
  await look("Night log");
  await id("row-14").click();
  await id("look-confirm").click();
  await id("look-next").click();
  await hook(() => window.__controlsTest.warp("control", 66, 196));
  await page.waitForTimeout(500);
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(400);
  await id("look-14-B").click();
  await id("look-confirm").click();
  await look("Two valves");
  await id("look-next").click();
  await look("Note");
  await id("call-holt").click();
  await hook(() => window.__controlsTest.warp("control", 146, 134));
  await page.waitForTimeout(600);
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(400);
  for (let i = 0; i < 20 && !(await id("flow-job").count()); i++) await space(1);
  await look("Job hand");
  await id("hand-14-B").click();
  await page.waitForTimeout(700);
  await page.keyboard.down("Space");
  await look("Job wheel");
  await page.waitForTimeout(6000);
  await page.keyboard.up("Space");
  await id("job-done").waitFor();
  await page.waitForTimeout(1500);
  await id("job-done").click();
  await id("flow-evening").waitFor();
  await look("Evening");
  await id("eve-holt").click();
  await look("Evening scene");
  for (let i = 0; i < 12 && ((await id("eve-next").count()) || (await id("talk-choices").count())); i++) {
    if (await id("talk-choices").count()) await id("talk-choices").locator("button").first().click();
    else await id("eve-next").click();
    await page.waitForTimeout(200);
  }
  await id("eve-end").click();
  await look("Floor writes back");
}

const URL_ = process.env.PLAY_URL || "http://127.0.0.1:8080/";
const OUT = process.env.OUT || "";
const SIZES = (process.env.SIZES || "1440x900,1920x1080,1280x720,390x844").split(",").map((s) => s.split("x").map(Number));
const ONLY = (process.env.APPS || "").split(",").filter(Boolean);
if (OUT) mkdirSync(OUT, { recursive: true });

const read = () => {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  // The browser itself turns any colour syntax (oklab, color-mix) into pixels.
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const rgba = (s) => {
    if (!memo.has(s)) {
      g.clearRect(0, 0, 1, 1);
      g.fillStyle = "#000";
      g.fillStyle = s;
      g.fillRect(0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data;
      memo.set(s, [d[0], d[1], d[2], d[3] / 255]);
    }
    return memo.get(s);
  };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const ground = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const c = rgba(cs.backgroundColor);
      if (cs.backgroundImage !== "none" || cs.borderImageSource !== "none") return null;
      if (c[3] > 0) stack.push(c);
      if (c[3] > 0.99) break;
    }
    if (!stack.length || stack[stack.length - 1][3] < 0.99) return null;
    let base = stack.pop().slice(0, 3);
    while (stack.length) base = over(stack.pop(), base);
    return base;
  };
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const text = (n.textContent || "").replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (!text || !el || !/[\p{L}\p{N}]/u.test(text) || el.closest("script,style,[hidden],.sr-only")) continue;
    const cs = getComputedStyle(el);
    const px = parseFloat(cs.fontSize);
    if (cs.visibility === "hidden" || px === 0) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width < 1 || b.height < 1 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
    // Only what is really on top: another window may cover it.
    const cx = Math.min(innerWidth - 1, Math.max(0, b.left + Math.min(b.width / 2, 20)));
    const cy = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
    const top = document.elementFromPoint(cx, cy);
    // (A click-through panel can never be "on top" to the browser, so it is always read.)
    if (cs.pointerEvents !== "none" && top && !(el === top || el.contains(top) || top.contains(el))) continue;
    // SVG text is scaled by its viewBox, so measure it as drawn.
    const m = el instanceof SVGGraphicsElement ? el.getScreenCTM() : null;
    const size = m ? px * Math.hypot(m.a, m.b) : px;
    const face = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    let alpha = 1;
    for (let e = el; e; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity);
    if (alpha < 0.05) continue;
    // Drawn text stands on drawn shapes, which only the picture knows.
    const bg = m || el.closest(".schematic-label") ? null : ground(el);
    const paint = rgba(m ? cs.fill : cs.color);
    const why = [];
    if (size < (face === "CCPixel3x5" ? 9.5 : 12.9)) why.push(`size ${size.toFixed(1)}`);
    if (bg && !el.closest(":disabled")) {
      const fg = over([paint[0], paint[1], paint[2], paint[3] * alpha], bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const c = (hi + 0.05) / (lo + 0.05);
      if (c < 4.5) why.push(`contrast ${c.toFixed(1)}`);
    }
    for (let e = el, k = 0; e && k < 3; e = e.parentElement, k++) {
      const s = getComputedStyle(e);
      if (/hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && b.right > e.getBoundingClientRect().right + 2) { why.push("cut sideways"); break; }
      if (/hidden|clip/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && b.bottom > e.getBoundingClientRect().bottom + 2) { why.push("cut below"); break; }
    }
    // Over a picture or a gradient the ground is not one colour: hand the box back, to be read off a photo of the page.
    const box = bg || el.closest(":disabled") ? null : { x: b.left, y: b.top, w: b.width, h: b.height, fg: paint.slice(0, 3), a: paint[3] * alpha };
    if (why.length || box) out.push({ why: why.join(", "), face, text: text.slice(0, 60), in: el.closest("[data-testid]")?.getAttribute("data-testid") ?? "", box });
  }
  return out;
};

/** Text over pictures: photograph the page and take the commonest colour in each box as the ground. */
const settle = async (page) => {
  const rows = await page.evaluate(read);
  if (!rows.some((r) => r.box)) return rows;
  const shot = (await page.screenshot()).toString("base64");
  const ratio = await page.evaluate(
    async ([src, boxes]) => {
      const im = new Image();
      im.src = `data:image/png;base64,${src}`;
      await im.decode();
      const cv = document.createElement("canvas");
      cv.width = im.width;
      cv.height = im.height;
      const g = cv.getContext("2d", { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      return boxes.map((b) => {
        const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y));
        const w = Math.min(im.width - x, Math.ceil(b.w)), h = Math.min(im.height - y, Math.ceil(b.h));
        if (w < 1 || h < 1) return 99;
        const d = g.getImageData(x, y, w, h).data;
        const n = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
          n.set(k, (n.get(k) ?? 0) + 1);
        }
        const k = [...n].sort((p, q) => q[1] - p[1])[0][0];
        const bg = [((k >> 8) & 15) * 16 + 8, ((k >> 4) & 15) * 16 + 8, (k & 15) * 16 + 8];
        const fg = b.fg.map((c, i) => c * b.a + bg[i] * (1 - b.a));
        const [hi, lo] = [lum(fg), lum(bg)].sort((p, q) => q - p);
        return (hi + 0.05) / (lo + 0.05);
      });
    },
    [shot, rows.filter((r) => r.box).map((r) => r.box)],
  );
  let i = 0;
  for (const r of rows) if (r.box && ratio[i++] < 4.3) r.why = [r.why, `contrast ${ratio[i - 1].toFixed(1)}`].filter(Boolean).join(", ");
  return rows.filter((r) => r.why);
};

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const rows = [];
for (const [w, h] of SIZES) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(URL_);
  await page.waitForTimeout(900);
  const id = (t) => page.getByTestId(t);
  if (await id("boot-log").count()) await id("boot-log").click();
  await page.waitForTimeout(300);
  const phone = w < 720;
  // The hooks are put back a moment after each change of screen.
  const hook = async (f) => {
    await page.waitForFunction(() => window.__controlsTest);
    await page.evaluate(f);
  };
  const look = async (name) => {
    await page.waitForTimeout(900);
    for (const r of await settle(page)) rows.push({ size: `${w}x${h}`, app: name, ...r });
    if (OUT) await page.screenshot({ path: `${OUT}/${w}-game-${name.toLowerCase().replace(/ /g, "-")}.png` });
  };
  if (!ONLY.length || ONLY.includes("Game")) {
    await look("Title");
    await id("new-shift").click();
    if (await id("wipe-confirm-yes").count()) await id("wipe-confirm-yes").click();
    await look("Letter");
    await monday(page, { id, hook, look });
    await hook(() => window.__controlsTest.bootPlay());
    await look("Cafe");
    if (await id("hud-fold").count()) {
      await id("hud-fold").click();
      await look("Cafe HUD other way");
    }
    await hook(() => window.__controlsTest.startTalk("priya"));
    await look("Talk");
    await hook(() => window.__controlsTest.bootPlay());
    await hook(() => window.__controlsTest.warp("corridor", 200, 200));
    await look("Floor");
  }
  await hook(() => {
    const t = window.__controlsTest;
    t.bootPlay();
    t.setFlag("seen:parlor", true);
    t.setFlag("outageOpen", true);
    t.openDesk();
  });
  await id("desktop").waitFor();
  await page.waitForTimeout(500);
  const names = phone
    ? await page.locator("[data-testid^=home-]").evaluateAll((els) => els.map((e) => [e.dataset.testid.slice(5), e.getAttribute("aria-label")]))
    : await (async () => {
        await id("start-button").click();
        const list = await id("start-menu").locator(".grid [role=menuitem]").evaluateAll((els) => els.map((e) => ["", e.getAttribute("aria-label")]));
        const list0 = await settle(page);
        rows.push(...list0.map((r) => ({ size: `${w}x${h}`, app: "Start menu", ...r })));
        if (OUT) await page.screenshot({ path: `${OUT}/${w}-start-menu.png` });
        await id("start-button").click();
        return list;
      })();
  for (const [, title] of names) {
    if (ONLY.length && !ONLY.includes(title)) continue;
    if (phone) await page.getByRole("button", { name: title, exact: true }).first().click();
    else {
      await id("start-button").click();
      await id("start-menu").getByRole("menuitem", { name: title, exact: true }).click();
    }
    await page.waitForTimeout(1300);
    const seen = new Map();
    // Read the first screen, then scroll the window's body so the text further down is checked too.
    for (let step = 0; step < 8; step++) {
      for (const r of await settle(page)) seen.set(r.in + r.text, r);
      if (OUT && step < 3) await page.screenshot({ path: `${OUT}/${w}-${title.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase()}${step ? `-${step}` : ""}.png` });
      const moved = await page.evaluate(() => {
        const box = [...document.querySelectorAll("[data-testid^=window-] *, [data-testid^=window-], [data-testid=fullscreen-app] *")]
          .filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 150)
          .sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
        if (!box) return false;
        const was = box.scrollTop;
        box.scrollTop += box.clientHeight * 0.85;
        return box.scrollTop > was + 4;
      });
      if (!moved) break;
      await page.waitForTimeout(150);
    }
    for (const r of seen.values()) rows.push({ size: `${w}x${h}`, app: title, ...r });
    // A window closes by its own button; a cabinet's first screen may need Escape or its Leave button.
    const close = page.getByRole("button", { name: phone ? "Back" : `Close ${title}`, exact: true });
    if (await close.count()) await close.first().click();
    else await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }
  if (!ONLY.length || ONLY.includes("Night Watch")) {
    if (phone) await page.getByRole("button", { name: "Night Watch", exact: true }).first().click();
    else {
      await id("start-button").click();
      await id("start-menu").getByRole("menuitem", { name: "Night Watch", exact: true }).click();
    }
    await id("night-daily").click();
    await look("Night board");
    await id("nw-tablet").click();
    await look("Night camera");
  }
  if (!ONLY.length || ONLY.includes("Game")) {
    // The board, the shuffle and an end-of-day page, each from a fresh start.
    await hook(() => (window.__controlsTest.bootPlay(), window.__controlsTest.openDesk()));
    await hook(() => window.__controlsTest.deskLaunch("shuffle"));
    await look("Fuel shuffle");
    await hook(() => (window.__controlsTest.bootPlay(), window.__controlsTest.openDesk()));
    await hook(() => window.__controlsTest.deskLaunch("reactor"));
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Live plant" }).first().click();
    await look("Live plant");
  }
  console.log(`${w}x${h}: ${names.length} apps, ${rows.filter((r) => r.size === `${w}x${h}`).length} findings, ${errors.length} page errors ${errors[0] ?? ""}`);
  await page.context().close();
}
await browser.close();
const by = new Map();
for (const r of rows) {
  const k = `${r.app} | ${r.why.replace(/[\d.]+/g, "n")} | ${r.in}`;
  by.set(k, { ...r, n: (by.get(k)?.n ?? 0) + 1 });
}
for (const r of [...by.values()].sort((a, b) => a.app.localeCompare(b.app))) console.log(`${String(r.n).padStart(3)}  ${r.app.padEnd(18)} ${r.why.padEnd(26)} ${r.face.slice(0, 14).padEnd(14)} ${r.in.padEnd(20)} ${r.text}`);
if (OUT) writeFileSync(`${OUT}/readable.json`, JSON.stringify(rows, null, 1));
process.exit(rows.length ? 1 : 0);
