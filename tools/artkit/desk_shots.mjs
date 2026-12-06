// Parlor OS before/after shots, and a text contrast report for every window.
//
//   node tools/artkit/desk_shots.mjs OUTDIR [URL]        (URL defaults to http://127.0.0.1:8093/)
//
// Setup uses test hooks (labelled): boot, finish the build so the design apps unlock, step into the parlor so
// the cabinets are found, open the desk. Every window is then opened with real clicks: the Start menu on a
// 1280x720 screen, the home screen on a 390x844 phone.
//
// Writes OUTDIR/desk-1280.png, start-1280.png, win-<id>-1280.png, home-390.png, app-<id>-390.png,
// OUTDIR/contrast.json and OUTDIR/contrast.txt. The report lists every piece of text whose colour against the
// first solid background behind it is under WCAG AA: 4.5:1, or 3:1 for text 24px and up (19px and up if bold).
// Text over a picture or a canvas ("over a picture") and SVG text ("in a drawing") are not scored: look at those
// in the shots.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2];
const URL = process.argv[3] ?? "http://127.0.0.1:8093/";
if (!OUT) { console.error("usage: node tools/artkit/desk_shots.mjs OUTDIR [URL]"); process.exit(2); }
mkdirSync(OUT, { recursive: true });

// The apps that open in a window. The cabinets (*.CAB, ROD.BANK, LOTOTO) open their own full-screen games.
// Titles as in src/game/parlorOS.ts (the Start menu labels each button with its title).
const TITLES = {
  settings: "Settings", music: "Music", design: "Reactor Design", control: "Reactor Control", outage: "Refuelling Outage",
  monitor: "Plant Monitor", nightwatch: "Night Watch", academy: "Academy", news: "News", radiation: "Radiation",
  nrc: "NRC Regulations", results: "Results", coremap: "Core Map", cam: "CORE CAM",
};
const WINDOWS = Object.keys(TITLES);

function scan(rootSel) {
  // Any CSS colour (rgb, oklch, color-mix...) to sRGB, by painting one pixel with it.
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const parse = (c) => {
    if (!c || c === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = "rgba(0,0,0,0)"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return d[3] ? { r: d[0] * 255 / d[3], g: d[1] * 255 / d[3], b: d[2] * 255 / d[3], a: d[3] / 255 } : { r: 0, g: 0, b: 0, a: 0 };
  };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const root = document.querySelector(rootSel);
  if (!root) return { missing: true, items: [] };
  const items = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.visibility === "hidden" || cs.display === "none" || r.width === 0 || r.height === 0 || parseFloat(cs.opacity) === 0) continue;
    // SVG text is painted with fill, not color: it belongs to the drawing. Look at it in the shots.
    if (el.closest("svg")) { items.push({ text: text.slice(0, 60), size: parseFloat(cs.fontSize), color: "svg fill", bg: "in a drawing", ratio: null, need: null }); continue; }
    let fg = parse(cs.color);
    let bg = null, picture = false;
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage && s.backgroundImage !== "none") { picture = true; break; }
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    if (!picture) {
      // A canvas or an image behind the text, in a sibling layer, also counts as a picture.
      const behind = document.elementsFromPoint(r.left + Math.min(4, r.width / 2), r.top + r.height / 2);
      if (behind.some((b) => (b.tagName === "CANVAS" || b.tagName === "IMG") && !el.contains(b))) {
        const firstSolid = behind.findIndex((b) => { const c = parse(getComputedStyle(b).backgroundColor); return c && c.a >= 1; });
        const firstPic = behind.findIndex((b) => (b.tagName === "CANVAS" || b.tagName === "IMG") && !el.contains(b));
        if (firstSolid === -1 || firstPic < firstSolid) picture = true;
      }
    }
    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (picture) { items.push({ text: text.slice(0, 60), size, color: hex(fg), bg: "over a picture", ratio: null, need }); continue; }
    bg = layers.reverse().reduce((acc, c) => over(c, acc), { r: 255, g: 255, b: 255, a: 1 });
    const op = parseFloat(cs.opacity);
    if (fg.a < 1 || op < 1) fg = over({ ...fg, a: fg.a * op }, bg);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    items.push({ text: text.slice(0, 60), size, color: hex(fg), bg: hex(bg), ratio: Math.round(ratio * 100) / 100, need });
  }
  return { missing: false, items };
}

