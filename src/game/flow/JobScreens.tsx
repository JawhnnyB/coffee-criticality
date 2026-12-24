"use client";

/**
 * The hands-on jobs of the weeks after the first (docs/GAME-FLOW.md: learn it, use it, get surprised by it, own it). Each
 * one is plain data in weeks/, so the same screen comes back harder and with different people. Built from Monday's
 * pieces, so the keyboard, a pad and a thumb all work. Nothing here changes the shift.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { playBlip, playCatch, playHuntHit, playHuntMiss } from "../audio";
import { prefersReducedMotion } from "../reducedMotion";
import { paintRing } from "./art";
import { DRAIN_BOX, lockBoxes, paintApproach, paintDrain, paintLockPoints, paintMat, paintPipes, pipeMid, START_BOX, tool, TOOL_NAME, wetFrom } from "./art3";
import { body, BROWN, Btn, EDGE, Head, INK, longest, Picture, Shade, small, Spoken, spot, voice } from "./FlowScreens";
import type { ApproachJob, CountJob, DrainJob, Job, LockJob, OrderJob, PipeJob, PlanJob, SayJob, SurveyJob } from "./plan";

type Hear = "told" | "wrote" | "hour";
interface Props<J> {
  job: J;
  call: Hear;
  place: string;
  seed: number;
  onDone: () => void;
}
const open = (j: Job, call: Hear) => j.open[call] ?? j.open.told ?? "";

function Frame({ job, place, children, line, over, onDone, first = false }: { job: Job; place: string; children: ReactNode; /** Null: the job puts the line where it wants it. */ line: string | null; over: boolean; onDone: () => void; /** They speak, and then you answer: their line goes over yours. */ first?: boolean }) {
  const [room] = useState(() => longest(line, { ...job, open: "" }));
  return (
    <Shade testId="flow-job" label={job.title}>
      <Head name={voice(job.title)} place={voice(place)} />
      {first && line ? <div className="mb-3 w-full max-w-[640px]"><Spoken line={line} room={over ? "" : room} /></div> : null}
      {children}
      {first || !line ? null : <Spoken line={line} room={over ? "" : room} />}
      {over ? <div className="mt-2 w-full max-w-[640px]"><Btn primary first testId="job-done" onClick={onDone}>Step back</Btn></div> : null}
    </Shade>
  );
}
/** The one line under a job: what was just said, with a sound for how it went. */
function useLine(first: string) {
  const [line, setLine] = useState(first);
  return { line, say: (text: string, good?: boolean) => { setLine(text); if (good === true) playHuntHit(); else if (good === false) playHuntMiss(); }, setLine };
}
const pickStyle: CSSProperties = { ...body, fontSize: 15, width: "100%", textAlign: "left", padding: "9px 12px", minHeight: 46, border: `1px solid ${BROWN}`, background: "#f8f0de", cursor: "pointer" };

/* ------------------------------------------------------------------ the four words, on more than one pump */

const WORDS = [["isolate", "Isolate"], ["lock", "Lock"], ["tag", "Tag"], ["try", "Try"]] as const;
const STEP = { isolate: 1, lock: 2, tag: 3 } as const;
type Word = (typeof WORDS)[number][0];

