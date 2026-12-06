// The crew's places, played with real clicks: each gift fades into its memory and back, each close (tier 3) scene
// happens in its painted place, and each person with a gift asks you round for an evening at home.
//
// Labelled setup only (hooks): a fresh profile with all six toys already bought (in the pocket), boot to day 1, then
// for the close scenes day 5 and trust as if earned, with their tier 1 and 2 scenes marked heard. Each conversation is
// opened with the startTalk hook (where you'd walk up and press E); everything inside it is real clicks on the talk
// box and its choice buttons. What's on screen is read from the page (the backdrop's data-backdrop, its caption,
// the held toy), not from hooks.
//   node docs/audit/2026-11-28-social/social.mjs 1280x720        all seven people, every painting
//   node docs/audit/2026-11-28-social/social.mjs 390x844 mabel   a phone, Mabel's three
//   CC_URL=http://127.0.0.1:8080/ to point it at another server. Screenshots go to the current folder.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const [w, h] = (process.argv[2] ?? "1280x720").split("x").map(Number);
const only = process.argv[3] ? process.argv[3].split(",") : null;
const tag = String(w);
const TOY = ["mabel", "jordan", "elena", "tommy", "marcus", "priya"];
const WHO = (only ?? [...TOY, "holt"]);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(8000);
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) errs.push(m.text()); });
const z = (ms) => p.waitForTimeout(ms);

await p.goto(process.env.CC_URL ?? "http://127.0.0.1:8093/"); await p.waitForFunction(() => window.__controlsTest);
await p.evaluate((toys) => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ tokens: { tokens: 0, pocket: toys } })); }, TOY);
await p.reload(); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([fn, args]) => window.__controlsTest[fn](...args), [f, a]);
await T("bootPlay"); await z(1200); // labelled: straight into day 1

/** One conversation, clicked through. Records which backdrop (if any) is up on each line, and screenshots each new one. */
async function talk(who, shots) {
  await T("startTalk", who); await z(900);
  const lines = [];
  for (let k = 0; k < 60 && (await T("getMode")) === "dialogue"; k++) {
    const box = p.locator("[data-testid='paper-talk']");
    // The line itself: the talk box keeps the whole line for screen readers while the visible copy types out.
    const sr = box.locator("p > span.sr-only").last();
    const text = (await sr.count()) ? (await sr.textContent()) ?? "" : "";
    const bd = p.locator("[data-testid='talk-backdrop']");
    const id = (await bd.count()) ? await bd.getAttribute("data-backdrop") : "";
    const caption = (await p.locator("[data-testid='talk-backdrop-caption']").count()) ? await p.locator("[data-testid='talk-backdrop-caption']").last().innerText() : "";
    const held = (await p.locator("[data-testid='talk-item']").count()) > 0;
    // A click first finishes a line that's still typing, so the same line can be read twice: keep the full one.
    if (lines.at(-1)?.text !== text) lines.push({ id, caption, held, text });
    if (id && !shots.has(id)) {
      shots.add(id);
      await z(1300); // let the fade finish
      const img = await p.locator("[data-testid='talk-backdrop'] img").last().evaluate((im) => ({ nw: im.naturalWidth, nh: im.naturalHeight, r: im.getBoundingClientRect() }));
      ok(`${id}: painting loaded 320x180 and on screen`, img.nw === 320 && img.nh === 180 && img.r.width >= Math.min(w, 320) && img.r.top >= -1, JSON.stringify({ nw: img.nw, nh: img.nh, w: Math.round(img.r.width), top: Math.round(img.r.top) }));
      await p.screenshot({ path: `${id}-${tag}.png` });
    }
    const btns = box.locator("button.paper-btn");
    if (await btns.count()) { await btns.nth((await btns.count()) - 1).click(); await z(450); continue; }
    await box.click({ position: { x: 30, y: 20 } }); await z(380);
  }
  await z(250);
  return lines;
}

/** Talk until a line with this backdrop shows up (other things they have to say come first, as in play). */
async function talkUntil(who, id, shots, max = 6) {
  for (let n = 0; n < max; n++) {
    const lines = await talk(who, shots);
    if (lines.some((l) => l.id === id)) return lines;
  }
  return null;
}

const shots = new Set();
for (const who of WHO) {
  const hasToy = TOY.includes(who);
  if (hasToy) {
    // 1. The gift and its memory.
    const gift = await talkUntil(who, `flash-${who}`, shots);
    ok(`${who}: the gift fades into the memory`, !!gift);
    if (gift) {
      const mem = gift.filter((l) => l.id === `flash-${who}`);
      ok(`${who}: three lines over the memory, captioned`, mem.length === 3 && mem.every((l) => /^Memory/.test(l.caption)), `${mem.length} · ${mem[0]?.caption}`);
      ok(`${who}: the toy is put down during the memory`, mem.every((l) => !l.held));
      const first = gift.findIndex((l) => l.id === `flash-${who}`);
      ok(`${who}: the toy is held up before it`, gift[first - 1]?.held === true);
      const after = gift.slice(first + 3);
      ok(`${who}: back to the room after it, toy up again`, after.length > 0 && after.every((l) => l.id === "") && after[0].held === true);
    }
  }
  // 2. The close scene, in its place. Labelled: day 5, trust as if earned, their tier 1 and 2 scenes heard.
  if ((await T("getDay")) < 5) { await T("setDay", 5); await z(900); for (let k = 0; k < 8 && (await T("getMode")) !== "play"; k++) { await p.keyboard.press("Enter"); await z(500); } }
  await T("setTrust", who, 90);
  await T("setFlag", `social:${who}:1`, true); await T("setFlag", `social:${who}:2`, true);
  for (const f of ["marcusSay", "outage:c2:done"]) await T("setFlag", f, true); // what Marcus's and Priya's close scenes wait for
  const place = await talkUntil(who, `place-${who}`, shots);
  ok(`${who}: the close scene happens in its place`, !!place);
  if (place) {
    const at = place.findIndex((l) => l.id === `place-${who}`);
    ok(`${who}: the hello is in the room, the scene in the place`, at > 0 && place[at - 1].id === "", place[at]?.caption);
    ok(`${who}: the place stays up to the end of the scene`, place.slice(at).every((l) => l.id === `place-${who}`));
  }
  // 3. The evening at theirs.
  if (hasToy) {
    const home = await talkUntil(who, `home-${who}`, shots);
    ok(`${who}: asks you round, and the evening plays`, !!home);
    if (home) {
      const at = home.findIndex((l) => l.id === `home-${who}`);
      ok(`${who}: invited at work first, then that evening`, at > 0 && home[at - 1].id === "" && /That evening/.test(home[at].caption), home[at]?.caption);
    }
    const flags = await T("getFlags");
    ok(`${who}: remembered as visited`, flags[`home:${who}`] === true);
  }
}
ok("no page errors", errs.length === 0, errs.join(" | ").slice(0, 300));
ok("paintings seen", shots.size === WHO.length * 3 - (WHO.includes("holt") ? 2 : 0), [...shots].join(","));
console.log(log.join("\n"));
await b.close();
