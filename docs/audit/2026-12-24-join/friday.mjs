/**
 * A PWR Friday on main's calendar, played through the real desk: the café, Holt, Priya's two lists, the fuel desk or the flux
 * map by hand, and the card after it. Made from ../2026-12-23-later-weeks/week.mjs, which signs the desk with a hook.
 * Setup by hook: the week, the day, standing beside things. Everything on a screen is a real click, tap or key.
 *   PLAY_URL=http://127.0.0.1:8131/ RELOAD='{...}' node friday.mjs <part 2..10> [dt|ph]
 * RELOAD is last outage's signed core, printed by the run before it.
 */
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { mkdirSync } from "node:fs";
const [, , partArg, tag = "dt"] = process.argv;
const part = Number(partArg);
const E = process.env;
const CALLS = (E.CALLS || "told,wrote,hour,left").split(",");
const TYPE = E.TYPE || "pwr", TRUST = Number(E.TRUST || 60), FROM = 5, UNTIL = Number(E.UNTIL || 5);
const OUT = E.OUT || `/tmp/weeks/${part}-${tag}-${TYPE}${E.COLT ? "-colt" : ""}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: E.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-background-networking", "--disable-component-update", "--disable-sync"] });
const phone = tag === "ph";
const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
let fails = 0, n = 0;
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load|favicon/.test(m.text())) errs.push(m.text().slice(0, 300)); });
const ok = (name, v, x = "") => { if (!v) { fails++; console.log("FAIL", name, x); } else if (E.LOUD) console.log("pass", name); return v; };
const id = (t) => page.getByTestId(t);
const T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]);
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (l) => { if (E.SHOTS === "0") return; n++; await page.screenshot({ path: `${OUT}/${String(n).padStart(3, "0")}-${l}.png` }); };
const overlay = () => page.evaluate(() => [...document.querySelectorAll("[role=dialog] [data-testid], [data-testid^=flow-]")].map((e) => e.dataset.testid).find((t) => t.startsWith("flow-")) || "");
const tap = async (t) => { await id(t).first().waitFor({ timeout: 8000 }); if (phone) await id(t).first().tap(); else await id(t).first().click(); await wait(130); };
const flags = () => T("getFlags");
const said = [];
/** Reads whatever talk is up, to the end. Overflowing text is a fault. */
const read = async (label) => {
  let k = 0;
  for (; k < 30; k++) {
    const intro = await T("getRoomIntro"), mode = await T("getMode");
    if (await overlay()) break;
    if (!intro && mode !== "dialogue") break;
    if (k === 0) { await wait(350); await shot(label); }
    const t = await page.evaluate(() => (document.querySelector("[data-testid=paper-talk]") ?? document.querySelector("[data-testid=room-intro]"))?.innerText.replace(/\n+/g, " | ") ?? "");
    if (t && said[said.length - 1] !== t) said.push(t);
    await page.keyboard.press("Space");
    await wait(230);
  }
  return k;
};
const wide = async (l) => { const w = await page.evaluate(() => { const d = document.querySelector("[role=dialog]"); return [document.documentElement.scrollWidth, window.innerWidth, d ? d.scrollWidth - d.clientWidth : 0]; }); ok(`${l} fits the screen`, w[0] <= w[1] && w[2] <= 1, w.join()); };
/** Beside the thing, by hook, then E. */
const at = async (room, box, want) => {
  const spots = [];
  for (const dy of [8, 14, 4, 20, 26]) for (const dx of [0, -14, 14, -26, 26]) spots.push([box.x + box.w / 2 + dx, box.y + box.h + dy]);
  for (const dx of [-14, box.w + 14]) spots.push([box.x + dx, box.y + box.h / 2 + 4]);
  spots.push([box.x + box.w / 2, box.y - 10]);
  for (const [x, y] of spots) {
    await T("warp", room, x, y);
    await wait(60);
    await read("beat-" + room);
    if ((await overlay()) === want) return true;
    await page.keyboard.press("KeyE");
    await wait(170);
    const up = await overlay();
    if (up === want) return true;
    if (up) { if (await id("look-back").count()) { await tap("look-back"); continue; } return false; }
    if (["shuffle", "academy", "arcade", "reactor", "phys", "map"].includes(await T("getMode"))) { await page.keyboard.press("Escape"); await wait(200); }
  }
  return false;
};
const talkTo = async (room, pin) => {
  for (const [dx, dy] of [[-20, 0], [20, 0], [0, 20], [0, -18], [-14, 14], [14, 14], [-26, 4], [26, 4]]) {
    await T("warp", room, pin.x + dx, pin.y + dy);
    await wait(90);
    if ((await T("getMode")) === "dialogue" || (await T("getRoomIntro"))) await read("beat");
    await page.keyboard.press("KeyE");
    await wait(200);
    if ((await T("getMode")) === "dialogue" || (await overlay())) return true;
  }
  return false;
};
const look = async (label, right, blind = false) => {
  await wait(250);
  await shot(label);
  await wide(label);
  if (await id("look-copy").count()) return tap("look-copy");
  if (!blind && (await id("look-clean").count())) { await tap("look-clean"); await shot(label + "-all"); if (!(await overlay())) return; }
  await tap(right);
  await tap("look-confirm");
  await shot(label + "-found");
  ok(label + " found", !!(await id("look-next").count()));
  await tap("look-next");
};
const job = async (kit, call) => {
  const j = kit.job, l = `job-${j.kind}`;
  await wait(400);
  await shot(l);
  await wide(l);
  if (j.kind === "lock") {
    const round = async (ids) => { for (const w of ["isolate", "lock", "tag"]) { await tap("word-" + w); for (const p of ids) await tap("point-" + p); } await tap("word-try"); await tap("point-start"); };
    await round(j.points);
    await shot(l + "-try");
    if (j.hidden) { await wait(4000); await shot(l + "-twist"); await round([j.hidden]); }
    await wait(1400);
  } else if (j.kind === "pipes") {
    await tap("pipes-check");
    await shot(l + "-no");
    for (const v of j.way) await tap("valve-" + v);
    await shot(l + "-set");
    await tap("pipes-check");
  } else if (j.kind === "count") {
    for (const r of j.rounds) { await shot(l + "-round"); await tap(r ? "tool-" + r : "tool-none"); }
  } else if (j.kind === "say") {
    await tap("say-next");
    for (let i = 0; i < j.steps; i++) { const no = page.locator("[data-testid^=say-]:not([data-ok])").first(); if (await no.count()) { if (phone) await no.tap(); else await no.click(); await wait(120); await shot(`${l}-${i}-no`); } const yes = page.locator("[data-ok]").first(); if (phone) await yes.tap(); else await yes.click(); await wait(150); await shot(`${l}-${i}`); await tap("say-next"); }
  } else if (j.kind === "order") {
    for (const s of j.slips) await tap("slip-" + s);
    await shot(l + "-gap");
    await tap("gap-" + j.gap);
    await shot(l + "-sign");
    await tap("sign-" + j.sign);
  } else if (j.kind === "plan") {
    await tap("plan-go");
    for (const p of j.way) await tap("plan-" + p);
    await shot(l + "-set");
    await tap("plan-go");
  } else if (j.kind === "survey") {
    for (const c of ["1-2", "3-2", j.hot]) await tap("cell-" + c);
    await shot(l + "-read");
    await tap("survey-mark");
  } else if (j.kind === "drain") {
    const box = await id("drain-hold").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // Long holds until they say you are nearly there, then short ones. On a slow machine the water is slower too.
    let near = false;
    for (let i = 0; i < 60 && !(await id("job-done").count()); i++) {
      await page.mouse.down(); await wait(i < 1 ? 4200 : near ? 260 : 600); await page.mouse.up(); await wait(near ? 1300 : 1500);
      if (i === 0) await shot(l + "-half");
      near = /Nearly|nearly|Let go|Slow|slow/.test(await page.locator("[data-testid=job-line]").innerText().catch(() => ""));
    }
  } else if (j.kind === "approach") {
    for (let i = 0; i < 24 && !(await id("job-done").count()); i++) {
      if (await id("approach-call").isEnabled()) {
        await tap("approach-call");
        for (let k = 0; k < 60; k++) { const v = parseInt(await id("mark-now").innerText(), 10); if (v === j.critical) break; await tap(v < j.critical ? "mark-more" : "mark-less"); }
        await shot(l + "-mark");
        await tap("mark-say");
        await wait(300);
        continue;
      }
      await tap(i < 3 ? "pull-10" : "pull-4");
      await shot(`${l}-${i}`);
    }
  }
  await id("job-done").waitFor({ timeout: 15000 }).catch(() => {});
  await shot(l + "-done");
  if (ok(`${l} can be finished`, !!(await id("job-done").count()), await page.locator("[data-testid=job-line]").innerText().catch(() => ""))) await tap("job-done");
  void call;
};

const click = async (l) => { if (phone) await l.tap(); else await l.click(); };
/** The desk itself, opened from the floor and signed by hand. */
const desk = async () => {
  let up = false;
  for (const [dx, dy] of [[0, 8], [-14, 8], [14, 8], [0, 14], [-26, 8], [26, 8]]) {
    await T("warp", "reactor", boxes.desk.x + boxes.desk.w / 2 + dx, boxes.desk.y + boxes.desk.h + dy);
    await wait(100);
    await page.keyboard.press("KeyE");
    await wait(500);
    if ((await overlay()) === "flow-design") { await click(page.getByRole("button", { name: "Keep the one we have" }).first()); await wait(500); }
    if ((up = (await T("getMode")) === "shuffle")) break;
  }
  if (!ok("fri the desk opens", up, await T("getMode"))) return;
  const text = async (t) => (await id(t).innerText()).replace(/\s+/g, " ");
  if (await page.waitForSelector("[data-testid=reload-map], [data-testid=flux-grid]", { timeout: 60000 }).then((e) => e.getAttribute("data-testid")) === "flux-grid") {
    await wait(4000);
    await shot("flux"); await wide("flux");
    for (const g of (E.TRY || "0-0,7-3,6-5").split(",")) { if (!(await id("flux-sign").isDisabled())) break; await click(id("spot-" + g)); await wait(200); }
    await wait(3500);
    await shot("flux-found");
    console.log("FLUX", await text("flux-facts"), "|", await text((await id("flux-found").count()) ? "flux-found" : "flux-shown"));
    await click(id("flux-sign"));
  } else {
    await wait(5000);
    await shot("reload"); await wide("reload");
    console.log("RELOAD DESK", await text("reload-target"), "|", await page.locator("[data-testid=reload-desk]").innerText().then((t) => t.replace(/\s+/g, " ").slice(0, 420)));
    const settled = () => page.waitForFunction(() => !/Working/.test(document.querySelector("[data-testid=reload-clock]").textContent), null, { timeout: 20000 });
    for (let i = 0; i < Number(E.PRIYA || 6); i++) {
      await click(id("reload-ask"));
      await id("reload-ask").filter({ hasText: "Ask Priya" }).waitFor({ timeout: 90000 });
      await wait(200);
      const two = await page.evaluate(() => [...document.querySelectorAll("[data-testid^=spot-]")].filter((e) => e.getAttribute("aria-disabled") !== "true").map((e) => e.dataset.testid.slice(5)));
      if (two.length !== 2) { console.log("  nothing better", two.length); break; }
      for (const g of two) { await click(id("spot-" + g)); await wait(120); }
      await settled();
      console.log("  traded", two.join(" and "), await text("reload-hot"), await text("reload-boron"));
    }
    await shot("reload-moved");
    await click(id("reload-run"));
    await wait(1200);
    await page.waitForFunction(() => !/Running/.test(document.querySelector("[data-testid=reload-run]")?.textContent ?? ""), null, { timeout: 90000 });
    await wait(2500);
    await shot("reload-ran");
    console.log("RAN", await text("reload-target"));
    if (!ok("fri a better core can be signed", !!(await id("reload-sign").count()))) return;
    await click(id("reload-sign"));
  }
  await wait(900);
  ok("fri signed, back on the floor", (await T("getMode")) === "play", await T("getMode"));
  const kept = await page.evaluate((c) => JSON.parse(localStorage.getItem("cc.profile")).campaign[c].lastDesk?.reload, E.COLT ? "colt" : "holt");
  if (kept) console.log("RELOAD=" + JSON.stringify(kept));
  await read("fri-desk-after");
};

await page.goto(E.PLAY_URL || "http://127.0.0.1:8080/", { timeout: 120000 });
await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 });
await wait(500);
const { kits, pins, boxes } = await (await import("../2026-12-23-later-weeks/kits.mjs")).default(part, TYPE);
await page.evaluate(([plant, part, type, after, reload]) => localStorage.setItem("cc.profile", JSON.stringify({ you: { type, role: "transferred", look: {} }, campaign: { plant, transferred: false, holt: { week: part, decided: null, ...(reload ? { lastDesk: { reload } } : {}) }, colt: { week: part, decided: null } }, ...(after ? { aftermath: { [plant]: { week: part - 1, site: type, stood: 4, first: after, second: "missed", accident: { camera: "aux", stood: 4, start: 275, looks: 0 }, trip: null, small: 0, felt: part } } } : {}) })), [E.COLT ? "colt" : "holt", part, TYPE, E.AFTER || "", E.RELOAD ? JSON.parse(E.RELOAD) : null]);
await page.reload();
await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 });
await wait(400);
await T("bootPlay");
await wait(400);
const PPL = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];
for (const p of PPL) for (const f of [`social:met:${p}`, `${p}Talked`, `intro:${p}`]) await T("setFlag", f, true);
for (let i = 1; i <= 10; i++) await T("setFlag", `cw:${i}`, i === part);
for (const f of ["crew:returning", "flow:on", ...(E.COLT ? ["plant:colt"] : [])]) await T("setFlag", f, true);
await page.evaluate(([type, PPL, trust]) => { const t = window.__controlsTest; t.save(); for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage[k]); if (v && v.plant && v.plant.type) { v.plant.type = type; for (const x of PPL) v.trust[x] = trust; localStorage[k] = JSON.stringify(v); } } catch { /* not a save */ } } t.load(); }, [TYPE, PPL, TRUST]);
await wait(500);

// What the weeks before this one left behind them (model.ts stampFloor).
if (E.BASE) for (const x of ["coffee", "criticality"]) await T("setFlag", `flow:base:${x}:${E.BASE}`, true);
const RES = ["", "valve", "tag", "dose", "log"];
for (let d = 1; d < FROM; d++) { const c = CALLS[d - 1]; await T("setResidue", RES[d], c === "left" ? "hid" : "caught"); if (c !== "left") { await T("setFlag", d === 1 ? `flow:${c === "hour" ? "hour:kept" : c}` : `flow:d${d}:${c === "hour" ? "hour:kept" : c}`, true); await T("setFlag", d === 1 ? `choice:flow-${c}` : `choice:flow-${c}-${d}`, true); } }
const DAY = ["", "mon", "tue", "wed", "thu", "fri"];
for (let day = FROM; day <= UNTIL; day++) {
  if (day === FROM) { await T("setDay", day); await T("setBrief"); }
  await wait(700);
  const kit = kits[day];
  const key = (k) => (day === 1 ? `flow:${k}` : `flow:d${day}:${k}`);
  const D = DAY[day];
  await T("warp", "cafe", 200, 180);
  await wait(300);
  await read(`${D}-mabel`);
  ok(`${D} coffee`, (await flags())[key("cup")]);
  await wait(300);
  if ((await overlay()) === "flow-tell") { await shot(`${D}-tell`); await wide("tell"); await tap("tell-" + kits.tell.right); await tap("look-confirm"); await shot(`${D}-tell-yes`); await tap("look-next"); await wait(300); }
  else ok(`${D} the tell`, day !== 1);
  if ((await overlay()) === "flow-morning") { await shot(`${D}-morning`); await wide("morning"); console.log(`${D} MORNING`, (await id("flow-morning").innerText()).replace(/\n+/g, " | ")); if (E.LATE && (await page.locator("[data-testid^=tell-late-]").count())) { const q = page.locator("[data-testid^=tell-late-]").first(); if (phone) await q.tap(); else await q.click(); await wait(300); await read(`${D}-late`); } if ((await overlay()) === "flow-morning") await tap("morning-next"); else { await wait(300); if ((await overlay()) === "flow-morning") await tap("morning-next"); } await wait(200); }
  else ok(`${D} has a morning after`, day === 1);
  await T("warp", kits.holtRoom[day], kits.holtRoom[day] === "control" ? 150 : 200, kits.holtRoom[day] === "control" ? 176 : 128);
  await wait(300);
  await read(`${D}-holt`);
  ok(`${D} brief`, (await flags())[key("brief")], await T("getObjective"));
  if (day === 5) {
    await T("warp", "reactor", 90, 140);
    await wait(400);
    await read(`${D}-priya`);
    await wait(300);
    ok("fri check opens", (await overlay()) === "flow-check", await overlay());
    await shot(`${D}-check`);
    await wide("check");
    await tap("row-" + kits.friday.wrong);
    await tap("look-confirm");
    await shot(`${D}-check-found`);
    await tap("look-next");
    await wait(300);
    await read(`${D}-signed`);
    console.log("FRI", await T("getObjective"));
    if (kits.friday.redesign) {
      ok("fri design opens", await at("reactor", boxes.desk, "flow-design"), await overlay());
      await wait(700);
      await shot(`${D}-design`);
      const keep = page.getByRole("button", { name: "Keep the one we have" });
      if (await keep.count()) { if (phone) await keep.first().tap(); else await keep.first().click(); }
      await wait(400);
    }
    await desk();
    await wait(700);
    if ((await overlay()) === "flow-repair") { await shot(`${D}-repair`); await tap("repair-coffee"); await tap("repair-next"); await wait(500); }
    await shot(`${D}-later`);
    if (ok("fri later", !!(await id("later-next").count()), await overlay())) { await tap("later-next"); await wait(1500); await shot(`${D}-lake`); }
    break;
  }
  console.log(`${D} NOTEBOOK`, await T("getObjective"));
  let did = false;
  for (const s of kit.stops) {
    ok(`${D} stop ${s.id}`, await at(s.room, boxes[s.room + ":" + s.near], s.kind === "third" ? "flow-look-third" : `flow-look-${s.id}`), `${await overlay()} ${await T("getObjective")}`);
    if (!(await overlay())) continue;
    await look(`${D}-${s.id}`, s.kind === "third" ? "look-" + kit.third : "row-" + kit.wrong, part === 5 && day === 4 && !E.CLEAN);
    if ((await flags())["flow:d4:missed"] && day === 4) { await read(`${D}-signed-blind`); break; }
    await wait(250);
    if ((await T("getMode")) === "dialogue") { await read(`${D}-stopped`); did = true; }
  }
  if (day === 4 && (await flags())["flow:d4:missed"]) { await wait(700); await shot(`${D}-missed-later`); await tap("later-next"); await wait(700); await shot(`${D}-evening`); }
  else {
    ok(`${D} the note comes out`, (await overlay()) === "flow-note", await overlay());
    await shot(`${D}-note`);
    await wide("note");
    const call = CALLS[day - 1];
    await tap({ told: "call-who", wrote: "call-holt", hour: "call-hour", left: "call-leave" }[call]);
    await wait(300);
    if (call !== "left") {
      console.log(`${D} CALL`, await T("getObjective"));
      const who = call === "wrote" ? kit.desk : kit.who;
      ok(`${D} ${call}: found ${who}`, await talkTo(pins[day][who].room, pins[day][who]), await T("getObjective"));
    }
    await read(`${D}-${call}`);
    await wait(400);
    const f = await flags();
    ok(`${D} ${call} took`, call === "left" || f[key({ told: "told", wrote: "wrote", hour: "hour:kept" }[call])] || (call === "hour" && f[key("hour:lost")]), JSON.stringify(Object.keys(f).filter((k) => k.startsWith("flow:d" + day) || (day === 1 && /^flow:[a-z]+$/.test(k)))));
    if ((await overlay()) === "flow-job") await job(kit, call);
    else ok(`${D} the job opens`, call === "left" || !!f[key("hour:lost")], await overlay());
    await wait(500);
    await shot(`${D}-later`);
    if (ok(`${D} afternoon`, !!(await id("later-next").count()), await overlay())) await tap("later-next");
    await wait(700);
    await shot(`${D}-evening`);
  }
  const open = await page.locator("[data-testid^=eve-]:not([disabled])").evaluateAll((e) => e.map((x) => x.dataset.testid));
  if (!open.length) { ok(`${D} an evening`, false, await overlay()); continue; }
  const pick = open[(part + day) % open.length];
  await tap(pick);
  await wait(300);
  for (let i = 0; i < 9 && (await id("eve-next").count()); i++) await tap("eve-next");
  await wait(600);
  await shot(`${D}-eve-${pick}`);
  await tap("eve-end");
  await wait(700);
  ok(`${D} the floor writes back`, !!(await id("flow-dusk").count()));
  await wait(500);
  await shot(`${D}-dusk`);
  console.log(`${D} DUSK`, (await id("flow-dusk").innerText()).replace(/\n+/g, " | ").slice(0, 330));
  await tap("eod-next");
  await wait(900);
}
if (E.TALK) for (const t of said) console.log("  >", t);
console.log(`part ${part} ${tag} ${TYPE}: ${fails} failed, errors ${JSON.stringify(errs.slice(0, 4))}`);
await b.close();
process.exit(fails || errs.length ? 1 : 0);
