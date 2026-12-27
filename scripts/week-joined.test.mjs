/**
 * The week, joined up (the owner, 26 December 2026): you can stand in front of everybody, a talk is a talk and not one
 * line, every talk looks the same, one day knows about the day before, and Mabel's parlor is open every evening.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-joined-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
const read = (p) => readFileSync(join(root, "src/game", p), "utf8");
writeFileSync(join(dir, "in.ts"), `export * as S from ${g("sim.ts")};
export * as M from ${g("flow/model.ts")};
export * as P from ${g("flow/plan.ts")};
export * as D from ${g("flow/days.ts")};
export * as E from ${g("flow/monday.ts")};
export * as T from ${g("flow/weekTalk.ts")};
export * as L from ${g("flow/lakeTalk.ts")};
export * as H from ${g("flow/settle.ts")};
export * as B from ${g("flow/standBy.ts")};
export * as R from ${g("flow/roomToTalk.ts")};
export * as W from ${g("week.ts")};
export * as C from ${g("content.ts")};
export * as V from ${g("coltVoice.ts")};
`);
const out = join(dir, "joined.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" } });
const { S, M, P, D, E, T, L, H, B, R, W, C, V } = await import(out);

const PEOPLE = ["priya", "tommy", "jordan", "marcus", "holt", "mabel", "elena"];
const PARTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const CALLS = ["told", "wrote", "left"];
const strings = (v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

// ---------------------------------------------------------------------------------------------------------------
// You can stand in front of everybody

const state = S.createState();
const solid = (room, crowd = []) => (x, y) => S.solidAt(x, y, state, room, false) || crowd.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < 196);
/** Everywhere you can walk to from here, on a 4 pixel grid. */
function walkable(room, starts, crowd) {
  const no = solid(room, crowd), { w, h } = C.ROOMS[room], seen = new Set(), q = [];
  const add = (x, y) => { const k = `${x},${y}`; if (x >= 0 && y >= 0 && x <= w && y <= h && !seen.has(k) && !no(x, y)) { seen.add(k); q.push([x, y]); } };
  for (const [x, y] of starts) add(Math.round(x / 4) * 4, Math.round(y / 4) * 4);
  while (q.length) { const [x, y] = q.pop(); add(x + 4, y); add(x - 4, y); add(x, y + 4); add(x, y - 4); }
  return [...seen].map((k) => k.split(",").map(Number));
}
/** The floor just inside a doorway. */
const inside = (room, door) => {
  const r = door.rect, out = [], no = solid(room);
  for (let x = r.x - 40; x <= r.x + r.w + 40; x += 4) for (let y = r.y - 40; y <= r.y + r.h + 40; y += 4) if (!no(x, y)) out.push([x, y]);
  return out;
};

test("Friday: they are along the shore, you can walk to each of them, and there's room to stand in front", () => {
  const crowd = PEOPLE.map((id) => ({ id, ...W.SHORE[id] }));
  const floor = walkable("gate", [[W.DUSK_SPAWN.x, W.DUSK_SPAWN.y]], crowd);
  assert.ok(floor.length > 500, "you come out onto open ground");
  for (const n of crowd) {
    assert.ok(!solid("gate")(n.x, n.y), `${n.id} is standing in something`);
    assert.ok(floor.some(([x, y]) => (x - n.x) ** 2 + (y - n.y) ** 2 < 784), `nobody can get to ${n.id}`);
    const front = n.id === "elena" ? [n.x + 28, n.y] : [n.x, n.y + 42];
    assert.ok(!solid("gate", crowd)(...front) && floor.some(([x, y]) => Math.hypot(x - front[0], y - front[1]) < 6), `no room in front of ${n.id}`);
    for (const m of crowd) if (m !== n) assert.ok(Math.hypot(m.x - n.x, m.y - n.y) >= 50, `${n.id} and ${m.id} are in each other's way`);
    // Not under a lamp post, which is drawn over whoever is behind it.
    for (const lamp of C.ROOMS.gate.props.filter((p) => p.kind === "lamp")) assert.ok(Math.abs(lamp.rect.x + 8 - n.x) >= 18, `${n.id} is behind a lamp`);
  }
  // And it's the water, not the strip of grass behind Unit 1.
  for (const n of crowd) assert.ok(n.x < 800 && (n.id === "elena" || n.y < 130), n.id);
});

