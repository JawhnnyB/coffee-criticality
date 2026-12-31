/**
 * One later day week, Monday to Friday, on the real screens. It is put beside each thing by a hook and then plays by
 * hand: every look, every call, every job, every evening. Needs the dev server on 8080.
 *   node week.mjs <part 2..10> [dt|ph]
 * Env: CALLS=told,wrote,hour,left  TYPE=pwr|bwr|pebble|msr  COLT=1  TRUST=60  SHOTS=1  OUT=dir  FROM=1..5  UNTIL=1..5
 *      DESK=1 with TYPE=msr (Friday: work the salt desk by hand)
 *      WRONG=1 (say "they all match" first: wrong calls stand, so the day ends missed)
 *      CLEAN=1 (week 9 Thursday: say that every line matches)  BASE=3 (a floor that earlier weeks built)
 *      OUTING=go|stay (the weekend before it)
 *      AFTER=left|fixed (the last night before it was missed: a room or a person is out until Wednesday or Thursday)
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { playWeekend } from "./weekend.mjs";
const [, , partArg, tag = "dt"] = process.argv;
const part = Number(partArg);
const E = process.env;
const CALLS = (E.CALLS || "told,wrote,hour,left").split(",");
const TYPE = E.TYPE || "pwr", TRUST = Number(E.TRUST || 60), FROM = Number(E.FROM || 1), UNTIL = Number(E.UNTIL || 5);
const OUT = E.OUT || `/tmp/weeks/${part}-${tag}-${TYPE}${E.COLT ? "-colt" : ""}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: E.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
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
const overlay = () => page.evaluate(() => [...document.querySelectorAll("[role=dialog] [data-testid], [data-testid^=flow-], [data-testid^=weekend-]")].map((e) => e.dataset.testid).find((t) => t.startsWith("flow-") || t === "weekend-ask" || t === "weekend-scene" || t === "weekend-home") || "");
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
    await wait(E.PACE ? +E.PACE : 520);
  }
  return k;
};
const wide = async (l) => { const w = await page.evaluate(() => { const d = document.querySelector("[role=dialog]"); return [document.documentElement.scrollWidth, window.innerWidth, d ? d.scrollWidth - d.clientWidth : 0]; }); ok(`${l} fits the screen`, w[0] <= w[1] && w[2] <= 1, w.join()); };
const weekend = (how, label) => playWeekend({ page, phone, id, tap, ok, shot, wide, wait }, how, label);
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
  if (E.WRONG && !blind && (await id("look-clean").count())) { await tap("look-clean"); await shot(label + "-all"); if (!(await overlay())) return; }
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

await page.goto(E.PLAY_URL || "http://127.0.0.1:8080/", { timeout: 120000 });
await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 });
await wait(500);
const { kits, pins, boxes } = await (await import("./kits.mjs")).default(part, TYPE);
await page.evaluate(([plant, part, type, after]) => localStorage.setItem("cc.profile", JSON.stringify({ you: { type, role: "transferred", look: {} }, campaign: { plant, transferred: false, holt: { week: part, decided: null }, colt: { week: part, decided: null } }, ...(after ? { aftermath: { [plant]: { week: part - 1, site: type, stood: 4, first: after, second: "missed", accident: { camera: "aux", stood: 4, start: 275, looks: 0 }, trip: null, small: 0, felt: part } } } : {}) })), [E.COLT ? "colt" : "holt", part, TYPE, E.AFTER || ""]);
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
/** Beside the reactor desk until the salt desk opens. */
async function saltDesk() {
  const box = boxes.desk;
  for (const dy of [8, 14, 4, 20, 26]) for (const dx of [0, -14, 14, -26, 26]) {
    await T("warp", "reactor", box.x + box.w / 2 + dx, box.y + box.h + dy);
    await wait(80);
    await read("salt-beat");
    await page.keyboard.press("KeyE");
    await wait(500);
    if (await id("salt-desk").count()) return true;
  }
  return false;
}
const salt = E.DESK ? await (async () => {
  const { build } = await (await import("../../../scripts/esbuild-mod.mjs")).loadEsbuild();
  const o = await build({ entryPoints: [new URL("../../../src/game/refuel/saltLoop.ts", import.meta.url).pathname], bundle: true, format: "esm", write: false });
  return import("data:text/javascript;base64," + Buffer.from(o.outputFiles[0].text).toString("base64"));
})() : null;
function saltPlan(w) {
  for (let f = 0; f <= 40; f++) for (let g = 0; g <= 18; g++) for (let c = 0; c <= 6; c++) {
    const plan = { feed: f / 10, sparge: g * 0.05, cleanup: c * 0.005 };
    if (salt.passes(salt.runWeek(plan, salt.weekStart(w)), plan)) return plan;
  }
  return null;
}
const DAY = ["", "mon", "tue", "wed", "thu", "fri"];
for (let day = FROM; day <= UNTIL; day++) {
  if (day === FROM) { await T("setDay", day); await T("setBrief"); }
  await wait(700);
  const kit = kits[day];
  const key = (k) => (day === 1 ? `flow:${k}` : `flow:d${day}:${k}`);
  const D = DAY[day];
  await T("warp", "cafe", 200, 180);
  await wait(300);
  if (day === 1) {
    if (ok("the weekend comes first", (await overlay()) === "weekend-ask", await overlay())) await weekend(E.OUTING || "go", "weekend");
    await wait(400);
  }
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
    if (E.DESK && TYPE === "msr") {
      // The salt desk by hand: the sliders by arrow keys, and the first answer that the week's own model accepts.
      ok("fri salt desk opens", await saltDesk(), await T("getMode"));
      const plan = saltPlan(part);
      for (const [name, v, step] of [["salt-feed", plan.feed, 0.1], ["salt-sparge", plan.sparge, 0.05], ["salt-cleanup", plan.cleanup, 0.005]]) {
        await id(name).focus();
        for (let i = 0; i < 80; i++) { const now = Number(await id(name).inputValue()); if (Math.abs(now - v) < step / 2) break; await page.keyboard.press(now < v ? "ArrowRight" : "ArrowLeft"); }
      }
      await wait(300);
      await shot(`${D}-salt`);
      await wide("salt desk");
      console.log("SALT", JSON.stringify(plan), (await id("salt-checks").innerText()).replace(/\n+/g, " | "));
      const sign = page.getByRole("button", { name: "Sign the week" });
      if (ok("fri salt can be signed", await sign.count())) { if (phone) await sign.tap(); else await sign.click(); }
    } else await T("setShuffle", true);
    await wait(700);
    if ((await overlay()) === "flow-repair") { await shot(`${D}-repair`); await tap("repair-coffee"); await tap("repair-next"); await wait(500); }
    await shot(`${D}-later`);
    if (ok("fri dusk", !!(await id("flow-dusk").count()), await overlay())) { console.log("fri DUSK", (await id("flow-dusk").innerText()).replace(/\n+/g, " | ").slice(0, 420)); await tap("eod-next"); await wait(1800); await shot(`${D}-lake`); }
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
    // The rest of the shift is told at the top of the evening card now, so there's no screen of its own.
    if (await id("later-next").count()) await tap("later-next");
    await wait(700);
    await shot(`${D}-evening`);
  }
  const open = (await page.locator("[data-testid^=eve-]:not([disabled])").evaluateAll((e) => e.filter((x) => x.tagName === "BUTTON").map((x) => x.dataset.testid))).filter((x) => x !== "eve-parlor");
  if (!open.length) { ok(`${D} an evening`, false, await overlay()); continue; }
  const pick = open[(part + day) % open.length];
  await tap(pick);
  await wait(300);
  // They ask things, and you answer: the first answer, then on.
  for (let i = 0; i < 40 && !(await id("eve-end").count()); i++) {
    const ask = page.locator("[data-testid=flow-evening-scene] button:not([data-testid])").first();
    if (await id("eve-next").count()) await tap("eve-next");
    else if (await ask.count()) { if (i < 12) await shot(`${D}-eve-ask`); if (phone) await ask.tap(); else await ask.click(); }
    await wait(420);
  }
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
