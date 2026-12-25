/**
 * One night at the watch desk. Look at the board or at the cameras, never both.
 * Rules: model.ts. Problems: sites.ts. Pictures: plates.ts and cameras.ts. Styles: .nw-* in src/styles.css.
 *
 * Keys: Space lifts and lowers the tablet, 1 to 8 pick a camera, C compares with normal, J sends Jordan, B pours
 * coffee, E drinks the emergency can, R goes to the calls, Escape pauses. Every key is also a button.
 */
import { useEffect, useRef, useState } from "react";
import { bumpTrust, pushMsg, type GameState } from "../sim";
import { writeSave } from "../save";
import { siteKind } from "../plantLoops";
import { binds } from "../binds";
import { ownPause } from "../keyOwner";
import { noteCodexCamera, noteCodexCatch } from "../codex";
import { juiceClass, prefersReducedMotion } from "../reducedMotion";
import { setScene } from "../audio";
import { startAmbience, stopAmbience } from "./ambience";
import { CAM_H, CAM_PX, CAM_W, paintCamera, resetFrameCaches } from "./cameras";
import { DESK_PICTURES, loadPictures, picturesFor, plateUrl, releasePictures } from "./plates";
import { applyCarry, applyRepairs, carryover } from "./carryover";
import { noteEndless } from "./endless";
import { recordDaily } from "./daily";
import { gazeReplay } from "./gazeReplay";
import { nightCoachLine } from "./nightCoach";
import { attemptsOf, elenaLine, oddityNotes, recordNight, turnoverRows } from "./turnover";
import { weekOf } from "../campaign";
import { plantOf, plantText } from "../coltVoice";
import { missedSecond, nightEffects, noteNight, readLedger, writeLedger, type Ledger } from "../aftermath/model";
import { firstHalf, reservedFor, spillOf, type FirstHalf } from "../aftermath/pairs";
import { spillWords } from "../aftermath/words";
import { heldIssues } from "../weekend/issues";
import { NIGHT_TOLD, outingNight, radioWeekend } from "../weekend/talk";
import { restedNights, RESTED_DRAIN } from "../weekend/socials";
import { applyPair } from "./pairNight";
import { HARM_POINTS } from "./harm";
import { halves, leftRows } from "../aftermath/left";
import {
  CATEGORIES,
  CATEGORY_HINT,
  CATEGORY_LABEL,
  FALSE_REPORT_LIMIT,
  GRADE_AT,
  GRADE_POINTS,
  JORDAN_WALK,
  NIGHT_MINUTES,
  SECONDS_PER_MINUTE,
  alarms,
  brew,
  canReady,
  clock,
  drinkCan,
  fatigueOf,
  gameMinutes,
  gradeSum,
  isBlind,
  isLive,
  liveOn,
  newNight,
  oddityOn,
  onBoard,
  potReady,
  radioLog,
  readings,
  relieve,
  report,
  score,
  sendJordan,
  setTablet,
  tick,
  visualsOn,
  type BoardGroup,
  type Category,
  type Metric,
  type Night,
  type RadioLine,
} from "./model";

const SITE_LABEL = { pwr: "PWR", bwr: "BWR", pebble: "Pebble bed", msr: "Salt" } as const;
const GROUPS: BoardGroup[] = ["reactivity", "heat", "barrier", "power"];
const WHO: Record<RadioLine["who"], string> = { jordan: "Jordan", tommy: "Tommy", elena: "Elena", control: "Control", gate: "Gate", monitor: "Plant Monitor", rover: "Rover two" };
const FACE: Partial<Record<RadioLine["who"], string>> = {
  jordan: "/art/ui/portraits/portrait-jordan-talk.png",
  tommy: "/art/ui/portraits/portrait-tommy-talk.png",
  elena: "/art/ui/portraits/portrait-elena-talk.png",
};

export interface NightShiftProps {
  s: GameState;
  nightNo: number;
  onLeave: () => void;
  onStay?: () => void;
  replay?: boolean;
  endless?: boolean;
  daily?: boolean;
  seed?: number;
}

function reading(m: Metric, v: number): { value: string; unit: string } {
  if (m.ratio) return { value: `×${v.toFixed(1)}`, unit: "normal" };
  const shown = v.toFixed(m.digits);
  return { value: Number(shown) === 0 ? (0).toFixed(m.digits) : shown, unit: m.unit };
}

