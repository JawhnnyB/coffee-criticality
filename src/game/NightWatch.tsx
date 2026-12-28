/**
 * Night Watch, around the night itself: the camera window on the desktop, and the rotation (days off, the openers, the
 * lot at dawn). The night is nightwatch/NightShift.tsx. Progress: flags "night:<n>:done".
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PAL } from "./palette";
import type { GameState } from "./sim";
import { writeSave } from "./save";
import { bumpTrust } from "./sim";
import { siteKind } from "./plantLoops";
import { hardestNight, siteWatch } from "./nightwatch/model";
import { NightShift } from "./nightwatch/NightShift";
import { plateUrl } from "./nightwatch/plates";
import { clockText } from "./parlorOS";
import { ParlorDoor } from "./flow/FlowScreens";
import { prefersReducedMotion } from "./reducedMotion";
import { readEndless } from "./nightwatch/endless";
import { dawnCrewLine, noteARotation, readCrew } from "./nightwatch/crewUnlock";
import { paperLines, writePaper } from "./nightwatch/paper";
import { readDaily } from "./nightwatch/daily";
import { nightsDone } from "./nightwatch/progress";
import { elenaLine } from "./nightwatch/turnover";
import { daysOffScene, openerScene, vanScene, type RotationScene, type WeekMood } from "./nightwatch/rotationScenes";
import { NPCS } from "./content";
import { RETURNING_FLAG } from "./crewCarry";
import { cultureOf } from "./floorCulture";
import { plantOf, plantScene, plantSpeaker, plantText } from "./coltVoice";
import { weekOf } from "./campaign";
import { weekOnWall } from "./calendar";
import { overTonight, readLedger } from "./aftermath/model";
import { firstHalf, pairOf, spillOf } from "./aftermath/pairs";
import { CLEAN_DAWN, CLEAN_HEADLINE, dawnLeft, spillWords } from "./aftermath/words";
import { coldOver, type Issues } from "./weekend/issues";
import { outingNight, turnoverWeekend } from "./weekend/talk";
import { readOutings, restedFrom, restedNights, socialDue, wentTo } from "./weekend/socials";
import { WeekendOut } from "./weekend/WeekendOut";
import { handoverRows } from "./nightwatch/handover";

const SITE_LABEL = { pwr: "PWR", bwr: "BWR", pebble: "Pebble bed", msr: "Salt" } as const;

const MONO: CSSProperties = { fontFamily: "var(--font-mono, monospace)" };

function Btn({ onClick, children, danger, on, disabled, testId, title }: { onClick: () => void; children: ReactNode; danger?: boolean; on?: boolean; disabled?: boolean; testId?: string; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      title={title}
      style={{
        ...MONO,
        minHeight: 44,
        padding: "4px 10px",
        background: danger ? PAL.bad : on ? PAL.gold : PAL.ink,
        color: danger || on ? PAL.ink : PAL.goldL,
        border: `2px solid ${danger ? PAL.bad : PAL.goldL}`,
        opacity: disabled ? 0.45 : 1,
        cursor: disabled ? "default" : "pointer",
        fontSize: 14,
      }}
    >
      {children}
    </button>
  );
}

export function NightWatchApp({ s }: { s: GameState }) {
  const [running, setRunning] = useState<number | null>(null);
  const [daily, setDaily] = useState(false);
  const site = siteKind(s.plant);
  const board = readDaily();
  if (running !== null || daily) {
    return (
      <NightShift
        s={s}
        nightNo={running ?? 2}
        replay
        daily={daily}
        seed={daily ? board.seed : undefined}
        onLeave={() => {
          setRunning(null);
          setDaily(false);
        }}
      />
    );
  }
  const open = !!s.flags["rot:nights"];
  const done = open ? [1, 2, 3, 4].filter((k) => s.flags[`night:${k}:done`]) : [];
  return (
    <div className="app-pad" data-testid="app-nightwatch" style={{ fontFamily: "var(--font-body)", color: PAL.ink, lineHeight: 1.5 }}>
      <LiveFeeds s={s} />
      <p style={{ margin: "14px 0 0" }}>{open ? `Replay nights · ${SITE_LABEL[site]} Unit 1` : `Night Watch · ${SITE_LABEL[site]} Unit 1`}</p>
      <p style={{ fontSize: "var(--text-small)" }}>{open ? "A replay deals a new night. It does not change Elena's trust or the grade on the log." : "Your nights are next week."}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        {open && done.length === 0 ? <p style={{ fontSize: "var(--text-small)" }}>No night is on the log yet.</p> : null}
        {done.map((k) => (
          <Btn key={k} onClick={() => setRunning(k)} testId={`night-${k}`}>
            Replay night {k}
          </Btn>
        ))}
        <Btn onClick={() => setDaily(true)} testId="night-daily">
          Daily night
        </Btn>
      </div>
      <p data-testid="daily-seed" style={{ fontSize: "var(--text-small)", marginTop: 8 }}>
        Seed {board.seed}
      </p>
      <div data-testid="daily-board" style={{ fontSize: "var(--text-small)" }}>
        {board.rows.length === 0 ? <p style={{ margin: 0 }}>No score yet today.</p> : board.rows.map((row, i) => <p key={`${row.at}-${i}`} style={{ margin: 0 }}>{row.points} {row.letter}</p>)}
      </div>
    </div>
  );
}

/**
 * The site's cameras, watched from the desk while the plant runs: the photo plates, the plant's clock, REC.
 * Read-only. Nothing here is a night or a catch; it is the view from outside, looking in. Click a feed to enlarge it.
 */
