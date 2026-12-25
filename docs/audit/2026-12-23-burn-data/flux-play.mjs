import { settle } from "./legible.mjs";
import { p, id, T, ok, shot, tap, errs, b } from "./reload.mjs";
await id("flux-grid").waitFor({ timeout: 30000 }); await p.waitForTimeout(5000); await shot("flux"); for (const r of await settle(p)) console.log("UNREADABLE", r.why, "|", r.text, "|", r.in);
for (const g of (process.env.TRY || "0-0,7-3,6-5").split(",")) { if (!(await id("flux-sign").isDisabled())) break; await tap(id("spot-" + g)); await p.waitForTimeout(200); } await p.waitForTimeout(3500); await shot("found"); for (const r of await settle(p)) console.log("UNREADABLE", r.why, "|", r.text, "|", r.in);
console.log((await id("flux-facts").innerText()).replace(/\s+/g, " "), "|", (await (await id("flux-found").count() ? id("flux-found") : id("flux-shown")).innerText()).replace(/\s+/g, " ")); await tap(id("flux-sign")); await p.waitForTimeout(700); ok("signed", (await T("getMode")) === "play", await T("getMode")); ok("no errors", errs.length === 0, errs.join("|")); await b.close();
