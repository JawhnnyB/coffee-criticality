"use client";

/**
 * Tuesday to Friday's screens (docs/GAME-FLOW.md): the two lists, the third look, the note, and each day's job. Built
 * from Monday's pieces (FlowScreens.tsx), so the keyboard, a pad and a thumb all work. Words are in days.ts.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { playBlip, playCatch, playHuntHit, playHuntMiss } from "../audio";
import { prefersReducedMotion } from "../reducedMotion";
import { LOCK_BOX, LOCKOUT_BOX, METER_BOX, paintDoor, paintLockout, paintLocks2, paintMeter, paintPumps, PUMP_BOX, type Point } from "./art2";
import { paintRing } from "./art";
import { ALL_SAME, BENCH, LOCKOUT, NIGHT, REPAIR, REVEAL, SAME, THIRD, type DayLists, type ListRow, type ListWords, type NoteWords } from "./days";
import { NOTE } from "./monday";
import { body, BROWN, Btn, EDGE, Head, INK, Picture, PictureLook, Say, Shade, small, Spoken, spot, title, voice } from "./FlowScreens";
import type { Repair } from "./model";

type Day = 2 | 3 | 4;

/** A list on paper. Tap a line to point at it. */
function Paper({ words, rows, on, onPick, copy, testId }: { words: ListWords; rows: ListRow[]; on?: string | null; onPick?: (id: string) => void; copy?: boolean; testId: string }) {
  return (
    <div data-testid={testId} style={{ background: "#f8f0de", border: `2px solid ${EDGE}`, padding: "8px 6px", flex: "1 1 0", minWidth: 0 }}>
      <p style={{ ...small, color: "#8a4820" }}>{words.title}{copy ? " · your copy" : ""}</p>
      <p style={{ ...small, marginBottom: 6 }}>{words.head}</p>
      {rows.map((r) => {
        const inner = (
          <>
            <span style={{ flex: "1 1 auto", textAlign: "left" }}>{r.name}</span>
            <span style={{ textAlign: "right", ...(r.value ? null : { borderBottom: `1px dashed ${BROWN}`, width: 64, height: 18 }) }}>{r.value}</span>
          </>
        );
        const row: CSSProperties = { ...body, fontSize: 14, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 38, padding: "2px 6px", background: on === r.id ? "#f0d28a" : "transparent", border: 0, borderBottom: "1px solid #dcc8aa" };
        return onPick ? (
          <button key={r.id} type="button" className="flow-spot" data-testid={`row-${r.id}`} aria-pressed={on === r.id} onClick={() => onPick(r.id)} style={{ ...row, cursor: "pointer" }}>{inner}</button>
        ) : (
          <div key={r.id} style={row}>{inner}</div>
        );
      })}
      <p style={{ ...small, marginTop: 8, textAlign: "right" }}>{words.foot}</p>
    </div>
  );
}

