#!/usr/bin/env node
/**
 * One in-game day, mouse and keyboard only. window.__controlsTest is read, never set: the room, the position, the mode,
 * the flags and the room introduction on screen. Walking steers with the arrow keys toward points read that way.
 * Production URL: PLAY_URL or http://127.0.0.1:8094/
 *
 * CCPixel3x5 draws at half the CSS font-size (500 units in a 1000 em).
 * A 24px CSS body is 12px of ink. A 20px CSS label is 10px of ink.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const { chromium } = req("playwright");
const BASE = process.env.PLAY_URL || "http://127.0.0.1:8094/";
const OUT = process.argv[2] || "screenshots/playthrough-2026-11-14";
mkdirSync(OUT, { recursive: true });

const ONLY = process.env.PLAY_WIDTH ? Number(process.env.PLAY_WIDTH) : 0;
const WIDTHS = (ONLY ? [[ONLY, ONLY < 720 ? 844 : 720]] : [
  [1280, 720],
  [390, 844],
]);

const b = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const ledger = [];

async function scene(page, name, tag, width, fn) {
  const pageErrors = [];
  const consoleErrors = [];
  const onPage = (e) => pageErrors.push(e.message);
  const onConsole = (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  };
  page.on("pageerror", onPage);
  page.on("console", onConsole);
  let note = "";
  let ok = false;
  try {
    note = (await fn()) || "";
    ok = true;
  } catch (err) {
    note = String(err && err.message ? err.message : err).split("\n")[0];
  }
  const file = `${tag}.png`;
  await page.screenshot({ path: join(OUT, file) }).catch(() => {});
  page.off("pageerror", onPage);
  page.off("console", onConsole);
  const row = { scene: name, width, ok, note, file, pageErrors, consoleErrors };
  ledger.push(row);
  console.log(JSON.stringify({ scene: name, width, ok, note: note.slice(0, 240), pageErrors: pageErrors.length, consoleErrors: consoleErrors.length }));
}

async function passRoomIntro(page) {
  const on = await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null);
  if (!on) return false;
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  for (let i = 0; i < 24; i++) {
    const still = await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null);
    if (still) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
      continue;
    }
    if (await page.locator("[data-testid=talk-choices]").count()) {
      await page.waitForTimeout(600);
      await page.keyboard.press("Digit1");
      await page.waitForTimeout(350);
      continue;
    }
    const talking = await page.evaluate(() => {
      const mode = window.__controlsTest?.getMode?.() ?? "";
      return mode === "dialogue" || !!document.querySelector("[data-testid=paper-talk]");
    });
    if (!talking) return true;
    await page.keyboard.press("Space");
    await page.waitForTimeout(220);
  }
  return true;
}

async function hold(page, code, ms) {
  await page.keyboard.down(code);
  const steps = Math.max(1, Math.ceil(ms / 400));
  for (let i = 0; i < steps; i++) {
    await page.waitForTimeout(Math.min(400, ms));
    if (await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null)) {
      await page.keyboard.up(code);
      await passRoomIntro(page);
      await page.keyboard.down(code);
    }
  }
  await page.keyboard.up(code);
}

async function pos(page) {
  return page.evaluate(() => {
    const t = window.__controlsTest;
    return { x: t.getX(), y: t.getY(), room: t.getRoom(), mode: t.getMode() };
  });
}

async function flags(page) {
  return page.evaluate(() => window.__controlsTest.getFlags());
}

/** Arrow keys toward (tx, ty) in this room, one axis at a time. A room introduction on the way is read through. */
async function steerTo(page, tx, ty, tol = 6) {
  const start = (await pos(page)).room;
  let stuck = 0;
  for (let i = 0; i < 140; i++) {
    if (await passRoomIntro(page)) continue;
    const s = await pos(page);
    if (s.room !== start || s.mode !== "play") return s;
    const dx = tx - s.x;
    const dy = ty - s.y;
    if (Math.abs(dx) < tol && Math.abs(dy) < tol) return s;
    let horiz = Math.abs(dx) > Math.abs(dy);
    if (stuck >= 2) horiz = !horiz;
    const d = horiz ? dx : dy;
    const key = horiz ? (d > 0 ? "ArrowRight" : "ArrowLeft") : d > 0 ? "ArrowDown" : "ArrowUp";
    if (stuck >= 4) {
      // Round a corner: a short sidestep, then try again.
      const side = horiz ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight";
      await page.keyboard.down(side);
      await page.waitForTimeout(260);
      await page.keyboard.up(side);
      stuck = 0;
    }
    await page.keyboard.down(key);
    await page.waitForTimeout(Math.min(260, 50 + Math.abs(d) * 10));
    await page.keyboard.up(key);
    const n = await pos(page);
    stuck = Math.hypot(n.x - s.x, n.y - s.y) < 1.5 ? stuck + 1 : 0;
  }
  return pos(page);
}

