/**
 * One week, ten times, at 1280×720 (docs/grok/2026-12-17-next-brief.md, Part 4).
 * Room introductions: when getRoomIntro() is set, Escape, then read the talk.
 * A question waits 600 ms and takes Digit1.
 * The day-1 valve card is the call-report / call-peer / call-hide buttons.
 * Writes to docs/audit/2026-12-17-grok/4-soak/.
 * VALUE_LEGACY=1 keeps the 22 November desk-and-phone run, nights included.
 *   node scripts/value-week.mjs http://127.0.0.1:8080/
 *   VALUE_LEGACY=1 VALUE_STEP=08b node scripts/value-week.mjs http://127.0.0.1:8098/
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, devices } from "../node_modules/playwright/index.mjs";

const base = process.argv[2] ?? "http://127.0.0.1:8096/";
const step = process.env.VALUE_STEP ?? "08";
const legacy = process.env.VALUE_LEGACY === "1";
const outDir = new URL(
  legacy ? `../docs/audit/2026-11-22-value/step-${step}/` : `../docs/audit/2026-12-17-grok/4-soak/`,
  import.meta.url,
);
mkdirSync(outDir, { recursive: true });
const out = outDir.pathname;

const pick = (ids) => {
  if (ids.includes("grid") || ids.includes("cold")) return "electrical";
  if (ids.some((i) => /^g/.test(i))) return "radiation";
  if (ids.some((i) => ["sump", "press", "pzrl", "pool", "dwp", "pool2", "moist", "cover"].includes(i))) return "leak";
  return "equipment";
};
const mins = (text) => {
  const m = String(text).match(/(\d+):(\d+)/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
};

const browser = await chromium.launch({
  args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
});

function rendererRssMb() {
  const ppid = new Map();
  const rss = new Map();
  const cmd = new Map();
  for (const name of readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    let status = "";
    try {
      status = readFileSync(`/proc/${name}/status`, "utf8");
    } catch {
      continue;
    }
    const parent = status.match(/^PPid:\s+(\d+)/m);
    const used = status.match(/^VmRSS:\s+(\d+)/m);
    if (parent) ppid.set(name, parent[1]);
    if (used) rss.set(name, Number(used[1]));
    try {
      cmd.set(name, readFileSync(`/proc/${name}/cmdline`).toString());
    } catch {
      cmd.set(name, "");
    }
  }
  // Playwright 1.62 has no browser.process(). The shell is a child of this node.
  const me = String(process.pid);
  let root = "";
  for (const [pid, parent] of ppid) {
    if (parent !== me) continue;
    const line = cmd.get(pid) || "";
    if (line.includes("--type=")) continue;
    if (line.includes("chrome") || line.includes("headless") || line.includes("chromium")) {
      root = pid;
      break;
    }
  }
  const want = new Set(root ? [root] : []);
  if (root) {
    let grew = true;
    while (grew) {
      grew = false;
      for (const [pid, parent] of ppid) {
        if (want.has(parent) && !want.has(pid)) {
          want.add(pid);
          grew = true;
        }
      }
    }
  }
  let sum = 0;
  let n = 0;
  for (const [pid, line] of cmd) {
    if (!line.includes("--type=renderer")) continue;
    if (!root || !want.has(pid)) continue;
    sum += rss.get(pid) || 0;
    n += 1;
  }
  return { mb: sum / 1024, n };
}

function shot(page, name) {
  return page.screenshot({ path: `${out}${name}.png` }).catch(() => {});
}

async function sweepNight(page) {
  await page.waitForFunction(() => typeof window.__controlsTest.setNightSpeed === "function");
  // R10 policy. Labelled fast clock, this shift only. 8×, not 16×.
  await page.evaluate(() => window.__controlsTest.setNightSpeed(8));
  const z = (ms) => page.waitForTimeout(ms);
  const cams = await page.locator("[data-testid^='nw-cam-']").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(7)));
  const thumb = () =>
    page.evaluate(() => {
      const c = document.querySelector("[data-testid='nw-canvas']");
      if (!c) return null;
      const t = document.createElement("canvas");
      t.width = 32;
      t.height = 18;
      const g = t.getContext("2d");
      g.drawImage(c, 0, 0, 32, 18);
      return Array.from(g.getImageData(0, 0, 32, 18).data.filter((_, i) => i % 4 !== 3));
    });
  const diff = (a, b) => {
    if (!a || !b) return 0;
    let n = 0;
    for (let i = 0; i < a.length; i += 3) {
      const d = (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3;
      if (d > 22) n++;
    }
    return n;
  };
  const report = async (id, cat) => {
    try {
      await page.locator(`[data-testid='nw-cam-${id}']`).click({ timeout: 4000 });
      await z(120);
      const btn = page.locator("[data-testid='nw-report']");
      if (!(await btn.isEnabled().catch(() => false))) {
        await page.keyboard.press(" ");
        await z(100);
      }
      if (!(await btn.isEnabled().catch(() => false))) return "fail";
      await btn.click({ timeout: 4000 });
      await z(80);
      const catBtn = page.locator(`[data-testid='nw-cat-${cat}']`);
      if (!(await catBtn.isEnabled().catch(() => false))) return "fail";
      await catBtn.click({ timeout: 4000 });
      await z(80);
      const toast = await page.locator("[data-testid='nw-toast']").innerText().catch(() => "");
      if (/false report/i.test(toast)) return "false";
      if (/logged/i.test(toast)) return "logged";
      return "false";
    } catch {
      return "fail";
    }
  };
  const baseLine = {};
  const logged = {};
  let ci = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    try {
      if (await page.locator("[data-testid='plant-phone']").count()) return { grade: "crash", stat: "plant phone", head: "", reason: "plant phone", wide: 0, ms: Date.now() - t0 };
      if (await page.locator("[data-testid='nw-summary']").count()) break;
      const coffee = await page.locator("[data-testid='nw-coffee']").innerText();
      const bar = await page.locator("[data-testid='nw-coffee'] span span").first().evaluate((e) => parseFloat(e.style.width)).catch(() => 80);
      if (bar < 16 && !coffee.includes("brewing") && !coffee.includes("0 pot")) {
        await page.keyboard.press("b");
        await z(80);
        continue;
      }
      if ((await page.locator("[data-testid='nw-coffee']").innerText()).includes("brewing")) {
        await z(150);
        continue;
      }
      const minute = mins(await page.locator("[data-testid='nw-clock']").innerText());
      const flashing = await page.locator("[data-testid^='nw-cam-'][data-alarm='1']").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(7)));
      if (flashing.length) {
        const id = flashing[0];
        if (logged[id] == null || minute - logged[id] > 40) {
          const red = await page.locator("[data-testid^='nw-tile-'][data-alarm='1']").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(8)));
          if ((await report(id, pick(red))) === "logged") {
            logged[id] = minute;
            baseLine[id] = null;
          }
        }
      }
      const id = cams[ci++ % cams.length];
      const camBtn = page.locator(`[data-testid='nw-cam-${id}']`);
      if (!(await camBtn.isEnabled().catch(() => false))) {
        await z(40);
        continue;
      }
      if (logged[id] != null && minute - logged[id] <= 40) {
        await camBtn.click({ timeout: 4000 }).catch(() => {});
        await z(480);
        baseLine[id] = await thumb();
        continue;
      }
      await camBtn.click({ timeout: 4000 });
      await z(480);
      const now = await thumb();
      if (baseLine[id] && diff(baseLine[id], now) >= 8) {
        const red = await page.locator("[data-testid^='nw-tile-'][data-alarm='1']").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").slice(8)));
        const cat = red.length ? pick(red) : id === "aux" ? "access" : id === "pool" ? "foreign" : "equipment";
        if ((await report(id, cat)) === "logged") logged[id] = minute;
      }
      baseLine[id] = await thumb();
    } catch {
      if (await page.locator("[data-testid='nw-summary']").count().catch(() => 0)) break;
      await z(80);
    }
  }
  const grade = await page.locator("[data-testid='nw-grade']").evaluate((e) => e.textContent || "").catch(() => "none");
  const paras = await page.locator("[data-testid='nw-summary'] p").evaluateAll((els) => els.map((e) => e.textContent || "")).catch(() => []);
  const head = (paras[0] || "").trim();
  const stat = (paras.find((t) => t.includes("false")) || paras[1] || "").trim();
  const wide = await page.evaluate(() => {
    const el = document.querySelector("[data-testid='nightwatch-shift']");
    if (!el) return 0;
    return el.scrollWidth - el.clientWidth;
  });
  let reason = "";
  if (/F/.test(grade) || grade === "none" || grade === "crash") {
    let why = "score";
    if (/emergency/i.test(head)) why = "trip";
    else if (/Elena takes/i.test(head)) why = "relieved";
    else if (/missed [1-9]/.test(stat)) why = "misses";
    else if (grade === "none") why = "no turnover";
    reason = `${why}. ${head} ${stat}`.replace(/\s+/g, " ").trim();
  }
  return { grade, stat, head, reason, wide, ms: Date.now() - t0 };
}

async function fitOf(page, testid) {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid='${id}']`);
    if (!el) return "missing";
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (r.width < 2 || r.height < 2) return "empty";
    const fully = r.left >= -1 && r.top >= -1 && r.right <= vw + 1 && r.bottom <= vh + 1;
    if (fully) return "ok";
    let node = el.parentElement;
    while (node) {
      const s = getComputedStyle(node);
      const scrolls = (s.overflowY === "auto" || s.overflowY === "scroll") && node.scrollHeight > node.clientHeight + 4;
      if (scrolls && r.left >= -1 && r.right <= vw + 1) return "scroll";
      node = node.parentElement;
    }
    return "cut";
  }, testid);
}

async function pageWide(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function stateLine(page) {
  return page.evaluate(() => {
    const t = window.__controlsTest;
    if (!t) return "no hook";
    return `mode ${t.getMode()} day ${t.getDay()} room ${t.getRoom()} ${Math.floor(t.getMinutes())}`;
  }).catch((e) => e.message.split("\n")[0]);
}

async function throughMenus(page, lines) {
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30000 });
  const boot = page.locator("[data-testid='boot-log']");
  if (await boot.count()) await boot.click({ timeout: 2000 }).catch(() => {});
  const begin = page.getByTestId("new-shift");
  await begin.waitFor({ timeout: 15000 });
  await begin.click();
  await page.waitForTimeout(250);
  const wipe = page.getByTestId("wipe-confirm-yes");
  if (await wipe.count()) await wipe.click();
  await page.getByTestId("setup-continue").click();
  await page.waitForTimeout(300);
  const start = page.getByTestId("start-button");
  if (await start.count()) await start.click();
  await page.getByTestId("start-shift").click();
  await page.getByTestId("role-transferred").waitFor({ timeout: 15000 });
  await page.getByTestId("role-transferred").click();
  await page.waitForTimeout(250);
  for (let i = 0; i < 100; i++) {
    if (await page.locator("[data-testid='plant-phone']").count()) {
      lines.push("plant phone during setup");
      return false;
    }
    const mode = await page.evaluate(() => window.__controlsTest?.getMode?.() ?? "").catch(() => "");
    if (mode === "play" || (await page.getByTestId("instrument").count())) {
      lines.push("walked in");
      return true;
    }
    if (mode === "intro" || mode === "brief") {
      // One press finishes the line or steps it. The lock is about a second.
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1300);
      continue;
    }
    const sign = page.locator("button").filter({ hasText: "Sign the unit" });
    if (await sign.count()) {
      await sign.first().click({ force: true, timeout: 8000 });
      lines.push("signed");
      await page.waitForTimeout(300);
      continue;
    }
    const body = await page.locator("body").innerText();
    if (/Plant type|pick the courier/i.test(body)) {
      const pickBtn = page.getByRole("button", { name: /PWR/ });
      if (await pickBtn.count()) await pickBtn.first().click();
      else lines.push("PWR button missing");
    }
    const cont = page.getByTestId("builder-continue");
    if (await cont.count()) {
      await cont.first().click({ force: true, timeout: 8000 });
      await page.waitForTimeout(180);
      continue;
    }
    await page.waitForTimeout(250);
  }
  lines.push(`did not reach the floor (last mode ${await page.evaluate(() => window.__controlsTest?.getMode?.() ?? "?").catch(() => "?")})`);
  return false;
}

async function runSize(name, contextOptions) {
  const lines = [];
  const bugs = [];
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  const missing = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 300));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) missing.push(`${r.status()} ${r.url()}`);
  });
  const heapSamples = [];
  let cdp = null;
  const heapOf = async (label) => {
    if (!process.env.HEAP) return;
    if (!cdp) {
      cdp = await context.newCDPSession(page);
      await cdp.send("HeapProfiler.enable");
      await cdp.send("Performance.enable");
    }
    await cdp.send("HeapProfiler.collectGarbage");
    const metrics = await cdp.send("Performance.getMetrics");
    const bytes = metrics.metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? 0;
    const mb = bytes / (1024 * 1024);
    const rss = rendererRssMb();
    heapSamples.push({ label, mb, rss: rss.mb, renderers: rss.n });
    const line = `heap ${label} ${mb.toFixed(1)} MB, renderer ${rss.mb.toFixed(1)} MB (${rss.n})`;
    lines.push(line);
    console.log(name, line);
  };
  const note = async (label) => {
    const wide = await pageWide(page);
    const line = `${label} | ${await stateLine(page)} | page-wide ${wide}`;
    lines.push(line);
    console.log(name, line);
    if (wide > 8) bugs.push(`${label} page wider than the window by ${wide}px`);
    if (await page.locator("[data-testid='plant-phone']").count()) bugs.push(`${label} plant phone`);
    await heapOf(label);
  };

  const inPlay = await throughMenus(page, lines);
  await shot(page, `${name}-arrive`);
  await note("arrive");
  if (!inPlay) bugs.push("did not walk in");

  if (inPlay) {
    for (let day = 1; day <= 5; day++) {
      const walk = page.getByTestId("brief-walk");
      if (await walk.count()) {
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(400);
      }
      await page.keyboard.down("ArrowRight");
      await page.waitForTimeout(900);
      await page.keyboard.up("ArrowRight");
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(200);
      if (day === 1 || day === 5) await shot(page, `${name}-day${day}`);
      await note(`day ${day} morning`);
      await page.evaluate(() => window.__controlsTest.forceEod());
      await page.waitForTimeout(350);
      if (day === 1 || day === 5) await shot(page, `${name}-eod${day}`);
      await note(`day ${day} eod`);
      if (name === "phone" && day === 1) {
        await page.setViewportSize({ width: 390, height: 664 });
        await page.waitForTimeout(200);
        const shortFit = await fitOf(page, "eod-next");
        lines.push(`short eod button ${shortFit}`);
        console.log(name, "short eod", shortFit);
        await shot(page, `${name}-eod-short`);
        if (shortFit === "cut" || shortFit === "missing" || shortFit === "empty") bugs.push(`short phone end-of-day button is ${shortFit}`);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(150);
      }
      const label = day < 5 ? "Clock out · next morning" : "Walk the lot at dusk";
      const next = page.getByRole("button", { name: label });
      if (!(await next.count())) bugs.push(`day ${day} missing "${label}"`);
      else await next.click();
      await page.waitForTimeout(400);
    }
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(2200);
    await page.keyboard.up("ArrowUp");
    await shot(page, `${name}-dusk`);
    await note("dusk");
    const close = page.getByTestId("close-shift");
    if (await close.count()) await close.click();
    else bugs.push("dusk close button missing");
    await page.waitForTimeout(400);
    await shot(page, `${name}-ending`);
    const rotate = page.getByTestId("rotate-nights");
    if (!(await rotate.count())) bugs.push("rotate to nights missing");
    else await rotate.click();
    await page.waitForTimeout(400);
    const report = page.getByTestId("report-nights");
    if (!(await report.count())) bugs.push("report nights missing");
    else await report.click();
    await page.waitForTimeout(300);

    let spins = 0;
    while (spins < 8) {
      spins += 1;
      if (await page.getByTestId("dawn-lot").count()) break;
      const opener = page.getByTestId("night-opener");
      if (!(await opener.count())) {
        const card = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 240);
        bugs.push("night card missing");
        lines.push(`night card missing: ${card}`);
        break;
      }
      const head = (await opener.locator("p").first().innerText()).replace(/\s+/g, " ").trim();
      const shown = Number((head.match(/(\d+)/) || [])[1] || 0);
      const again = /again/i.test(head);
      if (!shown) {
        bugs.push("night card had no number");
        lines.push(`night card: ${head}`);
        break;
      }
      const tag = again ? `${name}-night${shown}-again` : `${name}-night${shown}`;
      await shot(page, tag);
      await page.evaluate(() => window.__controlsTest.setNightSeed(1));
      const start = page.getByTestId("start-night");
      if (!(await start.count())) {
        bugs.push(`night ${shown} start missing`);
        lines.push(`night ${shown} stuck: ${head}`);
        break;
      }
      await start.click();
      await page.waitForTimeout(250);
      if (name === "phone" && shown === 1 && !again) {
        for (const id of ["nw-false", "nw-brew", "nw-tablet", "nw-leave"]) {
          const fit = await fitOf(page, id);
          lines.push(`${id} ${fit}`);
          console.log(name, id, fit);
          if (fit !== "ok") bugs.push(`night bar ${id} is ${fit}`);
        }
        await shot(page, `${name}-night-bar`);
      }
      const result = await sweepNight(page);
      const label = again ? `night ${shown} again` : `night ${shown}`;
      lines.push(`${label} seed 1 ${JSON.stringify(result)}`);
      console.log(name, label, JSON.stringify(result));
      if (result.grade === "crash" || result.grade === "none") bugs.push(`${label} did not finish (${result.grade})`);
      if (result.reason) lines.push(`${label} F reason: ${result.reason}`);
      if ((result.wide ?? 0) > 8) bugs.push(`${label} board wider than its frame by ${result.wide}px`);
      await shot(page, `${tag}-turnover`);
      const leave = page.getByTestId("nw-summary-leave");
      if (await leave.count()) await leave.click();
      else bugs.push(`${label} no turnover leave`);
      await page.waitForTimeout(350);
      await heapOf(label);
    }
    await shot(page, `${name}-after-nights`);
    await note("after nights");
    const dawn = await page.locator("[data-testid='dawn-lot']").count();
    lines.push(dawn ? "dawn lot is up" : "dawn lot is not up");
    if (dawn) await heapOf("dawn");
    if (!dawn) {
      const text = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 280);
      lines.push(`after nights text: ${text}`);
    }
  }

  const phoneUp = await page.locator("[data-testid='plant-phone']").count();
  if (phoneUp) bugs.push("plant phone at the end");
  await context.close();
  return { lines, bugs, errors: [...new Set(errors)], missing: [...new Set(missing)].slice(0, 40), heap: heapSamples };
}

const CALLS = ["report", "peer", "hide"];

async function modeOf(page) {
  return page.evaluate(() => window.__controlsTest?.getMode?.() ?? "").catch(() => "");
}

async function readTalk(page, lines) {
  let asked = false;
  for (let i = 0; i < 16; i++) {
    const mode = await modeOf(page);
    if (mode !== "dialogue") return;
    const choices = await page.locator("[data-testid='talk-choices'] button").count().catch(() => 0);
    if (choices) {
      asked = true;
      if (lines) lines.push("question: wait 600 ms, Digit1");
      await page.waitForTimeout(600);
      await page.keyboard.press("Digit1");
      await page.waitForTimeout(450);
      continue;
    }
    await page.keyboard.press("Enter");
    await page.waitForTimeout(450);
  }
  if (lines && !asked && (await modeOf(page)) === "dialogue") lines.push("talk still open, no question on screen");
}

async function clearIntros(page, lines) {
  for (let n = 0; n < 8; n++) {
    const intro = await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null).catch(() => null);
    if (!intro) return;
    lines.push(`room intro ${intro.id} exchange ${intro.j}: Escape, then the talk`);
    await page.keyboard.press("Escape");
    await page
      .waitForFunction(() => {
        const t = window.__controlsTest;
        return t && !t.getRoomIntro() && t.getMode() === "dialogue";
      }, { timeout: 2500 })
      .catch(() => {});
    const mode = await modeOf(page);
    lines.push(`after Escape, mode ${mode}`);
    await readTalk(page, lines);
  }
}

async function awaitIntro(page, lines) {
  const stop = Date.now() + 3000;
  while (Date.now() < stop) {
    const intro = await page.evaluate(() => window.__controlsTest?.getRoomIntro?.() ?? null).catch(() => null);
    if (intro) {
      await clearIntros(page, lines);
      return;
    }
    await page.waitForTimeout(200);
  }
}

async function dismissCard(page) {
  for (let i = 0; i < 8; i++) {
    const mode = await modeOf(page);
    if (mode !== "brief" && mode !== "intro") return;
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
  }
}

function trueFlags(flags) {
  return Object.keys(flags || {}).filter((k) => flags[k]).sort();
}

async function heapMB(cdp) {
  await cdp.send("HeapProfiler.collectGarbage");
  const metrics = await cdp.send("Performance.getMetrics");
  const bytes = metrics.metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? 0;
  return bytes / (1024 * 1024);
}

async function attachCdp(context, page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("HeapProfiler.enable");
  await cdp.send("Performance.enable");
  return cdp;
}

async function soakOnce(page, context, run) {
  const lines = [];
  const call = CALLS[(run - 1) % 3];
  const reloadMid = run % 3 === 0;
  const samples = [];
  let cdp = await attachCdp(context, page);
  const sample = async (label) => {
    let mb = 0;
    try {
      mb = await heapMB(cdp);
    } catch {
      cdp = await attachCdp(context, page);
      mb = await heapMB(cdp);
    }
    const rss = rendererRssMb();
    const row = { label, mb, rss: rss.mb };
    samples.push(row);
    lines.push(`heap ${label} ${mb.toFixed(1)} MB, renderer ${rss.mb.toFixed(1)} MB`);
    console.log(`run ${run}`, lines[lines.length - 1]);
    return row;
  };
  const framesOf = async (day, started) => {
    const gaps = await page.evaluate(() => window.__framePace?.stop?.() ?? []).catch(() => []);
    const ms = Date.now() - started;
    const over = (gaps || []).filter((g) => g > 50).length;
    const perMin = ms > 0 ? over / (ms / 60000) : 0;
    const row = { day, over, ms, perMin };
    lines.push(`frames day ${day}: ${over} over 50 ms in ${(ms / 1000).toFixed(1)}s (${perMin.toFixed(1)}/min)`);
    return row;
  };

  // A finished week leaves a save. Clear it so the next run is a new week, not a return.
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => localStorage.clear());
  const inPlay = await throughMenus(page, lines);
  await page.waitForTimeout(400);
  await awaitIntro(page, lines);
  if (!inPlay) {
    await shot(page, `run-${run}-fail`);
    return { run, call, reloadMid, finished: false, lines, samples, frames: [], save: null, reason: "did not walk in" };
  }

  const frames = [];
  let save = null;
  for (let day = 1; day <= 5; day++) {
    if (reloadMid && day === 3) {
      const before = await page.evaluate(() => ({
        day: window.__controlsTest.getDay(),
        mode: window.__controlsTest.getMode(),
        flags: window.__controlsTest.getFlags(),
      }));
      lines.push("labelled setup: save(), then reload mid-week and Continue");
      const wrote = await page.evaluate(() => window.__controlsTest.save());
      lines.push(wrote ? "save() wrote" : "save() refused");
      await page.reload({ waitUntil: "domcontentloaded" });
      cdp = await attachCdp(context, page);
      const boot = page.locator("[data-testid='boot-log']");
      if (await boot.count()) await boot.click({ timeout: 2000 }).catch(() => {});
      const cont = page.getByTestId("continue-shift");
      await cont.waitFor({ timeout: 15000 });
      await cont.click();
      await page.waitForTimeout(800);
      const after = await page.evaluate(() => ({
        day: window.__controlsTest.getDay(),
        mode: window.__controlsTest.getMode(),
        flags: window.__controlsTest.getFlags(),
      }));
      await clearIntros(page, lines);
      const lost = trueFlags(before.flags).filter((k) => !after.flags[k]);
      const gained = trueFlags(after.flags).filter((k) => !before.flags[k]);
      save = {
        before: { day: before.day, mode: before.mode, flags: trueFlags(before.flags) },
        after: { day: after.day, mode: after.mode, flags: trueFlags(after.flags) },
        sameDay: before.day === after.day,
        sameFlags: lost.length === 0 && gained.length === 0,
        lost,
        gained,
      };
      lines.push(
        `continue day ${before.day}/${before.mode} → ${after.day}/${after.mode}` +
          (save.sameDay && save.sameFlags ? " same day, same flags" : ` LOST ${lost.join(",") || "—"} GAINED ${gained.join(",") || "—"}`),
      );
      console.log(`run ${run}`, lines[lines.length - 1]);
    }

    await dismissCard(page);
    await clearIntros(page, lines);
    await sample(`day ${day} start`);
    const started = Date.now();
    await page.evaluate(() => window.__framePace?.start()).catch(() => {});

    if (day === 1) {
      await awaitIntro(page, lines);
      lines.push(`labelled setup: openIncident, then call-${call}`);
      await page.evaluate(() => window.__controlsTest.openIncident());
      await page.waitForTimeout(300);
      const btn = page.getByTestId(`call-${call}`);
      if (await btn.count()) await btn.click({ timeout: 4000 });
      else lines.push(`call-${call} was not on screen`);
      await page.waitForTimeout(400);
      await readTalk(page, lines);
    }

    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(800);
    await page.keyboard.up("ArrowRight");
    await clearIntros(page, lines);
    frames.push(await framesOf(day, started));

    lines.push(`labelled setup: forceEod day ${day} (the hook sets the clock to 16:30)`);
    await page.evaluate(() => window.__controlsTest.forceEod());
    await page.waitForTimeout(400);
    await sample(`day ${day} end`);

    const next = page.getByTestId("eod-next");
    if (await next.count()) {
      const before = await modeOf(page);
      await next.click({ timeout: 4000 });
      await page.waitForTimeout(500);
      let after = await modeOf(page);
      if (after === before && before === "eod") {
        await page.getByRole("button", { name: /Walk the lot|Clock out/ }).click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(400);
        after = await modeOf(page);
      }
      lines.push(`eod-next day ${day}: ${before} → ${after}`);
    } else lines.push(`day ${day} eod-next missing`);
    await page.waitForTimeout(200);
    await clearIntros(page, lines);
  }

  let mode = await modeOf(page);
  if (mode !== "play") {
    lines.push(`dusk button left mode ${mode}; labelled setup: beginEnding()`);
    await page.evaluate(() => window.__controlsTest.beginEnding());
    await page.waitForTimeout(400);
    mode = await modeOf(page);
  }
  const walkUntil = Date.now() + 7000;
  await page.keyboard.down("ArrowUp");
  while (Date.now() < walkUntil) {
    if (await page.getByTestId("close-shift").count()) break;
    await page.waitForTimeout(200);
  }
  await page.keyboard.up("ArrowUp");
  const close = page.getByTestId("close-shift");
  if (await close.count()) await close.click({ timeout: 4000 }).catch(() => {});
  else lines.push("close-shift was not up after the dusk walk");
  await page.waitForTimeout(500);
  const ending = await page.locator("[data-testid='paper-ending']").count().catch(() => 0);
  mode = await modeOf(page);
  const finished = ending > 0 || mode === "ending";
  if (!finished) await shot(page, `run-${run}-fail`);
  else await shot(page, `run-${run}-ending`);
  lines.push(finished ? `finished (${mode})` : `not finished (${mode})`);
  console.log(`run ${run}`, lines[lines.length - 1]);
  return { run, call, reloadMid, finished, lines, samples, frames, save, reason: finished ? "" : `mode ${mode}` };
}

async function soakTen() {
  const runs = [];
  const runsWanted = Math.max(1, Number(process.env.SOAK_RUNS || 10));
  let start = 1;
  if (process.env.SOAK_APPEND === "1") {
    try {
      const prev = JSON.parse(readFileSync(`${out}runs.json`, "utf8"));
      if (Array.isArray(prev) && prev.length) {
        runs.push(...prev);
        start = prev.length + 1;
      }
    } catch {
      /* a fresh file */
    }
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).split("\n")[0].slice(0, 300)));
  for (let run = start; run <= runsWanted; run++) {
    const errAt = errors.length;
    console.log(`\n=== run ${run} valve ${CALLS[(run - 1) % 3]} ===`);
    let result;
    try {
      result = await soakOnce(page, context, run);
    } catch (e) {
      const message = String(e).split("\n")[0].slice(0, 300);
      console.log(`run ${run} threw`, message);
      await shot(page, `run-${run}-fail`).catch(() => {});
      result = { run, call: CALLS[(run - 1) % 3], reloadMid: run % 3 === 0, finished: false, lines: [`threw: ${message}`], samples: [], frames: [], save: null, reason: message };
    }
    result.pageErrors = errors.slice(errAt);
    runs.push(result);
    writeFileSync(`${out}runs.json`, JSON.stringify(runs, null, 2) + "\n");
  }
  await context.close();
  return runs;
}

