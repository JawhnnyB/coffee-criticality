// "The whole plant" on the reactor builder's 3D view, by real clicks. node builder.mjs <url> <out dir> <1280x720|390x844> [calm]
import { chromium } from "playwright";
const [, , URL, OUT, SIZE, CALM] = process.argv;
const [w, h] = SIZE.split("x").map(Number);
const b = await chromium.launch({ args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] });
let bad = 0;
const ok = (n, c, x = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", SIZE, CALM ?? "", n, x); };
const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: CALM ? "reduce" : "no-preference" });
p.setDefaultTimeout(8000);
const errs = [], models = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => m.type() === "error" && !/404|Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 200)));
p.on("request", (r) => r.url().includes("/models/") && models.push(r.url().split("/").pop()));
process.on("uncaughtException", async (e) => { console.log("STOPPED", SIZE, e.message.slice(0, 300)); await shot("stopped").catch(() => {}); process.exit(1); });
const g = (i) => p.getByTestId(i);
const shot = (n) => p.screenshot({ path: `${OUT}/${n}-${w}${CALM ?? ""}.png` });
const click = async (i) => { if (await g(i).count()) await g(i).first().click({ timeout: 1500 }).catch(() => {}); };
const pixels = () => g("core3d-canvas").screenshot().then((x) => x.toString("base64"));
// The desk is open early, so that the builder is one click from the menu.
await p.goto(URL); await p.evaluate(() => localStorage.setItem("cc.profile", JSON.stringify({ desk: { early: true } }))); await p.reload();
for (let i = 0; i < 20 && !(await g("desktop").count()); i++) { await click("boot-log"); await click("menu-desk"); await p.waitForTimeout(400); }
await (w < 700 ? p.getByRole("button", { name: "Reactor Design", exact: true }) : g("icon-design")).first().click();
await g("reactor-builder").waitFor(); if (w > 700) await g("max-design").click(); await p.waitForTimeout(800);
for (const [k, card] of [["pwr", /^PWR/], ["bwr", /^BWR/], ["pebble", /^Pebble bed/], ["msr", /^Molten salt/]].filter(([k]) => !process.env.ONLY || process.env.ONLY.includes(k))) {
  await p.getByRole("button", { name: card }).first().click(); await p.waitForTimeout(500);
  await g("core-preview").first().click(); await g("core3d").waitFor(); await p.waitForTimeout(900);
  if (k === "msr") { ok(`${k}: no button without a model`, (await g("core3d-plant").count()) === 0); await g("core3d-close").click(); continue; }
  ok(`${k}: nothing fetched before the press`, !models.some((m) => m.startsWith(k)));
  await g("core3d-plant").click();
  await g("core3d-plant-open").waitFor(); await p.waitForTimeout(1700);
  ok(`${k}: its model is fetched once`, models.filter((m) => m === `${k}.glb`).length === 1, models.join());
  await shot(`${k}-open`);
  const a = await pixels(); await p.waitForTimeout(500); const c = await pixels();
  ok(CALM ? `${k}: reduced motion holds still` : `${k}: the flow moves`, CALM ? a === c : a !== c);
  const box = await g("core3d-canvas").boundingBox(); const seen = new Map();
  for (let y = 0.12; y < 0.95; y += 0.09) for (let x = 0.06; x < 0.97; x += 0.06) {
    await p.mouse.click(box.x + box.width * x, box.y + box.height * y);
    const t = await g("core3d-line").textContent();
    if (!/^Drag/.test(t)) seen.set(t.split(/[.,:]/)[0], t);
  }
  ok(`${k}: parts answer a tap`, seen.size >= 8, `${seen.size}: ${[...seen.keys()].join(" | ")}`);
  await g("core3d-plant-open").click(); await p.waitForTimeout(400); await shot(`${k}-shut`); await g("core3d-plant-open").click();
  await g("core3d-plant-heat").click(); await p.waitForTimeout(300); ok(`${k}: temperature off hides its scale`, (await g("core3d-heat").count()) === 0); await g("core3d-plant-heat").click();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); for (let i = 0; i < 9; i++) { await p.mouse.wheel(0, -200); await p.waitForTimeout(40); }
  await p.waitForTimeout(400); await shot(`${k}-near`);
  const over = await p.evaluate(() => { const e = document.querySelector("[data-testid=core3d]"); return [e.scrollWidth - e.clientWidth, document.documentElement.scrollWidth - innerWidth]; });
  ok(`${k}: nothing runs off the side`, over.every((x) => x <= 0), over.join());
  await g("core3d-plant").click(); await p.waitForTimeout(500);
  ok(`${k}: a second press brings back the core alone`, (await g("core3d-plant-open").count()) === 0); await shot(`${k}-core`);
  await g("core3d-close").click(); await p.waitForTimeout(200);
}
ok("no errors", !errs.length, errs.slice(0, 3).join(" | "));
await b.close(); console.log("bad", bad); process.exit(bad ? 1 : 0);
