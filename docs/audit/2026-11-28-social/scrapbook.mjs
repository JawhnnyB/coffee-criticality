// The scrapbook, played with real input: open it from the pause page (Esc, then the Scrapbook button) on a fresh
// profile and see twenty locked pages with how to earn each; earn Tommy's three by playing; see them earned and read
// one back; then, with the other pages labelled in, talk to Mabel and get the café evening, the twentieth page.
//
// Labelled setup only (hooks, or the profile in localStorage): the toy already in the pocket; day 5 and trust as if
// earned for the close scene; for the finale, the nineteen pages put in the profile's album. Conversations are opened
// with startTalk (where you'd walk up and press E); inside them, and everywhere in the scrapbook, it's real clicks
// and keys. What's on screen is read from the page.
//   node docs/audit/2026-11-28-social/scrapbook.mjs 1280x720
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x720").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) errs.push(m.text()); });
const z = (ms) => p.waitForTimeout(ms);

await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ tokens: { tokens: 0, pocket: ["tommy"] } })); });
await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
await T("bootPlay"); await z(1200);

async function openBook() {
  await p.keyboard.press("Escape"); await z(600);
  ok("Esc opens the pause page", (await T("getMode")) === "pause");
  await p.locator("[data-testid='open-scrapbook']").click(); await z(500);
  return p.locator("[data-testid='scrapbook']");
}
async function closeBook() {
  await p.keyboard.press("Escape"); await z(300);
  ok("Esc closes the scrapbook", (await p.locator("[data-testid='scrapbook']").count()) === 0);
  await p.keyboard.press("Escape"); await z(500);
}
async function talk(who) {
  await T("startTalk", who); await z(900);
  for (let k = 0; k < 60 && (await T("getMode")) === "dialogue"; k++) {
    const box = p.locator("[data-testid='paper-talk']");
    const btns = box.locator("button.paper-btn");
    if (await btns.count()) { await btns.nth(0).click(); await z(450); continue; }
    if (await p.locator("[data-testid='talk-backdrop-new']").count()) shotNew = true;
    await box.click({ position: { x: 30, y: 20 } }); await z(380);
  }
  await z(300);
}
let shotNew = false;

// 1. Fresh: everything locked, with how to earn it.
let book = await openBook();
const count = p.locator("[data-testid='scrapbook-count']");
ok("fresh: 0 of 20 pages", (await count.getAttribute("data-got")) === "0" && (await count.getAttribute("data-of")) === "20");
const locked = await p.locator("[data-earned='0']").count();
ok("fresh: all 20 pages locked", locked === 20, String(locked));
const how = await p.locator("[data-testid='page-flash-tommy']").innerText();
ok("a locked page says how to earn it", /toy padlock/i.test(how) && /LOCKED/.test(how), how.replace(/\s+/g, " ").slice(0, 120));
await p.screenshot({ path: `scrapbook-locked-${tag}.png` });
await book.evaluate((el) => el.scrollTo(0, el.scrollHeight)); await z(300);
await p.screenshot({ path: `scrapbook-locked-end-${tag}.png` });
await closeBook();

// 2. Earn Tommy's three by playing.
for (let n = 0; n < 4 && !(await p.evaluate(() => JSON.parse(localStorage.getItem("cc.profile") ?? "{}").album?.pages?.includes("flash-tommy"))); n++) await talk("tommy");
ok("the gift's memory shows NEW PAGE while it plays", shotNew);
await T("setDay", 5); await z(900);
for (let k = 0; k < 8 && (await T("getMode")) !== "play"; k++) { await p.keyboard.press("Enter"); await z(500); }
await T("setTrust", "tommy", 90); await T("setFlag", "social:tommy:1", true); await T("setFlag", "social:tommy:2", true);
for (let n = 0; n < 6; n++) {
  const pages = await p.evaluate(() => JSON.parse(localStorage.getItem("cc.profile") ?? "{}").album?.pages ?? []);
  if (pages.includes("home-tommy")) break;
  await talk("tommy");
}
book = await openBook();
ok("after play: 3 of 20", (await count.getAttribute("data-got")) === "3", await count.getAttribute("data-got"));
const tommy = await p.locator("[data-testid='scrapbook-tommy']").innerText();
ok("Tommy's row is complete", /3\/3 · COMPLETE/.test(tommy), tommy.replace(/\s+/g, " ").slice(0, 80));
ok("his pages are earned, the rest still locked", (await p.locator("[data-testid='scrapbook-tommy'] [data-earned='1']").count()) === 3 && (await p.locator("[data-earned='0']").count()) === 17);
await p.locator("[data-testid='scrapbook-tommy']").scrollIntoViewIfNeeded(); await z(200);
await p.screenshot({ path: `scrapbook-tommy-${tag}.png` });
await p.locator("[data-testid='page-home-tommy']").click(); await z(400);
const view = p.locator("[data-testid='scrapbook-page']");
const said = await view.innerText();
ok("an earned page opens and reads back what was said", /derailleur/.test(said) && /Hold the light/.test(said), said.replace(/\s+/g, " ").slice(0, 100));
await p.screenshot({ path: `scrapbook-page-${tag}.png` });
await p.keyboard.press("Escape"); await z(300);
ok("Esc goes back from the page to the book", (await view.count()) === 0 && (await p.locator("[data-testid='scrapbook']").count()) === 1);
await closeBook();

// 3. The last page. Labelled: the other sixteen pages put in the album, as if earned.
await p.evaluate(() => {
  const ids = ["mabel", "jordan", "elena", "marcus", "priya"].flatMap((n) => [`flash-${n}`, `place-${n}`, `home-${n}`]).concat(["place-holt"]);
  const o = JSON.parse(localStorage.getItem("cc.profile") ?? "{}");
  o.album = { pages: [...new Set([...(o.album?.pages ?? []), ...ids])] };
  localStorage.setItem("cc.profile", JSON.stringify(o));
});
let finaleSeen = false;
for (let n = 0; n < 6 && !finaleSeen; n++) {
  await T("startTalk", "mabel"); await z(900);
  for (let k = 0; k < 60 && (await T("getMode")) === "dialogue"; k++) {
    const id = (await p.locator("[data-testid='talk-backdrop']").count()) ? await p.locator("[data-testid='talk-backdrop']").getAttribute("data-backdrop") : "";
    if (id === "crew-together" && !finaleSeen) { finaleSeen = true; await z(1300); await p.screenshot({ path: `crew-together-${tag}.png` }); }
    const box = p.locator("[data-testid='paper-talk']");
    const btns = box.locator("button.paper-btn");
    if (await btns.count()) { await btns.nth(Math.min(1, (await btns.count()) - 1)).click(); await z(450); continue; }
    await box.click({ position: { x: 30, y: 20 } }); await z(380);
  }
  await z(300);
}
ok("Mabel gets everyone to the café once the rest are in", finaleSeen);
book = await openBook();
ok("20 of 20", (await count.getAttribute("data-got")) === "20" && /ALL OF THEM/.test(await count.innerText()));
await p.locator("[data-testid='scrapbook-finale']").scrollIntoViewIfNeeded(); await z(200);
await p.screenshot({ path: `scrapbook-full-${tag}.png` });
await closeBook();
ok("no page errors", errs.length === 0, errs.join(" | ").slice(0, 300));
console.log(log.join("\n"));
await b.close();