/** One of the day's two lists. The first one is copied down; the second is read against that copy. */
export function ListLook({ day, lists, side, other, onDone, onMiss, onBack }: { day: Day; lists: DayLists; side: "a" | "b"; other: boolean; onDone: (matched: boolean) => void; onMiss: (all: boolean) => void; onBack: () => void }) {
  const still = prefersReducedMotion();
  const [on, setOn] = useState<string | null>(null);
  const [line, setLine] = useState<{ text: string; tone?: "no" | "yes" } | null>(null);
  const [found, setFound] = useState(false);
  const mine = lists[side];
  const theirs = lists[side === "a" ? "b" : "a"];
  const row = mine.rows.find((r) => r.id === on);
  const pumps = day === 2 && side === "b";
  const pick = other && !found ? (id: string) => {
    setOn(id);
    setLine(null);
    playBlip("click");
  } : undefined;
  const tags = Object.fromEntries(lists.b.rows.map((r) => [r.id, r.value]));
  const runs = Object.fromEntries(lists.a.rows.map((r) => [r.id, r.value === "IN SERVICE"]));
  return (
    <Shade testId={`flow-look-${mine.id}`} label={mine.words.title}>
      <Head name={mine.words.title} place={mine.words.place} />
      {pumps ? (
        <Picture still={still} reserve={other ? 420 : 230} paint={(g, t) => {
          paintPumps(g, { t, still, tags, runs });
          if (on) paintRing(g, PUMP_BOX[on], t, still);
        }}>
          {(zoom) => (pick ? mine.rows.map((r) => <button key={r.id} type="button" className="flow-spot" aria-label={r.name} aria-pressed={on === r.id} data-testid={`row-${r.id}`} onClick={() => pick(r.id)} style={spot(PUMP_BOX[r.id], zoom)} />) : null)}
        </Picture>
      ) : null}
      <div className={"flex w-full max-w-[640px] flex-row items-start gap-2 sm:gap-3" + (pumps && other ? " mt-2" : "")}>
        {pumps ? null : <Paper testId={`sheet-${mine.id}`} words={mine.words} rows={mine.rows} on={on} onPick={pick} />}
        {other ? <Paper testId={`sheet-${theirs.id}-copy`} copy words={theirs.words} rows={theirs.rows} on={found ? lists.wrong : null} /> : null}
      </div>
      <div className="paper mt-3 w-full max-w-[640px] p-3 sm:p-4">
        {other ? (
          <>
            <Say text={found ? lists.got : line?.text ?? (row ? `${row.name}: ${row.value || "no name"}.` : mine.words.ask)} tone={found ? "yes" : line?.tone} />
            {found ? (
              <Btn primary first testId="look-next" onClick={() => onDone(true)}>Write it down</Btn>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Btn primary testId="look-confirm" disabled={!row || line?.tone === "no"} onClick={() => {
                  if (on === lists.wrong) {
                    setFound(true);
                    playHuntHit();
                    return;
                  }
                  setLine({ text: SAME, tone: "no" });
                  playHuntMiss();
                  onMiss(false);
                }}>{pumps ? "This tag doesn't match" : "This line doesn't match"}</Btn>
                <Btn testId="look-clean" style={{ textAlign: "center" }} onClick={() => {
                  setOn(null);
                  setLine({ text: ALL_SAME[day], tone: "no" });
                  playHuntMiss();
                  onMiss(true);
                }}>They all match</Btn>
              </div>
            )}
          </>
        ) : (
          <>
            <p style={{ ...body, marginBottom: 10 }}>{mine.words.first}</p>
            <Btn primary first testId="look-copy" onClick={() => onDone(false)}>Copy it down</Btn>
          </>
        )}
        {found ? null : <Btn testId="look-back" style={{ marginTop: 8, textAlign: "center" }} onClick={onBack}>Step back</Btn>}
      </div>
    </Shade>
  );
}

/** The third stop. On Tuesday and Wednesday it is a picture; on Thursday it is the door's own list. */
export function ThirdLookView({ day, onDone, onMiss, onBack }: { day: Day; onDone: () => void; onMiss: () => void; onBack: () => void }) {
  const still = prefersReducedMotion();
  const w = THIRD[day];
  const [on, setOn] = useState<string | null>(null);
  const [miss, setMiss] = useState(false);
  const [found, setFound] = useState(false);
  if (day !== 4) {
    return (
      <PictureLook
        testId={`flow-look-${w.id}`}
        name={w.title}
        place={w.place}
        ask={w.ask}
        parts={w.parts}
        boxes={day === 2 ? LOCK_BOX : METER_BOX}
        paint={(g, t) => (day === 2 ? paintLocks2(g, { t, still }) : paintMeter(g, { t, still }))}
        right={(id) => id === w.right}
        no={w.no}
        yes={w.yes}
        onMiss={onMiss}
        onDone={onDone}
      />
    );
  }
  const part = w.parts.find((p) => p.id === on);
  return (
    <Shade testId={`flow-look-${w.id}`} label={w.title}>
      <Head name={w.title} place={w.place} />
      <div className="w-full max-w-[640px]" style={{ background: "#26302a", border: `2px solid ${EDGE}`, outline: `2px solid ${BROWN}`, padding: "10px 8px" }}>
        <p style={{ ...small, color: "#e8c450", marginBottom: 6 }}>Control, south door. Last night.</p>
        {w.parts.map((p) => (
          <button key={p.id} type="button" className="flow-spot" data-testid={`look-${p.id}`} aria-pressed={on === p.id} disabled={found} onClick={() => { setOn(p.id); setMiss(false); playBlip("click"); }} style={{ ...body, whiteSpace: "pre", color: "#d8ecd0", display: "block", width: "100%", minHeight: 40, padding: "2px 8px", textAlign: "left", cursor: "pointer", border: 0, borderBottom: "1px solid #3c4a40", background: on === p.id ? "#5a4a1c" : "transparent" }}>{p.name}</button>
        ))}
      </div>
      <div className="paper mt-3 w-full max-w-[640px] p-3 sm:p-4">
        <Say text={found ? w.yes : miss ? w.no : part ? part.say : w.ask} tone={found ? "yes" : miss ? "no" : undefined} />
        {found ? <Btn primary first testId="look-next" onClick={onDone}>Write it down</Btn> : (
          <>
            <Btn primary testId="look-confirm" disabled={!part || miss} onClick={() => {
              if (on === w.right) {
                setFound(true);
                playHuntHit();
              } else {
                setMiss(true);
                playHuntMiss();
                onMiss();
              }
            }}>That's the one</Btn>
            <Btn testId="look-back" style={{ marginTop: 8, textAlign: "center" }} onClick={onBack}>Step back</Btn>
          </>
        )}
      </div>
    </Shade>
  );
}

