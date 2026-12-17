#!/usr/bin/env node
// Day 1 introductions play as room transitions (src/game/roomIntro.ts, content.ts ROOM_INTROS), and Valve 14's call
// is set up by them (content.ts VALVE_CALL). These are the rules GameApp runs the overlay by.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-room-intro-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "room-intro.mjs");
const mods = ["roomIntro", "content", "week", "crewCarry", "coltVoice", "sim", "pxFont", "introPaint"];
writeFileSync(entry, mods.map((f, i) => `export * as m${i} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(
  process.env.ESBUILD ?? "npx",
  [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"],
  { encoding: "utf8", cwd: root },
);
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const [R, C, W, K, V, S, F, P] = mods.map((_, i) => M[`m${i}`]);

// A fresh week after the builder: sim.ts finishBuilder has already set priyaTalked.
const fresh = () => ({ priyaTalked: true });
const due = (room, flags, here, day = 1) => R.roomIntroDue({ day, room, flags, here })?.id ?? null;

test("each person is met the first time you walk into their room on day 1", () => {
  assert.equal(due("cafe", fresh(), ["mabel"]), "mabel");
  assert.equal(due("gate", fresh(), ["elena"]), "elena");
  assert.equal(due("control", fresh(), ["holt"]), "holt");
  assert.equal(due("engineering", fresh(), ["marcus", "priya"]), "marcus");
  assert.equal(due("breakroom", fresh(), ["jordan"]), "jordan");
  assert.equal(due("reactor", fresh(), ["priya"]), "priya");
  assert.equal(due("maintenance", fresh(), ["tommy"]), "tommy");
});

test("nobody is met twice", () => {
  assert.equal(due("cafe", { ...fresh(), mabelTalked: true }, ["mabel"]), null);
  assert.equal(due("cafe", { ...fresh(), "intro:mabel": true }, ["mabel"]), null);
  // Priya's talked flag comes from the builder, so only her own beat counts.
  assert.equal(due("reactor", { ...fresh(), "intro:priya": true }, ["priya"]), null);
});

test("someone not in the room is not met there", () => {
  assert.equal(due("breakroom", fresh(), []), null);
  assert.equal(due("engineering", fresh(), ["marcus"], 1), "marcus");
  assert.equal(due("engineering", fresh(), ["priya"], 1), null);
});

test("the door plays on the way into the plant, before Holt", () => {
  assert.equal(due("corridor", fresh(), []), "door");
  assert.equal(due("corridor", { ...fresh(), holtTalked: true }, []), null);
  assert.equal(due("corridor", { ...fresh(), "intro:door": true }, []), null);
});

test("Tommy can wait until day 2; Mabel, Elena, the door and Holt are day 1 only", () => {
  assert.equal(due("maintenance", fresh(), ["tommy"], 2), "tommy");
  assert.equal(due("cafe", fresh(), ["mabel"], 2), null);
  assert.equal(due("control", fresh(), ["holt"], 2), null);
  assert.equal(due("maintenance", fresh(), ["tommy"], 3), null);
});

test("a returning week meets nobody again", () => {
  const back = { ...fresh(), [K.RETURNING_FLAG]: true };
  for (const [room, who] of [["cafe", "mabel"], ["corridor", null], ["reactor", "priya"]]) assert.equal(due(room, back, who ? [who] : []), null);
  assert.deepEqual(R.introPinsFor(1, back), {});
});

test("on day 1 the people not yet met wait in their rooms, and only until met", () => {
  const pins = R.introPinsFor(1, fresh());
  assert.deepEqual(Object.keys(pins).sort(), ["holt", "jordan", "mabel", "marcus", "priya", "tommy"]);
  assert.equal(pins.priya.room, "reactor");
  assert.equal(pins.jordan.room, "breakroom");
  const met = R.introPinsFor(1, { ...fresh(), jordanTalked: true, "intro:priya": true });
  assert.equal(met.jordan, undefined);
  assert.equal(met.priya, undefined);
  assert.deepEqual(R.introPinsFor(2, fresh()), {});
});

test("week.ts places a pinned person in their intro room, and night and dusk still win", () => {
  const residue = { valve: "open", tag: "open", dose: "open", log: "open" };
  W.setIntroPins(R.introPinsFor(1, fresh()));
  assert.equal(W.occupancyOverlay(1, "priya", residue, false, null, false, false)?.room, "reactor");
  assert.equal(W.occupancyOverlay(1, "jordan", residue, false, null, false, false)?.room, "breakroom");
  assert.equal(W.occupancyOverlay(1, "mabel", residue, true, "a", false, false)?.room, "gate");
  W.setIntroPins({});
  assert.equal(W.occupancyOverlay(1, "priya", residue, false, null, false, false), undefined);
});

test("bootPlay-style setups mark every beat seen", () => {
  const f = fresh();
  R.markIntrosSeen(f);
  for (const it of C.ROOM_INTROS) assert.equal(f[R.introFlag(it.id)], true);
  assert.equal(due("reactor", f, ["priya"]), null);
});

test("a carried-on talk is a copy: a reply spliced in never reaches the content", () => {
  const src = C.ROOM_INTROS.find((it) => it.id === "mabel").talk;
  const copy = R.copyLines(src);
  copy.splice(1, 0, { speaker: "Mabel", text: "spliced" });
  copy[3].choices[0].reply = "changed";
  assert.notEqual(src[1].text, "spliced");
  assert.notEqual(src[2].choices[0].reply, "changed");
});

test("Valve 14 waits for Holt to hand over the board, and for Elena", () => {
  assert.equal(R.valveWait({}), "holt");
  assert.equal(R.valveWait({ holtTalked: true }), "elena");
  assert.equal(R.valveWait({ holtTalked: true, elenaTalked: true }), null);
  for (const id of ["board", "valve", "shift-log", "dose"]) assert.ok(R.VALVE_JOB_IDS.includes(id));
});

test("the call is read from what resolveIncident counted", () => {
  const z = { reports: 0, catches: 0, hides: 0 };
  assert.equal(R.valveCall(z, { reports: 1, catches: 1, hides: 0 }), "report");
  assert.equal(R.valveCall(z, { reports: 0, catches: 1, hides: 0 }), "peer");
  assert.equal(R.valveCall(z, { reports: 0, catches: 0, hides: 1 }), "hide");
  assert.equal(R.valveCall(z, z), null);
});

test("the valve card names the people the intros set up, and each answer ends with them", () => {
  assert.match(C.VALVE_CALL.peer.label, /Elena/);
  assert.match(C.VALVE_CALL.report.label, /Holt/);
  const speakers = (k) => C.VALVE_CALL.after[k].map((l) => l.speaker).filter(Boolean);
  assert.deepEqual([...new Set(speakers("peer"))], ["Elena"]);
  assert.deepEqual([...new Set(speakers("report"))], ["Holt"]);
  assert.deepEqual([...new Set(speakers("hide"))], ["Jordan"]);
  for (const k of ["report", "peer", "hide"]) {
    const n = C.VALVE_CALL.after[k].length;
    assert.ok(n >= 2 && n <= 3, `${k}: ${n} lines`);
    for (const l of C.VALVE_CALL.after[k]) assert.ok(l.text.length <= 120, `too long: ${l.text}`);
  }
});

test("the intros carry the setup: Mabel, Elena, Marcus and Holt each point at it", () => {
  const all = (id) => {
    const it = C.ROOM_INTROS.find((x) => x.id === id);
    return [...it.beat.exchanges.map((e) => e.line), ...(it.talk ?? []).map((l) => l.text)].join(" ");
  };
  assert.match(all("mabel"), /night operator/);
  assert.match(all("elena"), /handovers are where things slip/);
  assert.match(all("marcus"), /don't pick the polite one/);
  assert.match(all("holt"), /Board A/);
});

test("every beat title fits the title row, at either plant (44 characters is the longest that fits)", () => {
  for (const beat of [...C.INTRO, ...C.ROOM_INTROS.map((it) => it.beat)]) {
    for (const plant of ["holt", "colt"]) {
      const t = V.plantText(beat.title, plant);
      assert.ok(t.length <= 44, `${plant}: ${t} (${t.length})`);
    }
  }
});

// Fixes from the review of Grok's sweep (14 December 2026).

test("after a report Holt sends Elena, so she doesn't thank you for calling her over; after a peer-check she does", () => {
  const residue = { valve: "caught", tag: "open", dose: "open", log: "open" };
  const say = (flags) => C.talkLines("elena", { elenaTalked: true, ...flags }, 0, "morning", 1, null, residue, false, null).map((l) => l.text).join(" ");
  assert.doesNotMatch(say({}), /calling me over/);
  assert.match(say({ elenaSecondEyes: true }), /calling me over/);
});

test("day 2 asks for an Academy module without saying you skipped one", () => {
  const item = W.dayDef(2).items.find((t) => /Academy/.test(t));
  assert.ok(item);
  assert.doesNotMatch(item, /skipped/);
});

test("maintenance: the low pipe under the north door can be stepped over; the run west of the door stays solid", () => {
  const s = { room: "cafe" };
  for (let y = 20; y <= 100; y += 4) assert.equal(S.solidAt(160, y, s, "maintenance", false), false, `blocked at (160, ${y})`);
  assert.equal(S.solidAt(100, 88, s, "maintenance", false), true, "the pipe run west of the door");
  assert.equal(S.solidAt(184, 120, s, "maintenance", false), true, "the drop below the corner");
});

test("reactor hall: the west door to Control has a lane above and below the valve post", () => {
  const s = { room: "cafe" };
  for (const y of [100, 145]) for (let x = 20; x <= 130; x += 4) assert.equal(S.solidAt(x, y, s, "reactor", false), false, `blocked at (${x}, ${y})`);
  assert.equal(S.solidAt(88, 124, s, "reactor", false), true, "the valve post");
  assert.equal(S.solidAt(48, 170, s, "reactor", false), true, "the cabinet's feet");
});

// Fixes from Grok's review (17 December 2026).

test("the pixel fonts draw every character of the day cards and the beat cards (no '?' for a dash)", () => {
  assert.equal(F.fontSafe("Maintenance wing — hang it"), "Maintenance wing - hang it");
  const has3 = (t) => [...F.fontSafe(P.bitmapPhrase(t)).toUpperCase()].filter((ch) => !(ch in F.G3));
  const has5 = (t) => [...F.fontSafe(t).toUpperCase()].filter((ch) => ch !== " " && !(ch in F.G5));
  for (let d = 1; d <= 5; d++) {
    const day = W.dayDef(d);
    for (const t of [...day.items, day.title]) assert.deepEqual(has3(t), [], `day ${d}: ${t}`);
  }
  for (const beat of [...C.INTRO, ...C.ROOM_INTROS.map((it) => it.beat)]) {
    assert.deepEqual(has3(P.dashKicker(beat.kicker)), [], beat.kicker);
    // The 5x7 title font has no apostrophe; a missing glyph there is drawn as a space, never as "?".
    assert.deepEqual(has5(beat.title).filter((ch) => ch !== "'"), [], beat.title);
  }
});