function LiveFeeds({ s }: { s: GameState }) {
  const site = siteKind(s.plant);
  const cams = siteWatch(site).cameras;
  const [big, setBig] = useState<string | null>(null);
  const stamp = clockText(s.minutes, s.desktop.clock24);
  const shown = big ? cams.filter((c) => c.id === big) : cams;
  return (
    <section data-testid="live-feeds" aria-label="Live camera feeds">
      <p style={{ margin: "0 0 6px" }}>
        Live feeds · {SITE_LABEL[site]} Unit 1 <span style={{ fontSize: "var(--text-small)", color: PAL.wood }}>· {big ? "click to go back to all cameras" : "click a feed to enlarge it"}</span>
      </p>
      <div style={{ display: "grid", gridTemplateColumns: big ? "1fr" : "repeat(auto-fill, minmax(240px, 1fr))", gap: 6 }}>
        {shown.map((c) => {
          const n = cams.indexOf(c) + 1;
          const file = plateUrl(c.scene);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setBig(big ? null : c.id)}
              data-testid={`feed-${c.id}`}
              aria-label={`Camera ${n}, ${c.name}${big ? ", enlarged" : ""}`}
              style={{ display: "block", padding: 0, border: `2px solid ${PAL.outline}`, background: PAL.ink, cursor: "pointer", textAlign: "left" }}
            >
              <span style={{ position: "relative", display: "block", aspectRatio: "16 / 9", overflow: "hidden" }}>
              <img src={file} alt="" loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              <span aria-hidden style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 3px)" }} />
                <span style={{ position: "absolute", right: 4, bottom: 3, padding: "0 4px", background: PAL.ink, color: PAL.cream, fontFamily: "var(--font-mono, monospace)", fontSize: 14 }}>
                  <span aria-hidden style={{ color: "#ff5a4e" }}>● </span>
                  {stamp}
                </span>
              </span>
              <span style={{ display: "block", padding: "3px 6px", color: PAL.cream, fontFamily: "var(--font-mono, monospace)", fontSize: 14, lineHeight: 1.3 }}>
                CAM {String(n).padStart(2, "0")} · {c.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const CARD: CSSProperties = { fontFamily: "var(--font-body)", color: "#16110d", lineHeight: 1.5, maxWidth: 560, width: "100%" };

function bestLetter(flags: Record<string, boolean>, night: number): string {
  for (const letter of ["A", "B", "C", "D", "F"]) if (flags[`night:${night}:grade:${letter}`]) return letter;
  return "";
}

/**
 * One moment in the rotation: where and when, a face, lines that arrive one after another, then what you do next.
 * The buttons are there from the start, so nobody waits on the words; reduced motion shows every line at once.
 */
function SceneCard({ scene: raw, testId, children, calm, plant = "holt", over }: { scene: RotationScene; testId: string; children: ReactNode; calm: boolean; plant?: "holt" | "colt"; over?: string }) {
  const scene = plantScene(raw, plant);
  const face = scene.face ? NPCS[scene.face].portrait.src.replace("-smile", "-talk").replace("portrait-holt", plant === "colt" ? "portrait-colt" : "portrait-holt") : null;
  return (
    <div className="paper mx-auto w-full p-4 sm:p-5" style={CARD} data-testid={testId}>
      <div className="flex items-start gap-3">
        {face ? (
          <img
            src={face}
            alt={plantSpeaker(NPCS[scene.face!].name, plant)}
            width={72}
            height={72}
            style={{ width: 72, height: 72, imageRendering: "pixelated", border: "2px solid #16110d", background: "#e9dcc3", flexShrink: 0 }}
          />
        ) : null}
        <div className="min-w-0">
          {over ? <p className="font-mono text-[13px] text-[#6a4a32]" data-testid="week-on-wall">{over}</p> : null}
          <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">{scene.where}</p>
          <h2 className="font-display mt-1 text-3xl">{scene.title}</h2>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {scene.lines.map((l, i) => (
          <p
            key={`${i}-${l.text}`}
            className="text-sm leading-relaxed"
            data-testid="scene-line"
            style={{ animation: calm ? undefined : `cc-line-in 0.45s ease-out ${0.15 + i * 0.55}s both`, fontStyle: l.who ? undefined : "italic" }}
          >
            {l.who ? <strong>{plantSpeaker(l.who[0].toUpperCase() + l.who.slice(1), plant)}: </strong> : null}
            {l.text}
          </p>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Days off, the night openers, the shifts, and the lot at dawn. Flags only. */
export function NightRotation({
  s,
  issues,
  next: nextWeek,
  close,
  onDawn,
  onNewWeek,
  onMenu,
  onWalk,
  jar = 0,
  onParlor,
  playing = false,
}: {
  s: GameState;
  /** Who isn't speaking to you (weekend/issues.ts). */
  issues: Issues;
  /** What comes after the last night: "Week 5 · Day shift". */
  next: string;
  /** The last card of all, at the end of the last night of week 10. */
  close?: ReactNode;
  onDawn: () => void;
  onNewWeek: () => void;
  onMenu: () => void;
  /** Walk in to the watch desk first (GameApp): from the café, across the lot, through the hall, at night. */
  onWalk?: (night: number) => void;
  /** Tokens in your jar. */
  jar?: number;
  /** Mabel's arcade, between nights, for as long as you like. */
  onParlor?: () => void;
  /** You're down there now, so the cards wait. */
  playing?: boolean;
}) {
  const next = Math.min(4, nightsDone(s.flags) + 1);
  const [phase, setPhase] = useState<"off" | "out" | "opener" | "shift" | "dawn">(() => {
    if (s.flags["rot:atDesk"]) {
      // Just walked in: straight to the watch.
      delete s.flags["rot:atDesk"];
      return "shift";
    }
    if (s.flags["rot:dawn"]) return "dawn";
    if (!s.flags["rot:reported"]) return "off";
    return "opener";
  });
  // Your days off have a weekend in them, and somebody has asked you somewhere (weekend/socials.ts).
  const been = useRef(readOutings(plantOf(s.flags)));
  const weekend = useRef(socialDue(s.flags, s.day, been.current));
  const report = () => {
    s.flags["rot:reported"] = true;
    writeSave(s, true);
    setPhase("opener");
  };
  const [endless, setEndless] = useState(0);
  const again = bestLetter(s.flags, next) === "D" || bestLetter(s.flags, next) === "F";
  const grades = [1, 2, 3, 4].map((k) => bestLetter(s.flags, k)).filter(Boolean);
  const avg = grades.length ? grades.reduce((sum, letter) => sum + { A: 4, B: 3, C: 2, D: 1, F: 0 }[letter as "A"], 0) / grades.length : 2;
  const dawnLine =
    avg >= 3.2
      ? "The lot is pale and cold. Elena passes you on her way in and puts a hand on your shoulder, just for a second."
      : avg >= 2
        ? "Dawn on the lot. The log says what it says, and you wrote it straight."
        : "The lot is empty. A night like that has to be stood again, and you knew it before anyone said so.";
  const last = (bestLetter(s.flags, 4) || "C") as "A";
  const letters = [1, 2, 3, 4].map((k) => bestLetter(s.flags, k));
  // What these nights have done so far, and what an earlier one did to this one.
  const book = readLedger(plantOf(s.flags));
  const week = weekOf(s.flags);
  const first = firstHalf(week, s.flags, s.residue.valve);
  const words = spillWords(week, siteKind(s.plant), first);
  const place = spillOf(week, first).place;
  const say = (t: string) => plantText(t, plantOf(s.flags));
  const left = book && book.felt === undefined && book.week === weekOf(s.flags) ? book : null;
  const over = overTonight(book, weekOf(s.flags));
  const camera = over ? siteWatch(siteKind(s.plant)).cameras.find((c) => c.id === over.camera)?.name ?? "" : "";
  const rows = handoverRows(
    { residue: s.residue, maintDone: s.maintDone, shuffleDone: s.shuffleDone, ended: s.ended },
    next,
    { week, site: siteKind(s.plant), first, settled: next === 4 && !!left?.second, over: over ? camera : null, cold: !!coldOver(issues, s.flags, pairOf(week).who) },
  );
  if (next === 1 && restedNights(s.flags)) rows.push({ from: "The weekend", good: true, text: "You slept. Your coffee lasts longer tonight." });
  const caught = left?.second === "caught" && !left.accident;
  const leftLine = left ? dawnLeft(left.accident ? words.dawn : caught ? CLEAN_DAWN[place] : null, !!left.trip, !left.trip && left.small === 0) : "";
  const paper = paperLines({
    grades: letters,
    hides: s.hides,
    ended: s.ended,
    shuffleDone: s.shuffleDone,
    discharged: !!s.flags["outage:discharged"],
    dischargeMatch: !!s.flags["outage:discharge:match"],
    // The paper's lines about a valve, a tag, a reading and a log are week 1's.
    valve: week > 1 ? "open" : s.residue.valve,
    tag: week > 1 ? "open" : s.residue.tag,
    dose: week > 1 ? "open" : s.residue.dose,
    log: week > 1 ? "open" : s.residue.log,
    shut: left?.accident ? words.headline : caught ? CLEAN_HEADLINE[place] : undefined,
  });
  const [crewHeard, setCrewHeard] = useState(true);
  // Nobody who isn't speaking to you texts you a photo of lane two.
  const mood: WeekMood = { held: s.ended === "a" && cultureOf(s) !== "fear", hides: s.hides, trust: issues.jordan ? { ...s.trust, jordan: 0 } : s.trust, returning: !!s.flags[RETURNING_FLAG], hardest: hardestNight(week) };
  const calm = !!s.desktop.reducedMotion || prefersReducedMotion();
  // The first turnover of the week opens on Elena's weekend, or on her not mentioning it.
  const told = next === 1 && !again ? turnoverWeekend(week, issues, s.flags) : null;
  const opening = openerScene(next, again, mood);
  // And on the weekend itself, if it was hers to tell (weekend/socials.ts).
  const outing = told?.who ? outingNight("elena", week, s.flags, plantOf(s.flags)) : null;
  const opener = told ? { ...opening, lines: [...(outing ? [{ who: "elena" as const, text: outing }] : []), told, ...opening.lines] } : opening;
  useEffect(() => {
    if (phase !== "dawn") return;
    onDawn();
    const heard = readCrew().seen;
    noteARotation(letters);
    writePaper(paper);
    setCrewHeard(heard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, letters.join(""), paper.join("|")]);
  if (endless > 0) {
    return (
      <NightShift
        key={endless}
        s={s}
        nightNo={endless}
        replay
        endless
        onStay={() => setEndless(endless + 1)}
        onLeave={() => setEndless(0)}
      />
    );
  }
  if (phase === "out" && weekend.current) {
    const social = weekend.current;
    const plant = plantOf(s.flags);
    return (
      <WeekendOut
        social={social}
        plant={plant}
        nights
        issues={issues}
        flags={s.flags}
        been={been.current}
        onGo={() => { wentTo(social, s, plant, issues, (npc, k) => bumpTrust(s, npc, k)); writeSave(s, true); }}
        onRest={() => { restedFrom(social, s); writeSave(s, true); }}
        onDone={report}
      />
    );
  }
  if (phase === "shift") {
    return (
      <NightShift
        s={s}
        nightNo={next}
        onLeave={() => {
          if (s.flags["night:4:done"]) {
            s.flags["rot:dawn"] = true;
            s.flags["rot:complete"] = true;
            writeSave(s, true);
            setPhase("dawn");
          } else {
            writeSave(s, true);
            setPhase("opener");
          }
        }}
      />
    );
  }
  if (playing) return null;
  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto overflow-x-hidden bg-bg/55 p-3 pb-28 sm:p-6">
      {phase === "off" ? (
        <div className="mx-auto mt-auto w-full space-y-3 sm:mb-auto" style={{ maxWidth: 560 }} data-testid="days-off">
          <SceneCard scene={vanScene(mood)} testId="van-scene" calm={calm} over={weekOnWall(week, true)} plant={plantOf(s.flags)}>
            {null}
          </SceneCard>
          <SceneCard scene={daysOffScene(mood)} testId="days-off-scene" calm={calm} plant={plantOf(s.flags)}>
            <p className="mt-3 text-[11px] text-[#6a4a32]">Teaching model only. The three days off are a story beat, not a work-hour rule. This game does not say how long a real watch may be.</p>
            <button
              type="button"
              className="paper-btn-primary mt-4 w-full"
              style={{ minHeight: 44 }}
              data-testid="report-nights"
              onClick={() => {
                if (weekend.current) return setPhase("out");
                report();
              }}
            >
              {weekend.current ? "Go on" : "Report for nights"}
            </button>
          </SceneCard>
        </div>
      ) : null}
      {phase === "opener" ? (
        <div className="mx-auto mt-auto w-full sm:mb-auto" style={{ maxWidth: 560 }} data-testid="night-opener">
          <SceneCard scene={opener} testId={`opener-${next}`} over={`${weekOnWall(week, true)} · Night ${next} of 4`} calm={calm} plant={plantOf(s.flags)}>
            {rows.length ? (
              <section className="nw-hand mt-4" data-testid="night-handover" aria-label="What comes with you tonight">
                <p className="font-mono text-[13px] text-[#6a4a32]">What comes with you tonight</p>
                {rows.map((r) => (
                  <p key={r.text} data-good={r.good ? "1" : "0"}>
                    <b>{r.from}</b> {say(r.text)}
                  </p>
                ))}
              </section>
            ) : null}
            {onWalk ? (
              <button type="button" className="paper-btn-primary mt-5 w-full" style={{ minHeight: 44 }} data-testid="walk-in" onClick={() => { writeSave(s, true); onWalk(next); }}>
                Walk in through the café
              </button>
            ) : null}
            <button type="button" className={`${onWalk ? "paper-btn mt-2" : "paper-btn-primary mt-5"} w-full`} style={{ minHeight: 44 }} data-testid="start-night" onClick={() => { writeSave(s, true); setPhase("shift"); }}>
              {onWalk ? "Straight to the desk" : "Take the watch"}
            </button>
            {onParlor ? <div className="mt-2"><ParlorDoor testId="night-parlor" jar={jar} onParlor={onParlor} /></div> : null}
          </SceneCard>
        </div>
      ) : null}
      {phase === "dawn" ? (
        <div className="paper mx-auto mt-auto w-full p-4 sm:mb-auto sm:p-5" style={CARD} data-testid="dawn-lot">
          <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">{weekOnWall(week, true)} · Dawn · Lot</p>
          <h2 className="font-display mt-2 text-3xl">The lot at dawn</h2>
          <p className="mt-3 text-sm leading-relaxed">{dawnLine}</p>
          <p className="mt-2 text-sm leading-relaxed">Elena: {elenaLine(last, !!s.flags["log:curt"] || (week <= 1 && s.residue.log === "hid"))}</p>
          {leftLine ? (
            <p className="mt-2 text-sm leading-relaxed" data-testid="dawn-left">
              {say(leftLine)}
            </p>
          ) : null}
          {dawnCrewLine(letters, crewHeard) ? (
            <p className="mt-2 text-sm leading-relaxed" data-testid="dawn-crew">
              {dawnCrewLine(letters, crewHeard)}
            </p>
          ) : null}
          <div className="mt-3" data-testid="dawn-paper">
            <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">The plant paper</p>
            {paper.map((line) => (
              <p key={line} className="mt-1 text-sm leading-relaxed">
                {line}
              </p>
            ))}
          </div>
          {close}
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="paper-btn-primary" style={{ minHeight: 44 }} data-testid="dawn-new-week" onClick={onNewWeek}>
              {nextWeek}
            </button>
            <button type="button" className="paper-btn" style={{ minHeight: 44 }} data-testid="dawn-endless" onClick={() => setEndless(5)}>
              Night Shift Endless
            </button>
            <p data-testid="endless-best" className="text-sm">
              Best: {readEndless().nights} nights.
            </p>
            <button type="button" className="paper-btn" style={{ minHeight: 44 }} data-testid="dawn-menu" onClick={onMenu}>
              Menu
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
