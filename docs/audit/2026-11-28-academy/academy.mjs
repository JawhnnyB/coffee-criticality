// The rebuilt Academy and ROD.BANK, played with real input. From a fresh start and day 1 (labelled setup:
// bootPlay), it opens the Academy from the taskbar, walks the whole path with clicks, answers a question right and
// one wrong, drags diagram sliders with the keyboard, opens ROD.BANK from its topic and performs a real startup
// with the on-screen ▲ buttons, and reads the mission board. State is read from the page itself (the rods board's
// screen-reader line, the DOM), not from hooks.
//   node docs/audit/2026-11-28-academy/academy.mjs 1280x900   (and 390x844)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x900").split("x").map(Number);
const tag = String(w);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
const z = (ms) => p.waitForTimeout(ms);
await T("bootPlay"); await z(1200); // labelled: straight into day 1

// mission board carries Priya's reading (on a phone the HUD starts folded: unfold it like a player would)
const fold = p.locator("[data-testid='hud-fold']");
if ((await fold.count()) && (await fold.getAttribute("aria-expanded")) === "false") { await fold.click(); await z(300); }
const board = await p.locator("body").innerText();
ok("mission board shows Priya's reading", /Priya's reading:/.test(board));

await p.getByRole("button", { name: "Academy", exact: true }).first().click(); await z(900);
ok("Academy opens from the taskbar", await p.locator("[data-testid='academy-stage']").isVisible());
ok("one disclaimer line, no dead 'Not in this build' box", (await p.locator("[data-testid='academy-disclaimer']").count()) === 1 && (await p.getByText("Not in this build").count()) === 0);
const chips = await p.locator("[data-testid='academy-path'] button").count();
ok("the path has 15 topics", chips === 15, String(chips));

// walk every topic with Next, screenshot each diagram
const titles = [];
await p.locator("[data-testid='academy-topic-fission']").click(); await z(400);
for (let i = 0; i < chips; i++) {
  titles.push(await p.locator("[data-testid='academy-title']").innerText());
  const d = p.locator("[data-testid='academy-diagram']");
  await d.scrollIntoViewIfNeeded();
  await d.screenshot({ path: `d${String(i + 1).padStart(2, "0")}-${tag}.png` });
  if (i < chips - 1) { await p.locator("[data-testid='academy-next']").click(); await z(300); }
}
ok("every topic opened in order", new Set(titles).size === 15, titles.join(" | "));

// answer a question right and one wrong, with clicks
await p.locator("[data-testid='academy-topic-delayed']").click(); await z(400);
await p.locator("[data-testid='q-delayed-period-0']").click(); await z(200);
ok("right answer says Right and explains", /Right/.test(await p.locator("[data-testid='q-delayed-period-verdict']").innerText()));
await p.locator("[data-testid='q-delayed-eoc-1']").click(); await z(200);
const wrong = await p.locator("[data-testid='q-delayed-eoc']").innerText();
ok("wrong answer shows the right one with why", /Not quite/.test(wrong) && /Less β means/.test(wrong));
const flags = await T("getFlags").catch(() => null);
if (flags) ok("a right answer is saved as a flag", !!flags["acad:q:delayed-period"]);

// diagram sliders with the keyboard: the period readout moves
const period0 = await p.locator("[data-testid='academy-diagram'] dd").first().innerText();
await p.locator("[data-testid='period-rho']").focus();
for (let i = 0; i < 40; i++) await p.keyboard.press("ArrowRight");
await z(200);
const period1 = await p.locator("[data-testid='academy-diagram'] dd").first().innerText();
ok("reactivity slider shortens the period", period0 !== period1, `${period0} → ${period1}`);
await p.locator("[data-testid='academy-diagram']").screenshot({ path: `slider-period-${tag}.png` });

await p.locator("[data-testid='academy-topic-poisons']").click(); await z(400);
await p.locator("[data-testid='xenon-hour']").focus();
for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowRight");
await z(150);
const restart = await p.locator("[data-testid='academy-diagram']").innerText();
ok("9 h after the trip, the 4,500 pcm margin is in the pit", /in the pit/.test(restart));
await p.locator("[data-testid='academy-diagram']").screenshot({ path: `slider-xenon-${tag}.png` });

// approximations are marked where they appear
const approxBox = await p.locator("[data-testid='academy-approx']").innerText();
ok("xenon picture lists its approximations", /APPROXIMATIONS/i.test(approxBox) && /2\.2×/.test(approxBox));
ok("approximate key numbers carry a ≈ approx. mark", (await p.locator("[data-testid='academy-numbers'] tr[data-approx='yes']").count()) >= 1);
await p.locator("[data-testid='academy-numbers']").screenshot({ path: `approx-numbers-${tag}.png` });

// a desk lesson opens
await p.locator("[data-testid='academy-topic-delayed']").click(); await z(300);
await p.locator("[data-testid='desk-period'] summary").click(); await z(200);
ok("desk lesson shows the corrected prompt period", /Λ \/ \(ρ − β\)/.test(await p.locator("[data-testid='desk-period']").innerText()));

// the ΔT bench says what it approximates
await p.locator("[data-testid='academy-topic-heat']").click(); await z(300);
await p.locator("[data-testid='bench-trainer']").click(); await z(1200);
const benchApprox = (await p.locator("[data-testid='bench-approx']").count()) ? await p.locator("[data-testid='bench-approx']").innerText() : "";
ok("ΔT bench marks its coefficients approximate, with real ranges", /approx/.test(benchApprox) && /pcm\/°F/.test(benchApprox), benchApprox.slice(0, 90));
await p.screenshot({ path: `bench-approx-${tag}.png` });
// leave with the bench's own button, then come back to the Academy the way a player would
const leave = p.getByRole("button", { name: /^(Leave|Back)/ }).first();
if (await leave.count()) { await leave.click(); await z(900); } else { await p.keyboard.press("Escape"); await z(900); }
if ((await T("getMode")) !== "academy") { await p.getByRole("button", { name: "Academy", exact: true }).first().click().catch(() => {}); await z(900); }
ok("back in the Academy after the bench", (await T("getMode")) === "academy", await T("getMode"));

// bench: ROD.BANK startup with the on-screen buttons
await p.locator("[data-testid='academy-topic-rods']").click(); await z(300);
await p.locator("[data-testid='bench-rods']").click(); await z(1200);
ok("ROD.BANK opens from the rods topic", (await T("getMode")) === "rods");
const state = async () => {
  const t = await p.locator("[data-testid='rods-state']").innerText();
  const m = t.match(/rho (-?\d+) sur (-?[\d.]+) steps ([\d ]+) hold ([\d.]+)/);
  return m ? { rho: +m[1], sur: +m[2], steps: m[3].split(" ").map(Number), hold: +m[4] } : null;
};
const holdBtn = async (id, ms) => {
  const box = await p.locator(`[data-testid='${id}']`).boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down(); await z(ms); await p.mouse.up(); await z(150);
};
await p.screenshot({ path: `rods-start-${tag}.png` });
// out of sequence first: B before A is refused
await holdBtn("rods-out-B", 400);
let s = await state();
ok("B cannot leave before A reaches the overlap point", s.steps[1] === 0, s.steps.join(" "));
for (const bank of ["A", "B", "C"]) {
  for (let k = 0; k < 40 && (await state()).steps["ABCD".indexOf(bank)] < 228; k++) {
    s = await state();
    // the next bank starts at 128; pull it in step with this one so neither stalls
    await holdBtn(`rods-out-${bank}`, 250);
    const i = "ABCD".indexOf(bank);
    if (i < 3 && (await state()).steps[i] >= 128) await holdBtn(`rods-out-${"ABCD"[i + 1]}`, 120);
  }
}
s = await state();
ok("A, B, C withdrawn in overlap", s.steps[0] === 228 && s.steps[1] === 228 && s.steps[2] === 228, s.steps.join(" "));
// approach critical on D in small pulls, watching the startup rate
for (let k = 0; k < 120; k++) {
  s = await state();
  if (!s) break;
  if (s.sur >= 0.25) break;
  await holdBtn("rods-out-D", s.rho < -400 ? 200 : 60);
  await z(s.rho < -150 ? 100 : 700);
}
s = await state();
ok("critical on a positive startup rate under 1 DPM", s && s.sur > 0.2 && s.sur <= 1, s ? `ρ ${s.rho} pcm, SUR ${s.sur}, D ${s.steps[3]}` : "board closed");
await p.screenshot({ path: `rods-critical-${tag}.png` });
// hold, trimming if the rate climbs
for (let k = 0; k < 40; k++) {
  if (await p.locator("[data-testid='rods-end']").count()) break;
  s = await state();
  if (s && s.sur > 0.85) await holdBtn("rods-in-D", 60);
  await z(400);
}
const end = (await p.locator("[data-testid='rods-end']").count()) ? await p.locator("[data-testid='rods-end']").innerText() : "";
ok("the startup ends Critical", /critical/i.test(end), end);
await p.screenshot({ path: `rods-end-${tag}.png` });

// phone: no sideways scroll in the Academy
if (w < 500) {
  await p.goto("http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
  await T("bootPlay"); await z(1000);
  await p.getByRole("button", { name: "Academy", exact: true }).first().click(); await z(800);
  const over = await p.evaluate(() => [...document.querySelectorAll("[data-testid='academy-stage'] *")].some((el) => el.getBoundingClientRect().right > window.innerWidth + 1));
  ok("phone: nothing in the Academy runs off the right edge", !over);
  await p.screenshot({ path: `phone-academy-${tag}.png`, fullPage: false });
}

ok("no page or console errors", errs.length === 0, errs.slice(0, 3).join(" | "));
console.log(log.join("\n"));
await b.close();