if (legacy) {
const only = process.argv[3] ?? "both";
let desk;
let phone;
if (only === "phone") {
  desk = JSON.parse(readFileSync(`${out}result.json`, "utf8")).desk;
} else {
  desk = await runSize("desk", { viewport: { width: 1280, height: 720 } });
}
if (only === "desk") {
  phone = { lines: [], bugs: ["phone size not run"], errors: [], missing: [] };
} else {
  phone = await runSize("phone", {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: devices["iPhone 13"].userAgent,
  });
}
const report = { desk, phone };
writeFileSync(`${out}result.json`, JSON.stringify(report, null, 2) + "\n");
const bugLines = [];
for (const [name, part] of [["desk 1280×720", desk], ["phone 390×844", phone]]) {
  bugLines.push(`## ${name}`);
  if (!part.bugs.length && !part.errors.length) bugLines.push("No bugs filed from this size.");
  for (const b of part.bugs) bugLines.push(`- ${b}`);
  for (const e of part.errors) bugLines.push(`- console: ${e}`);
  const interesting = part.missing.filter((u) => !u.includes("favicon") && !u.includes("manifest"));
  for (const u of interesting) bugLines.push(`- http: ${u}`);
  bugLines.push("");
}
writeFileSync(`${out}bugs.md`, bugLines.join("\n") + "\n");
if (process.env.HEAP) {
  const parts = [["desk", desk], ["phone", phone]].filter(([, part]) => part.heap && part.heap.length);
  let over = false;
  for (const [name, part] of parts) {
    const first = part.heap.find((s) => String(s.label).startsWith("day 1")) ?? part.heap[0];
    const last = part.heap[part.heap.length - 1];
    const growth = last.mb - first.mb;
    const rssGrowth = (last.rss ?? 0) - (first.rss ?? 0);
    const line = `${name} heap ${first.mb.toFixed(1)} MB at ${first.label} → ${last.mb.toFixed(1)} MB at ${last.label} (${growth >= 0 ? "+" : ""}${growth.toFixed(1)} MB)`;
    const rssLine = `${name} renderer ${first.rss.toFixed(1)} MB at ${first.label} → ${last.rss.toFixed(1)} MB at ${last.label} (${rssGrowth >= 0 ? "+" : ""}${rssGrowth.toFixed(1)} MB, n ${last.renderers ?? 0})`;
    console.log(line);
    console.log(rssLine);
    bugLines.push(line, rssLine);
    const dawnUp = (part.lines || []).some((l) => String(l).includes("dawn lot is up"));
    if (growth > 50 || rssGrowth >= 50 || !dawnUp || !(last.renderers > 0) || !(first.rss > 0)) over = true;
  }
  writeFileSync(`${out}heap.txt`, bugLines.filter((l) => l.startsWith("desk") || l.startsWith("phone") || l.startsWith("##")).join("\n") + "\n");
  if (over) {
    console.log("FAIL heap");
    process.exit(1);
  }
}
console.log("PASS");
console.log(bugLines.join("\n"));
} else {
  const runs = await soakTen();
  writeFileSync(`${out}runs.json`, JSON.stringify(runs, null, 2) + "\n");
  const done = runs.filter((r) => r.finished).length;
  console.log(`SOAK ${done}/10 finished`);
}
await browser.close();
