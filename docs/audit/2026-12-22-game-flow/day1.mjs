import { b, page, id, snap, talkOut, st, steer, through, words, log } from "./lib.mjs";
import { writeFileSync } from "node:fs";
await page.goto("http://127.0.0.1:8131/"); await page.waitForTimeout(1200); await id("boot-log").click(); await page.waitForTimeout(500);
await id("new-shift").click(); if (await id("wipe-confirm-yes").count()) await id("wipe-confirm-yes").click(); await page.waitForTimeout(400);
await id("setup-continue").click(); await page.waitForTimeout(500);
await id("icon-design").click(); for (let i = 0; i < 9; i++) { await page.waitForTimeout(200); const sign = page.getByRole("button", { name: "Sign the unit" }); if (await sign.count()) { await sign.click(); break; } await id("builder-continue").click(); }
await page.getByRole("button", { name: "Close Reactor Design", exact: true }).click(); await page.getByRole("button", { name: /Start shift/i }).first().click(); await page.waitForTimeout(700);
await id("role-transferred").click(); await page.waitForTimeout(900); await snap("after-role");
const s0 = await st(); if (s0.mode === "build") { console.log("!! builder a second time"); for (let i = 0; i < 9; i++) { await page.waitForTimeout(200); const sign = page.getByRole("button", { name: "Sign the unit" }); if (await sign.count()) { await sign.click(); break; } await id("builder-continue").click(); } await page.waitForTimeout(700); await snap("after-second-build"); }
await talkOut("cold open and brief"); await page.waitForTimeout(700); await snap("play-starts");
const hud = async (l) => console.log("     HUD:", l, "|", (await page.evaluate(() => (document.querySelector("[data-testid=instrument]")?.innerText ?? "") + " || " + (document.querySelector("[data-testid=mission-board]")?.innerText ?? ""))).replace(/\s+/g, " ").slice(0, 400));
await hud("start");
// Mabel
await steer(152, 150); await page.keyboard.press("KeyE"); await page.waitForTimeout(600); await snap("mabel"); await talkOut("Mabel"); await hud("after mabel"); await snap("after-mabel");
await steer(152, 128); await steer(290, 128); await through("ArrowRight"); await snap("lot"); await talkOut("Elena on the lot"); await hud("lot");
await steer(810, 176); await through("ArrowRight"); await snap("corridor"); await talkOut("corridor"); await steer(192, 70); await through("ArrowUp"); await snap("control"); await talkOut("Holt"); await hud("control");
await steer(192, 134); await steer(172, 127, 3); await snap("board"); await page.keyboard.press("KeyE"); await page.waitForTimeout(700); await snap("incident");
await page.keyboard.press("KeyP"); await page.waitForTimeout(900); await snap("peer-chosen"); await talkOut("Elena fetched"); await page.waitForTimeout(600); await snap("after-incident"); await hud("after incident");
console.log(JSON.stringify(await st())); writeFileSync("/tmp/flow/d1.json", JSON.stringify(log)); await b.close();
