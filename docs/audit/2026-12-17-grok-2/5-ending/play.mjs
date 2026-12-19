// Part 5. Ending screens are a labelled beginEnding, then real keys across the lot.
// The night is the walk-in, then the shift until dawn. Idles stand still.
// Nothing here edits the game. Shots and samples stay in /tmp until the browser is closed.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync, copyFileSync, rmSync } from "node:fs";

const PHASE = process.argv[2] || "ending";
const URL = "http://127.0.0.1:8080/";
const OUT = "/tmp/cc-ending";
mkdirSync(OUT, { recursive: true });
const VIEWS = [[1280, 720], [390, 844], [375, 667]];

function launch(dir, w, h) {
  rmSync(dir, { recursive: true, force: true });
  const phone = w < 500;
  return chromium.launchPersistentContext(dir, {
    viewport: { width: w, height: h },
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: phone ? 2 : 1,
    args: ["--enable-precise-memory-info"],
  });
}

async function boot(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 180)));
  await page.goto(URL, { waitUntil: "domcontentloaded" });
  for (let i = 0; i < 50; i++) {
    const ok = await page.evaluate(() => !!window.__controlsTest?.bootPlay);
    if (ok) break;
    if (i === 25) await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => {
    if (!window.__controlsTest?.bootPlay) throw new Error("controls not ready");
    window.__controlsTest.bootPlay();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.__slow = 0;
    window.__frames = 0;
    let last = performance.now();
    const loop = (t) => {
      if (t - last > 50) window.__slow++;
      window.__frames++;
      last = t;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  return errors;
}

async function call(page, name, args = []) {
  return page.evaluate(([n, a]) => {
    const fn = window.__controlsTest?.[n];
    if (!fn) return null;
    return fn(...a);
  }, [name, args]);
}

async function audit(page) {
  return page.evaluate(() => {
    const vw = innerWidth;
    const vh = innerHeight;
    const root = document.documentElement;
    const smallText = [];
    const smallBtns = [];
    const off = [];
    const covered = [];
    const seen = new Set();
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const fs = parseFloat(cs.fontSize);
      const label = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
      if (own && fs < 12 && r.width > 6 && r.bottom > 0 && r.top < vh) {
        const key = `${label}|${fs}`;
        if (!seen.has(key)) {
          seen.add(key);
          smallText.push({ t: label, fs: Math.round(fs * 10) / 10, top: Math.round(r.top) });
        }
      }
      const btn = el.tagName === "BUTTON" || el.getAttribute("role") === "button";
      if (btn) {
        const id = el.dataset.testid || "";
        if (r.height < 44 || r.width < 44) {
          smallBtns.push({ t: label.slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), id, top: Math.round(r.top) });
        }
        if (r.bottom < 0 || r.top > vh + 1 || r.left > vw + 1 || r.right < 0) {
          off.push({ t: label.slice(0, 40), top: Math.round(r.top), h: Math.round(r.height), id });
        }
        const cx = Math.min(vw - 2, Math.max(2, r.left + r.width / 2));
        const cy = Math.min(vh - 2, Math.max(2, r.top + r.height / 2));
        const hit = document.elementFromPoint(cx, cy);
        if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
          covered.push({ t: label.slice(0, 40), id, by: (hit.dataset && hit.dataset.testid) || hit.tagName, top: Math.round(r.top) });
        }
      }
    }
    const paper = document.querySelector("[data-testid=paper-ending]");
    const scroller = document.querySelector("div.overflow-y-auto");
    return {
      overflowX: root.scrollWidth - root.clientWidth,
      overflowY: root.scrollHeight - root.clientHeight,
      smallText: smallText.slice(0, 40),
      smallBtns: smallBtns.slice(0, 40),
      off,
      covered: covered.slice(0, 16),
      paper: paper ? paper.innerText.slice(0, 700) : "",
      scroll: scroller ? { sh: scroller.scrollHeight, ch: scroller.clientHeight, st: scroller.scrollTop } : null,
      plate: !!document.querySelector("[data-testid=verdict-plate]"),
    };
  });
}

