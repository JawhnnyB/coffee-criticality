import { chromium } from "/workspace/node_modules/playwright/index.mjs";
const URL = process.argv[2] ?? "http://127.0.0.1:8080/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const navs = [];
p.on("framenavigated", (f) => { if (f === p.mainFrame()) navs.push(p.url()); });
p.on("pageerror", (e) => console.log("PAGEERR", String(e).slice(0, 200)));
p.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
await p.goto(URL, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(1500);
await p.locator("[data-testid=new-shift]").click();
const wipe = p.locator("[data-testid=wipe-confirm-yes]");
if (await wipe.count()) await wipe.click();
await p.waitForSelector("[data-testid=setup-screen]", { timeout: 8000 });
await p.click("[data-testid=season-spring]");
await p.click("[data-testid=stance-steady]");
await p.click("[data-testid=setup-continue]");
await p.waitForSelector("[data-testid=desktop], [data-testid=phone-home]", { timeout: 8000 });
const info = await p.evaluate(() => {
  const icons = [...document.querySelectorAll("[data-testid^=icon-], [data-testid^=home-]")].map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.getAttribute("data-testid"), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), text: (el.innerText || "").replace(/\s+/g, " ").slice(0, 40) };
  });
  return { mode: window.__controlsTest?.getMode?.(), url: location.href, icons };
});
console.log("BEFORE", JSON.stringify(info, null, 2));
const icon = p.locator("[data-testid=icon-design]");
console.log("icon count", await icon.count());
if (await icon.count()) {
  await icon.click({ timeout: 5000 });
  await p.waitForTimeout(1000);
  const after = await p.evaluate(() => ({
    mode: window.__controlsTest?.getMode?.(),
    desk: !!document.querySelector("[data-testid=desktop]"),
    builder: !!document.querySelector("[data-testid=reactor-builder], [data-testid=design-builder]"),
    menu: !!document.querySelector("[data-testid=new-shift]"),
    wins: [...document.querySelectorAll("[data-testid^=window-]")].map((el) => el.getAttribute("data-testid")),
  }));
  console.log("AFTER", JSON.stringify(after));
}
console.log("NAVS", navs);
await p.screenshot({ path: "docs/audit/2026-12-14-grok-review/probe-design.png" });
await b.close();