/** Through a door with one arrow key, then read the next room's introduction and talk if one plays. */
async function through(page, key) {
  const from = (await pos(page)).room;
  for (let i = 0; i < 25; i++) {
    await page.keyboard.down(key);
    await page.waitForTimeout(200);
    await page.keyboard.up(key);
    if ((await pos(page)).room !== from) break;
  }
  await page.waitForTimeout(600);
  await passRoomIntro(page);
  await page.waitForTimeout(200);
  return pos(page);
}

/** Cafe to Board A in Control, on foot: the lot (Elena), the plant door, the corridor, Control (Holt). */
async function walkToBoard(page) {
  let s = await pos(page);
  if (s.room === "cafe") {
    // Up past the counter's end first, then along the east wall's door line, clear of the rug and Mabel.
    await steerTo(page, 152, 128);
    await steerTo(page, 290, 128);
    s = await through(page, "ArrowRight");
  }
  if (s.room === "gate") {
    await steerTo(page, 810, 176);
    s = await through(page, "ArrowRight");
  }
  if (s.room === "corridor") {
    await steerTo(page, 192, 70);
    s = await through(page, "ArrowUp");
  }
  if (s.room !== "control") throw new Error(`Control not reached: ${JSON.stringify(s)}`);
  // Right of Board A: Holt stands under its middle, so this is the edge you can reach without walking into him.
  await steerTo(page, 192, 134);
  await steerTo(page, 172, 127, 3);
  return pos(page);
}

async function hud(page) {
  const loc = page.locator("[data-testid=instrument]");
  if (!(await loc.count())) return "";
  return (await loc.innerText()).replace(/\s+/g, " ");
}

async function ink(page, selector) {
  const el = page.locator(selector).first();
  if (!(await el.count())) return null;
  return el.evaluate((node) => {
    const cs = getComputedStyle(node);
    const size = parseFloat(cs.fontSize);
    const family = cs.fontFamily;
    const pixel = /CCPixel3x5/i.test(family);
    return { css: size, ink: pixel ? size * 0.5 : size, family: family.slice(0, 40), text: (node.textContent || "").replace(/\s+/g, " ").slice(0, 60) };
  });
}

async function boxes(page) {
  return page.evaluate(() => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const bar = document.querySelector("[aria-label=Taskbar]");
    const barTop = bar ? bar.getBoundingClientRect().top : null;
    const wins = [...document.querySelectorAll("[data-testid^=window-]")].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.getAttribute("data-testid"),
        x: Math.round(r.x),
        y: Math.round(r.y),
        r: Math.round(r.right),
        b: Math.round(r.bottom),
        under: barTop != null && r.bottom > barTop + 1,
        off: r.x < -1 || r.y < -1 || r.right > vw + 1 || (barTop != null && r.bottom > barTop + 1),
      };
    });
    const icons = [...document.querySelectorAll("[data-testid^=icon-]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.getAttribute("data-testid"), t: (el.innerText || "").replace(/\s+/g, " "), y: Math.round(r.y), b: Math.round(r.bottom), h: Math.round(r.height) };
    });
    let iconOverlap = false;
    for (let i = 0; i < icons.length; i++) {
      for (let j = i + 1; j < icons.length; j++) {
        const a = icons[i];
        const b2 = icons[j];
        if (a.y < b2.b && b2.y < a.b) iconOverlap = true;
      }
    }
    const map = document.querySelector("[data-testid=app-coremap]");
    const scroll = map ? map.scrollWidth > map.clientWidth + 2 : null;
    return { vw, vh, barTop: barTop == null ? null : Math.round(barTop), wins, icons, iconOverlap, scroll };
  });
}

