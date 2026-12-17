// Part 3. Phone screens at 390×844 and 375×667. No game edits.
// Setup hooks are labelled. Touch is on (coarse pointer). Shots and report.json land here.
//   node phone.mjs [url]
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const URL = process.argv[2] || "http://127.0.0.1:8080/";
const OUT = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(OUT, "shots");
mkdirSync(shots, { recursive: true });

const SIZES = [[390, 844], [375, 667]];
const ROOMS = ["mabel", "elena", "door", "holt", "marcus", "jordan", "priya", "tommy"];
const CABS = ["catch", "golf", "bowl", "fish", "rods", "pebble", "phys", "load", "delay", "horde", "floor"];

function measure() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { t: (el.innerText || el.textContent || "").trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), id: el.getAttribute?.("data-testid") || el.className?.toString?.().slice(0, 40) || el.tagName };
  };
  const seen = (r) => r.w > 2 && r.h > 2 && r.y < vh && r.y + r.h > 0;
  const overflow = [];
  const smallText = [];
  const smallBtns = [];
  const nodes = document.body.querySelectorAll("*");
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.right > vw + 2 && r.left >= -1 && r.left < vw && r.top < vh && r.bottom > 0) {
      if (overflow.length < 10) overflow.push(box(el));
    }
    const tag = el.tagName;
    const leaf = el.children.length === 0;
    const text = (el.innerText || "").trim();
    if (leaf && text && text.length < 80 && (tag === "SPAN" || tag === "P" || tag === "BUTTON" || tag === "A" || tag === "LABEL" || tag === "H1" || tag === "H2" || tag === "LI" || tag === "DIV")) {
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs > 0 && fs < 12 && seen({ w: r.width, h: r.height, y: r.top })) {
        if (smallText.length < 12) smallText.push({ ...box(el), fs: Math.round(fs * 10) / 10 });
      }
    }
    if (tag === "BUTTON" && seen({ w: r.width, h: r.height, y: r.top }) && r.height < 44 && r.height >= 8) {
      if (smallBtns.length < 14) smallBtns.push(box(el));
    }
  }
  const mute = document.querySelector("[data-testid=mute], [data-testid=desk-sound]");
  const muteBox = mute ? box(mute) : null;
  const covered = [];
  if (mute) {
    const m = mute.getBoundingClientRect();
    for (const el of nodes) {
      if (el === mute || mute.contains(el)) continue;
      const t = (el.innerText || "").trim();
      if (!t || t.length > 80 || el.children.length > 3) continue;
      const r = el.getBoundingClientRect();
      const ix = Math.min(m.right, r.right) - Math.max(m.left, r.left);
      const iy = Math.min(m.bottom, r.bottom) - Math.max(m.top, r.top);
      if (ix > 4 && iy > 4 && covered.length < 6) covered.push(box(el));
    }
  }
  const stick = document.querySelector(".h-32.w-32");
  const stickBox = stick ? box(stick) : null;
  const primaries = [...document.querySelectorAll("button")].filter((b) => {
    const r = b.getBoundingClientRect();
    return r.width > 2 && (r.bottom > vh + 2 || r.top > vh || r.height < 44);
  }).slice(0, 8).map(box);
  return {
    vw, vh,
    scrollW: document.documentElement.scrollWidth,
    hOverflow: document.documentElement.scrollWidth > vw + 2,
    overflow, smallText, smallBtns, muteBox, covered, stickBox, primaries,
  };
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const report = [];
const errors = [];

async function grab(page, size, name) {
  await page.waitForTimeout(280);
  const file = `${size}/${name}.png`;
  await page.screenshot({ path: path.join(shots, file) });
  const m = await page.evaluate(measure);
  const row = { size, name, file, ...m };
  report.push(row);
  const flags = [
    m.hOverflow ? "H-OVERFLOW" : "",
    m.covered.length ? "COVERS" : "",
    m.smallBtns.length ? `btns<44:${m.smallBtns.length}` : "",
    m.smallText.length ? `text<12:${m.smallText.length}` : "",
  ].filter(Boolean).join(" ");
  console.log(`${size} ${name} ${flags}`);
}

for (const [w, h] of SIZES) {
  const size = `${w}x${h}`;
  mkdirSync(path.join(shots, size), { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${size} ${String(e).slice(0, 180)}`));
  await page.goto(URL, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__controlsTest?.bootPlay, { timeout: 20000 });
  const T = (f, ...a) => page.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);

  await grab(page, size, "title");
  await T("openDesk");
  await page.waitForTimeout(200);
  await grab(page, size, "desktop");

  await T("setBuild");
  await page.waitForTimeout(200);
  for (let i = 0; i < 7; i++) {
    await grab(page, size, `builder-${i}`);
    const cont = page.locator("[data-testid=builder-continue]");
    if (await cont.count()) await cont.click({ timeout: 4000 }).catch(() => {});
    else break;
    await page.waitForTimeout(150);
  }

  await T("setRole");
  await grab(page, size, "badge");
  await T("setHold", 9999);
  await T("setIntro", 0);
  await grab(page, size, "cold-open");
  await T("setBrief");
  await grab(page, size, "day-card");
  for (const id of ROOMS) {
    await T("setRoomIntro", id, 0);
    await grab(page, size, `beat-${id}`);
  }

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__controlsTest?.bootPlay, { timeout: 20000 });
  await T("bootPlay");
  await page.waitForTimeout(300);
  await grab(page, size, "walk-open");
  const fold = page.locator("[data-testid=hud-fold]");
  if (await fold.count()) await fold.click({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(150);
  await grab(page, size, "walk-closed");

  await T("startTalk", "holt");
  await T("setHold", 9999);
  await page.waitForTimeout(200);
  await grab(page, size, "talk");

  await T("setDay", 1);
  await T("openIncident");
  await page.waitForTimeout(200);
  await grab(page, size, "valve");
  const hide = page.locator("[data-testid=call-hide]");
  if (await hide.count()) await hide.tap({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(400);
  await grab(page, size, "valve-end");

  await T("setAcademy", 0);
  await grab(page, size, "academy");

  await T("bootPlay");
  for (const id of CABS) {
    await T("openCab", id);
    await page.waitForTimeout(200);
    await grab(page, size, `cab-${id}`);
  }

  await T("bootPlay");
  await page.waitForTimeout(200);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  await grab(page, size, "esc-map");

  await T("setDay", 3);
  await T("forceEod");
  await page.waitForTimeout(250);
  await grab(page, size, "end-of-day");

  await T("bootPlay");
  await T("setDay", 5);
  await T("setShuffle", true);
  await T("forceEod");
  await page.waitForTimeout(250);
  await grab(page, size, "week-review");
  const next = page.locator("[data-testid=eod-next]");
  if (await next.count()) {
    await next.click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
  const close = page.locator("[data-testid=close-shift]");
  if (await close.count()) {
    await close.click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
  await grab(page, size, "ending");

  await ctx.close();
}

writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ errors, report }, null, 2));
await browser.close();
console.log("errors", errors.length);
if (errors.length) console.log(errors.slice(0, 8).join("\n"));
