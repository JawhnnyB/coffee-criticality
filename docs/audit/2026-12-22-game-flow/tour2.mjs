import { b, page, id, snap, talkOut, st, words } from "./lib.mjs";
const T = (f, ...a) => page.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
await page.goto("http://127.0.0.1:8131/"); await page.waitForTimeout(1200); await id("boot-log").click(); await page.waitForTimeout(300); await T("bootPlay"); await page.waitForTimeout(500);
const near = () => page.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.innerText).join("|"));
const at = async (day, room, x, y, k, l) => { await T("setDay", day); await T("warp", room, x, y); await page.waitForTimeout(700); await page.keyboard.down(k); await page.waitForTimeout(120); await page.keyboard.up(k); await page.waitForTimeout(400); const n = await near(); await page.keyboard.press("KeyE"); await page.waitForTimeout(800); console.log(l, "prompt:", n); await snap(l); };
await at(2, "maintenance", 300, 140, "ArrowLeft", "d2-maint"); const h = page.getByRole("button", { name: /start hunt/i }); if (await h.count()) { await h.click(); await page.waitForTimeout(1200); await snap("d2-hunt"); await page.keyboard.press("Escape"); await page.waitForTimeout(400); const l = page.getByRole("button", { name: /leave/i }); if (await l.count()) await l.first().click(); }
await page.waitForTimeout(500);
await at(4, "control", 200, 134, "ArrowUp", "d4-log"); if ((await st()).mode === "incident") { await page.keyboard.press("KeyR"); await page.waitForTimeout(600); await talkOut("x"); }
await at(5, "reactor", 184, 164, "ArrowUp", "d5-reactor-hall"); await page.keyboard.press("Escape"); await page.waitForTimeout(500); if ((await st()).mode === "still") await page.keyboard.press("KeyE"); await page.waitForTimeout(400);
await at(5, "engineering", 96, 164, "ArrowUp", "d5-eng-desk"); await page.waitForTimeout(900); await snap("d5-eng-desk2"); await b.close();