for (const [w, h] of WIDTHS) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  const phone = w < 720;
  const tag = `${w}x${h}`;
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2200);

  await scene(page, "title", `01-title-${tag}`, w, async () => {
    const box = await page.locator("[data-testid=new-shift]").boundingBox();
    if (!box) throw new Error("Begin button missing");
    if (box.y < 0 || box.y + box.height > h) throw new Error(`Begin off screen y=${Math.round(box.y)} h=${Math.round(box.height)}`);
    return `Begin fully on screen y=${Math.round(box.y)} h=${Math.round(box.height)} bottom=${Math.round(box.y + box.height)}`;
  });

  await scene(page, "new-shift", `02-setup-${tag}`, w, async () => {
    await page.locator("[data-testid=new-shift]").click();
    const wipe = page.locator("[data-testid=wipe-confirm-yes]");
    if (await wipe.count()) await wipe.click();
    await page.waitForSelector("[data-testid=setup-screen]", { timeout: 8000 });
    await page.click("[data-testid=season-spring]");
    await page.click("[data-testid=stance-steady]");
    const btn = page.locator("[data-testid=setup-continue]");
    const box = await btn.boundingBox();
    if (!box || box.y < 0 || box.y + box.height > h) throw new Error(`Continue off screen ${JSON.stringify(box)}`);
    await btn.click();
    await page.waitForSelector("[data-testid=desktop], [data-testid=phone-home]", { timeout: 8000 });
    return `Continue on screen y=${Math.round(box.y)} bottom=${Math.round(box.y + box.height)}. Desktop open.`;
  });

  await scene(page, "reactor-design", `03-design-${tag}`, w, async () => {
    if (phone) await page.click("[data-testid=home-design]");
    else await page.click("[data-testid=icon-design]");
    await page.waitForSelector("[data-testid=reactor-builder], [data-testid=design-builder]", { timeout: 8000 });
    for (let i = 0; i < 8; i++) {
      const sign = page.getByRole("button", { name: "Sign the unit" });
      if (await sign.count()) {
        await sign.first().click();
        break;
      }
      const next = page.locator("[data-testid=builder-continue]");
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(300);
    const measure = await boxes(page);
    const read = await ink(page, ".schematic-label");
    const leave = page.locator("[data-testid=close-design], [data-testid=phone-back]");
    if (await leave.count()) await leave.first().click();
    const bad = measure.wins.filter((x) => x.under || x.off);
    if (bad.length) throw new Error(`window box ${JSON.stringify(bad)}`);
    return `schematic ${JSON.stringify(read)} windows ${JSON.stringify(measure.wins)} icons overlap ${measure.iconOverlap}`;
  });

  await scene(page, "reactor-control", `04-control-${tag}`, w, async () => {
    if (phone) await page.click("[data-testid=home-control]");
    else {
      await page.click("[data-testid=start-button]");
      await page.click('[role=menuitem][aria-label="Reactor Control"]');
    }
    await page.waitForTimeout(400);
    const slider = page.locator("input[type=range]").first();
    await slider.waitFor({ timeout: 6000 });
    const box = await slider.boundingBox();
    if (box) await page.mouse.click(box.x + box.width * 0.7, box.y + box.height / 2);
    const measure = await boxes(page);
    const bad = measure.wins.filter((x) => x.under || x.off);
    if (!phone && bad.length) throw new Error(`window under or off ${JSON.stringify(bad)}`);
    return `slider clicked at 70%. ${JSON.stringify(measure.wins)} bar ${measure.barTop}`;
  });

  async function openApp(id, label) {
    if (phone) {
      const back = page.locator("[data-testid=phone-back]");
      if (await back.count()) await back.first().click();
      await page.click(`[data-testid=home-${id}]`);
    } else {
      const close = page.locator(`[data-testid=close-${id}]`);
      if (!(await close.count())) {
        await page.click("[data-testid=start-button]");
        await page.click(`[role=menuitem][aria-label="${label}"]`);
      }
    }
  }

  await scene(page, "core-cam", `05-cam-${tag}`, w, async () => {
    await openApp("cam", "CORE CAM");
    await page.waitForSelector("[data-testid=app-cam]", { timeout: 6000 });
    const t = await page.locator("[data-testid=app-cam]").innerText();
    const measure = await boxes(page);
    const cam = await page.locator("[data-testid=app-cam] canvas").boundingBox();
    if (cam && (cam.y < 0 || cam.y + cam.height > h + 2)) throw new Error(`cam canvas clipped ${JSON.stringify(cam)}`);
    return `${t.replace(/\s+/g, " ").slice(0, 180)} box ${JSON.stringify(measure.wins)}`;
  });

  await scene(page, "results", `06-results-${tag}`, w, async () => {
    await openApp("results", "Results");
    await page.waitForSelector("[data-testid=app-results]", { timeout: 6000 });
    const size = await ink(page, "[data-testid=app-results] p");
    const t = await page.locator("[data-testid=app-results]").innerText();
    if (size && size.ink < 12) throw new Error(`results ink ${size.ink}px css ${size.css}`);
    return `${JSON.stringify(size)} ${t.replace(/\s+/g, " ").slice(0, 140)}`;
  });

  await scene(page, "core-map", `07-coremap-${tag}`, w, async () => {
    await openApp("coremap", "Core Map");
    await page.waitForSelector("[data-testid=app-coremap]", { timeout: 6000 });
    const measure = await boxes(page);
    if (measure.scroll) throw new Error("core map horizontal scroll");
    return `horizontal scroll false. grid fits.`;
  });

  await scene(page, "news", `08-news-${tag}`, w, async () => {
    await openApp("news", "News");
    await page.waitForSelector("[data-testid=news-world]", { timeout: 6000 });
    const world = await page.locator("[data-testid=news-world]").innerText();
    await page.click("[data-testid=news-tab-local]");
    const local = await page.locator("[data-testid=news-local]").innerText();
    const blob = `${world} ${local}`;
    if (/Not in this build|Headlines are not written/i.test(blob)) throw new Error(blob);
    const measure = await boxes(page);
    const bad = measure.wins.filter((x) => x.under || x.off);
    if (!phone && bad.length) throw new Error(`news window ${JSON.stringify(bad)}`);
    const label = await ink(page, "[data-testid=desk-clock]");
    return `World: ${world.replace(/\s+/g, " ")} Local: ${local.replace(/\s+/g, " ")} clock ${JSON.stringify(label)} icons ${JSON.stringify(measure.icons)} overlap ${measure.iconOverlap}`;
  });

  async function closeDesk() {
    if (phone) {
      const back = page.locator("[data-testid=phone-back]");
      if (await back.count()) await back.first().click();
    } else {
      for (let i = 0; i < 6; i++) {
        const c = page.locator("[data-testid^=close-]");
        if (!(await c.count())) break;
        await c.first().click().catch(() => {});
        await page.waitForTimeout(80);
      }
    }
  }

  async function reachPlay() {
    await closeDesk();
    if (phone) await page.click("[data-testid=start-shift]");
    else {
      await page.click("[data-testid=start-button]");
      await page.click("[data-testid=start-shift]");
    }
    const wipe = page.locator("[data-testid=wipe-confirm-yes]");
    if (await wipe.count()) await wipe.click();
    await page.waitForTimeout(300);
    const role = page.locator("[data-testid=role-transferred]");
    if (await role.count()) {
      const box = await role.boundingBox();
      if (!box || box.y < 0 || box.y + box.height > h) throw new Error(`role button off screen ${JSON.stringify(box)}`);
      await role.click();
    }
    for (let i = 0; i < 70; i++) {
      if (await passRoomIntro(page)) continue;
      if (await page.locator("[data-testid=instrument]").count()) return await hud(page);
      const sign = page.getByRole("button", { name: "Sign the unit" });
      if (await sign.count()) {
        await sign.first().click();
        await page.waitForTimeout(400);
        continue;
      }
      const next = page.locator("[data-testid=builder-continue]");
      if (await next.count()) {
        await next.first().click();
        await page.waitForTimeout(200);
        continue;
      }
      const walk = page.locator("[data-testid=brief-walk]");
      if (await walk.count()) {
        await walk.click();
        await page.waitForTimeout(500);
        continue;
      }
      const intro = page.locator("[data-testid=intro-continue]");
      if (await intro.count()) {
        // One click skips the line reveal. The next, after the lock, advances.
        await intro.click({ force: true, position: { x: 8, y: 8 } });
        await page.waitForTimeout(1200);
        if (await page.locator("[data-testid=instrument]").count()) return await hud(page);
        if (await intro.count()) await intro.click({ force: true, position: { x: 8, y: 8 } });
        await page.waitForTimeout(200);
        continue;
      }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1200);
    }
    throw new Error("never reached the floor");
  }

  async function near(re) {
    const t = (await page.locator("body").innerText()).toLowerCase();
    return re.test(t);
  }

  async function arm() {
    const c = page.locator("canvas");
    if (await c.count()) await c.click({ position: { x: 80, y: 80 } }).catch(() => {});
  }

  async function finishTalk() {
    if (await passRoomIntro(page)) return;
    for (let i = 0; i < 16; i++) {
      if (!(await page.locator("[data-testid=paper-talk]").count())) return;
      const choice = page.locator("[data-testid=paper-talk] button").first();
      if (await choice.count()) await choice.click();
      else await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
    }
  }

  await scene(page, "cafe", `09-cafe-${tag}`, w, async () => {
    const text = await reachPlay();
    if (!/Cafe/i.test(text)) throw new Error(`not in the cafe: ${text}`);
    await arm();
    return text;
  });

  await scene(page, "mabel", `10-mabel-${tag}`, w, async () => {
    // Since 13 December Mabel is met as the cafe opens: her introduction, then her talk, before the first step.
    const f = await flags(page);
    if (!f.mabelTalked || !f["intro:mabel"]) throw new Error(`Mabel was not met on the way in: ${JSON.stringify({ talked: !!f.mabelTalked, intro: !!f["intro:mabel"] })}`);
    return "Met in the cafe: her introduction, then her talk";
  });

  await scene(page, "lot", `11-lot-${tag}`, w, async () => {
    await finishTalk();
    await arm();
    await steerTo(page, 152, 128);
    await steerTo(page, 290, 128);
    const at = await through(page, "ArrowRight");
    if (at.room !== "gate") throw new Error(`lot not reached: ${JSON.stringify(at)}`);
    const f = await flags(page);
    if (!f.elenaTalked) throw new Error("Elena was not met in the lot");
    const text = await hud(page);
    if (!/DUSK|Afternoon/i.test(text)) return `Lot on foot, Elena met. Not dusk. ${text}`;
    return text;
  });

  await scene(page, "control-room", `12-control-room-${tag}`, w, async () => {
    await steerTo(page, 810, 176);
    let at = await through(page, "ArrowRight");
    if (at.room !== "corridor") throw new Error(`corridor not reached: ${JSON.stringify(at)}`);
    await steerTo(page, 192, 70);
    at = await through(page, "ArrowUp");
    if (at.room !== "control") throw new Error(`control not reached: ${JSON.stringify(at)}`);
    return await hud(page);
  });

  await scene(page, "second-person", `13-holt-${tag}`, w, async () => {
    // Holt is met on the way into Control: his introduction, then his talk, which ends on Board A.
    const f = await flags(page);
    if (!f.holtTalked || !f["intro:holt"]) throw new Error(`Holt was not met on the way in: ${JSON.stringify({ talked: !!f.holtTalked, intro: !!f["intro:holt"] })}`);
    return "Met in Control: his introduction, then his talk";
  });

  await scene(page, "paper-log", `14-paper-${tag}`, w, async () => {
    await finishTalk();
    await arm();
    await steerTo(page, 192, 134);
    await steerTo(page, 172, 127, 3);
    const at = await pos(page);
    if (at.room !== "control" || Math.abs(at.x - 172) > 6 || Math.abs(at.y - 127) > 6) throw new Error(`not at Board A: ${JSON.stringify(at)}`);
    return `At Board A. ${await hud(page)}`;
  });

  await scene(page, "catch", `15-catch-${tag}`, w, async () => {
    // On day 1, P at the board opens the call card, which names the people.
    await page.keyboard.press("KeyP");
    await page.waitForTimeout(500);
    const paper = page.locator("[data-testid=paper-incident]");
    if (!(await paper.count())) throw new Error("incident paper did not open");
    await page.waitForTimeout(400);
    await page.locator("[data-testid=call-report]").click();
    await page.waitForTimeout(600);
    const lines = await page.evaluate(() => window.__controlsTest.getLines());
    if (!lines.some((l) => /Holt reads it|Colt reads it/.test(l))) throw new Error(`no report scene: ${lines.join(" / ")}`);
    await finishTalk();
    return `Reported to Holt. hud ${await hud(page)}`;
  });

  await scene(page, "load-cab", `16-load-${tag}`, w, async () => {
    await arm();
    // Control, the corridor, the lot, the cafe, then down into the parlor, on foot.
    await steerTo(page, 176, 215);
    let at = await through(page, "ArrowDown");
    await steerTo(page, 30, 128);
    at = await through(page, "ArrowLeft");
    await steerTo(page, 215, 176);
    at = await through(page, "ArrowLeft");
    await steerTo(page, 160, 228);
    at = await through(page, "ArrowDown");
    if (at.room !== "parlor") throw new Error(`parlor not reached: ${JSON.stringify(at)}`);
    await steerTo(page, 192, 125);
    await steerTo(page, 224, 125, 3);
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(90);
    await page.keyboard.up("ArrowUp");
    if (!(await near(/load/))) throw new Error(`LOAD.CAB not reached. hud ${await hud(page)}`);
    await page.keyboard.press("KeyE");
    await page.waitForTimeout(500);
    const start = page.locator("[data-testid=load-start]");
    if (await start.count()) await start.click();
    for (let i = 0; i < 6; i++) {
      if (await page.locator("[data-testid=load-leave]").count()) break;
      await page.keyboard.press("Digit1");
      await page.waitForTimeout(250);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
    }
    const leave = page.locator("[data-testid=load-leave]");
    if (!(await leave.count())) throw new Error(`cabinet did not finish. hud ${await hud(page)}`);
    await leave.click();
    return "LOAD.CAB finished and left";
  });

  if (w >= 720) {
    await scene(page, "hide", `17-hide-${tag}`, w, async () => {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
      const menu = page.getByRole("button", { name: "Main menu" });
      if (await menu.count()) await menu.click({ timeout: 3000 });
      await page.waitForTimeout(400);
      if (await page.locator("[data-testid=new-shift]").count()) await page.locator("[data-testid=new-shift]").click();
      if (await page.locator("[data-testid=wipe-confirm-yes]").count()) await page.locator("[data-testid=wipe-confirm-yes]").click();
      if (await page.locator("[data-testid=setup-screen]").count()) {
        await page.click("[data-testid=season-spring]");
        await page.click("[data-testid=stance-steady]");
        await page.click("[data-testid=setup-continue]");
      }
      await page.waitForTimeout(300);
      await reachPlay();
      await arm();
      await walkToBoard(page);
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(500);
      const paper = page.locator("[data-testid=paper-incident]");
      if (!(await paper.count())) throw new Error(`no incident on the second run. hud ${await hud(page)}`);
      await page.waitForTimeout(400);
      await page.locator("[data-testid=call-hide]").click();
      await page.waitForTimeout(600);
      const lines = await page.evaluate(() => window.__controlsTest.getLines());
      if (!lines.some((l) => /went quiet/.test(l))) throw new Error(`no hide scene: ${lines.join(" / ")}`);
      await finishTalk();
      return `Hid. Jordan noticed. hud ${await hud(page)}`;
    });
  }

  await page.close();
}

writeFileSync(join(OUT, "ledger.json"), JSON.stringify(ledger, null, 2));
const failed = ledger.filter((r) => !r.ok);
console.log(`scenes ${ledger.length} failed ${failed.length}`);
await b.close();
process.exit(failed.length ? 1 : 0);