const b = await chromium.launch();
const report = {};
const lines = [];
const errors = [];

async function open(w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on("pageerror", (e) => errors.push(`${w}: ${String(e)}`));
  await p.goto(URL);
  await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  await T("bootPlay"); await p.waitForTimeout(300);
  await T("finishBuild"); await p.waitForTimeout(300);
  await T("warp", "parlor", 190, 170); await p.waitForTimeout(300);
  await T("openDesk"); await p.waitForTimeout(800);
  return { p, T };
}

function record(key, res) {
  report[key] = res;
  if (res.missing) { lines.push(`${key}: no window opened`); return; }
  const low = res.items.filter((i) => i.ratio !== null && i.ratio < i.need);
  const pics = res.items.filter((i) => i.bg === "over a picture").length;
  const svg = res.items.filter((i) => i.bg === "in a drawing").length;
  lines.push(`${key}: ${res.items.length} text items, ${low.length} under AA, ${pics} over a picture, ${svg} in an SVG drawing`);
  for (const i of low.sort((a, b) => a.ratio - b.ratio).slice(0, 12)) lines.push(`    ${String(i.ratio).padEnd(5)} need ${i.need}  ${i.color} on ${i.bg}  ${i.size}px  "${i.text}"`);
}

// Desktop
{
  const { p, T } = await open(1280, 720);
  await p.screenshot({ path: `${OUT}/desk-1280.png` });
  record("desk-1280", await p.evaluate(scan, "[data-testid='desktop']"));
  await p.locator("[data-testid='start-button']").click(); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/start-1280.png` });
  record("start-1280", await p.evaluate(scan, "[data-testid='start-menu']"));
  await p.locator("[data-testid='start-button']").click(); await p.waitForTimeout(300);
  for (const id of WINDOWS) {
    if ((await T("getMode")) !== "desktop") { await T("openDesk"); await p.waitForTimeout(500); }
    await p.locator("[data-testid='start-button']").click(); await p.waitForTimeout(300);
    const btn = p.getByRole("menuitem", { name: TITLES[id], exact: true });
    if (!(await btn.count())) { lines.push(`${id}: not in the Start menu (locked here?)`); await p.keyboard.press("Escape"); await p.waitForTimeout(200); continue; }
    const byLabel = btn.first();
    await byLabel.click(); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/win-${id}-1280.png` });
    record(`win-${id}-1280`, await p.evaluate(scan, `[data-testid='window-${id}']`));
    const close = p.locator(`[data-testid='close-${id}']`);
    if (await close.count()) { await close.first().click(); await p.waitForTimeout(300); }
    else { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
  }
  await p.close();
}

// Phone
{
  const { p, T } = await open(390, 844);
  await p.screenshot({ path: `${OUT}/home-390.png` });
  record("home-390", await p.evaluate(scan, "[data-testid='phone-home']"));
  for (const id of WINDOWS) {
    if ((await T("getMode")) !== "desktop") { await T("openDesk"); await p.waitForTimeout(500); }
    const icon = p.locator(`[data-testid='home-${id}']`);
    if (!(await icon.count())) { lines.push(`${id}: not on the phone home screen (locked here?)`); continue; }
    await icon.first().click(); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/app-${id}-390.png` });
    record(`app-${id}-390`, await p.evaluate(scan, "[data-testid='fullscreen-app']"));
    const back = p.locator("[data-testid='phone-back']");
    if (await back.count()) { await back.first().click(); await p.waitForTimeout(300); }
    else { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
  }
  await p.close();
}

await b.close();
lines.push(`page errors: ${errors.length}${errors.length ? " — " + errors[0] : ""}`);
writeFileSync(`${OUT}/contrast.json`, JSON.stringify(report, null, 1));
writeFileSync(`${OUT}/contrast.txt`, lines.join("\n") + "\n");
console.log(lines.join("\n"));
