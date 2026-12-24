import { b, page, id, snap, talkOut, st, steer, through, words, near } from "./lib.mjs";
import { go, clear, flags, goals, next, say, E, person } from "./week.mjs";
await page.goto("http://127.0.0.1:8131/"); await page.waitForTimeout(1200); await id("boot-log").click(); await page.waitForTimeout(500);
await id("new-shift").click(); await page.waitForTimeout(400); await id("setup-continue").click(); await page.waitForTimeout(400);
await page.getByRole("button", { name: /Start shift/i }).first().click(); await page.waitForTimeout(700); await id("role-transferred").click(); await page.waitForTimeout(500);
for (let i = 0; i < 9; i++) { await page.waitForTimeout(200); const sign = page.getByRole("button", { name: "Sign the unit" }); if (await sign.count()) { await sign.click(); break; } await id("builder-continue").click(); }
await page.waitForTimeout(600); await clear(); await say("start of play");
await go("control"); await say("in control"); await steer(192, 134); await steer(172, 127, 3); await page.keyboard.press("KeyE"); await page.waitForTimeout(600); await page.keyboard.press("KeyR"); await page.waitForTimeout(800); await clear(); await say("valve reported");
const l = await E(248, 140); await page.waitForTimeout(400); await snap("d1-academy"); await page.keyboard.press("Escape"); await page.waitForTimeout(500); await say("academy opened and closed");
await snap("d1-goals-done");
const endDay = async () => { let s = await st();
  if (await id("skip-ahead").count()) { await id("skip-ahead").click(); await page.waitForTimeout(700); await say("pressed Skip to the afternoon"); } else console.log("  (no skip button)");
  await clear(); await go("control"); await person("holt"); await say("checked in with Holt");
  if (await id("close-shift").count()) { await id("close-shift").click(); await page.waitForTimeout(700); } else console.log("  !! no Close the shift button");
  await say("end of day"); await snap("eod-" + s.day); };
await endDay();
for (let d = 2; d <= 5; d++) {
  await id("eod-next").click(); await page.waitForTimeout(700); await snap("brief-" + d); await clear(); await say("day " + d + " starts");
  if (d === 2) { await go("maintenance"); await say("in maintenance"); await E(272, 140); await snap("maint"); await page.waitForTimeout(400);
    for (let i = 0; i < 30; i++) { const s = await st(); if (s.mode !== "maint") break; const w = await words(); const bt = page.locator("button:visible"); const names = await bt.allInnerTexts(); if (i < 2) console.log("   maint buttons:", names.slice(0, 14).join(" / ").replace(/\n/g, " ")); const want = names.findIndex((n) => /isolate|open the breaker|lock|tag|try|continue|done|next|hang/i.test(n)); if (want < 0) break; await bt.nth(want).click().catch(() => {}); await page.waitForTimeout(350); }
    await say("after LOTOTO attempt"); }
  if (d === 3) { await go("maintenance"); await E(232, 158); await snap("dose"); await page.keyboard.press("KeyR"); await page.waitForTimeout(700); await clear(); await say("dose reported"); await person("marcus"); await say("Marcus"); }
  if (d === 4) { await go("control"); await steer(192, 128, 4); await page.keyboard.press("KeyE"); await page.waitForTimeout(600); await snap("log"); await page.keyboard.press("KeyR"); await page.waitForTimeout(700); await clear(); await say("log reported"); }
  if (d === 5) { await go("engineering"); await E(96, 152); await snap("friday"); await say("friday desk"); console.log((await words()).slice(0, 700)); break; }
  if (d < 5) { await go("control"); await E(248, 140); await page.keyboard.press("Escape"); await page.waitForTimeout(400); await say("academy"); await endDay(); }
}
await b.close();