/** What you saw, and who hears it. */
export function DayNote({ words, time, chosen, onChoose, onClose }: { words: NoteWords; time: string; chosen: "who" | "holt" | null; onChoose: (id: "who" | "holt" | "leave") => void; onClose: () => void }) {
  return (
    <Shade testId="flow-note" label="Your note">
      <div className="paper cc-paper-in w-full max-w-[600px] p-4 sm:p-6">
        <p style={small}>{NOTE.head}</p>
        <div style={{ margin: "8px 0 12px", padding: "10px 12px", background: "#f8f0de", border: `1px solid ${BROWN}` }}>
          <p style={{ ...body, fontSize: 17 }} data-testid="note-text">{time} · {words.place}</p>
          <p style={{ ...body, fontSize: 16 }}>{words.saw}</p>
          <p style={{ ...small, marginTop: 6 }}>{words.who}</p>
        </div>
        <p style={{ ...body, marginBottom: 10 }}>{words.ask}</p>
        <div className="flex flex-col gap-2">
          {words.calls.map((c, i) => (
            <button key={c.id} type="button" className="paper-btn flow-btn" data-testid={`call-${c.id}`} data-first={i === 0 ? "" : undefined} aria-pressed={chosen === c.id} onClick={() => onChoose(c.id)} style={{ fontFamily: "var(--font-body)", padding: "10px 12px", outline: chosen === c.id ? `2px solid ${EDGE}` : undefined }}>
              <span style={{ ...body, display: "block", fontSize: 16 }}>{voice(c.title)}</span>
              <span style={{ ...small, display: "block", color: "#2f4a36" }}>+ {voice(c.gain)}</span>
              <span style={{ ...small, display: "block", color: "#8a2f22" }}>- {voice(c.cost)}</span>
            </button>
          ))}
        </div>
        <p style={{ ...small, marginTop: 10 }}>{NOTE.after}</p>
        {chosen ? <Btn testId="note-close" style={{ marginTop: 8, textAlign: "center" }} onClick={onClose}>Put it back in your pocket</Btn> : null}
      </div>
    </Shade>
  );
}

/* ------------------------------------------------------------------ Tuesday: four words, one pump, no clock */

type Word = (typeof LOCKOUT.words)[number]["id"];
const STEP: Record<Exclude<Word, "try">, number> = { isolate: 1, lock: 2, tag: 3 };