function Lock({ job, call, place, onDone }: Props<LockJob>) {
  const still = prefersReducedMotion();
  const { line, say, setLine } = useLine(open(job, call));
  const [word, setWord] = useState<Word | null>(null);
  const [done, setDone] = useState<Record<string, number>>({});
  const [found, setFound] = useState(false);
  const [pushed, setPushed] = useState(false);
  const [twist, setTwist] = useState(false);
  const [over, setOver] = useState(false);
  const [left, setLeft] = useState(job.by?.seconds ?? 0);
  const late = useRef(false);
  const points = found && job.hidden ? [...job.points, job.hidden] : job.points;
  const all = (n: number) => points.every((p) => (done[p.id] ?? 0) >= n);
  useEffect(() => {
    if (!job.by || over) return;
    const id = window.setInterval(() => setLeft((v) => {
      if (v <= 1 && !late.current) {
        late.current = true;
        setLine(job.by!.late);
        playBlip("warn");
      }
      return Math.max(0, v - 1);
    }), 1000);
    return () => window.clearInterval(id);
  }, [job, over, setLine]);
  const touch = (id: string) => {
    if (over || pushed) return;
    if (!word) return say(job.words.pick, false);
    if (id === "start") {
      if (word !== "try" || !all(3)) return say(job.words.early, false);
      setPushed(true);
      playBlip("click");
      window.setTimeout(() => {
        setPushed(false);
        if (job.hidden && !found) {
          setTwist(true);
          setLine(job.hidden.twist);
          playBlip("warn");
          window.setTimeout(() => {
            setTwist(false);
            setFound(true);
            setWord(null);
            setLine(job.hidden!.found);
          }, still ? 1400 : 2600);
          return;
        }
        setOver(true);
        setLine(job.by && !late.current ? `${job.words.done} ${job.by.early}` : job.words.done);
        playCatch();
      }, still ? 250 : 1100);
      return;
    }
    if (word === "try") return say(job.words.early, false);
    const want = STEP[word];
    const has = done[id] ?? 0;
    if (has >= want) return say(job.words.again, false);
    // Every one gets a word before any of them gets the next: that is the habit.
    if (has < want - 1 || !points.every((p) => (done[p.id] ?? 0) >= want - 1)) return say(job.words.early, false);
    const next = { ...done, [id]: want };
    setDone(next);
    if (points.every((p) => (next[p.id] ?? 0) >= want)) say(job.words[word], true);
    else playHuntHit();
  };
  const boxes = lockBoxes(points.length);
  return (
    <Frame job={job} place={place} line={pushed ? "You push START." : line} over={over} onDone={onDone}>
      <Picture still={still} reserve={job.by ? 330 : 300} paint={(g, t) => paintLockPoints(g, { points, done, pushed, over, twist, t, still })}>
        {(zoom) => (
          <>
            {points.map((p, i) => <button key={p.id} type="button" className="flow-spot" aria-label={p.name} data-testid={`point-${p.id}`} onClick={() => touch(p.id)} style={spot(boxes[i], zoom)} />)}
            <button type="button" className="flow-spot" aria-label="The START button" data-testid="point-start" onClick={() => touch("start")} style={spot(START_BOX, zoom)} />
          </>
        )}
      </Picture>
      {job.by && !over ? <p data-testid="job-clock" style={{ ...small, color: left ? "#f3e6d0" : "#ffb0a0", margin: "6px 0 0" }}>{left ? `The crew is here in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "The crew is here. Take your time anyway."}</p> : null}
      {over ? null : (
        <div className="mt-2 grid w-full max-w-[640px] grid-cols-4 gap-2" role="group" aria-label="The four words">
          {WORDS.map(([id, name], i) => (
            <button key={id} type="button" className="paper-btn flow-btn" data-testid={`word-${id}`} data-first={i === 0 ? "" : undefined} aria-pressed={word === id} disabled={pushed || twist} onClick={() => { setWord(id); playBlip("click"); }} style={{ fontFamily: "var(--font-body)", fontSize: 15, textAlign: "center", padding: "8px 2px", minHeight: 46, background: word === id ? "#f0d28a" : undefined, outline: word === id ? `2px solid ${EDGE}` : undefined }}>
              {name}<span aria-hidden style={{ color: "#3d5c44" }}>{id !== "try" && all(STEP[id]) ? " ✓" : ""}</span>
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}

/* ------------------------------------------------------------------ put it in order, then write what is true */

/** The slips as they lie on the table: never already in order. */
export function mixed(n: number, seed: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  let q = seed * 7 + 3;
  for (let i = n - 1; i > 0; i--) {
    q = (q * 31 + 17) % 9973;
    const j = q % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.every((v, i) => v === i) || out[0] === 0 ? [...out.slice(1), out[0]] : out;
}

function Order({ job, call, place, seed, onDone }: Props<OrderJob>) {
  const { line, say } = useLine(open(job, call));
  const [placed, setPlaced] = useState(0);
  const [stage, setStage] = useState<"order" | "gap" | "sign" | "done">("order");
  const [no, setNo] = useState<string | null>(null);
  const order = useMemo(() => mixed(job.slips.length, seed), [job, seed]);
  const bad = (id: string, text: string) => { setNo(id); say(text, false); };
  const good = (text: string) => { setNo(null); say(text, true); };
  const tint = (id: string) => (no === id ? "#f0c8b8" : "#f8f0de");
  return (
    <Frame job={job} place={place} line={line} over={stage === "done"} onDone={onDone}>
      <div className="paper w-full max-w-[640px] p-3">
        {placed > 0 && (stage === "order" || stage === "gap") ? (
          <ol className="mb-2" data-testid="job-order">
            {job.slips.slice(0, placed).map((s) => (
              <li key={s.id} style={{ ...body, fontSize: 14, display: "flex", gap: 10, padding: "4px 6px", borderBottom: "1px solid #dcc8aa" }}>
                <span style={{ color: "#8a4820", minWidth: 44 }}>{s.time}</span><span>{voice(s.text)}</span>
              </li>
            ))}
          </ol>
        ) : null}
        <div className="flex flex-col gap-2">
          {stage === "order" ? (
            <>
              {order.filter((i) => i >= placed).map((i, k) => (
                <button key={job.slips[i].id} type="button" className="flow-spot" data-testid={`slip-${job.slips[i].id}`} data-first={k === 0 ? "" : undefined} style={{ ...pickStyle, fontSize: 14, background: tint(job.slips[i].id) }} onClick={() => {
                  if (i !== placed) return bad(job.slips[i].id, job.slips[i].early);
                  setPlaced(placed + 1);
                  if (placed + 1 < job.slips.length) return good(job.placed);
                  setStage("gap");
                  good(job.gap.ask);
                }}>{voice(job.slips[i].text)}</button>
              ))}
              <p style={small}>{job.ask}</p>
            </>
          ) : stage === "gap" ? (
            job.gap.picks.map((p, k) => (
              <button key={p.id} type="button" className="flow-spot" data-testid={`gap-${p.id}`} data-first={k === 0 ? "" : undefined} style={{ ...pickStyle, background: tint(p.id) }} onClick={() => {
                if (p.id !== job.gap.right) return bad(p.id, p.say);
                good(p.say);
                setStage("sign");
              }}>{voice(p.text)}</button>
            ))
          ) : (
            <>
              <p style={small}>{job.sign.ask}</p>
              {job.sign.lines.map((p, k) => {
                const mine = stage === "done" && p.id === job.sign.right;
                return (
                  <button key={p.id} type="button" className="flow-spot" data-testid={`sign-${p.id}`} data-first={k === 0 ? "" : undefined} disabled={stage === "done"} style={{ ...pickStyle, display: "flex", gap: 10, background: mine ? "#d8e8d0" : tint(p.id) }} onClick={() => {
                    if (p.id !== job.sign.right) return bad(p.id, p.say);
                    setNo(null);
                    say(p.say);
                    setStage("done");
                    playCatch();
                  }}>
                    <span style={{ flex: 1 }}>{voice(p.text)}</span>
                    <span style={{ borderBottom: `1px solid ${BROWN}`, minWidth: 56, textAlign: "center", color: "#2f4a86" }}>{mine ? "you" : stage === "done" ? (p.by ?? "") : ""}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ pipes: shut one thing off, keep the other running */

function Pipes({ job, call, place, onDone }: Props<PipeJob>) {
  const still = prefersReducedMotion();
  const { line, say } = useLine(open(job, call));
  const [shut, setShut] = useState<ReadonlySet<string>>(() => new Set(job.pipes.filter((p) => p.start === "shut").map((p) => p.valve!)));
  const [on, setOn] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const turn = (v: string) => {
    if (over) return;
    const next = new Set(shut);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    setShut(next);
    setOn(v);
    playBlip("click");
  };
  const check = () => {
    const wet = wetFrom(job, shut);
    if (wet.has(job.job)) return say(job.say.wet, false);
    if (!wet.has(job.keep)) return say(job.say.lost, false);
    const started = job.pipes.filter((p) => p.start === "shut").length;
    say(shut.size - started > job.par ? job.say.extra : job.say.done);
    setOver(true);
    playCatch();
  };
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone}>
      <Picture still={still} reserve={280} paint={(g, t) => paintPipes(g, { job, shut, on, t, still })}>
        {(zoom) => job.pipes.map((p, i) => {
          if (!p.valve) return null;
          const m = pipeMid(job, i);
          return <button key={p.valve} type="button" className="flow-spot" aria-label={`Valve ${p.valve}, ${shut.has(p.valve) ? "shut" : "open"}`} aria-pressed={shut.has(p.valve)} data-testid={`valve-${p.valve}`} onClick={() => turn(p.valve!)} style={spot({ x: m.x - 19, y: m.y - 17, w: 38, h: 38 }, zoom)} />;
        })}
      </Picture>
      {over ? null : (
        <div className="mt-2 flex w-full max-w-[640px] flex-col gap-2">
          <p style={{ ...small, color: "#f3e6d0" }}>{job.ask} Red is the job. Green has to keep running. Tap a valve to shut it.</p>
          <Btn primary first testId="pipes-check" onClick={check}>That's shut off</Btn>
        </div>
      )}
    </Frame>
  );
}

/* ------------------------------------------------------------------ count them in, count them out */

function Count({ job, call, place, seed, onDone }: Props<CountJob>) {
  const still = prefersReducedMotion();
  const { line, say } = useLine(open(job, call));
  const [round, setRound] = useState(0);
  const [over, setOver] = useState(false);
  const [no, setNo] = useState<string | null>(null);
  const now = job.rounds[Math.min(round, job.rounds.length - 1)];
  const on = useMemo(() => mixed(job.tools.length, seed + round * 5).map((i) => job.tools[i]).filter((t) => t !== now.gone), [job, now, round, seed]);
  const pick = (id: string) => {
    if (over) return;
    if (id !== now.gone) {
      setNo(id);
      return say(id ? job.no : job.clean, false);
    }
    setNo(null);
    if (round + 1 >= job.rounds.length) {
      say(job.done);
      setOver(true);
      playCatch();
    } else {
      say(now.say, true);
      setRound(round + 1);
    }
  };
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone}>
      <Picture still={still} reserve={330} paint={(g, t) => paintMat(g, { on, t, still })} />
      {over ? null : (
        <div className="mt-2 w-full max-w-[640px]">
          <p style={{ ...small, color: "#f3e6d0", marginBottom: 6 }}>{job.ask} ({round + 1} of {job.rounds.length})</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {job.tools.map((id, i) => (
              <button key={id} type="button" className="paper-btn flow-btn" data-testid={`tool-${id}`} data-first={i === 0 ? "" : undefined} onClick={() => pick(id)} style={{ fontFamily: "var(--font-body)", fontSize: 13, minHeight: 42, padding: "4px 6px", textAlign: "center", background: no === id ? "#f0c8b8" : undefined }}>{TOOL_NAME[id] ?? id}</button>
            ))}
          </div>
          <Btn testId="tool-none" style={{ marginTop: 6, textAlign: "center", background: no === "" ? "#f0c8b8" : undefined }} onClick={() => pick("")}>They're all there</Btn>
        </div>
      )}
    </Frame>
  );
}

/* ------------------------------------------------------------------ somebody says something, and you answer */

function SayIt({ job, call, place, onDone }: Props<SayJob>) {
  const first = open(job, call);
  const [at, setAt] = useState(-1);
  const { line, say, setLine } = useLine(first);
  const [no, setNo] = useState<number | null>(null);
  const [right, setRight] = useState(false);
  const over = at >= job.steps.length;
  const step = job.steps[at];
  const next = () => {
    const n = at + 1;
    setAt(n);
    setNo(null);
    setRight(false);
    setLine(n >= job.steps.length ? job.done : job.steps[n].line);
    if (n >= job.steps.length) playCatch();
  };
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone} first>
      {over ? null : (
        <p style={{ ...small, color: "#f3e6d0", marginBottom: 6 }} data-testid="say-step">{at < 0 ? "" : `${at + 1} of ${job.steps.length}`}</p>
      )}
      <div className="mb-2 flex w-full max-w-[640px] flex-col gap-2">
        {over ? null : at < 0 || right ? <Btn primary first testId="say-next" onClick={next}>Go on</Btn> : step.picks.map((p, i) => (
          <button key={p.text} type="button" className="flow-spot paper-btn flow-btn" data-testid={`say-${i}`} data-ok={p.ok ? "1" : undefined} data-first={i === 0 ? "" : undefined} style={{ ...pickStyle, background: no === i ? "#f0c8b8" : undefined }} onClick={() => {
            if (!p.ok) {
              setNo(i);
              return say(p.say, false);
            }
            setNo(null);
            setRight(true);
            say(p.say, true);
          }}>“{voice(p.text)}”</button>
        ))}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ find the hot spot with a meter */

export function reading(job: SurveyJob, x: number, y: number): number {
  const d2 = (x - job.hot[0]) ** 2 + (y - job.hot[1]) ** 2;
  // Twice as far, a quarter as much. On top of it, half a step away.
  return Math.round(job.back + job.at1 / Math.max(0.25, d2));
}
function Survey({ job, call, place, onDone }: Props<SurveyJob>) {
  const { line, say } = useLine(open(job, call));
  const [seen, setSeen] = useState<Record<string, number>>({});
  const [at, setAt] = useState<string | null>(null);
  const [left, setLeft] = useState(job.tries);
  const [last, setLast] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const hot = `${job.hot[0]},${job.hot[1]}`;
  const read = (x: number, y: number) => {
    if (over) return;
    const k = `${x},${y}`;
    setAt(k);
    const v = reading(job, x, y);
    if (seen[k] === undefined) {
      if (left <= 0) return say(job.say.spent, false);
      setSeen({ ...seen, [k]: v });
      setLeft(left - 1);
      say(left === 1 ? job.say.spent : last === null || v >= last ? job.say.warmer : job.say.colder);
      playBlip("click");
      setLast(v);
    }
  };
  const mark = () => {
    if (at === hot) {
      say(job.say.found);
      setOver(true);
      playCatch();
    } else say(job.say.wrong, false);
  };
  const tone = (v: number) => (v > job.at1 * 0.9 ? "#d85848" : v > job.at1 * 0.4 ? "#e8904a" : v > job.at1 * 0.15 ? "#e8c45a" : "#a8c88a");
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone}>
      <div className="paper w-full max-w-[640px] p-3">
        <div role="group" aria-label="The floor" style={{ display: "grid", gridTemplateColumns: `repeat(${job.cols}, minmax(0, 1fr))`, gap: 2, background: EDGE, padding: 2 }}>
          {Array.from({ length: job.rows * job.cols }, (_, i) => {
            const x = i % job.cols, y = Math.floor(i / job.cols), k = `${x},${y}`;
            const v = seen[k];
            const thing = job.things.find((q) => q.x === x && q.y === y);
            return (
              <button key={k} type="button" className="flow-spot" data-testid={`cell-${x}-${y}`} data-first={i === 0 ? "" : undefined} aria-label={`${thing ? `${thing.name}, ` : ""}${v === undefined ? "not measured" : `${v} microsieverts an hour`}`} onClick={() => read(x, y)} style={{ ...body, fontSize: 12, lineHeight: 1.1, minHeight: 40, padding: 1, border: 0, cursor: "pointer", overflow: "hidden", textAlign: "center", background: over && k === hot ? "#d85848" : v !== undefined ? tone(v) : thing ? "#c8b08a" : "#e8dcc0", outline: at === k ? `3px solid ${INK}` : undefined, outlineOffset: -3 }}>
                {v !== undefined ? <strong>{v}</strong> : thing ? thing.name : ""}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p style={small} data-testid="survey-left">{job.ask} {left} reading{left === 1 ? "" : "s"} left.</p>
          <p style={{ ...body, whiteSpace: "nowrap" }} data-testid="survey-now">{last === null ? "" : `${last} µSv/h`}</p>
        </div>
      </div>
      {over ? null : <div className="mt-2 w-full max-w-[640px]"><Btn primary testId="survey-mark" disabled={!at || seen[at] === undefined} onClick={mark}>It's here</Btn></div>}
    </Frame>
  );
}

/* ------------------------------------------------------------------ choose until every line is green */

function Plan({ job, call, place, onDone }: Props<PlanJob>) {
  const { line, say } = useLine(open(job, call));
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const [over, setOver] = useState(false);
  const { rows, say: note } = job.sum(on);
  const ok = rows.every((r) => r.ok);
  return (
    <Frame job={job} place={place} line={null} over={over} onDone={onDone}>
      <div className="paper w-full max-w-[640px] p-3">
        <p style={{ ...small, marginBottom: 6 }}>{job.ask}</p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {job.picks.map((p, i) => (
            <button key={p.id} type="button" role="switch" aria-checked={on.has(p.id)} className="flow-spot" data-testid={`plan-${p.id}`} data-first={i === 0 ? "" : undefined} disabled={over} style={{ ...pickStyle, display: "flex", gap: 10, alignItems: "center", background: on.has(p.id) ? "#f0d28a" : "#f8f0de" }} onClick={() => {
              const next = new Set(on);
              if (next.has(p.id)) next.delete(p.id);
              else next.add(p.id);
              setOn(next);
              playBlip("click");
            }}>
              <span aria-hidden style={{ width: 18, height: 18, flexShrink: 0, border: `2px solid ${EDGE}`, background: on.has(p.id) ? "#6b8f71" : "#ffffff" }} />
              <span><span style={{ display: "block" }}>{voice(p.name)}</span><span style={{ ...small, display: "block" }}>{voice(p.note)}</span></span>
            </button>
          ))}
        </div>
        <div className="mt-3" data-testid="plan-rows">
          {rows.map((r) => (
            <p key={r.name} style={{ ...body, fontSize: 14, display: "flex", justifyContent: "space-between", gap: 10, padding: "3px 6px", background: r.ok ? "#d8e8d0" : "#f0c8b8", borderBottom: "1px solid #dcc8aa" }}><span>{r.name}</span><strong>{r.value}</strong></p>
          ))}
        </div>
        {note ? <p style={{ ...small, marginTop: 6 }}>{note}</p> : null}
      </div>
      {/* Right over the button, so a thumb on a small phone sees the answer. */}
      <Spoken line={line} room={over ? "" : longest(open(job, call), { ...job, open: "" })} />
      {over ? null : <div className="mt-2 w-full max-w-[640px]"><Btn primary testId="plan-go" onClick={() => {
        if (!ok) return say(job.no, false);
        say(job.done);
        setOver(true);
        playCatch();
      }}>{job.go}</Btn></div>}
    </Frame>
  );
}

/* ------------------------------------------------------------------ drain it to the mark */

const HOLD = ["Space", "Enter", "KeyE", "ArrowDown", "KeyS"];
/** One step of the tank. The valve takes a second to open and a second to shut, so you let go early. */
export function drainStep(s: { level: number; open: number }, held: boolean, dt: number): { level: number; open: number } {
  const o = Math.max(0, Math.min(1, s.open + (held ? dt * 0.8 : -dt * 0.65)));
  return { open: o, level: Math.max(0, s.level - o * 9 * dt) };
}
function Drain({ job, call, place, onDone }: Props<DrainJob>) {
  const still = prefersReducedMotion();
  const { line, say } = useLine(open(job, call));
  const s = useRef({ level: job.from, open: 0 });
  const held = useRef(false);
  const last = useRef<number | null>(null);
  const told = useRef(0);
  const rest = useRef(0);
  const [over, setOver] = useState(false);
  const fin = useRef(false);
  useEffect(() => {
    if (over) return;
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (!HOLD.includes(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      held.current = down;
    };
    const d = key(true), u = key(false);
    const off = () => { held.current = false; };
    window.addEventListener("keydown", d, true);
    window.addEventListener("keyup", u, true);
    window.addEventListener("blur", off);
    window.addEventListener("pointerup", off);
    window.addEventListener("pointercancel", off);
    return () => {
      window.removeEventListener("keydown", d, true);
      window.removeEventListener("keyup", u, true);
      window.removeEventListener("blur", off);
      window.removeEventListener("pointerup", off);
      window.removeEventListener("pointercancel", off);
    };
  }, [over]);
  const step = (t: number) => {
    const dt = Math.min(0.05, Math.max(0, t - (last.current ?? t)));
    last.current = t;
    if (fin.current) return;
    s.current = drainStep(s.current, held.current, dt);
    const v = s.current.level;
    if (told.current < 1 && v < (job.from + job.to) / 2) { told.current = 1; say(job.say.half); }
    if (told.current < 2 && v < job.to + 12) { told.current = 2; say(job.say.near); }
    if (v < job.to - job.slack) {
      say(job.say.over, false);
      s.current = { level: job.to + 26, open: 0 };
      held.current = false;
      told.current = 1;
      rest.current = 0;
      return;
    }
    if (v <= job.to + job.slack && s.current.open === 0 && !held.current) {
      rest.current += dt;
      if (rest.current > 0.4) {
        fin.current = true;
        setOver(true);
        say(job.say.done);
        playCatch();
      }
    } else rest.current = 0;
  };
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone}>
      <Picture still={still} reserve={270} paint={(g, t) => {
        step(t);
        paintDrain(g, { level: s.current.level, open: s.current.open, to: job.to, slack: job.slack, stuck: job.stuck, t, still });
      }}>
        {(zoom) => <button type="button" className="flow-spot" aria-label="The drain valve" data-testid="drain-wheel" onPointerDown={() => { held.current = true; }} style={{ ...spot(DRAIN_BOX, zoom), touchAction: "none" }} />}
      </Picture>
      {over ? null : (
        <div className="mt-2 w-full max-w-[640px]">
          <p style={{ ...small, color: "#f3e6d0", marginBottom: 6 }}>{job.ask}</p>
          <button type="button" className="paper-btn-primary flow-btn" data-testid="drain-hold" data-first="" onPointerDown={() => { held.current = true; }} onContextMenu={(e) => e.preventDefault()} style={{ width: "100%", minHeight: 52, touchAction: "none", userSelect: "none", fontFamily: "var(--font-body)", fontSize: 16 }}>Hold to open the drain</button>
        </div>
      )}
    </Frame>
  );
}

/* ------------------------------------------------------------------ one over the count */

/** How far down the plot is, 1 at the start and 0 when the core is critical. Rods do most of their work in the middle. */
export function invM(rods: number, critical: number): number {
  const worth = (v: number) => v / 100 - Math.sin((2 * Math.PI * v) / 100) / (2 * Math.PI);
  return Math.max(0, 1 - worth(rods) / worth(critical));
}
export function guessOf(points: { x: number; y: number }[]): number | null {
  if (points.length < 2) return null;
  const [a, b] = points.slice(-2);
  const slope = (a.y - b.y) / (b.x - a.x);
  return slope <= 0.0001 ? 999 : b.x + b.y / slope;
}
function Approach({ job, call, place, onDone }: Props<ApproachJob>) {
  const still = prefersReducedMotion();
  const { line, say } = useLine(open(job, call));
  const start = [{ x: 0, y: 1 }];
  const [points, setPoints] = useState(start);
  const [over, setOver] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  const at = points[points.length - 1].x;
  const guess = guessOf(points);
  const pull = (n: number) => {
    const x = Math.min(100, at + n);
    if (x >= job.critical) {
      say(job.say.over, false);
      setPoints(start);
      return;
    }
    const next = [...points, { x, y: invM(x, job.critical) }];
    setPoints(next);
    playBlip("click");
    const g = guessOf(next)!;
    say(next.length === 2 ? job.say.first : next.length === 3 ? job.say.second : job.critical - x < 12 ? job.say.near : job.say.guess.replace("%g", g > 100 ? "past the end of the paper" : `at ${Math.round(g)} percent`));
  };
  const ready = points.length >= 5 && points[points.length - 1].y < 0.35;
  return (
    <Frame job={job} place={place} line={line} over={over} onDone={onDone}>
      <Picture still={still} reserve={350} paint={(g, t) => paintApproach(g, { points, at, guess, t, still })} />
      {over ? null : (
        <div className="mt-2 flex w-full max-w-[640px] flex-col gap-2">
          <p style={{ ...small, color: "#f3e6d0" }} data-testid="approach-now">{job.ask} Rods {at}% out.</p>
          {mark === null ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[20, 10, 4].map((n, i) => <Btn key={n} first={i === 0} testId={`pull-${n}`} style={{ textAlign: "center" }} onClick={() => pull(n)}>Pull {n}%</Btn>)}
              </div>
              <Btn primary testId="approach-call" disabled={!ready} onClick={() => setMark(Math.min(99, Math.max(at + 1, Math.round(guess ?? at))))}>{ready ? "Say where it goes critical" : "Keep plotting"}</Btn>
            </>
          ) : (
            <>
              <div className="grid grid-cols-3 items-center gap-2">
                <Btn testId="mark-less" style={{ textAlign: "center" }} onClick={() => setMark(Math.max(at + 1, mark - 1))}>Less</Btn>
                <p style={{ ...body, color: "#f3e6d0", textAlign: "center", fontSize: 18 }} data-testid="mark-now">{mark}%</p>
                <Btn testId="mark-more" style={{ textAlign: "center" }} onClick={() => setMark(Math.min(99, mark + 1))}>More</Btn>
              </div>
              <Btn primary first testId="mark-say" onClick={() => {
                if (Math.abs(mark - job.critical) <= 3) {
                  say(job.say.done.replace("%c", String(job.critical)).replace("%m", String(mark)));
                  setOver(true);
                  playCatch();
                } else {
                  say(job.say.off, false);
                  setMark(null);
                }
              }}>Critical at {mark}%</Btn>
            </>
          )}
        </div>
      )}
    </Frame>
  );
}

export function JobScreen(p: Omit<Props<Job>, "job"> & { job: Job }) {
  const j = p.job;
  switch (j.kind) {
    case "lock":
      return <Lock {...p} job={j} />;
    case "order":
      return <Order {...p} job={j} />;
    case "pipes":
      return <Pipes {...p} job={j} />;
    case "count":
      return <Count {...p} job={j} />;
    case "say":
      return <SayIt {...p} job={j} />;
    case "survey":
      return <Survey {...p} job={j} />;
    case "plan":
      return <Plan {...p} job={j} />;
    case "drain":
      return <Drain {...p} job={j} />;
    case "approach":
      return <Approach {...p} job={j} />;
  }
}
// The mat's small pictures and the ring are used by the looks too.
export { paintRing, tool };