async function heap(page) {
  const cdp = await page.context().newCDPSession(page);
  const h = await cdp.send("Runtime.getHeapUsage");
  await cdp.detach();
  const dom = await page.evaluate(() => ({
    nodes: document.getElementsByTagName("*").length,
    slow: window.__slow || 0,
    frames: window.__frames || 0,
    save: localStorage.getItem("cc.save.v2"),
  }));
  return { heap: h.usedSize, total: h.totalSize, ...dom };
}

async function shot(page, name) {
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file });
  return file;
}

async function hold(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

async function endings() {
  const notes = [];
  for (const [w, h] of VIEWS) {
    const tag = `${w}x${h}`;
    const ctx = await launch(`${OUT}/prof-${tag}`, w, h);
    const page = ctx.pages()[0] || await ctx.newPage();
    const errors = await boot(page);
    await call(page, "beginEnding");
    await page.waitForTimeout(800);
    await shot(page, `${tag}-dusk`);
    const dusk = await audit(page);
    // Real keys. The close shows after two seconds of walking.
    for (let i = 0; i < 8; i++) {
      await hold(page, "ArrowUp", 700);
      await hold(page, "ArrowLeft", 250);
      const prompt = await page.locator("[data-testid=close-shift]").count();
      if (prompt) break;
    }
    await shot(page, `${tag}-walked`);
    const walked = await audit(page);
    const close = page.locator("[data-testid=close-shift]");
    if (await close.count()) await close.click();
    await page.waitForTimeout(500);
    await shot(page, `${tag}-card`);
    const card = await audit(page);
    const paper = page.locator("[data-testid=paper-ending]");
    if (await paper.count()) {
      await paper.evaluate((el) => el.scrollIntoView({ block: "end" }));
      const scroller = page.locator("div.overflow-y-auto").last();
      if (await scroller.count()) await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await page.waitForTimeout(200);
    }
    await shot(page, `${tag}-card-bottom`);
    const bottom = await audit(page);
    const mode = await call(page, "getMode");
    notes.push({ tag, mode, errors, dusk, walked, card, bottom });
    console.log("ending", tag, mode, "errors", errors.length,
      "cardText", (bottom.smallText || []).length, "cardBtns", (bottom.smallBtns || []).length,
      "walkBtns", (walked.smallBtns || []).length, "off", (bottom.off || []).length,
      "plate", bottom.plate, "scroll", JSON.stringify(bottom.scroll));
    console.log("PAPER", (bottom.paper || "").slice(0, 240).replace(/\n/g, " | "));
    await ctx.close();
  }
  writeFileSync(`${OUT}/ending.json`, JSON.stringify(notes, null, 2));
}

async function steer(page, tx, ty, room, budget = 40) {
  for (let k = 0; k < budget; k++) {
    const here = await call(page, "getRoom");
    if (here !== room) return true;
    const x = await call(page, "getX");
    const y = await call(page, "getY");
    const dx = tx - x;
    const dy = ty - y;
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return false;
    if (Math.abs(dy) > 8) await hold(page, dy < 0 ? "ArrowUp" : "ArrowDown", Math.min(450, Math.abs(dy) * 8));
    if (Math.abs(dx) > 6) await hold(page, dx < 0 ? "ArrowLeft" : "ArrowRight", Math.min(500, Math.abs(dx) * 8));
  }
  return (await call(page, "getRoom")) !== room;
}

async function openRotation(page) {
  // reported first: the card mounts once, and its first phase is the opener only if that flag is already set.
  await call(page, "setFlag", ["rot:reported", true]);
  await call(page, "setFlag", ["rot:nights", true]);
  await page.waitForTimeout(700);
}

async function night() {
  const ctx = await launch(`${OUT}/prof-night`, 1280, 720);
  const page = ctx.pages()[0] || await ctx.newPage();
  const errors = await boot(page);
  await openRotation(page);
  const rows = [];
  const mark = async (label) => {
    const s = await heap(page);
    rows.push({ t: Date.now(), label, ...s, errors: errors.length });
    writeFileSync(`${OUT}/night.csv`, ["t,label,heap,nodes,slow,frames,errors", ...rows.map((r) => `${r.t},${r.label},${r.heap},${r.nodes},${r.slow},${r.frames},${r.errors}`)].join("\n"));
    console.log("night", label, "heap", s.heap, "nodes", s.nodes, "slow", s.slow);
  };
  const opener = await page.locator("[data-testid=night-opener]").count();
  const daysOff = await page.locator("[data-testid=days-off]").count();
  console.log("opener", opener, "daysOff", daysOff);
  await shot(page, "night-opener");
  if (await page.locator("[data-testid=walk-in]").count()) {
    await page.locator("[data-testid=walk-in]").click();
    console.log("walk-in clicked");
  } else console.log("no walk-in");
  await page.waitForTimeout(800);
  await mark("walk-cafe");
  // Café east door, then the plant door on the lot, then north through the hall into Control.
  await steer(page, 300, 128, "cafe", 40);
  await steer(page, 330, 128, "cafe", 8);
  await page.waitForTimeout(500);
  let room = await call(page, "getRoom");
  console.log("after cafe", room, await call(page, "getX"), await call(page, "getY"));
  if (room === "gate") {
    await steer(page, 830, 176, "gate", 80);
    await steer(page, 860, 176, "gate", 8);
    await page.waitForTimeout(500);
    room = await call(page, "getRoom");
  }
  console.log("after lot", room);
  if (room === "corridor") {
    await steer(page, 192, 90, "corridor", 30);
    await steer(page, 192, -10, "corridor", 16);
    await page.waitForTimeout(1200);
    room = await call(page, "getRoom");
  }
  console.log("after hall", room, "shift", await page.locator("[data-testid=nightwatch-shift]").count());
  if (!(await page.locator("[data-testid=nightwatch-shift]").count())) {
    // The walk did not reach the desk. The opener's own desk button is the other honest way in.
    await call(page, "bootPlay");
    await openRotation(page);
    const desk = await page.locator("[data-testid=start-night]").count();
    console.log("start-night count", desk, "opener", await page.locator("[data-testid=night-opener]").count());
    if (desk) {
      await page.locator("[data-testid=start-night]").click();
      console.log("night via start-night");
    }
  }
  await page.waitForTimeout(800);
  await shot(page, "night-shift");
  console.log("on shift", await page.locator("[data-testid=nightwatch-shift]").count(), "cams", await page.locator("[data-testid^=nw-cam-]").count());
  page.setDefaultTimeout(2500);
  await mark("shift-0");
  const t0 = Date.now();
  let n = 0;
  const reported = new Set();
  const guess = (text) => {
    const t = text.toLowerCase();
    if (/gamma|radiation/.test(t)) return "radiation";
    if (/voltage|grid/.test(t)) return "electrical";
    if (/door|barrier/.test(t)) return "access";
    // "feedwater" contains water, but a flow or a pump is the machine.
    if (/flow|pump|blower|speed/.test(t)) return "equipment";
    if (/sump|moist|drywell|level|pool|pressure|vacuum/.test(t)) return "leak";
    return "equipment";
  };
  while (Date.now() - t0 < 9 * 60 * 1000) {
    if (await page.locator("[data-testid=nw-summary]").count()) break;
    if (await page.locator("[data-testid=dawn-lot]").count()) break;
    const alarm = page.locator("[data-testid^=nw-cam-][data-alarm='1']");
    const alarms = await alarm.count();
    if (alarms) {
      for (let i = 0; i < alarms; i++) {
        const cam = alarm.nth(i);
        const id = await cam.getAttribute("data-testid");
        if (!id || reported.has(id)) continue;
        await cam.click().catch(() => {});
        const tiles = await page.locator("[data-testid^=nw-tile-][data-alarm='1']").allInnerTexts().catch(() => []);
        const cat = guess(tiles.join(" "));
        const alt = cat === "equipment" ? "leak" : "equipment";
        const file = async (which) => {
          if (await page.locator("[data-testid=nw-report]").count()) await page.locator("[data-testid=nw-report]").click().catch(() => {});
          if (await page.locator(`[data-testid=nw-cat-${which}]`).count()) await page.locator(`[data-testid=nw-cat-${which}]`).click().catch(() => {});
          await page.waitForTimeout(200);
        };
        const before = await page.locator("[data-testid=nw-false]").innerText().catch(() => "");
        await file(cat);
        let still = await page.locator(`[data-testid=${id}][data-alarm='1']`).count();
        if (still) await file(alt);
        still = await page.locator(`[data-testid=${id}][data-alarm='1']`).count();
        const after = await page.locator("[data-testid=nw-false]").innerText().catch(() => "");
        if (!still) reported.add(id);
        console.log("reported", id, cat, still ? "still" : "clear", before === after ? "ok" : "false", tiles.join(" | ").replace(/\s+/g, " ").slice(0, 80));
      }
    } else {
      const cams = page.locator("[data-testid^=nw-cam-]");
      const c = await cams.count();
      if (c) await cams.nth(n % c).click().catch(() => {});
      n++;
    }
    const bar = page.locator("[data-testid=nw-coffee] span span");
    if (await bar.count()) {
      const w = await bar.first().evaluate((el) => parseFloat(el.style.width) || 0);
      if (w > 0 && w < 16) await page.locator("[data-testid=nw-brew]").click().catch(() => {});
    }
    await page.waitForTimeout(1200);
    if (Math.floor((Date.now() - t0) / 60000) > rows.filter((r) => String(r.label).startsWith("shift-")).length - 1) {
      const clock = await page.locator("[data-testid=nw-clock]").innerText().catch(() => "");
      await mark(`shift-${Math.floor((Date.now() - t0) / 60000)}`);
      console.log("clock", clock.replace(/\s+/g, " "));
    }
  }
  const grade = await page.locator("[data-testid=nw-grade]").innerText().catch(() => "");
  const head = await page.locator("[data-testid=nw-summary] p").first().innerText().catch(() => "");
  console.log("night over", grade, head.replace(/\s+/g, " ").slice(0, 120));
  await shot(page, "night-end");
  const save = await page.evaluate(() => localStorage.getItem("cc.save.v2"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  const save2 = await page.evaluate(() => localStorage.getItem("cc.save.v2"));
  writeFileSync(`${OUT}/night-save.json`, JSON.stringify({
    before: !!save,
    after: !!save2,
    same: save === save2,
    errors,
  }, null, 2));
  console.log("night save", !!save, !!save2, save === save2, "errors", errors.length);
  await ctx.close();
}

async function idle(kind) {
  const ctx = await launch(`${OUT}/prof-idle-${kind}`, 1280, 720);
  const page = ctx.pages()[0] || await ctx.newPage();
  const errors = await boot(page);
  if (kind === "cabinet") {
    await call(page, "warp", ["parlor", 48, 140]);
    await page.waitForTimeout(400);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(300);
      const mode = await call(page, "getMode");
      if (mode && mode !== "play") break;
    }
  }
  if (kind === "desk") {
    await call(page, "warp", ["cafe", 120, 168]);
    await page.waitForTimeout(400);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(300);
      const mode = await call(page, "getMode");
      if (mode && mode !== "play") break;
    }
  }
  const mode = await call(page, "getMode");
  console.log("idle", kind, "mode", mode);
  await shot(page, `idle-${kind}-start`);
  const rows = [];
  const save0 = await page.evaluate(() => localStorage.getItem("cc.save.v2"));
  for (let i = 0; i <= 20; i++) {
    const s = await heap(page);
    rows.push({ i, ...s, errors: errors.length });
    writeFileSync(`${OUT}/idle-${kind}.csv`, ["i,heap,nodes,slow,frames,errors", ...rows.map((r) => `${r.i},${r.heap},${r.nodes},${r.slow},${r.frames},${r.errors}`)].join("\n"));
    console.log("idle", kind, i, "heap", s.heap, "nodes", s.nodes, "slow", s.slow);
    if (i < 20) await page.waitForTimeout(60000);
  }
  const save1 = await page.evaluate(() => localStorage.getItem("cc.save.v2"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  const save2 = await page.evaluate(() => localStorage.getItem("cc.save.v2"));
  writeFileSync(`${OUT}/idle-${kind}-save.json`, JSON.stringify({
    mode,
    had: !!save0,
    grew: !!save1 && save1 !== save0,
    kept: !!save2,
    errors,
  }, null, 2));
  await shot(page, `idle-${kind}-end`);
  console.log("idle", kind, "done", "errors", errors.length);
  await ctx.close();
}

if (PHASE === "ending") await endings();
else if (PHASE === "night") await night();
else if (PHASE === "idle") await idle(process.argv[3] || "play");
else if (PHASE === "all") {
  await endings();
  await night();
  await idle("play");
  await idle("cabinet");
  await idle("desk");
}
console.log("PHASE_DONE", PHASE);