export function NightShift({ s, nightNo: asked, onLeave, onStay, replay = false, endless = false, daily = false, seed }: NightShiftProps) {
  const nightNo = useRef(asked).current;
  const site = siteKind(s.plant);
  const night = useRef<Night | null>(null);
  if (!night.current) {
    // A replay is a different night too. Only the first time you stand night 1 is the lesson dealt.
    const attempt = attemptsOf(s.flags, nightNo) + (replay && !daily && !endless ? 50 : 0);
    // An accident on an earlier night this week is still being cleaned up (aftermath/model.ts). A replay forgets it.
    const week = weekOf(s.flags);
    const book = replay ? null : readLedger(plantOf(s.flags));
    const after = replay ? undefined : nightEffects(book, week, JORDAN_WALK);
    // A story night belongs to its week: it keeps that week's pair for the last night (aftermath/pairs.ts).
    const reserve = replay ? [] : reservedFor(week, site);
    const dealt = newNight(site, nightNo, seed, daily || endless ? 0 : attempt, after, replay ? undefined : { week, reserve });
    dealt.replay = replay;
    if (!replay) {
      applyCarry(dealt, carryover({ residue: s.residue, maintDone: s.maintDone, shuffleDone: s.shuffleDone, ended: s.ended, weekLog: s.weekLog }, nightNo, Math.max(1, week), site), reserve);
      applyPair(dealt, week, firstHalf(week, s.flags, s.residue.valve), book && book.week === week && book.felt === undefined ? book : null);
      applyRepairs(dealt, s.flags);
      // Jordan's weekend, if you didn't walk past him on the way in.
      const chat = nightNo === 1 && attempt === 0 ? radioWeekend(week, heldIssues(s.flags), s.flags) : null;
      if (chat) dealt.carriedRadio.push({ at: 24, who: "jordan", text: chat });
      const outing = chat && chat !== "Radio check." && !s.flags[NIGHT_TOLD] ? outingNight("jordan", week, s.flags, plantOf(s.flags)) : null;
      if (outing) dealt.carriedRadio.push({ at: 58, who: "jordan", text: outing });
      // You slept all weekend (weekend/socials.ts).
      if (nightNo === 1 && restedNights(s.flags)) dealt.drain *= RESTED_DRAIN;
    }
    night.current = dealt;
  }
  const n = night.current;

  const [, setFrame] = useState(0);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [normal, setNormal] = useState(false);
  const [switching, setSwitching] = useState(0);
  const [photoOn, setPhotoOn] = useState(false);
  const [juice, setJuice] = useState("");
  const [note, setNote] = useState("");
  const [bestNights, setBestNights] = useState<number | null>(null);
  /** The rotation's ledger before and after this night, for the turnover. */
  const [ledger, setLedger] = useState<{ was: Ledger | null; now: Ledger; first: FirstHalf } | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const resumeRef = useRef<HTMLButtonElement | null>(null);
  const callsRef = useRef<HTMLDivElement | null>(null);
  const running = useRef(false);
  const photo = useRef(false);
  const normalRef = useRef(false);
  const calm = useRef(false);
  const speed = useRef(1);
  const rewarded = useRef(false);
  const heard = useRef(0);
  const lastLit = useRef("");
  running.current = ready && !paused && !n.over;
  normalRef.current = normal;

  const rerender = () => setFrame((f) => f + 1);
  const hint = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote((cur) => (cur === text ? "" : cur)), 3500);
  };
  const markJuice = (kind: string) => {
    if (prefersReducedMotion()) return;
    setJuice(kind);
    window.setTimeout(() => setJuice((cur) => (cur === kind ? "" : cur)), 450);
  };

  const load = () => {
    setLost([]);
    void loadPictures(picturesFor(n)).then((missing) => {
      if (missing.length) setLost(missing);
      else setReady(true);
    });
  };

  useEffect(() => {
    calm.current = prefersReducedMotion() || !!s.desktop.reducedMotion;
    startAmbience();
    setScene("night");
    load();
    const release = ownPause();
    const api = window.__controlsTest;
    if (api) api.setNightSpeed = (v: number) => {
      speed.current = v;
    };
    const hidden = () => {
      if (document.visibilityState !== "visible" && running.current) setPaused(true);
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      release();
      stopAmbience();
      setScene(null);
      resetFrameCaches();
      releasePictures();
      if (window.__controlsTest) delete window.__controlsTest.setNightSpeed;
    };
    // One shift per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lift = (up: boolean): boolean => {
    if (!running.current) return false;
    if (!setTablet(n, up)) {
      hint(n.pouring > 0 ? "You're pouring. Give it a minute." : "Your eyes won't hold the screen. You need coffee.");
      rerender();
      return false;
    }
    setNormal(false);
    rerender();
    return true;
  };
  const pick = (id: string) => {
    if (!running.current) return;
    if (!n.tablet && !lift(true)) return;
    if (n.camera !== id) {
      setSwitching(1);
      startAmbience()?.static();
    }
    n.camera = id;
    setNormal(false);
    noteCodexCamera(s.flags, id === "pool" ? "pool" : site === "msr" && id === "pzr" ? "freeze" : site === "pwr" && id === "pzr" ? "pressurizer" : "", site);
    rerender();
  };
  const pour = () => {
    if (!running.current) return;
    if (brew(n)) markJuice("brew");
    else if (n.pouring === 0) hint(`The next pot is ready at ${clock(n.nextPot)}.`);
    rerender();
  };
  const can = () => {
    if (running.current && drinkCan(n)) markJuice("brew");
    rerender();
  };
  const call = (c: Category) => {
    if (!running.current || !n.tablet) return;
    const r = report(n, c);
    if (r.ok) {
      noteCodexCatch(s.flags, r.event.def.id, r.event.def.accept);
      markJuice("catch");
    }
    setNormal(false);
    rerender();
  };
  const send = () => {
    if (running.current && n.tablet) sendJordan(n);
    rerender();
  };
  const keys = useRef({ lift, pick, pour, can, send });
  keys.current = { lift, pick, pour, can, send };

  // The clock, coffee and plant run on real time while the shift is on.
  useEffect(() => {
    let last = performance.now();
    let acc = 0;
    let nextFeed = 0;
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (running.current) {
        // Small steps, so a fast test clock meets every minute the slow one does.
        let left = gameMinutes(dt, speed.current);
        while (left > 0 && !n.over) {
          tick(n, Math.min(0.5, left));
          left -= 0.5;
        }
      }
      setSwitching((v) => (v > 0 ? Math.max(0, v - dt * 3.5) : 0));
      const c = canvas.current?.getContext("2d");
      // Real CCTV is about 15 frames a second. A paused night holds its picture.
      if (c && n.tablet && now >= nextFeed) {
        nextFeed = now + 1000 / 15;
        const cam = n.watch.cameras.find((x) => x.id === n.camera)!;
        c.setTransform(CAM_PX, 0, 0, CAM_PX, 0, 0);
        paintCamera(c, cam.scene, visualsOn(n, cam.id), now / 1000, {
          fatigue: calm.current ? 0 : fatigueOf(n),
          calm: calm.current || !running.current,
          photo: photo.current,
          normal: normalRef.current,
        });
      }
      acc += dt;
      if (acc > 0.25) {
        acc = 0;
        if (running.current || n.over) rerender();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // The night lives in a ref; one loop per shift.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Static over the feed while it switches.
  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c || !n.tablet || switching <= 0) return;
    const cam = n.watch.cameras.find((x) => x.id === n.camera)!;
    c.setTransform(CAM_PX, 0, 0, CAM_PX, 0, 0);
    paintCamera(c, cam.scene, visualsOn(n, cam.id), performance.now() / 1000, { switching, calm: calm.current, photo: photo.current, normal });
  });

  useEffect(() => {
    const typing = (e: KeyboardEvent) => ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement | null)?.tagName ?? "");
    const down = (e: KeyboardEvent) => {
      if (typing(e) || n.over) return;
      if (e.code === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setLeaving(false);
        setPaused((v) => !v);
        return;
      }
      if (!running.current || e.repeat) return;
      const b = binds();
      const k = keys.current;
      if (e.key === " " || e.code === b.confirm) {
        e.preventDefault();
        k.lift(!n.tablet);
      } else if (/^[1-8]$/.test(e.key)) {
        const cam = n.watch.cameras[Number(e.key) - 1];
        if (cam) k.pick(cam.id);
      } else if (e.code === "KeyB") k.pour();
      else if (e.code === "KeyE") k.can();
      else if (e.code === "KeyJ") k.send();
      else if (e.code === "KeyC" && n.tablet) setNormal((v) => !v);
      else if (e.code === b.report || e.code === "KeyR") {
        if (!n.tablet) k.lift(true);
        window.setTimeout(() => callsRef.current?.querySelector("button")?.focus(), 0);
      }
    };
    // A focused button would also take the Space that lowered the tablet.
    const up = (e: KeyboardEvent) => {
      if (e.key === " " && running.current && !typing(e)) e.preventDefault();
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (paused) resumeRef.current?.focus();
  }, [paused]);

  // The end of a night: progress, and Elena's trust (she takes over at six).
  useEffect(() => {
    if (!n.over || rewarded.current) return;
    rewarded.current = true;
    const g = recordNight(s.flags, n, nightNo, replay);
    if (endless) {
      const passed = n.over.why === "dawn" && (g.letter === "A" || g.letter === "B" || g.letter === "C");
      setBestNights(noteEndless(Math.max(0, nightNo - (passed ? 4 : 5)), passed ? g.points : 0).nights);
    }
    if (daily) recordDaily(g.points, g.letter);
    if (!replay) {
      if (g.trust) bumpTrust(s, "elena", g.trust);
      const was = readLedger(plantOf(s.flags));
      const first = firstHalf(weekOf(s.flags), s.flags, s.residue.valve);
      const now = noteNight(was, weekOf(s.flags), n, first);
      writeLedger(plantOf(s.flags), now);
      setLedger({ was, now, first });
      pushMsg(s, g.done ? `Night ${nightNo} watched. Grade ${g.letter}.` : `Night ${nightNo} is a ${g.letter}. Elena sends you back.`);
      writeSave(s, true);
    }
    startAmbience()?.duck(true);
  });

  const r = readings(n);
  const lit = new Set(alarms(n, r));
  const tripped = n.over?.why === "trip";
  const litKey = [...lit].sort().join(",");
  useEffect(() => {
    startAmbience()?.setTension(tripped ? 1 : Math.min(1, lit.size / 3));
  }, [lit.size, tripped]);
  useEffect(() => {
    const before = lastLit.current ? lastLit.current.split(",") : [];
    if (litKey && litKey.split(",").some((id) => !before.includes(id))) {
      startAmbience()?.chime();
      if (n.tablet) hint("Behind you, the board is sounding. You can't see which window from here.");
    }
    lastLit.current = litKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [litKey]);

  const lines = radioLog(n);
  const latest = lines[lines.length - 1];
  useEffect(() => {
    if (heard.current && lines.length > heard.current) startAmbience()?.squelch();
    heard.current = lines.length;
  }, [lines.length]);

  const open = n.events.filter((e) => isLive(n, e));
  const coach = nightCoachLine({
    night: n.night,
    minute: n.minute,
    tablet: n.tablet,
    oddityHere: oddityOn(n, n.camera) !== null,
    liveHere: liveOn(n, n.camera) !== null,
    named: open.some((e) => isBlind(e.def) && n.minute >= e.start + 6),
    flashing: open.some((e) => onBoard(n, e, [...lit])),
    falseReports: n.falseReports,
  });
  const cam = n.watch.cameras.find((c) => c.id === n.camera)!;
  const camNo = n.watch.cameras.indexOf(cam) + 1;
  // Only night 1 points at the camera. After that the board says what, and finding where is the job.
  const flashCams = new Set(n.night === 1 ? open.filter((e) => onBoard(n, e, [...lit])).map((e) => e.def.camera) : []);
  const pouring = n.pouring > 0;
  const coffeeWord = pouring ? "Pouring" : `Coffee ${Math.round(n.coffee)}%`;
  const potWord = pouring ? "Pouring…" : potReady(n) ? "Pour a cup" : `Next pot ${clock(n.nextPot)}`;
  const busy = !ready || paused || !!n.over;
  const away = n.jordan ? `Jordan reaches the ${n.watch.cameras.find((c) => c.id === n.jordan!.camera)!.name.toLowerCase()} at ${clock(n.jordan.at)}.` : "";

  return (
    <div data-testid="nightwatch-shift" className="nw" data-night={n.night} data-view={n.tablet ? "tablet" : "desk"} data-over={n.over?.why ?? ""}>
      {juice ? <div className="cc-juice" data-testid="nw-juice" data-juice={juice} /> : null}
      <div className="nw-app" inert={busy}>
        <header className="nw-head">
          <span data-testid="nw-clock" className="nw-clock">
            {clock(n.minute)}
          </span>
          <span className="nw-title">
            {daily ? "Daily night" : endless ? `Endless, night ${nightNo - 4}` : `Night ${nightNo}`} · {n.plan.name} · {SITE_LABEL[site]} Unit 1
          </span>
          <span data-testid="nw-false" className="nw-false" data-bad={n.falseReports > 0 ? "1" : "0"}>
            False reports {n.falseReports} of {FALSE_REPORT_LIMIT}
          </span>
          <button type="button" className="nw-btn" data-testid="nw-pause" onClick={() => setPaused(true)}>
            Pause
          </button>
        </header>

        {n.tablet ? (
          <main className="nw-tablet">
            <div className="nw-feedcol">
              <div className="nw-feed">
                <canvas ref={canvas} width={CAM_W * CAM_PX} height={CAM_H * CAM_PX} data-testid="nw-canvas" role="img" aria-label={`Camera ${camNo}, ${cam.name}`} />
                <span className="nw-osd nw-osd-l">
                  <i aria-hidden>●</i> CAM {camNo} {cam.name}
                </span>
                <span className="nw-osd nw-osd-r">{normal ? "NORMAL PICTURE" : clock(n.minute)}</span>
                {n.camera === n.after.closed ? (
                  <span className="nw-shut" data-testid="nw-shut">
                    ROPED OFF. The cleanup crew has this one.
                  </span>
                ) : null}
              </div>
              <div className="nw-cams" data-testid="nw-cams">
                {n.watch.cameras.map((c, k) => (
                  <button
                    key={c.id}
                    type="button"
                    className="nw-btn nw-cam"
                    onClick={() => pick(c.id)}
                    data-testid={`nw-cam-${c.id}`}
                    data-on={c.id === n.camera ? "1" : "0"}
                    data-alarm={flashCams.has(c.id) ? "1" : "0"}
                    data-shut={c.id === n.after.closed ? "1" : "0"}
                    aria-pressed={c.id === n.camera}
                    aria-label={flashCams.has(c.id) ? `${c.name}, alarm` : c.name}
                  >
                    <b>{k + 1}</b> <span className="nw-long">{c.name}</span>
                    <span className="nw-short">{c.short}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="nw-side">
              <button type="button" className="nw-btn nw-go" data-testid="nw-tablet" onClick={() => lift(false)}>
                Look up at the board
              </button>
              <p className="nw-cof" data-testid="nw-coffee" data-low={n.coffee < 25 ? "1" : "0"}>
                <span className="nw-bar" aria-hidden>
                  <i style={{ width: `${n.coffee}%` }} />
                </span>
                {coffeeWord}
              </p>
              {canReady(n) ? (
                <button type="button" className="nw-btn nw-go" data-testid="nw-can" onClick={can}>
                  Emergency energy drink
                </button>
              ) : null}
              <div className="nw-pair">
                <button type="button" className="nw-btn" data-testid="nw-compare" aria-pressed={normal} data-on={normal ? "1" : "0"} onClick={() => setNormal((v) => !v)}>
                  {normal ? "Back to live" : "Compare with normal"}
                </button>
                <button type="button" className="nw-btn" data-testid="nw-send" disabled={!!n.jordan || n.after.alone || n.camera === n.after.closed} onClick={send}>
                  {n.after.alone ? "Jordan is off tonight" : n.jordan ? "Jordan is walking" : "Send Jordan to look"}
                </button>
              </div>
              <p className="nw-h" role="heading" aria-level={2}>
                What is at risk?
              </p>
              <div className="nw-calls" ref={callsRef} data-testid="nw-report-menu">
                {CATEGORIES.map((c) => (
                  <button key={c} type="button" className="nw-btn nw-call" onClick={() => call(c)} data-testid={`nw-cat-${c}`}>
                    {CATEGORY_LABEL[c]}
                    <small>{CATEGORY_HINT[c]}</small>
                  </button>
                ))}
              </div>
            </div>
          </main>
        ) : (
          <main className="nw-desk" style={{ backgroundImage: `url(${tripped ? DESK_PICTURES.trip : n.minute >= 330 ? DESK_PICTURES.dawn : DESK_PICTURES.night})` }}>
            <section className="nw-board" aria-label="Alarm board" data-testid="nw-annunciators">
              {GROUPS.map((g) => (
                <div key={g} className="nw-group">
                  <p className="nw-h" role="heading" aria-level={2}>
                    {CATEGORY_LABEL[g]}
                  </p>
                  {n.watch.metrics
                    .filter((m) => m.group === g)
                    .map((m) => {
                      const v = reading(m, r[m.id]);
                      return (
                        <div key={m.id} className="nw-tile" data-testid={`nw-tile-${m.id}`} data-alarm={lit.has(m.id) ? "1" : "0"}>
                          <span>{m.label}</span>
                          <b>
                            {v.value} <u>{v.unit}</u>
                          </b>
                        </div>
                      );
                    })}
                </div>
              ))}
            </section>
            <div className="nw-top">
              <div className="nw-mugbox">
                <div className="nw-mug" aria-hidden>
                  <i style={{ height: `${n.coffee * 0.72}%` }} />
                </div>
                <div className="nw-mugcol">
                  <p data-testid="nw-coffee" className="nw-cof" data-low={n.coffee < 25 ? "1" : "0"}>
                    {coffeeWord}
                  </p>
                  <button type="button" className="nw-btn" data-testid="nw-brew" disabled={!potReady(n)} onClick={pour}>
                    {potWord}
                  </button>
                  {canReady(n) ? (
                    <button type="button" className="nw-btn nw-go" data-testid="nw-can" onClick={can}>
                      Emergency energy drink
                    </button>
                  ) : null}
                </div>
              </div>
              <button type="button" className="nw-lift" data-testid="nw-tablet" onClick={() => lift(true)}>
                Pick up the camera tablet
                <small>{pouring ? "Your hands are full" : n.coffee <= 0 ? "You need coffee first" : "The board goes out of sight"}</small>
              </button>
              <div className="nw-log" data-testid="nw-log">
                <b>Watch log</b>
                {away ? <p>{away}</p> : null}
                {n.log.length ? n.log.slice(-3).map((l, i) => <p key={`${i}-${l}`}>{l}</p>) : <p>Quiet so far.</p>}
              </div>
            </div>
          </main>
        )}

        <div className="nw-say" data-testid="nw-radio">
          {FACE[latest.who] ? <img src={FACE[latest.who]} alt="" width={48} height={48} /> : null}
          <div className="nw-saytext">
            <p aria-live="polite">
              <b>
                {clock(latest.at)} {WHO[latest.who]}
              </b>{" "}
              {latest.text}
            </p>
            {note ? (
              <p data-testid="nw-toast" className="nw-note" role="status">
                {note}
              </p>
            ) : coach ? (
              <p data-testid="nw-coach" className="nw-note">
                {coach}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {!ready ? (
        <div className="nw-cover" data-testid="nw-loading">
          <div className="paper nw-card">
            <h2 className="font-display text-3xl">{lost.length ? "Some cameras are dark" : "The cameras are warming up"}</h2>
            <p>{lost.length ? "Their pictures didn't arrive. The clock hasn't started." : "The clock starts when every picture is up."}</p>
            {lost.length ? (
              <button type="button" className="paper-btn-primary" onClick={load}>
                Try again
              </button>
            ) : null}
            {lost.length ? (
              <button type="button" className="paper-btn" onClick={onLeave}>
                Back
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {ready && paused && !n.over ? (
        <div className="nw-cover" data-testid="nw-paused" role="dialog" aria-modal="true" aria-labelledby="nw-paused-title">
          <div className="paper nw-card">
            <h2 id="nw-paused-title" className="font-display text-3xl">
              {leaving ? "Leave the watch?" : "Paused"}
            </h2>
            {leaving ? (
              <div data-testid="nw-leave-ask">
                <p>{replay ? "This night isn't kept." : "Elena takes the chair and logs it as relieved. You'd stand this night again."}</p>
                <button
                  type="button"
                  className="paper-btn-primary"
                  data-testid="nw-leave-yes"
                  onClick={() => {
                    if (replay) onLeave();
                    else {
                      relieve(n);
                      setPaused(false);
                      setLeaving(false);
                      rerender();
                    }
                  }}
                >
                  Leave
                </button>
                <button type="button" className="paper-btn" data-testid="nw-leave-no" onClick={() => setLeaving(false)}>
                  Stay
                </button>
              </div>
            ) : (
              <>
                <p>
                  The clock is stopped at {clock(n.minute)}. About {Math.max(1, Math.round(((NIGHT_MINUTES - n.minute) * SECONDS_PER_MINUTE) / 60))} minutes of yours until six.
                </p>
                <button ref={resumeRef} type="button" className="paper-btn-primary" data-testid="nw-resume" onClick={() => setPaused(false)}>
                  Back to the desk
                </button>
                <button type="button" className="paper-btn" data-testid="nw-leave" onClick={() => setLeaving(true)}>
                  Leave the watch
                </button>
                <button
                  type="button"
                  className="paper-btn"
                  data-testid="nw-photo"
                  aria-pressed={photoOn}
                  onClick={() => {
                    photo.current = !photo.current;
                    setPhotoOn(photo.current);
                  }}
                >
                  Camera static: {photoOn ? "off" : "on"}
                </button>
                <ul className="nw-keys">
                  <li>Space: tablet up or down</li>
                  <li>1 to 8: pick a camera</li>
                  <li>C: compare with normal</li>
                  <li>J: send Jordan</li>
                  <li>B: pour coffee</li>
                  <li>E: energy drink, after 04:00</li>
                </ul>
              </>
            )}
          </div>
        </div>
      ) : null}

      {n.over ? <Summary n={n} nightNo={nightNo} onLeave={onLeave} onStay={onStay} endless={endless} best={bestNights} ledger={ledger} plant={plantOf(s.flags)} /> : null}
    </div>
  );
}

function Summary({ n, nightNo, onLeave, onStay, endless, best, ledger, plant }: { plant: "holt" | "colt"; n: Night; nightNo: number; onLeave: () => void; onStay?: () => void; endless?: boolean; best: number | null; ledger: { was: Ledger | null; now: Ledger; first: FirstHalf } | null }) {
  const sc = score(n);
  const g = recordNight({}, n, nightNo, true);
  const rows = turnoverRows(n);
  const passed = n.over?.why === "dawn" && (g.letter === "A" || g.letter === "B" || g.letter === "C");
  const head =
    n.over?.why === "trip"
      ? `${clock(n.over.at)}. The reactor tripped. ${n.over.cause}, never called.`
      : n.over?.why === "relieved"
        ? `${clock(n.over.at)}. Elena takes the chair.`
        : "06:00 turnover.";
  const falls = n.log.filter((l) => l.includes("False report"));
  return (
    <div data-testid="nw-summary" className="nw-cover">
      <div className="paper nw-card nw-turnover">
        <p>{head}</p>
        <h2 className={"font-display text-3xl " + juiceClass(prefersReducedMotion())} data-testid="nw-grade" data-juice="grade">
          Grade {g.letter}
        </h2>
        <p>{elenaLine(g.letter, n.curt, n.over?.why, sc)}</p>
        <p data-testid="nw-counts">
          Caught {sc.caught}, {sc.early} before the board knew. Missed {sc.missed}. False reports {sc.falseReports}.
        </p>
        <GradeSum n={n} letter={g.letter} />
        {ledger ? <LeftForDays n={n} was={ledger.was} week={ledger.now.week} first={ledger.first} passed={passed} plant={plant} /> : null}
        {endless ? (
          <p data-testid="endless-best">
            Best: {best ?? 0} night{best === 1 ? "" : "s"}.
          </p>
        ) : null}
        <div className="nw-rows">
          {rows.map((row) => (
            <div key={`${row.id}-${row.time}`} className="nw-row" data-testid="nw-row" data-missed={row.missed ? "1" : "0"}>
              <img src={plateUrl(row.picture)} alt={`${row.camera}: ${row.look}`} loading="lazy" />
              <div>
                <h3>
                  {row.prevented ? "Prevented" : row.call}: {row.title}
                </h3>
                <p>{row.why}</p>
                <p>
                  {row.camera}, camera {row.camIndex + 1}, from {row.time}.{row.fromDays ? ` ${row.day}` : ""} {row.how}
                </p>
                {row.missed ? (
                  <p>
                    Look for {row.look}. {row.looks === 0 ? "You didn't open that camera after it began." : `You had that camera up ${row.looks === 1 ? "once" : `${row.looks} times`} after it began.`}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
          {oddityNotes(n).map((line) => (
            <p key={line} className="nw-small">
              {line}
            </p>
          ))}
          {falls.map((l, i) => (
            <p key={i} className="nw-small">
              {l}
            </p>
          ))}
          <p data-testid="nw-seed" className="nw-small">
            Seed {n.seed}
          </p>
        </div>
        <GazeReplay n={n} />
        {endless && passed && onStay ? (
          <button type="button" className="paper-btn" data-testid="endless-stay" onClick={onStay}>
            Stay another night
          </button>
        ) : null}
        <button type="button" className="paper-btn-primary" data-testid="nw-summary-leave" onClick={onLeave}>
          {passed ? "Sleep" : "Back"}
        </button>
      </div>
    </div>
  );
}

/** The arithmetic behind the letter, and the scale it is read on. */
function GradeSum({ n, letter }: { n: Night; letter: string }) {
  const rows = gradeSum(n);
  const early = n.over?.why !== "dawn";
  const points = Math.max(0, rows.reduce((sum, r) => sum + r.points, 100));
  const capped = !early && letter === "B" && points >= GRADE_AT[0].from;
  return (
    <section className="nw-sum" data-testid="nw-sum" aria-label="How the grade was worked out">
      {early ? (
        <p>{n.over?.why === "trip" ? "A reactor trip is an F, whatever the points say." : "Elena took the chair, so the night is an F."}</p>
      ) : (
        <>
          <table>
            <tbody>
              <tr>
                <td>Start</td>
                <td>100</td>
              </tr>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    {r.harm ? <b data-harm={r.harm}>{HARM_WORD[r.harm]}</b> : null} {r.what}
                  </td>
                  <td>{`\u2212${Math.abs(r.points)}`}</td>
                </tr>
              ))}
              <tr>
                <td>Points</td>
                <td data-testid="nw-points">{points}</td>
              </tr>
            </tbody>
          </table>
          {capped ? <p>An A also needs one problem called before the board alarms. That makes this a B.</p> : null}
        </>
      )}
      <ul className="nw-scale" aria-label="Grade scale">
        {GRADE_AT.map((x) => (
          <li key={x.letter} data-on={x.letter === letter ? "1" : "0"}>
            <b>{x.letter}</b> {x.from ? `${x.from}+` : "<60"}
          </li>
        ))}
      </ul>
      <p className="nw-small">
        A miss costs {-HARM_POINTS.small} if it&apos;s small, {-HARM_POINTS.serious} if it&apos;s serious, {-HARM_POINTS.accident} if it&apos;s an accident. A false report costs {-GRADE_POINTS.falseReport}. C or better passes the night.
      </p>
    </section>
  );
}

const HARM_WORD = { small: "Small.", serious: "Serious.", accident: "Accident." } as const;

/** What the day crew walks into because of tonight. */
function LeftForDays({ n, was, week, first, passed, plant }: { n: Night; was: Ledger | null; week: number; first: FirstHalf; passed: boolean; plant: "holt" | "colt" }) {
  const rows = leftRows(n, was, week, passed, first).map((r) => ({ ...r, text: plantText(r.text, plant) }));
  const pair = halves(n, week, first)?.map((h) => ({ ...h, text: plantText(h.text, plant) }));
  return (
    <section className="nw-left" data-testid="nw-left" data-accident={missedSecond(n) ? spillOf(week, first).place : ""}>
      {pair ? (
        <div className="nw-halves" data-testid="nw-halves">
          {pair.map((h) => (
            <p key={h.when} data-good={h.good ? "1" : "0"}>
              <b>{h.when}</b> {h.text}
            </p>
          ))}
          <p>{spillWords(week, n.site, first).why}</p>
        </div>
      ) : null}
      <h3>What the day crew walks into</h3>
      {rows.map((r) => (
        <p key={r.text} data-kind={r.kind}>
          {r.text}
        </p>
      ))}
    </section>
  );
}

function GazeReplay({ n }: { n: Night }) {
  const frames = gazeReplay(n.gaze);
  const [i, setI] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  if (frames.length === 0) return null;
  const play = () => {
    if (timer.current) clearTimeout(timer.current);
    let k = 0;
    const step = () => {
      setI(k);
      const hold = frames[k].holdMs;
      k += 1;
      timer.current = setTimeout(k < frames.length ? step : () => setI(-1), hold);
    };
    step();
  };
  const frame = i >= 0 ? frames[i] : null;
  const cam = frame ? n.watch.cameras.find((c) => c.id === frame.camera) : null;
  return (
    <div>
      <button type="button" className="paper-btn" data-testid="nw-replay" onClick={play}>
        Replay what you watched
      </button>
      {frame && cam ? (
        <div data-testid="nw-replay-cam" className="nw-small">
          {cam.name}
          <Still n={n} camera={frame.camera} minute={frame.from} />
        </div>
      ) : null}
    </div>
  );
}

function Still({ n, camera, minute }: { n: Night; camera: string; minute: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    const cam = n.watch.cameras.find((x) => x.id === camera);
    if (!c || !cam) return;
    c.setTransform(CAM_PX, 0, 0, CAM_PX, 0, 0);
    paintCamera(c, cam.scene, visualsOn({ ...n, minute }, camera), minute, { calm: true });
  }, [n, camera, minute]);
  return <canvas ref={ref} width={CAM_W * CAM_PX} height={CAM_H * CAM_PX} style={{ width: "100%", maxWidth: 320, display: "block", marginTop: 4 }} />;
}
