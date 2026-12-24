#!/usr/bin/env node
// Colt's plant (coltVoice.ts): every line Holt speaks, and every line about him, has a Colt version written by hand.
// The lines are collected by running the game's own content code over every state it branches on, so a new Holt
// line added later fails this test until Colt's version is written.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-colt-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "colt.mjs");
const mods = ["campaign", "content", "week", "socialScenes", "crewMoments", "floorTalks", "parlorPrizes", "coltVoice", "nightwatch/rotationScenes", "aftermath/words", "aftermath/pairWords", "aftermath/pairs", "aftermath/ownWords", "weekend/weekends", "weekend/coldWords", "weekend/talk"];
writeFileSync(entry, mods.map((f, i) => `export * as m${i} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const [K, C, W, S, CM, FT, PP, V, RS, AW, PW, PR, OW, WE, CW, WT] = mods.map((_, i) => M[`m${i}`]);

const HOLT = /Holt|Reggie|Reginald/;

/** Every text Holt says, or that names him, across the game's content. */
export function collect() {
  const said = new Set(); // spoken by Holt
  const about = new Set(); // someone else naming Holt
  const line = (l) => {
    if (!l) return;
    const holt = l.speaker === "Holt" || l.who === "holt";
    if (holt) said.add(l.text);
    else if (HOLT.test(l.text)) about.add(l.text);
    for (const c of l.choices ?? []) {
      if (holt) said.add(c.reply);
      else if (HOLT.test(c.reply)) about.add(c.reply);
      if (HOLT.test(c.label)) about.add(c.label);
    }
  };
  const ids = Object.keys(C.NPCS);
  const res = ["open", "caught", "hid"];
  for (const npc of ids)
    for (const day of [1, 2, 3, 4, 5])
      for (const first of [true, false])
        for (const log of res)
          for (const other of res)
            for (const culture of [0, 30])
              for (const returning of [false, true])
                for (const ending of [false, true])
                  for (const ended of ["a", "c"])
                    for (const hides of [0, 1, 3])
                      for (const extra of [{}, { holtBoard: true, holtVolume: true, elenaSecondEyes: true, tommySentence: true, priyaPeak: true, hid: true }]) {
                        const flags = { ...extra };
                        if (!first) flags[`${npc}Talked`] = true;
                        if (returning) flags["crew:returning"] = true;
                        const residue = { valve: other, tag: other, dose: other, log };
                        for (const wk of [{ catches: 5, reports: 2 }, { catches: 0, reports: 0 }])
                          C.talkLines(npc, flags, culture, "morning", day, "transferred", residue, ending, ended, { ...wk, hides, trust: 50 }).forEach(line);
                      }
  for (const npc of ids) for (const sc of S.SCENES[npc] ?? []) { sc.lines.forEach(line); if (HOLT.test(sc.known ?? "")) about.add(sc.known); }
  for (const m of CM.MOMENTS) { m.lines.forEach(line); if (HOLT.test(m.known ?? "")) about.add(m.known); }
  for (const t of FT.ALL_FLOOR_TALKS) {
    for (const cul of ["guarded", "respect", "comfort", "distrust", "fear"]) FT.floorLines(t, cul).forEach(line);
    for (const s of [t.scene, t.title, t.ask, t.trust?.label, t.trust?.reply, t.callout?.label, t.callout?.reply, t.says?.text]) if (s && HOLT.test(s)) about.add(s);
  }
  const days = [];
  for (const kind of ["pwr", "bwr", "pebble", "msr"]) for (const week of [1, 2, 3, 10]) for (const standDown of [false, true]) for (const d of W.WEEK) days.push(K.dayVariant(d, { week, plant: "colt", standDown: false, kind }), K.dayVariant(d, { week, plant: "holt", standDown, kind }));
  for (const d of days) {
    if (d.holt.startsWith("Holt: Last week ended") || /^Holt: (Yesterday people|I'm not counting|Every blank gets|Last day\.)/.test(d.holt)) continue; // stand-down: Holt's plant only
    said.add(d.holt);
    for (const s of [d.kicker, d.title, ...d.items, ...d.goals.map((g) => g.label)]) if (HOLT.test(s)) about.add(s);
  }
  for (const k of Object.keys(W.INCIDENTS)) for (const s of Object.values(W.INCIDENTS[k])) if (HOLT.test(s)) about.add(s);
  for (const hides of [0, 3]) for (const ended of ["a", "c", null])
    for (const f of [{}, { elenaSecondEyes: true }, { holtVolume: true }, { tommySentence: true }, { priyaPeak: true }, { delayPrompt: true }, { catchMiss: true }, { hid: true }]) {
      const t = W.eodNpcLine({ hides, ended, flags: f });
      if (HOLT.test(t)) (t.startsWith("Holt:") ? said : about).add(t);
    }
  for (const log of res) for (const flags of [{}, { holtBoard: true, elenaVan: true }].map((f) => ({ ...f, ...Object.fromEntries(ids.map((i) => [`${i}Talked`, true])) }))) for (const r of C.floorTies({ valve: log, tag: log, dose: log, log }, flags)) {
    if (HOLT.test(r.pair)) about.add(r.pair);
    if (HOLT.test(r.line)) about.add(r.line);
  }
  for (const trust of [0, 50]) { const t = C.relationLine("holt", {}, trust); if (t) about.add(t); }
  for (const n of [1, 2, 3, 4]) for (const again of [false, true]) for (const held of [false, true]) {
    const sc = RS.openerScene(n, again, { held, hides: held ? 0 : 3, trust: { holt: 50 }, returning: again });
    if (HOLT.test(sc.title)) about.add(sc.title);
    sc.lines.forEach(line);
  }
  // Every last night's accident. Whoever is speaking, what Holt says has a Colt version.
  for (const b of [AW.BRIEF_TRIP, AW.BRIEF_QUIET]) said.add(b.holt);
  const spill = (w, host, cleanHost) => {
    said.add(w.brief.holt);
    said.add(w.clean.brief.holt);
    for (const crew of [w.during, ...["owned", "slow"].map((k) => Object.fromEntries(Object.entries(w.mended).map(([n, v]) => [n, v[k]])))])
      for (const [npc, text] of Object.entries(crew)) {
        if (npc === "holt") said.add(text);
        else if (HOLT.test(text)) about.add(text);
      }
    if (host === "holt") {
      for (const [t] of w.rope.lines) said.add(t);
      for (const t of [w.rope.owned, w.rope.dodged, w.rope.again, w.rope.late, w.rope.after.owned, w.rope.after.dodged]) said.add(t);
    }
    if (cleanHost === "holt") for (const t of [...w.clean.lines.map(([x]) => x), w.clean.yes.reply, w.clean.no.reply]) said.add(t);
    // What the screens say about him: the card, the list, the jobs, the turnover, the lot at dawn.
    for (const t of [w.out, w.kept, w.shut, w.still, w.open, w.tell, w.back, w.clean.shut, w.clean.tell, w.dawn, w.headline, w.why, w.again, ...w.events]) if (HOLT.test(t)) about.add(t);
  };
  for (let week = 1; week <= 10; week++) for (const site of ["pwr", "bwr", "pebble", "msr"]) {
    const w = PW.pairWords(week, site);
    const p = PR.pairOf(week);
    spill(w, p.host.npc, p.who);
    spill(OW.ownWords(week, site), PR.ownOf(week).host.npc, PR.ownOf(week).host.npc);
    if (p.who === "holt") {
      for (const [t, , who] of w.seed.lines) if (!who) said.add(t);
      for (const t of [w.seed.speak.reply, w.seed.let.reply, ...w.thanks.fixed, ...w.thanks.caught]) said.add(t);
    }
    for (const t of Object.values(w.hand)) if (HOLT.test(t)) about.add(t);
  }
  for (const t of [...Object.values(CW.NEVER_TOLD), ...Object.values(AW.CLEAN_DAWN), ...Object.values(AW.CLEAN_HEADLINE)]) if (HOLT.test(t)) about.add(t);
  about.add(PP.NO_TOY_FOR_HOLT);
  about.add(C.NPCS.holt.name);
  about.add(C.NPCS.holt.note);
  said.add(C.NPCS.holt.meet);
  about.add(C.NPC_INTRO.holt.who);
  said.add(C.NPC_INTRO.holt.beat);
  // Day 1, met room by room (content.ts ROOM_INTROS), and the call on Valve 14 (VALVE_CALL).
  for (const it of C.ROOM_INTROS) {
    if (HOLT.test(it.beat.kicker)) about.add(it.beat.kicker);
    if (HOLT.test(it.beat.title) || it.who === "holt") about.add(it.beat.title);
    for (const ex of it.beat.exchanges) {
      if (it.who === "holt" && !it.beat.you && !ex.you) said.add(ex.line);
      else if (HOLT.test(ex.line)) about.add(ex.line);
    }
    (it.talk ?? []).forEach(line);
  }
  for (const k of ["report", "peer", "hide"]) {
    C.VALVE_CALL.after[k].forEach(line);
    for (const t of [C.VALVE_CALL[k].label, C.VALVE_CALL[k].note]) if (HOLT.test(t)) about.add(t);
  }
  for (const t of [C.VALVE_CALL.waitHolt, C.VALVE_CALL.waitElena]) if (HOLT.test(t)) about.add(t);
  said.delete(undefined);
  return { said: [...said].filter(Boolean), about: [...about].filter(Boolean) };
}

const all = collect();

test("every line Holt speaks has its own Colt line, written by hand", () => {
  const missing = all.said.filter((t) => !V.coltWritten(t));
  assert.deepEqual(missing, [], `${missing.length} Holt lines with no Colt version`);
});

test("every line about Holt is rewritten or marked as a plain name swap", () => {
  const missing = all.about.filter((t) => !V.coltWritten(t) && !V.NAME_SWAP_OK.includes(t));
  assert.deepEqual(missing, [], `${missing.length} lines about Holt with no Colt version`);
});

test("Colt's lines never name Holt, and Holt's plant is untouched", () => {
  for (const t of [...all.said, ...all.about]) {
    assert.equal(V.plantText(t, "holt"), t);
    const c = V.plantText(t, "colt");
    assert.doesNotMatch(c, HOLT, `still names Holt: ${c}`);
  }
});

test("Colt is a different man, not Holt with a new name", () => {
  const same = all.said.filter((t) => V.plantText(t, "colt").replace(/Colt|Russ(ell)?/g, "Holt") === t);
  assert.ok(same.length <= 3, `too many of Holt's own lines kept word for word: ${same.join(" | ")}`);
});