export function LockoutJob({ call, onDone }: { call: "told" | "wrote"; onDone: () => void }) {
  const still = prefersReducedMotion();
  const [word, setWord] = useState<Word | null>(null);
  const [done, setDone] = useState<Record<Point, number>>({ breaker: 0, valve: 0 });
  const [line, setLine] = useState<string>(LOCKOUT.open[call]);
  const [pushed, setPushed] = useState(false);
  const [over, setOver] = useState(false);
  const all = (n: number) => done.breaker >= n && done.valve >= n;
  const say = (text: string, good: boolean) => {
    setLine(text);
    if (good) playHuntHit();
    else playHuntMiss();
  };
  const touch = (at: Point | "start") => {
    if (over || pushed) return;
    if (!word) return say(LOCKOUT.pick, false);
    if (at === "start") {
      if (word !== "try") return say(LOCKOUT.no.start, false);
      if (!all(3)) return say(LOCKOUT.no.try, false);
      setPushed(true);
      playBlip("click");
      window.setTimeout(() => {
        setOver(true);
        setLine(LOCKOUT.done);
        playCatch();
      }, still ? 300 : 1300);
      return;
    }
    if (word === "try") return say(all(3) ? LOCKOUT.no.hand : LOCKOUT.no.try, false);
    const want = STEP[word];
    if (done[at] >= want) return say(LOCKOUT.no.same, false);
    // Both points get a word before either gets the next one: that is the habit he is teaching.
    if (!all(want - 1)) return say(word === "lock" ? LOCKOUT.no.lock : LOCKOUT.no.tag, false);
    const next = { ...done, [at]: want };
    setDone(next);
    say(next.breaker >= want && next.valve >= want ? LOCKOUT.both[word] : LOCKOUT.first[word], true);
  };
  return (
    <Shade testId="flow-job" label={LOCKOUT.title}>
      <Head name={LOCKOUT.title} place={LOCKOUT.place} />
      <Picture still={still} reserve={300} paint={(g, t) => paintLockout(g, { t, still, done, pressed: over, pushed })}>
        {(zoom) => (["breaker", "valve", "start"] as const).map((id) => (
          <button key={id} type="button" className="flow-spot" aria-label={LOCKOUT.points[id]} data-testid={`point-${id}`} onClick={() => touch(id)} style={spot(LOCKOUT_BOX[id], zoom)} />
        ))}
      </Picture>
      {over ? null : (
        <div className="mt-2 grid w-full max-w-[640px] grid-cols-4 gap-2" role="group" aria-label="The four words">
          {LOCKOUT.words.map((w, i) => {
            const ticked = w.id === "try" ? over : all(STEP[w.id]);
            return (
              <button key={w.id} type="button" className="paper-btn flow-btn" data-testid={`word-${w.id}`} data-first={i === 0 ? "" : undefined} aria-pressed={word === w.id} disabled={pushed} onClick={() => { setWord(w.id); playBlip("click"); }} style={{ fontFamily: "var(--font-body)", fontSize: 15, textAlign: "center", padding: "8px 2px", minHeight: 46, background: word === w.id ? "#f0d28a" : undefined, outline: word === w.id ? `2px solid ${EDGE}` : undefined }}>
                {w.name}<span aria-hidden style={{ color: "#3d5c44" }}>{ticked ? " ✓" : ""}</span>
              </button>
            );
          })}
        </div>
      )}
      <Spoken line={pushed && !over ? "You push START." : line} />
      {over ? <div className="mt-2 w-full max-w-[640px]"><Btn primary first testId="job-done" onClick={onDone}>Step back</Btn></div> : null}
    </Shade>
  );
}

/* ------------------------------------------------------------------ Wednesday: the bench, then a number with a unit */