test("Friday: who comes depends on the week, and the notebook only names who is there and still waiting", () => {
  const s = S.createState();
  Object.assign(s, { day: 5, shuffleDone: true, ended: "a", room: "gate", residue: { valve: "caught", tag: "caught", dose: "hid", log: "caught" } });
  Object.assign(s.flags, { [M.F.on]: true, endingWalk: true });
  assert.deepEqual(H.byTheLake(s), ["tommy", "holt", "mabel", "elena"]);
  assert.match(H.lakeNote(s), /Tommy, Holt, Mabel and Elena/);
  for (const id of ["tommy", "holt", "mabel"]) s.flags[H.lakeKey(id)] = true;
  assert.match(H.lakeNote(s), /Say good night to Elena\.$/);
  s.flags[H.lakeKey("elena")] = true;
  assert.match(H.lakeNote(s), /That's everybody/);
  s.ended = "c";
  assert.deepEqual(H.byTheLake(s), ["jordan", "mabel"]);
});

test("every day of every week, nobody is standing where you can't get to them", () => {
  const bad = new Set();
  for (const part of [1, ...PARTS]) for (const day of [1, 2, 3, 4, 5]) {
    const flags = { [M.F.on]: true, plantEntered: true, [M.F.elena]: true, ...(part > 1 ? { [`cw:${part}`]: true } : {}) };
    for (const inHall of [false, true]) {
      const pins = M.flowPins({ day, room: "corridor", flags: { ...flags, ...(inHall ? { [M.dk(5, "inside")]: true } : {}) }, residue: {}, incidentResolved: false, plant: { type: "pwr" } });
      for (const [id, n] of Object.entries(pins)) {
        if (n.x < 0) continue; // you haven't met them yet
        const others = Object.values(pins).filter((m) => m !== n && m.room === n.room);
        const floor = walkable(n.room, C.ROOMS[n.room].doors.flatMap((d) => inside(n.room, d)), [n, ...others]);
        if (!floor.some(([x, y]) => (x - n.x) ** 2 + (y - n.y) ** 2 < 784)) bad.add(`part ${part} day ${day}: ${id} in ${n.room} at ${n.x},${n.y}`);
      }
    }
  }
  // Elena is out on the lot in week 1, by the plant door or by her van, depending on Monday.
  for (const valve of ["caught", "hid"]) {
    const n = W.occupancyOverlay(3, "elena", { valve }, false, null, false, false);
    const floor = walkable("gate", inside("gate", C.ROOMS.gate.doors[0]), [n]);
    if (!floor.some(([x, y]) => (x - n.x) ** 2 + (y - n.y) ** 2 < 784)) bad.add(`elena on the lot, valve ${valve}`);
  }
  assert.deepEqual([...bad], []);
});

test("whoever has something to say comes and stands beside you, whichever door you came in by", () => {
  for (const room of ["cafe", "gate", "corridor", "control", "engineering", "maintenance", "breakroom", "reactor"]) for (const door of C.ROOMS[room].doors) {
    const no = solid(room), r = door.rect, mid = [r.x + r.w / 2, r.y + r.h / 2];
    const side = r.w > r.h ? (mid[1] < C.ROOMS[room].h / 2 ? "down" : "up") : mid[0] < C.ROOMS[room].w / 2 ? "right" : "left";
    const you = { x: mid[0] + (side === "right" ? 34 : side === "left" ? -34 : 0), y: mid[1] + (side === "down" ? 30 : side === "up" ? -30 : 6), facing: side };
    if (no(you.x, you.y)) continue;
    const spot = B.standBy(you, no);
    assert.ok(spot, `${room}, from ${door.to}: nowhere to stand`);
    const far = Math.hypot(spot.x - you.x, spot.y - you.y);
    assert.ok(!no(spot.x, spot.y) && far >= 36 && far <= 64, `${room}, from ${door.to}: ${JSON.stringify(spot)}`);
    assert.equal(spot.face, Math.abs(spot.x - you.x) > 1 ? (spot.x > you.x ? "left" : "right") : spot.y < you.y ? "down" : "up", "they face you");
  }
});

test("whoever came over to talk steps out of your way, and only when you walk at them", () => {
  const open = () => false;
  for (const [gx, gy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    // Walk straight at them at a player's pace. Nobody ends up inside anybody, and you get past in about a second.
    const you = { x: 100, y: 100 };
    let them = { x: 100 + gx * 44, y: 100 + gy * 44 };
    let frames = 0;
    for (; frames < 120 && (you.x - 100) * gx + (you.y - 100) * gy < 70; frames++) {
      them = B.stepAside(you, { x: gx, y: gy }, them, 130 / 60, open) ?? them;
      const x = you.x + gx * 1.5, y = you.y + gy * 1.5;
      if ((x - them.x) ** 2 + (y - them.y) ** 2 >= 196) Object.assign(you, { x, y });
    }
    assert.ok(frames < 100, `stuck going ${gx},${gy}`);
  }
  assert.equal(B.stepAside({ x: 100, y: 100 }, { x: -1, y: 0 }, { x: 130, y: 100 }, 2, open), null, "you're walking away");
  assert.equal(B.stepAside({ x: 100, y: 100 }, { x: 0, y: 0 }, { x: 110, y: 100 }, 2, open), null, "you're standing still");
});

test("you never talk from on top of somebody, and E reaches a step ahead of you but not behind", () => {
  const open = () => false;
  for (const [dx, dy] of [[0, 20], [0, -20], [6, 26], [-22, 4], [18, 0]]) {
    const at = R.roomToTalk({ x: 100 + dx, y: 100 + dy }, { x: 100, y: 100 }, open);
    assert.ok(at && (Math.abs(at.x - 100) >= 26 || Math.abs(at.y - 100) >= 40), `${dx},${dy}`);
  }
  assert.equal(R.roomToTalk({ x: 140, y: 100 }, { x: 100, y: 100 }, open), null, "far enough already");
  const n = { id: "tommy", x: 100, y: 60 };
  assert.equal(R.inFront({ x: 100, y: 100, facing: "up" }, [n]), n);
  assert.equal(R.inFront({ x: 100, y: 100, facing: "down" }, [n]), null);
  assert.equal(R.inFront({ x: 100, y: 130, facing: "up" }, [n]), null);
});

// ---------------------------------------------------------------------------------------------------------------
// A talk, not a line

const past = (call, last = null) => ({ calls: { 1: call, 2: call, 3: call, 4: call }, last });
const clean = (t, max, where) => {
  assert.doesNotMatch(t, /[—–]/, `${where}: ${t}`);
  if (!/^Go see it!/.test(t)) assert.ok(!t.includes("!"), `${where}: ${t}`);
  assert.ok(t.length <= max, `${where}, ${t.length}: ${t}`);
};
const OUT = { 2: ["mabel", "elena", "holt", "tommy"], 3: ["mabel", "elena", "holt", "tommy", "marcus"], 4: ["mabel", "elena", "holt", "tommy", "marcus", "jordan"], 5: PEOPLE };

test("week 1: everybody you pass says something, you answer, and they answer you", () => {
  for (const day of [2, 3, 4, 5]) for (const id of OUT[day]) for (const call of CALLS) for (const last of [null, "tommy", "marcus", "jordan", "elena", "holt", "mabel"]) {
    const talk = T.smallTalk(day, id, past(call, last));
    assert.ok(talk, `day ${day}: ${id} has nothing to say`);
    const asks = talk[talk.length - 1].choices;
    assert.equal(asks.length, 2, `day ${day} ${id}`);
    assert.notEqual(asks[0].reply, asks[1].reply);
    for (const t of [...talk.map((l) => l.text), ...asks.flatMap((c) => [c.label, c.reply])]) { assert.ok(t, `day ${day} ${id} ${call}: an empty line`); clean(t, 125, `day ${day} ${id}`); }
    assert.ok(asks.every((c) => c.label.length <= 60), id);
  }
});

test("rule 1 still holds: nobody you pass names the problem", () => {
  const NAMES = { 2: /IN SERVICE|2A.*(tag|lock)|(tag|lock).*2A/i, 3: /sticker.*(40|forty)|milli|micro|\bunit\b/i, 4: /03:00|three o'clock|nobody (signed|at the desk)|\bblank\b/i };
  for (const day of [2, 3, 4]) for (const id of OUT[day]) for (const call of CALLS) for (const t of strings(T.smallTalk(day, id, past(call)))) assert.doesNotMatch(t, NAMES[day], `day ${day} ${id}`);
  for (const day of [2, 3, 4]) for (const t of strings(T.BEAT_ASK[day])) assert.doesNotMatch(t, NAMES[day], `day ${day}`);
});

test("the morning knows about the evening, and Holt knows about the note", () => {
  for (const day of [2, 3, 4, 5]) {
    for (const e of M.evenings("left", day - 1)) for (const call of CALLS) { const t = T.mabelSaw(day, e.id, call); assert.ok(t, `day ${day}: Mabel didn't notice ${e.id}`); clean(t, 125, `day ${day}`); }
    const said = CALLS.map((c) => T.holtKnows(day, c));
    assert.equal(new Set(said).size, 3, `day ${day}: Holt says the same thing whatever you did`);
    for (const t of said) clean(t, 125, `day ${day}`);
  }
  for (const who of [...PEOPLE, "home"]) {
    const week = [2, 3, 4, 5].map((day) => T.mabelSawLater(3, day, who));
    assert.ok(new Set(week.slice(0, 3)).size === 3, `${who}: the same words two mornings running`);
    for (const t of week) clean(t, 125, who);
  }
});

test("by the lake: four lines at least, something for you to say, and good night, in every week", () => {
  for (const npc of PEOPLE) for (const call of CALLS) for (const held of [true, false]) {
    if (!held && !["mabel", "jordan"].includes(npc)) continue;
    const talk = L.lakeTalk({ npc, held, call, line: "What sim says." });
    assert.ok(talk.length >= 3 && talk.length <= 5, `${npc}: ${talk.length}`);
    assert.equal(talk.filter((l) => l.choices).length, 1);
    assert.ok(!talk[talk.length - 1].choices, "it ends with good night");
    for (const t of talk.flatMap((l) => [l.text, ...(l.choices ?? []).flatMap((c) => [c.label, c.reply])])) clean(t, 165, `week 1 ${npc}`);
  }
  for (const part of PARTS) for (const npc of PEOPLE) {
    const answers = L.LAKE_WEEKS[part][npc];
    const talk = L.lakeTalk({ npc, held: true, call: "told", line: "" }, { open: "Their line.", answers });
    assert.deepEqual([talk.length, talk[1].choices.length], [3, 2], `part ${part} ${npc}`);
    for (const t of strings(answers)) clean(t, 165, `part ${part} ${npc}`);
  }
  const every = PARTS.flatMap((p) => Object.values(L.LAKE_WEEKS[p]).flatMap((w) => [w.ask[0][1], w.ask[1][1], w.bye]));
  assert.equal(new Set(every).size, every.length, "nobody gives you the same answer in two weeks");
});

test("what he says by the lake has a Colt version, and it isn't the same words", () => {
  for (const part of PARTS) for (const t of [...L.LAKE_WEEKS[part].holt.ask.map((a) => a[1]), L.LAKE_WEEKS[part].holt.bye]) assert.notEqual(V.plantText(t, "colt"), t, t);
  for (const day of [2, 3, 4, 5]) for (const t of [...CALLS.map((c) => T.holtKnows(day, c)), ...T.BEAT_ASK[day].holt.map((a) => a[1])]) assert.notEqual(V.plantText(t, "colt"), t, t);
});

test("week 1's evenings ask you something, whoever you spend them with", () => {
  for (const day of [1, 2, 3, 4]) for (const call of CALLS) for (const e of M.evenings(call, day)) {
    if (!e.open || e.id === "home") continue;
    const lines = day === 1 ? E.eveningScene(e.id, call) : D.laterEvening(day, e.id, call);
    const ask = lines.find((l) => l.ask)?.ask;
    assert.ok(ask && ask.length === 2, `day ${day} ${e.id} ${call}`);
    for (const t of strings(ask)) clean(t, 125, `day ${day} ${e.id}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// One format, and no black screens between

test("there is one talk box, and the mornings, the floor and the evenings all use it", () => {
  const app = read("GameApp.tsx"), flow = read("flow/FlowScreens.tsx");
  assert.equal((app.match(/<TalkBox/g) ?? []).length, 1);
  assert.equal((flow.match(/<TalkBox/g) ?? []).length, 1);
  const steps = app.slice(app.indexOf("const weekStep ="), app.indexOf("const loop = (now"));
  assert.ok(!/startRoomBeat\(/.test(steps), "no day of the flow cuts to the framed picture on black");
  assert.ok((steps.match(/talkBeat\(/g) ?? []).length >= 8);
  assert.ok(!/LaterCard/.test(app + flow), "half past three isn't a black screen of its own");
});

test("Mabel's parlor is open every evening from Monday, before and after whoever you spend it with", () => {
  const app = read("GameApp.tsx"), flow = read("flow/FlowScreens.tsx");
  const evening = app.slice(app.indexOf("function FlowEvening("), app.indexOf("const DESIGN_WORD"));
  // The one thing that shuts it is a rope across the door.
  assert.equal((evening.match(/onParlor=\{parlorShut \? undefined : onParlor\}/g) ?? []).length, 2);
  assert.match(app, /onParlor=\{\(\) => \{ openArcade\(s, "eod"\)/);
  assert.match(flow, /testId = "eve-parlor"/);
  assert.match(flow, /testId="dusk-parlor"/);
  // It's the first thing on the card, over the people, and it says that it doesn't use the evening up.
  const card = flow.slice(flow.indexOf("export function EveningCard("), flow.indexOf("export function EveningScene("));
  assert.ok(card.indexOf("<ParlorDoor") < card.indexOf("list.filter((o) => o.open || !late)"), "the arcade comes before the people");
  assert.match(flow, /doesn't use up your evening/);
  // Staying late with somebody costs you the other visits. They aren't listed as a row of grey buttons.
  assert.match(card, /list\.filter\(\(o\) => o\.open \|\| !late\)/);
});

test("a game you picked off the arcade's list gives you the list back, and it's open between nights too", () => {
  const app = read("GameApp.tsx"), nights = read("NightWatch.tsx"), hall = read("Arcade.tsx");
  assert.match(app, /if \(hall\) openArcade\(s, from\);/);
  assert.match(app, /if \(fromHall\.current\) openArcade\(s, from\);/);
  assert.match(nights, /testId="night-parlor"/);
  assert.match(nights, /if \(playing\) return null;/);
  assert.ok(hall.indexOf('id: "after"') < hall.indexOf('id: "unit"'), "the ones for after a shift are at the top");
});

test("the van closes the week with E, and says so once if somebody is still waiting", () => {
  const app = read("GameApp.tsx");
  const van = app.slice(app.indexOf("// The van closes the week."), app.indexOf("const talkTo = s.mode"));
  assert.match(van, /nearId === "commute"/);
  assert.match(van, /tryCloseShift\(s\)/);
  assert.match(van, /still down by the water/);
});

test("one day goes into the next: the sun comes up with the day's name on it, and nobody talks over it", () => {
  const app = read("GameApp.tsx"), sun = read("flow/Sunrise.tsx");
  assert.match(app, /nextDay\(s\);\s+if \(flowOn\(s\)\) \{\s+sunriseRef\.current = true;/);
  const step = app.slice(app.indexOf("const weekStep ="), app.indexOf("const beat = beatOf(s);", app.indexOf("const weekStep =")));
  assert.match(step, /if \(sunriseRef\.current\) \{[^}]+return;/);
  assert.match(sun, /title-dawn/);
  assert.match(sun, /"Space", "Enter", "KeyE", "Escape"/);
});

test("week 1 shows you nobody who isn't in the room, and whoever's day it is doesn't tell stories first", () => {
  const app = read("GameApp.tsx"), social = read("social.ts");
  assert.match(app, /if \(who === owner && talk\) s\.dialogue = \[\{ \.\.\.talk\[0\], choices: undefined \}\];\s+else addScene\(s, false, \[\]\);/);
  assert.match(social, /beside && !beside\.includes\(due\.with\) \? null : due/);
});