test("his morning briefs fit the painted page too", () => {
  for (const t of all.said.filter((x) => x.startsWith("Holt: ")).map((x) => V.plantText(x, "colt")).filter((x) => x.startsWith("Colt: "))) assert.ok(t.length <= 118, `${t.length}: ${t}`);
  for (let week = 1; week <= 10; week++) for (const site of ["pwr", "bwr", "pebble", "msr"]) for (const w of [PW.pairWords(week, site), OW.ownWords(week, site)]) for (const b of [w.brief, w.clean.brief]) {
    const t = V.plantText(b.holt, "colt");
    assert.ok(t.length <= 102 && !/[!—–]/.test(t), `${t.length}: ${t}`);
  }
});

test("Colt has his own weekends and his own way of being cross, and neither is Holt's", () => {
  const texts = (lines) => (lines ?? []).flatMap((l) => [l.text, ...(l.choices ?? []).map((c) => c.reply)]);
  const all2 = (plant) => {
    const out = [];
    for (let week = 2; week <= 10; week++) for (const close of [true, false]) out.push(...texts(WT.weekendLines("holt", week, close, plant)));
    for (const issue of ["log", "half", "trust"]) out.push(...texts(WT.coldLines("holt", issue, 1, {}, plant)));
    out.push(...texts(WT.coldLines("holt", "log", 1, { "cold:leave:holt:1": true }, plant)));
    return out;
  };
  const holt = new Set(all2("holt"));
  for (const t of all2("colt")) {
    assert.ok(!holt.has(t), t);
    assert.doesNotMatch(V.plantText(t, "colt"), HOLT);
  }
  // And nobody else's weekend names the director, so it reads the same at either plant.
  for (const who of ["mabel", "elena", "tommy", "marcus", "priya", "jordan"]) for (const w of WE.WEEKENDS[who]) assert.doesNotMatch(JSON.stringify(w), HOLT);
});

test("the leftover map entries all point at a real line (nothing stale)", () => {
  const known = new Set([...all.said, ...all.about, ...V.EXTRA_KEYS]);
  const stale = Object.keys(V.COLT_LINES).filter((k) => !known.has(k));
  assert.deepEqual(stale, []);
});

if (process.env.DUMP_COLT) writeFileSync(process.env.DUMP_COLT, JSON.stringify(all, null, 2));