export function BenchCard({ call, stage, dT, onGo, onDone }: { call: "told" | "wrote"; stage: "open" | "ask"; dT: number; onGo: () => void; onDone: (read: boolean) => void }) {
  const [line, setLine] = useState<string>(`Marcus: ${stage === "ask" ? BENCH.ask : BENCH.open[call]}`);
  const [end, setEnd] = useState<"read" | "skip" | null>(null);
  const n = String(Math.round(dT));
  return (
    <Shade testId="flow-job" label={BENCH.title}>
      <Head name={BENCH.title} place="Engineering, with Marcus" />
      <Spoken line={line} />
      <div className="mt-2 flex w-full max-w-[640px] flex-col gap-2">
        {end ? (
          <Btn primary first testId="job-done" onClick={() => onDone(end === "read")}>Step back</Btn>
        ) : stage === "open" ? (
          <>
            <Btn primary first testId="bench-go" onClick={onGo}>{BENCH.go}</Btn>
            <Btn testId="bench-skip" style={{ textAlign: "center" }} onClick={() => { setLine(`Marcus: ${BENCH.skipped}`); setEnd("skip"); }}>{BENCH.skip}</Btn>
          </>
        ) : (
          (["bare", "unit", "rough"] as const).map((id, i) => (
            <Btn key={id} testId={`say-${id}`} first={i === 0} onClick={() => {
              if (id === "unit") {
                setLine(BENCH.right.replace("%n", n));
                setEnd("read");
                playCatch();
              } else {
                setLine(BENCH.wrong[id].replace("%n", n));
                playHuntMiss();
              }
            }}>{BENCH.say[id].replace("%n", n)}</Btn>
          ))
        )}
      </div>
    </Shade>
  );
}

/* ------------------------------------------------------------------ Thursday: rebuild the night */

/** The slips as they lie on the table: never already in order. */
export function shuffled(seed: number): number[] {
  const orders = [[3, 0, 4, 1, 5, 2], [4, 2, 0, 5, 1, 3], [2, 5, 1, 3, 0, 4], [5, 1, 3, 0, 2, 4]];
  return orders[seed % orders.length];
}

export function NightJob({ call, seed, onDone }: { call: "told" | "wrote"; seed: number; onDone: () => void }) {
  const [stage, setStage] = useState<"order" | "gap" | "sign" | "done">("order");
  const [placed, setPlaced] = useState(0);
  const [line, setLine] = useState<string>(NIGHT.open[call]);
  const [no, setNo] = useState<string | null>(null);
  const slips = NIGHT.slips;
  const left = shuffled(seed).filter((i) => i >= placed);
  const good = (text: string) => { setLine(text); setNo(null); playHuntHit(); };
  const bad = (id: string, text: string) => { setLine(text); setNo(id); playHuntMiss(); };
  const slip: CSSProperties = { ...body, fontSize: 14, width: "100%", textAlign: "left", padding: "8px 10px", minHeight: 44, border: `1px solid ${BROWN}` };
  return (
    <Shade testId="flow-job" label={NIGHT.title}>
      <Head name={NIGHT.title} place={NIGHT.place} />
      <div className="paper w-full max-w-[640px] p-3">
        {placed > 0 && stage !== "sign" && stage !== "done" ? (
          <ol className="mb-2" data-testid="night-order">
            {slips.slice(0, placed).map((s, i) => (
              <li key={s.id} style={{ ...body, fontSize: 14, display: "flex", gap: 10, padding: "4px 6px", borderBottom: "1px solid #dcc8aa", color: stage === "gap" && (i === 2 || i === 3) ? "#8a2f22" : INK }}>
                <span style={{ color: "#8a4820" }}>{s.time}</span><span>{s.text}</span>
              </li>
            ))}
          </ol>
        ) : null}
        {stage === "order" ? (
          <div className="flex flex-col gap-2">
            {left.map((i, n) => (
              <button key={slips[i].id} type="button" className="flow-spot" data-testid={`slip-${slips[i].id}`} data-first={n === 0 ? "" : undefined} onClick={() => {
                if (i !== placed) return bad(slips[i].id, NIGHT.early[slips[i].id]);
                setPlaced(placed + 1);
                if (placed + 1 === slips.length) {
                  setStage("gap");
                  good(NIGHT.gap);
                } else good(NIGHT.placed);
              }} style={{ ...slip, cursor: "pointer", background: no === slips[i].id ? "#f0c8b8" : "#f8f0de" }}>{slips[i].text}</button>
            ))}
            <p style={small}>{NIGHT.order}</p>
          </div>
        ) : stage === "gap" ? (
          <div className="flex flex-col gap-2">
            {NIGHT.gapPicks.map((p, n) => (
              <button key={p.id} type="button" className="flow-spot" data-testid={`gap-${p.id}`} data-first={n === 0 ? "" : undefined} onClick={() => {
                if (p.id !== NIGHT.gapRight) return bad(p.id, p.say);
                setLine(p.say);
                setNo(null);
                playHuntHit();
                setStage("sign");
              }} style={{ ...slip, cursor: "pointer", background: no === p.id ? "#f0c8b8" : "#f8f0de" }}>{p.text}</button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p style={small}>{NIGHT.sign.replace("Holt: ", "")}</p>
            {NIGHT.signLines.map((p, n) => {
              const mine = stage === "done" && p.id === NIGHT.signRight;
              return (
                <button key={p.id} type="button" className="flow-spot" data-testid={`sign-${p.id}`} data-first={n === 0 ? "" : undefined} disabled={stage === "done"} onClick={() => {
                  if (p.id !== NIGHT.signRight) return bad(p.id, p.say);
                  setLine(p.say);
                  setNo(null);
                  setStage("done");
                  playCatch();
                }} style={{ ...slip, cursor: "pointer", display: "flex", gap: 10, background: mine ? "#d8e8d0" : no === p.id ? "#f0c8b8" : "#f8f0de" }}>
                  <span style={{ flex: 1 }}>{p.text}</span>
                  <span style={{ borderBottom: `1px solid ${BROWN}`, minWidth: 56, textAlign: "center", color: "#2f4a86" }}>{mine ? "you" : stage === "done" && p.id !== "b" ? "J.P." : ""}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <Spoken line={line} />
      {stage === "done" ? <div className="mt-2 w-full max-w-[640px]"><Btn primary first testId="job-done" onClick={onDone}>Step back</Btn></div> : null}
    </Shade>
  );
}

/* ------------------------------------------------------------------ Friday: the door, and one repair */

/** The two leaves slide apart. It takes about three seconds, once, and any key ends it. */
export function DoorReveal({ onDone }: { onDone: () => void }) {
  const still = prefersReducedMotion();
  const t0 = useRef<number | null>(null);
  const over = useRef(false);
  const finish = () => {
    if (over.current) return;
    over.current = true;
    onDone();
  };
  useEffect(() => {
    playBlip("ok");
    const id = window.setTimeout(finish, still ? 1600 : 3600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Shade dark testId="flow-reveal" label={REVEAL}>
      <Picture still={still} reserve={150} paint={(g, t) => {
        t0.current ??= t;
        const q = Math.max(0, Math.min(1, (t - t0.current - 0.7) / 2.2));
        paintDoor(g, { t, still, open: still ? 1 : q * q * (3 - 2 * q) });
      }} />
      <div className="mt-4" style={{ width: 220 }}><Btn first primary testId="reveal-next" onClick={finish}>Go in</Btn></div>
    </Shade>
  );
}

/** Holt pays for one thing, if you wrote up three. */
export function RepairCard({ options, count, left, onPick }: { options: readonly Repair[]; count: number; left: string; onPick: (r: Repair) => void }) {
  const [on, setOn] = useState<Repair | null>(null);
  return (
    <Shade lake testId="flow-repair" label={REPAIR.title}>
      <div className="paper cc-paper-in w-full max-w-[600px] p-4 sm:p-6">
        <h2 style={{ ...title, marginBottom: 6 }}>{REPAIR.title}</h2>
        <Spoken line={on ? REPAIR.done : REPAIR.line.replace("%n", String(count))} />
        <div className="mt-3 flex flex-col gap-2">
          {options.map((id, i) => (
            <button key={id} type="button" className="paper-btn flow-btn" data-testid={`repair-${id}`} data-first={!on && i === 0 ? "" : undefined} aria-pressed={on === id} disabled={!!on && on !== id} onClick={() => { setOn(id); playCatch(); }} style={{ fontFamily: "var(--font-body)", padding: "10px 12px", outline: on === id ? `2px solid ${EDGE}` : undefined }}>
              <span style={{ ...body, display: "block", fontSize: 16 }}>{REPAIR.names[id].title}</span>
              <span style={{ ...small, display: "block", color: "#2f4a36" }}>{REPAIR.names[id].gain.replace("%w", left)}</span>
            </button>
          ))}
        </div>
        {on ? <div className="mt-3"><Btn primary first testId="repair-next" onClick={() => onPick(on)}>Shake his hand</Btn></div> : null}
      </div>
    </Shade>
  );
}
