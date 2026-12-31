"use client";

import { CAN_SAVE } from "./storageGuard"; // first: files below read storage as they load
import { useEffect, useMemo, useRef, useState, lazy, Suspense, type MutableRefObject, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { UserButton } from "@/lib/auth/gates";
import { authEnabled } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { type NpcSlot,
  ACADEMY,
  CAFE_SPAWN,
  INTRO,
  NPCS,
  ROOMS,
  SITE,
  STILLS,
  TAGLINE,
  THESIS,
  TITLE,
  NPC_INTRO,
  ROOM_INTROS,
  VALVE_CALL,
  cultureStage,
  periodLabel,
  relationLine,
  floorTies,
  trustState,
  type Period,
  type RoomId,
} from "./content";
import { ArcadeHall, CabLevelFrame, type CabId } from "./Arcade";
import { ReactorTrainer } from "./ReactorTrainer";
import { ReactorBuilder } from "./ReactorBuilder";
import { keysOwned, pauseOwned } from "./keyOwner";
import { FuelShuffle } from "./FuelShuffle";
import { FluxMapDesk } from "./reload/FluxMapDesk";
import { toPlan, heldPercent, validReload } from "./reload/outage";
import { ReloadDesk } from "./reload/ReloadDesk";
import { MaintGame } from "./MaintGame";
import { Desktop } from "./Desktop";
import { LakeScene } from "./LakeScene";
import { PlantCutaway, STILL_CUTAWAY, sitePower } from "./PlantCutaway";
import type { LiveRun } from "./cutawayPaint";
import { HALL_PIPES } from "./hallPlant";
import { siteKind, type CutawayKind } from "./plantLoops";
import { seasonOrDefault, stanceOrDefault, type Season } from "./parlorOS";
import { maintenanceSteamOn } from "./steamRule";
import { applyWorldKey, CABINET_MODES, getKeyOwner, setKeyOwner } from "./keyGate";
import { binds } from "./binds";
import { setShiftHeld, shiftHeld } from "./hold";
import { applyPad, arrowNav, dirOf, emptyPad, isKeyMode, isPadEcho, moveFocus, readPad } from "./screenNav";
import { CornerMonitor } from "./PlantMonitorApp";
import { isMuted, playBed, playBlip, setMuted, unlockAudio, syncWorld, getAudioProbe, bedForRoom } from "./audio";
import { isRevealing, requestSkip } from "./chatter";
import { Chatter } from "./ChatterLine";
import { heartCount } from "./pixel";
import { drawWorld, glyphWidth, paintGlyphs, playerOnScreen, preloadRoomArt } from "./render";
import { changeOver, DEFAULT_PLANT, withTypeDefaults, plantTitle, thermalState, type PlantDesign, type PlantType, type ShuffleCell } from "./plant";
import { prefersReducedMotion, usePrefersReducedMotion } from "./reducedMotion";
import { bootSettings, frameChoice } from "./frameRate";
import { hasSave, hydrateSave, peekSave, wipeSave, writeSave } from "./save";
import { setNextNightSeed } from "./nightwatch/model";
import { NeutronLife } from "./neutrons/NeutronLife";
import { runOf as coreRun } from "./neutrons/model";
import { anatomyLines, hallBlurb, siteLine, coldOpenLine, priyaHonestLine } from "./siteText";
import { LoopSchematic } from "./LoopSchematic";
import { readFace } from "./siteFace";
import { DEPARTMENTS, dayDef, eodNpcLine, incidentOwner, NOT_HELD_SHORE, setWeekContext, shoreLine, yesterdayLine } from "./week";
import { DEFAULT_PLAYER_LOOK, type PlayerLook } from "./artSpec";
import { MAP_HUD, ROOM_BLURB, roomLinks } from "./site";
import { TYPE_PICTURE } from "./TeachFrame";
import { AcademyStage } from "./academy/AcademyStage";
import { BrowserOverlay } from "./browser/BrowserApp";
import { readFlag, topicForDay, type Bench, type TopicId } from "./academy/curriculum";
import { ART } from "./artFlags";
import { PixelMenu, PixelRead } from "./PixelMenu";
import { SettingsSheet } from "./SettingsFields";
import { ControlsCard } from "./ControlsCard";
import { UI } from "./uiStrings";
import { HoldSheet } from "./HoldSheet";
import { makeStableHandlers } from "./stableHandlers";
import { ChoiceList, type Tone } from "./ChoiceList";
import { GoOn, HeartRow, TalkBox } from "./TalkBox";
import { callName, nearPrompt, npcOverObject } from "./nearLabel";
import { GAME_VERSION } from "./version";
import { KnownIssues } from "./KnownIssues";
import { CastFace, PixelBadge, PixelBeat, PixelBrief } from "./IntroScreens";
import { PlayerFace } from "./PlayerFace";
import {
  abortOverlay,
  beginDay,
  beginEndingWalk,
  beginTransition,
  closeAcademy,
  closeStill,
  createState,
  dayIncident,
  emptyActions,
  ensureRun,
  finishArcade,
  finishBuilder,
  finishDay,
  finishLeisure,
  finishMaint,
  finishShuffle,
  finishTrainer,
  nextDay,
  applySetup,
  launchFromDesk,
  leaveDesktop,
  openDesktop,
  resetShift,
  saveDesign,
  noteControlMinute,
  npcsHere,
  slotOf,
  openAcademy,
  openArcade,
  solidAt,
  openCab,
  openShufflePractice,
  pickChoice,
  pushMsg,
  resolveIncident,
  pushLog,
  startShift,
  travelTo,
  tryCloseShift,
  canCloseShift,
  unstick,
  openTalk,
  openStill,
  noticeGlitch,
  overlap,
  bumpTrust,
  update,
  addMinutes,
  type Actions,
  type GameState,
  type Mode,
  type ParlorScores,
} from "./sim";
import type { AcademyTier, Choice, Line, Mood, NpcId, RoleId, RoomIntro } from "./content";
import { copyLines, introFlag, introPinsFor, markIntrosSeen, roomIntroDue, VALVE_JOB_IDS, valveCall, valveWait } from "./roomIntro";
import { coachLine } from "./dayCoach";
import { canSkipAhead } from "./skipAhead";
import { addScene, knownAbout, nextHint, RELOAD_SIGNED, tierOf, TIER_NAME, type Tier } from "./social";
import { backdropAt } from "./socialPlaces";
import { TalkBackdrop } from "./TalkBackdrop";
import { Scrapbook } from "./Scrapbook";
import { Paintings } from "./Paintings";
import { albumCount, backfillAlbum, personCount, readAlbum } from "./album";
import { cabLevel, LADDERS, recordCab } from "./cabLevels";
import { hostDayTrust } from "./hostTrust";
import { ShiftBar } from "./ShiftBar";
import { PrizeShelf } from "./PrizeShelf";
import { bestOf } from "./arcadeBook";
import { readJar, TOYS, tokensForRun, toyState, writeJar } from "./parlorPrizes";
import { CULTURE_INFO, cultureOf, dawnOf, floorKept, floorX, pushOf, stampDawn, tripFloor } from "./floorCulture";
import { TRIP_LINE } from "./flow/floorMoves";
import { DuskFloor, FloorLine, KNews, KPage, WAY_COLOR } from "./flow/FloorK";
import { RETURNING_FLAG, applyCrew, readCarry, snapshotCrew, writeCarry } from "./crewCarry";
import {
  PLANTS,
  advanceWeek,
  choosePlant,
  contextOf,
  cycleWeek,
  decideWeek,
  fridayJob,
  firstWeekAgain,
  fuelLine,
  readCampaign,
  runOf,
  stampShift,
  transferTo,
  lastFriday,
  nextDays,
  verdictCard,
  weekOf,
  weekText,
  writeCampaign,
  STANDDOWN_FLAG,
  type Campaign,
  type PlantId,
  type Verdict,
} from "./campaign";
import { setBossArt } from "./bossArt";
import { NIGHT_WALK_MINUTES, setSkyOverride } from "./daylight";
import { type Mission, missionBoard, nightMissions, withReading } from "./missionBoard";
import { nightWalkDirection, setNightWalk } from "./week";
import { afterFor, carryInto, hallShutAtDawn, pageFor, readLedger, writeLedger } from "./aftermath/model";
import { dayWeek, nightsUnfinished, nightWeek, NIGHTS_STOOD, restartNights, weekName, weekOnWall, partOf } from "./calendar";
import { setNewFloor } from "./aftermath/rope";
import { dueMoment, markMoment } from "./crewMoments";
import { floorStep, newFloor, nextStep, pinPeople, ropeLine, ropesNow, travelShut } from "./aftermath/step";
import { coldWordsHint } from "./weekend/hint";
import { coldOver, heldIssues, holdIssues, issuesOf, readIssues, writeIssues } from "./weekend/issues";
import { LOOK, nightWalkTalk, openingTalk } from "./weekend/talk";
import { clearOutings, readOutings, restedDays, restedFrom, socialDue, wentTo } from "./weekend/socials";
import { WeekendOut } from "./weekend/WeekendOut";
import { fromTheNights, whereTheyWait } from "./aftermath/words";
import { fridayLog } from "./refuel/byType";
import { validBundle, referenceBundle } from "./refuel/bwrBundle";
import { BundleBench, PassDesk, SaltDesk, TipTrace } from "./refuel/RefuelDesks";
import { coltDeskNote, coltDialogue, plantOf, plantSpeaker, plantText } from "./coltVoice";
import { barShown } from "./barRules";
import { setBoardHush } from "./boardMark";
import * as Days from "./flow/days";
import { BenchCard, DayNote, DoorReveal, FridayCheck, ListLook, LockoutJob, MorningCard, NightJob, RepairCard, TellLook, ThirdLookView } from "./flow/WeekScreens";
import { JobScreen } from "./flow/JobScreens";
import { Sunrise } from "./flow/Sunrise";
import { standBy, stepAside } from "./flow/standBy";
import { inFront, roomToTalk } from "./flow/roomToTalk";
import { AGAIN, AGAIN_LATER, asking, BEAT_ASK, holtKnows, mabelSaw, mabelSawLater, PERSON, smallTalk, type Ask } from "./flow/weekTalk";
import { dueFloorTalk, talkKey } from "./floorTalks";
import { eveLines, fridayBeats, speak, weekText as flowWeek } from "./flow/plan";
import { WEEK_ASKS } from "./flow/weekAsks";
import { byTheLake, endOf, lakeKey, lakeLeft, lakeLines, lakeNote, morningRows, passing, repair, repairable, saidClean, settle, signedBlind, tellLate, yoursOf, type Yours } from "./flow/settle";
import { closedRoom, hostOf, hostWaiting, openOn } from "./aftermath/model";
import { deskOpen, earnDesk, watchDesk } from "./deskLock";
import { profileGet, profileSet } from "./profile";
import {
  beatOf,
  cafeWrong,
  callOf,
  eveningOf,
  evenings,
  F,
  kOf,
  flowOn,
  flowPins,
  neededNow,
  found as flowFound,
  lineup,
  lockedDoors,
  lockLine,
  notebookLine,
  rollSeed,
  seasonFor,
  seedOf,
  STOP_NAME,
  stopFor,
  stopsLeft,
  type Evening,
  type Stop,
  chalkMarks,
  dayFound,
  dayStopFor,
  dayStopsLeft,
  designs,
  dk,
  evePrefix,
  holtRoomOf,
  keepFloor,
  stampFloor,
  type FloorBase,
  kitFor,
  planned,
  whoOf,
  whoRoomOf,
  leftOver,
  repairDue,
  REPAIR_PREFIX,
  REPAIRS,
  writeUps,
  type EveCab,
} from "./flow/model";
import { ELENA_BEAT, HOLT_BEAT, LAPTOP_LOCKED, LATER, LEFT, MABEL_AFTER, MABEL_BEAT, NOT_YOU, TOLD, wroteBack } from "./flow/monday";
import { CafeLook, DuskCard, EveningCard, EveningScene, NoteCard, Notebook, setFlowVoice, SheetLook, ValveJob, ValveLook } from "./flow/FlowScreens";
import { LetterScreen, NEWCOMER, readYou, writeYou, type You } from "./flow/Letter";
import { lockedDoorAt, ropeAt, setLaptopOpen, setLocks, setMarks, setThings } from "./flow/world";
import type { AppId } from "./parlorOS";

const GAME_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyE",
  "KeyP",
  "KeyR",
  "KeyH",
  "KeyK",
  "Space",
  "Enter",
  "Escape",
]);

/** Sim modes a desktop window can host. The same overlay runs in a window (from the desktop) or full screen (from the world). */
const DESK_HOSTS: Mode[] = [
  "reactor",
  "academy",
  "shuffle",
  "arcade",
  "fish",
  "plot",
  "horde",
  "delay",
  "golf",
  "rods",
  "pebble",
  "bowl",
  "phys",
  "load",
  "maint",
];

/** Where a new week goes after the wipe question: the setup screen, a new shift from the desktop, or the desktop. */
/** The flow's screens (flow/FlowScreens.tsx). */
type FlowUi = { kind: "look"; at: "cafe" | Stop } | { kind: "stop"; id: string } | { kind: "note" } | { kind: "job" } | { kind: "reveal" } | { kind: "design" } | { kind: "repair" } | { kind: "weekend" } | { kind: "tell" } | { kind: "morning" } | { kind: "check" } | { kind: "letter" } | { kind: "k" };

/** The time on Monday's note, as the week log kept it. */
const NOTE_LOG = /^Day 1 · (\d\d:\d\d) · Control\. 14-B/;

const BEZEL_MODES: Mode[] = [
  "arcade",
  "reactor",
  "shuffle",
  "maint",
  "cabs",
  "fish",
  "plot",
  "horde",
  "delay",
  "golf",
  "rods",
  "pebble",
  "bowl",
  "phys",
  "load",
];

const PLAY_MODES: Mode[] = [
  "play",
  "dialogue",
  "incident",
  "pause",
  "academy",
  "arcade",
  "reactor",
  "still",
  "shuffle",
  "maint",
  "cabs",
  "fish",
  "plot",
  "floor",
  "horde",
  "delay",
  "golf",
  "rods",
  "pebble",
  "bowl",
  "phys",
  "load",
  "ending",
];

function AuthChip() {
  const { user, isPending } = useCurrentUserState();
  const [host, setHost] = useState<string | null>(null);
  useEffect(() => {
    setHost(window.location.hostname);
  }, []);
  // A laptop has no Grok auth broker. Hide the chip there unless sign-in was
  // explicitly turned on. The sandbox preview host still shows it.
  const forced = import.meta.env.VITE_AUTH_ENABLED === "true";
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  if (!authEnabled || user?.isDevFallback) return null;
  if (host === null || (loopback && !forced)) return null;
  if (isPending) return <div className="h-8 w-8 animate-pulse rounded-full bg-surface" />;
  if (user) return <UserButton />;
  return (
    <Link
      to="/login"
      className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted hover:border-border-strong hover:text-fg"
    >
      Sign in
    </Link>
  );
}

/** What the menu says about the save on disk. Wall-clock time, then day or night. */
/** Where their usual hello makes sense (content.ts NPC_INTRO): nobody talks to a pump, or stands up from a desk, at a rope. */
const WHO_AT: Partial<Record<NpcId, RoomId>> = { tommy: "maintenance", holt: "control", marcus: "engineering" };

/** Their trust on the morning this week began: what the last one left, or where a stranger starts. */
function weekStart(plant: PlantId): Record<NpcId, number> {
  const was = readCarry(plant)?.trust ?? {};
  return Object.fromEntries((Object.keys(NPCS) as NpcId[]).map((id) => [id, Math.max(NPCS[id].startTrust, was[id] ?? 0)])) as Record<NpcId, number>;
}

/** Is the saved shift at this plant on its nights? For the title screen. */
function savedOnNights(plant: PlantId): boolean {
  const f = peekSave()?.flags;
  return !!f && plantOf(f) === plant && !!f["rot:nights"];
}

function formatSaveNote(data: ReturnType<typeof peekSave>): string {
  if (!data || !Number.isFinite(data.savedAt)) return "";
  const d = new Date(data.savedAt);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const flags = data.flags ?? {};
  let where = `Day ${data.day}`;
  if (flags["rot:dawn"] || flags["rot:complete"]) where = "Dawn";
  else if (flags["rot:nights"]) {
    let n = 0;
    while (flags[`night:${n + 1}:done`]) n += 1;
    where = `Night ${Math.min(4, n + 1)}`;
  }
  const part = weekOf(flags);
  const week = part ? `Week ${flags["rot:nights"] ? nightWeek(part) : dayWeek(part)}, ` : "";
  return `Saved ${hh}:${mm}, ${week}${where}`;
}

/** A screen that is not part of the menu. Its module loads the first time it is shown. */
function later(load: () => Promise<{ default: (props: any) => ReactNode }>) {
  const Inner = lazy(load);
  return function Later(props: any) {
    return (
      <Suspense fallback={null}>
        <Inner {...props} />
      </Suspense>
    );
  };
}

const CabinetGame = later(() => import("./cabs/Cabinet").then((m) => ({ default: m.CabinetGame })));
const PrizeRoom = later(() => import("./PrizeShelf").then((m) => ({ default: m.PrizeRoom })));
const DelayGame = later(() => import("./cabs/DelayDoor").then((m) => ({ default: m.DelayDoor })));
const NightRotation = later(() => import("./NightWatch").then((m) => ({ default: m.NightRotation })));

export function GameApp() {
  const [stableHandler] = useState(makeStableHandlers);
  const wrapRef = useRef<HTMLDivElement>(null);
  /** The person who took E from an object last frame (personFacing), so this frame's E goes to them. */
  const facedRef = useRef<NpcId | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState>(createState());
  const keysRef = useRef<Set<string>>(new Set());
  const edgesRef = useRef<Set<string>>(new Set());
  const stickRef = useRef({ x: 0, y: 0, active: false });
  const padRef = useRef(emptyPad());
  const modeRef = useRef<Mode>("splash");
  const sigRef = useRef("");
  const talkRef = useRef<{ dialogue: Line[] | null; acc: number }>({ dialogue: null, acc: 0 });
  /**
   * Day 1: an introduction playing as the way into a room (content.ts ROOM_INTROS). The world waits under it; Space,
   * Enter, E or a click reads on, Esc skips to the talk. `j` is the exchange on screen.
   */
  const roomBeatRef = useRef<{ intro: RoomIntro; j: number; lock: number; done?: () => void } | null>(null);
  /**
   * The flow's screen on top of the world, if one is up (docs/GAME-FLOW.md, flow/model.ts). The world waits under it.
   * Which screen is due is worked out from the shift's flags, so a reload lands on the same one.
   */
  const flowRef = useRef<FlowUi | null>(null);
  /** You picked this game off the arcade's list, so leaving it puts you back in front of the list. */
  const fromHall = useRef(false);
  /** Somebody who has come by to talk to the person you're about to walk in on (floorTalks.ts), while you're in that room. */
  const guestRef = useRef<{ id: NpcId; with: NpcId; room: RoomId; post: NpcSlot } | null>(null);
  const enteredRef = useRef("");
  const [flowUi, setFlowUi] = useState<FlowUi | null>(null);
  /** Beside you, now. Nobody moves while a talk is on, so they have to be there before it starts. */
  const bringOver = (s: GameState, id: NpcId, spot: { x: number; y: number; face: "up" | "down" | "left" | "right" }) => {
    stayRef.current = { id, room: s.room, post: { room: s.room, ...spot, radius: 0 } };
    const live = s.npcLive[id];
    if (live?.room === s.room) Object.assign(live, { x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, facing: spot.face });
  };
  const showFlow = (ui: FlowUi | null) => {
    // While you're looking at something, whoever came over to talk goes back to where they belong.
    if (ui && (ui.kind === "stop" || ui.kind === "note" || (ui.kind === "look" && ui.at !== "cafe"))) stayRef.current = null;
    // The core is drawn with Priya, so when you look up from it she's beside you.
    if (ui?.kind === "design") {
      const s = stateRef.current, spot = standBy(s, (x, y) => solidAt(x, y, s, s.room, false));
      if (spot) bringOver(s, "priya", spot);
    }
    flowRef.current = ui;
    setFlowUi(ui);
    keysRef.current.clear();
    edgesRef.current.clear();
    stickRef.current = { x: 0, y: 0, active: false };
  };
  /** The computer comes last (deskLock.ts). */
  const [desk, setDesk] = useState(() => deskOpen());
  useEffect(() => watchDesk(() => setDesk(deskOpen())), []);
  setLaptopOpen(desk);
  const deskRef = useRef(desk);
  deskRef.current = desk;
  const lockToastRef = useRef(0);
  const [eveWho, setEveWho] = useState<Evening | null>(null);
  /** The day that is just starting (flow/Sunrise.tsx), and whether it's still in front of everything. */
  const [sunrise, setSunrise] = useState<number | null>(null);
  const sunriseRef = useRef(false);
  const [roomBeat, setRoomBeat] = useState<{ intro: RoomIntro; j: number } | null>(null);
  /** The room the introduction check last ran in: a beat plays on the way in, not when someone walks up to you. */
  const introRoomRef = useRef<string | null>(null);
  /** The person just introduced stays where you met them until you leave the room (week.ts setIntroPins). */
  const stayRef = useRef<{ id: NpcId; room: string; post: NonNullable<RoomIntro["post"]> } | null>(null);
  /** The talk on screen carries on an introduction or the valve call: its first line doesn't repeat the who-card. */
  const introTalkRef = useRef({ pending: false, on: false });
  const [mode, setMode] = useState<Mode>("splash");
  const [ready, setReady] = useState(false);
  const [touch, setTouch] = useState(false);
  const [saved, setSaved] = useState(false);
  /** The long game (campaign.ts): which plant, which week, stand-downs. Machine profile, not the shift save. */
  const [camp, setCamp] = useState<Campaign>(() => readCampaign());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  /** The plant shrinking into its taskbar tab on the way out, or growing back out of it on return. */
  const [plantAnim, setPlantAnim] = useState<"out" | "in" | null>(null);
  const leavingRef = useRef(false);
  const prevModeRef = useRef<Mode>(mode);
  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = mode;
    const fromDesk = prev === "desktop" || (stateRef.current.deskHost && DESK_HOSTS.includes(prev));
    if (!fromDesk || mode !== "play") return;
    setPlantAnim("in");
    const id = window.setTimeout(() => setPlantAnim(null), 320);
    return () => window.clearTimeout(id);
    // Only the mode change matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  // A returning week (crewCarry.ts): they've met you. The introductions are for the first week, so the intro
  // hands straight to the morning brief, however the build finished.
  useEffect(() => {
    const st = stateRef.current;
    if (mode !== "intro" || !st.flags[RETURNING_FLAG]) return;
    st.mode = "brief";
    st.introLock = 1.05;
    modeRef.current = "brief";
    setMode("brief");
  }, [mode]);
  /** The plant's taskbar asked the desktop to open one app (or the start menu). n changes per click. */
  const [deskReq, setDeskReq] = useState<{ app: AppId | "start"; n: number } | null>(null);
  const [askWipe, setAskWipe] = useState(false);
  const [look, setLook] = useState<PlayerLook>(DEFAULT_PLAYER_LOOK);
  /** Mabel's prize case is open, not the list of cabinets. */
  const [prizes, setPrizes] = useState(false);
  useEffect(() => { if (mode !== "cabs") setPrizes(false); }, [mode]);
  const [, bump] = useState(0);
  const refresh = () => bump((n) => n + 1);
  /**
   * The walk in to a night watch: from the café at 18:00, across the lot and through the hall to the watch desk
   * in Control, in the dark (daylight.ts holds the sky at night; week.ts sends the day crew home). Arriving in
   * Control hands over to the night shift. Nothing is saved mid-walk: a reload goes back to the night's opener.
   */
  const nightWalkRef = useRef<null | { n: number; arrived: number; prev: Pick<GameState, "mode" | "room" | "x" | "y" | "facing" | "minutes" | "period" | "timeLabel"> }>(null);
  const [nightWalkNo, setNightWalkNo] = useState(0);
  /** Goes up when a night week starts over, so its cards do too. */
  const [nightsKey, setNightsKey] = useState(0);
  const startNightWalk = (n: number) => {
    const s = stateRef.current;
    nightWalkRef.current = { n, arrived: 0, prev: { mode: s.mode, room: s.room, x: s.x, y: s.y, facing: s.facing, minutes: s.minutes, period: s.period, timeLabel: s.timeLabel } };
    setNightWalk(true);
    setSkyOverride(NIGHT_WALK_MINUTES);
    s.mode = "play";
    s.room = "cafe";
    s.x = CAFE_SPAWN.x;
    s.y = CAFE_SPAWN.y;
    s.facing = "up";
    s.sitting = false;
    s.minutes = 700; // the sim's clock sits mid-shift, well clear of the day's close; the sky says 18:00
    s.period = "midday";
    s.closePrompt = false;
    s.npcLive = {};
    s.announce = `Night ${n} · Cafe`;
    s.announceT = 2.6;
    const cold = !!heldIssues(s.flags).mabel;
    pushMsg(s, cold ? "The café's dark. There's a cup out on the counter with your name by it." : n === 1 ? "Mabel's closing up. She looks like she's got something to tell you." : "Mabel's closing up. \"Go on, love. The light will be on when you're done.\"");
    setNightWalkNo(n);
    applyMode("play");
    refresh();
  };
  const endNightWalk = () => {
    const w = nightWalkRef.current;
    if (!w) return;
    const s = stateRef.current;
    Object.assign(s, w.prev);
    s.npcLive = {};
    s.flags["rot:atDesk"] = true;
    nightWalkRef.current = null;
    setNightWalk(false);
    setSkyOverride(null);
    setNightWalkNo(0);
    applyMode(s.mode);
    refresh();
  };
  const [hold, setHold] = useState(false);
  const [issues, setIssues] = useState(false);
  const quietMotion = usePrefersReducedMotion();

  const applyMode = (next: Mode) => {
    if (next === "reactor") ensureRun(stateRef.current);
    stateRef.current.mode = next;
    modeRef.current = next;
    setMode(next);
  };

  useEffect(() => {
    bootSettings();
    setReady(true);
    preloadRoomArt();
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    unlockAudio();
    const keys = keysRef.current;
    const edges = edgesRef.current;

    const down = (e: KeyboardEvent) => {
      const nights = !!stateRef.current.flags["rot:nights"] && !nightWalkRef.current;
      if (isPadEcho() && (arrowNav(modeRef.current, nights) || isKeyMode(modeRef.current))) return;
      // Night rotation owns 1–8, Space, B, R and E. The lot underneath does not walk or pause.
      // The flow's panels are buttons: Enter, Space and E go to the one with the focus, not to the world.
      if (nights || flowRef.current || (modeRef.current === "eod" && flowOn(stateRef.current))) return;
      // N opens your note, while you have one nobody has heard.
      if (e.code === "KeyN" && modeRef.current === "play" && flowOn(stateRef.current) && stateRef.current.day < 5 && beatOf(stateRef.current) === "call") {
        showFlow({ kind: "note" });
        return;
      }
      applyWorldKey(e, modeRef.current, keys, edges, GAME_CODES);
    };
    const holdKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || keysOwned() || pauseOwned()) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const mode = modeRef.current;
      const nights = !!stateRef.current.flags["rot:nights"] && !nightWalkRef.current;
      if (shiftHeld()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setShiftHeld(false);
        setHold(false);
        return;
      }
      if (mode === "desktop" || mode === "menu" || mode === "splash" || mode === "pause") return;
      const cabinet = CABINET_MODES.has(mode);
      if (!nights && !cabinet) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setShiftHeld(true);
      setHold(true);
    };
    const nav = (e: KeyboardEvent) => {
      if (keysOwned()) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const nights = !!stateRef.current.flags["rot:nights"] && !nightWalkRef.current;
      if (!arrowNav(flowRef.current ? "setup" : modeRef.current, nights)) return;
      const dir = dirOf(e.code);
      if (dir) {
        e.preventDefault();
        e.stopPropagation();
        moveFocus(dir);
        return;
      }
      if (modeRef.current === "menu" && (e.code === "Enter" || e.code === "Space")) {
        const el = document.activeElement as HTMLElement | null;
        if (el && el.tagName === "BUTTON" && el.closest("[data-testid=pixel-menu]")) {
          e.preventDefault();
          e.stopPropagation();
          el.click();
        }
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", holdKey, true);
    window.addEventListener("keydown", nav, true);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    const hidden = () => {
      if (document.visibilityState !== "visible") clear();
    };
    document.addEventListener("visibilitychange", hidden);

    window.__controlsTest = {
      getX: () => stateRef.current.x,
      getY: () => stateRef.current.y,
      getFacing: () => stateRef.current.facing,
      getRoom: () => stateRef.current.room,
      getMode: () => stateRef.current.mode,
      getMinutes: () => stateRef.current.minutes,
      getPeriod: () => stateRef.current.period,
      getMural: () => ROOMS[stateRef.current.room].muralH,
      getDay: () => stateRef.current.day,
      setKeys: (codes: string[]) => {
        keys.clear();
        for (const c of codes) keys.add(c);
      },
      begin: () => {
        stateRef.current.mode = "menu";
        modeRef.current = "menu";
        setMode("menu");
      },
      bootPlay: () => {
        const s = stateRef.current;
        startShift(s, "transferred");
        finishBuilder(s, s.plant ?? DEFAULT_PLANT);
        s.mode = "play";
        s.room = "cafe";
        s.x = CAFE_SPAWN.x;
        s.y = CAFE_SPAWN.y;
        s.facing = CAFE_SPAWN.facing;
        s.sitting = false;
        s.flags.mabelTalked = true;
        s.flags.mabelSat = true;
        s.flags["seen:cafe"] = true;
        // Starts mid-morning, so nobody is met by walking into their room (roomIntro.ts).
        markIntrosSeen(s.flags);
        unstick(s);
        modeRef.current = "play";
        setMode("play");
      },
      warp: (room, x, y) => {
        const s = stateRef.current;
        s.room = room as GameState["room"];
        s.x = x;
        s.y = y;
        s.flags[`seen:${room}`] = true;
        s.mode = "play";
        modeRef.current = "play";
        setMode("play");
        bump((n) => n + 1);
      },
      setMinutes: (n: number) => {
        const s = stateRef.current;
        s.minutes = n;
        s.period = n < 11 * 60 + 30 ? "morning" : n < 14 * 60 ? "midday" : "afternoon";
        s.timeLabel = `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
        if (n >= 16 * 60 + 20) s.closePrompt = true;
      },
      setLook: (hoodie: string, hair: string, glasses: boolean) => {
        const next: PlayerLook = {
          hoodie: hoodie as PlayerLook["hoodie"],
          hair: hair as PlayerLook["hair"],
          glasses,
        };
        stateRef.current.playerLook = next;
        setLook(next);
      },
      finishBuild: () => {
        const s = stateRef.current;
        finishBuilder(s, s.plant ?? DEFAULT_PLANT);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      setDay: (n: number) => {
        const s = stateRef.current;
        s.day = n;
        beginDay(s);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      getPlant: () => stateRef.current.plant,
      openDesk: () => {
        const s = stateRef.current;
        openDesktop(s);
        applyMode("desktop");
      },
      deskLaunch: (mode: string) => {
        const s = stateRef.current;
        launchFromDesk(s, mode as Mode);
        applyMode(s.mode);
      },
      getDesk: () => ({ ...stateRef.current.desktop }),
      getSetup: () => ({ ...stateRef.current.setup }),
      getDeskHost: () => stateRef.current.deskHost,
      getRole: () => stateRef.current.role,
      save: () => writeSave(stateRef.current, true),
      load: () => {
        const ok = hydrateSave(stateRef.current);
        if (ok) {
          modeRef.current = stateRef.current.mode;
          setMode(stateRef.current.mode);
        }
        return ok;
      },
      hasSave: () => hasSave(),
      wipe: () => {
        wipeSave();
        setSaved(false);
        return true;
      },
      getObjective: () => stateRef.current.objective,
      getCatch: () => stateRef.current.catches,
      setFlag: (k: string, v: boolean) => {
        stateRef.current.flags[k] = v;
        bump((n) => n + 1);
      },
      // Read-only: the day-1 introduction on screen, if one is playing.
      getRoomIntro: () => (roomBeatRef.current ? { id: roomBeatRef.current.intro.id, j: roomBeatRef.current.j } : null),
      // Labelled setup for screenshots: play a room's introduction now, at exchange j (content.ts ROOM_INTROS). It
      // runs as a real one does: the world waits, and the talk follows when it ends. False for an unknown id.
      setRoomIntro: (id: string, j = 0) => {
        const intro = ROOM_INTROS.find((it) => it.id === id);
        if (!intro) return false;
        const s = stateRef.current;
        s.mode = "play";
        modeRef.current = "play";
        setMode("play");
        const at = Math.max(0, Math.min(intro.beat.exchanges.length - 1, j));
        roomBeatRef.current = { intro, j: at, lock: 0.5 };
        setRoomBeat({ intro, j: at });
        return true;
      },
      // Labelled setup for audits: someone's trust, as if earned (the close scenes need 24 gained, day 4 on).
      setTrust: (npc: string, n: number) => {
        const s = stateRef.current;
        if (npc in s.trust) s.trust[npc as NpcId] = Math.max(0, Math.min(100, n));
        bump((v) => v + 1);
      },
      setNightSeed: (n: number) => {
        setNextNightSeed(n);
      },
      setResidue: (key: string, how: string) => {
        const s = stateRef.current;
        if (key !== "valve" && key !== "tag" && key !== "dose" && key !== "log") return;
        if (how !== "open" && how !== "caught" && how !== "hid") return;
        s.residue[key] = how;
      },
      setMaintDone: (v: boolean) => {
        stateRef.current.maintDone = v;
      },
      canClose: () => canCloseShift(stateRef.current),
      reportHere: () => {
        const s = stateRef.current;
        s.flags.glitchSeen = true;
        s.flags.glitchVisible = true;
        s.incidentResolved = true;
        s.reports += 1;
        s.catches += 1;
        s.flags.academy = true;
        s.flags.trainer = true;
        s.flags.mabelTalked = true;
        s.flags.mabelSat = true;
        s.weekLog.push({ day: s.day, kind: "report", text: `Day ${s.day} · Caught on the paper.` });
      },
      travel: (room) => {
        const s = stateRef.current;
        travelTo(s, room as GameState["room"]);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      startTalk: (npc) => {
        const s = stateRef.current;
        openTalk(s, npc as NpcId);
        modeRef.current = s.mode;
        setMode(s.mode);
        bump((n) => n + 1);
      },
      openIncident: () => {
        const s = stateRef.current;
        s.incidentOpen = true;
        s.mode = "incident";
        modeRef.current = "incident";
        setMode("incident");
      },
      setIntro: (i: number, j?: number) => {
        const s = stateRef.current;
        s.introI = Math.max(0, Math.min(INTRO.length - 1, i));
        s.introJ = Math.max(0, j ?? 0);
        s.mode = "intro";
        modeRef.current = "intro";
        setMode("intro");
      },
      setRole: () => {
        stateRef.current.mode = "role";
        modeRef.current = "role";
        setMode("role");
      },
      setBrief: () => {
        const s = stateRef.current;
        if (!s.day) s.day = 1;
        s.mode = "brief";
        modeRef.current = "brief";
        setMode("brief");
      },
      setHold: (n: number | null) => {
        if (n == null) delete window.__ccHold;
        else window.__ccHold = n;
        window.dispatchEvent(new Event("cc-hold"));
      },
      setOy: (n: number | null) => {
        if (n == null) delete window.__ccOy;
        else window.__ccOy = n;
        window.dispatchEvent(new Event("cc-oy"));
      },
      setBuild: () => {
        const s = stateRef.current;
        s.mode = "build";
        modeRef.current = "build";
        setMode("build");
      },
      setAcademy: (i: number) => {
        const s = stateRef.current;
        s.academyI = Math.max(0, Math.min(ACADEMY.length - 1, i));
        s.mode = "academy";
        s.flags.academy = true;
        modeRef.current = "academy";
        setMode("academy");
      },
      openStillId: (id: string) => {
        const s = stateRef.current;
        openStill(s, id);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      getAcademyTitle: () => ACADEMY[stateRef.current.academyI]?.title ?? "",
      forceEod: () => {
        const s = stateRef.current;
        s.incidentResolved = true;
        s.flags.academy = true;
        s.flags.trainer = true;
        s.minutes = 16 * 60 + 30;
        s.period = "afternoon";
        s.timeLabel = "16:30";
        s.closePrompt = true;
        if (!s.weekLog.some((e) => e.day === s.day)) {
          s.weekLog.push({ day: s.day, kind: "note", text: `Day ${s.day} · Shift closed.` });
        }
        finishDay(s);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      beginEnding: () => {
        const s = stateRef.current;
        beginEndingWalk(s);
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      resolve: (how: string) => {
        const s = stateRef.current;
        const way = how === "hide" || how === "peer" || how === "report" ? how : "report";
        s.mode = "play";
        resolveIncident(s, way);
        modeRef.current = s.mode;
        setMode(s.mode);
        bump((n) => n + 1);
      },
      getLines: () => stateRef.current.dialogue.map((l) => l.text),
      getTrust: (id: string) => stateRef.current.trust[id as keyof typeof stateRef.current.trust] ?? 0,
      getResidue: () => ({ ...stateRef.current.residue }),
      setShuffle: (v: boolean) => {
        stateRef.current.shuffleDone = v;
      },
      getLive: () => {
        const s = stateRef.current;
        return (Object.keys(s.npcLive) as (keyof typeof s.npcLive)[]).map((id) => {
          const n = s.npcLive[id];
          if (!n) return null;
          return {
            id,
            room: n.room,
            x: Math.round(n.x),
            y: Math.round(n.y),
            face: n.facing,
            emote: n.emote,
          };
        }).filter(Boolean);
      },
      choose: (id: string) => {
        const s = stateRef.current;
        for (let i = 0; i < s.dialogue.length; i++) {
          const c = s.dialogue[i]?.choices?.find((x) => x.id === id);
          if (c) {
            s.dialogueI = i;
            pickChoice(s, c);
            return;
          }
        }
      },
      getFlags: () => ({ ...stateRef.current.flags }),
      getWeekLog: () => stateRef.current.weekLog.map((e) => ({ ...e })),
      getNpcs: () => npcsHere(stateRef.current).map((n) => n.id),
      openCab: (id: string) => {
        const s = stateRef.current;
        openCab(s, id as Parameters<typeof openCab>[1], "play");
        modeRef.current = s.mode;
        setMode(s.mode);
      },
      openBench: () => {
        const s = stateRef.current;
        ensureRun(s);
        s.returnMode = "play";
        s.mode = "reactor";
        modeRef.current = "reactor";
        setMode("reactor");
      },
      getRun: () => ({ ...stateRef.current.run, history: stateRef.current.run.history.length }),
      getEnded: () => stateRef.current.ended,
      getTimeLabel: () => stateRef.current.timeLabel,
      getClosePrompt: () => stateRef.current.closePrompt,
      setSky: (m: number | null) => setSkyOverride(m),
      getSitting: () => stateRef.current.sitting,
      getMoving: () => stateRef.current.moving,
      getPhase: () => stateRef.current.walkPhase,
      getAudio: () => getAudioProbe(),
      pose: (opts) => {
        const s = stateRef.current;
        if (opts.x != null) s.x = opts.x;
        if (opts.y != null) s.y = opts.y;
        if (opts.facing) s.facing = opts.facing as GameState["facing"];
        if (opts.phase != null) s.walkPhase = opts.phase;
        if (opts.moving != null) s.moving = opts.moving;
        if (opts.sitting != null) s.sitting = opts.sitting;
        s.poseHold = opts.hold ?? 0.55;
        s.mode = "play";
        modeRef.current = "play";
        setMode("play");
      },
    };

    let lastPaint = performance.now();
    let raf = 0;
    let apart: { x: number; y: number } | null | undefined;
    let saveAcc = 0;
    let savedRoom = stateRef.current.room;
    let simAcc = 0;
    let pace: "full" | "half" = "full";
    let lastWork = 0;
    let lastHold = 0;
    const gaps: { t: number; ms: number }[] = [];
    const holds: { t: number; ms: number }[] = [];
    let record: number[] | null = null;
    const STEP = 1 / 60;
    const HALF = 1000 / 30;
    // Auto stays on the display clock. Drop to 30 only when a 2s run of pictures
    // is later than 18 ms, or the thread hold averages over 14 ms. Come back
    // after 2s under 10 ms. 60 and 30 in settings skip that and force a rate.
    const choiceOf = () => frameChoice(stateRef.current.desktop);
    let holdOpen = false;
    let holdStart = 0;
    const holdBox = new MessageChannel();
    holdBox.port1.onmessage = () => {
      if (!holdOpen) return;
      holdOpen = false;
      const t = performance.now();
      const ms = t - holdStart;
      lastHold = ms;
      if (!(ms > 0 && ms < 80)) return;
      if (choiceOf() !== "auto") return;
      holds.push({ t, ms });
      const horizon = t - 2000;
      while (holds.length && holds[0].t < horizon) holds.shift();
      if (holds.length < 8) return;
      const span = holds[holds.length - 1].t - holds[0].t;
      if (span < 1900) return;
      let sum = 0;
      for (const h of holds) sum += h.ms;
      const avg = sum / holds.length;
      if (pace === "full" && avg > 14) {
        pace = "half";
        holds.length = 0;
        gaps.length = 0;
      } else if (pace === "half" && avg < 10) {
        pace = "full";
        holds.length = 0;
        gaps.length = 0;
      }
    };
    const held = (a: Actions): Actions => ({
      moveX: a.moveX,
      moveY: a.moveY,
      interact: false,
      peer: false,
      report: false,
      hide: false,
      confirm: false,
      heldConfirm: a.heldConfirm,
      back: false,
      pause: false,
    });
    window.__framePace = {
      rate: () => pace,
      work: () => lastWork,
      hold: () => lastHold,
      choice: () => choiceOf(),
      start: () => {
        record = [];
      },
      stop: () => {
        const out = record ? record.slice() : [];
        record = null;
        return out;
      },
    };
    const onPlantDl = () => {
      writeSave(stateRef.current, false);
    };
    window.addEventListener("cc-plant-download", onPlantDl);
    // At Colt's plant, Holt's lines are Colt's (coltVoice.ts); on a Friday with no outage, "outage" talk reads as the
    // end of the week (refuel/byType.ts). Copies: the content arrays are shared.
    const voiceFor = (s: GameState, lines: Line[]): Line[] => {
      const ctx = contextOf(s.flags, s.plant?.type ?? "pwr");
      const kind = siteKind(s.plant);
      const swapped = lines.map((l) =>
        l.text.includes("I've read your loading sheet four times")
          ? { ...l, text: priyaHonestLine(kind) }
          : l
      );
      if (ctx.plant !== "colt" && ctx.week < 1) return swapped;
      const voiced = ctx.plant === "colt" ? coltDialogue(swapped) : swapped.map((l) => ({ ...l }));
      return voiced.map((l) => ({ ...l, text: weekText(l.text, ctx) }));
    };
    const startRoomBeat = (s: GameState, intro: RoomIntro, done?: () => void) => {
      roomBeatRef.current = { intro, j: 0, lock: 0.5, done };
      setRoomBeat({ intro, j: 0 });
      // The beat is the hello; a toast from the day card ("Mabel is already looking at you") would repeat it after.
      s.toastT = 0;
    };
    // The beat ends in the room: the person carries on the same conversation, question and all (content.ts `talk`).
    const endRoomBeat = (s: GameState) => {
      const beat = roomBeatRef.current;
      if (!beat) return;
      roomBeatRef.current = null;
      setRoomBeat(null);
      const it = beat.intro;
      s.flags[introFlag(it.id)] = true;
      if (beat.done) {
        beat.done();
        return;
      }
      if (it.id === "door") return;
      const npc = it.id as NpcId;
      if (it.post) stayRef.current = { id: npc, room: it.room, post: it.post };
      openTalk(s, npc);
      if (it.talk) {
        s.dialogue = copyLines(it.talk);
        s.dialogueI = 0;
      }
      introTalkRef.current.pending = true;
    };
    // Valve 14 on day 1: the call ends in a short scene with the person it went to, not a toast.
    const openValveScene = (s: GameState, call: "report" | "peer" | "hide") => {
      const pack = dayIncident(s);
      const toast = pack[call];
      if (s.toast === toast) s.toastT = 0;
      s.messages = s.messages.filter((m) => m.text !== toast);
      // A scene, not a talk: set as already seen, so no social scene is added after it.
      s.dialogue = voiceFor(s, copyLines(VALVE_CALL.after[call]));
      talkRef.current.dialogue = s.dialogue;
      introTalkRef.current.on = true;
      s.dialogueI = 0;
      s.talkNpc = call === "report" ? "holt" : call === "peer" ? "elena" : "jordan";
      s.mode = "dialogue";
    };
    /** A scene, not a talk: marked as already seen, so no trust scene is added after it. */
    const playLines = (s: GameState, lines: readonly Line[], npc: NpcId | null) => {
      s.toastT = 0;
      s.messages = [];
      s.dialogue = voiceFor(s, copyLines(lines));
      talkRef.current.dialogue = s.dialogue;
      introTalkRef.current.on = true;
      s.dialogueI = 0;
      s.talkNpc = npc;
      s.mode = "dialogue";
    };
    /**
     * A morning's talk, in the room you walked into (the owner, 26 December 2026: too many formats). It used to cut to a
     * framed picture on black; now the person is standing in front of you, and it's the same box as every other talk.
     * `done` runs when it's over, however it ends.
     */
    let afterTalk: (() => void) | null = null;
    const talkBeat = (s: GameState, who: NpcId, beat: RoomIntro["beat"], done: () => void, more: { first?: string | null; second?: string | null; ask?: Ask; id?: string } = {}) => {
      const plain = (t: string) => t.replace(/^“|”$/g, "");
      let lines: Line[] = beat.exchanges.map((e) => ({ speaker: e.you ? "You" : PERSON[who], text: plain(e.line), mood: "even" as const }));
      const add = (t: string): Line => ({ speaker: PERSON[who], text: t, mood: "warm" });
      if (more.second) lines.splice(1, 0, add(more.second));
      if (more.first) lines.unshift(add(more.first));
      if (more.ask) lines = asking(lines, more.id ?? `say:d${s.day}:${who}:am`, more.ask);
      const head = say(beat.title);
      for (const l of lines) l.head = head;
      const n = npcsHere(s).find((x) => x.id === who);
      if (n) s.facing = Math.abs(n.x - s.x) > Math.abs(n.y - s.y) ? (n.x < s.x ? "left" : "right") : n.y < s.y ? "up" : "down";
      playLines(s, lines, who);
      afterTalk = done;
    };
    /** Who has something to say to you in this room, the moment you walk in. */
    const hostHere = (s: GameState): NpcId | null => {
      const beat = beatOf(s), f = s.flags;
      if (s.day === 1 && !planned(s)) {
        if (beat === "coffee") return s.room === "cafe" ? "mabel" : null;
        return beat !== "brief" ? null : s.room === "gate" && !f[F.elena] ? "elena" : s.room === "control" ? "holt" : null;
      }
      if (beat === "coffee") return s.room === "cafe" ? "mabel" : null;
      if (beat === "brief") return s.room === (planned(s) && holtAtMabels(contextOf(f).after ?? null, s.day) ? "cafe" : holtRoomOf(s)) ? "holt" : null;
      if (beat !== "rounds") return null;
      if (s.day < 5) return !f[dk(s.day, "met")] && s.room === whoRoomOf(s) ? whoOf(s) : null;
      return s.room === "reactor" && (planned(s) ? !f[dk(5, "door")] : !!f[dk(5, "door")] && !f[dk(5, "inside")]) ? "priya" : null;
    };
    /** On the first Thursday he stays in his chair, and you go over to him. Otherwise they come and meet you. */
    const sitting = (s: GameState, id: NpcId) => id === "holt" && s.day === 4 && !planned(s) && plantOf(s.flags) !== "colt";
    const comeOver = (s: GameState) => {
      if (s.pendingRoom) return;
      const who = hostHere(s);
      const stay = stayRef.current;
      // Already on the way, unless that was to where you were standing yesterday.
      if (!who || sitting(s, who) || (stay?.id === who && stay.room === s.room && Math.hypot(stay.post.x - s.x, stay.post.y - s.y) < 72)) return;
      const n = npcsHere(s).find((x) => x.id === who);
      if (n && Math.hypot(n.x - s.x, n.y - s.y) < 60) return;
      const spot = standBy(s, (x, y) => solidAt(x, y, s, s.room, false));
      if (spot) bringOver(s, who, spot);
    };
    /**
     * What you walk in on, in the later weeks: two of them, talking (floorTalks.ts). They used to talk to people who
     * weren't there. The other one has come by, so they're standing together when the door opens. Null if nobody here has
     * one due, or if today needs either of them somewhere else.
     */
    const walkIn = (s: GameState): { id: NpcId; with: NpcId; room: RoomId; post: NpcSlot } | null => {
      const beat = beatOf(s), after = contextOf(s.flags).after ?? null;
      if (s.day > 4 || beat === "coffee" || beat === "brief" || closedRoom(after, s.day)) return null;
      const issues = readIssues(plantOf(s.flags), weekOf(s.flags)), here = npcsHere(s);
      const busy = (id: NpcId) => id === whoOf(s) || id === neededNow(s) || id === kitFor(s)?.desk || id === hostHere(s) || !!coldOver(issues, s.flags, id);
      for (const n of here) {
        let k = 1;
        while (s.flags[talkKey(n.id, k)]) k += 1;
        const due = busy(n.id) ? null : dueFloorTalk(s.flags, n.id, k);
        if (!due || busy(due.with) || here.some((x) => x.id === due.with)) continue;
        const spot = standBy({ x: n.x, y: n.y, facing: n.facing }, (x, y) => solidAt(x, y, s, s.room, false));
        if (!spot || Math.hypot(spot.x - s.x, spot.y - s.y) < 36) continue;
        return { id: due.with, with: n.id, room: s.room, post: { room: s.room, x: spot.x, y: spot.y, face: spot.face, radius: 0 } };
      }
      return null;
    };
    /**
     * A job is in a room of its own. If you said it somewhere else, the two of you go there: it used to open over
     * whatever you were standing in, so you shut a valve in Control from the middle of the parking lot.
     */
    const atTheJob = (s: GameState): boolean => {
      const week1 = !planned(s), who = whoOf(s);
      const room: RoomId = week1 && (s.day === 1 || s.day === 4) ? "control" : whoRoomOf(s);
      if (s.room === room || closedRoom(contextOf(s.flags).after ?? null, s.day) === room) return true;
      const home = week1 && s.day === 1 ? { x: 106, y: 200 } : week1 && s.day === 4 ? { x: 152, y: 182 } : slotOf(s, who).room === room ? slotOf(s, who) : null;
      const you = home && standBy({ ...home, facing: "right" }, (x, y) => solidAt(x, y, s, room, false));
      if (!home || !you) return true;
      stayRef.current = { id: who, room, post: { room, x: home.x, y: home.y, face: you.face === "left" ? "right" : "left", radius: 0 } };
      beginTransition(s, room, you, you.face);
      addMinutes(s, 6);
      return false;
    };
    /** Close enough to talk. */
    const byYou = (s: GameState, who: NpcId, reach = 72) => npcsHere(s).some((n) => n.id === who && Math.hypot(n.x - s.x, n.y - s.y) < reach);
    /** Meeting someone in a beat counts as the first talk, the way sim.ts openTalk counts it. */
    const met = (s: GameState, id: NpcId) => {
      if (!s.flags[`${id}Talked`]) bumpTrust(s, id, 4);
      s.flags[`${id}Talked`] = true;
      s.flags[`social:met:${id}`] = true;
    };
    /** Every day but the first Monday (flow/model.ts, flow/plan.ts): the same loop, told from one kit a day. */
    let hushUntil = 0; // Space ends a talk and also starts one, so the last press must not open the same talk again
    let counted = -1;
    const weekStep = (s: GameState, a: Actions) => {
      const day = s.day as 1 | 2 | 3 | 4 | 5;
      const things = Object.keys(s.flags).length + s.reports + s.catches + s.hides;
      if (things !== counted) {
        counted = things;
        // A save from before mornings were kept: today starts now.
        if (s.mode !== "brief" && !dawnOf(s.flags) && (day > 1 || planned(s))) stampDawn(s);
        // It can't run away. Mabel is the trip.
        if (tripFloor(s)) {
          pushMsg(s, TRIP_LINE);
          playBlip("warn");
        }
      }
      if (s.mode === "dialogue" || roomBeatRef.current) hushUntil = performance.now() + 900;
      const f = s.flags;
      const key = (name: string) => dk(day, name);
      if (s.mode === "brief") {
        openFlowDay(s);
        // A new week starts here, with no sunrise for Mabel to cross the room in.
        comeOver(s);
      }
      if (sunriseRef.current) {
        a.interact = a.confirm = a.back = a.pause = false;
        a.moveX = a.moveY = 0;
        return;
      }
      const beat = beatOf(s);
      const later = planned(s);
      const kit = kitFor(s);
      const week = flowWeek(weekOf(f), s.plant?.type);
      const after = contextOf(f).after ?? null;
      setBoardHush(day < 5 && (later || !s.incidentResolved || beat === "job"));
      f.glitchSeen = true;
      f.doseSeen = true; // sim.ts would read the sticker out loud before you have looked at it
      s.objective = flowLine(s, after);
      const here = beat === "rounds" ? dayStopsLeft(s).filter((d) => d.room === s.room) : [];
      const desk = day === 5 && (beat === "call" || beat === "job") && s.room === "reactor";
      setMarks([
        ...here.flatMap((d) => ROOMS[s.room].interacts.filter((i) => i.id === d.near)).map((i) => ({ x: i.rect.x + i.rect.w / 2, y: Math.max(i.rect.y, 66), foot: i.rect.y + i.rect.h })),
        ...(desk ? ROOMS.reactor.interacts.filter((i) => i.id === "shuffle").map((i) => ({ x: i.rect.x + i.rect.w / 2, y: i.rect.y, foot: i.rect.y + i.rect.h })) : []),
      ]);
      a.peer = false;
      a.report = false;
      a.hide = false;
      if (s.mode === "incident") s.mode = "play";
      if (s.mode !== "play" || s.pendingRoom || roomBeatRef.current || flowRef.current || s.fade !== 0) return;
      // The weekend comes before Monday does (weekend/socials.ts).
      if (later && day === 1 && beat === "coffee" && socialDue(f, day, readOutings(plantOf(f)))) return showFlow({ kind: "weekend" });
      const words = kit?.beat ?? (later && week ? fridayBeats(week) : Days.BEAT[5]);
      const owner = day === 5 ? "priya" : whoOf(s);
      const last = day > 1 ? eveningOf(f, day - 1) : null;
      const first = !later && day > 1 ? (day as 2) : null;
      if (beat === "coffee" && s.room === "cafe") return talkBeat(s, "mabel", words.mabel, () => {
        f[key("cup")] = true;
        f.mabelTalked = true;
        if (owner === "mabel") f[key("met")] = true;
      }, first ? { [first === 2 ? "second" : "first"]: mabelSaw(first, last, callOf(f, day - 1)), ask: BEAT_ASK[first].mabel } : { first: last ? mabelSawLater(partOf(f), day, last) : null, ask: week ? WEEK_ASKS[week.part]?.mornings[day - 1] : undefined, id: `say:p${partOf(f)}:d${day}:mabel:am` });
      if (beat !== "coffee" && s.room === "cafe") {
        // Looking works on people, too: on a Monday, one of them isn't right.
        if (later && day === 1 && week && !f["flow:tell"]) return showFlow({ kind: "tell" });
        if (!f[key("morning")]) {
          if (morningsOf(s, after).length) return showFlow({ kind: "morning" });
          f[key("morning")] = true;
        }
      }
      // Holt gives you the morning in the hall or in Control. If an accident has him at Mabel's, he does it from there.
      const holtAt = later && holtAtMabels(after, day) ? "cafe" : holtRoomOf(s);
      if (beat === "brief" && s.room === holtAt && byYou(s, "holt", sitting(s, "holt") ? 64 : 72)) {
        const knows = first ? holtKnows(first, callOf(f, day - 1)) : null;
        return talkBeat(s, "holt", later && day === 1 ? mondayBrief(s, words.holt, after, holtAt === "cafe") : words.holt, () => {
          f[key("brief")] = true;
          if (owner === "holt") f[key("met")] = true;
        }, first ? { ...(day === 4 ? { second: knows } : { first: knows }), ask: BEAT_ASK[first].holt } : {});
      }
      if (day < 5 && beat === "rounds" && !f[key("met")] && s.room === whoRoomOf(s) && kit) {
        return talkBeat(s, owner, words.who, () => { f[key("met")] = true; f[introFlag(owner as "tommy")] = true; met(s, owner); });
      }
      if (day === 5 && later && beat === "rounds" && s.room === "reactor") {
        if (!f[key("door")]) return talkBeat(s, "priya", words.who, () => { f[key("door")] = true; met(s, "priya"); });
        return showFlow({ kind: "check" });
      }
      if (day === 5 && !later && f[key("door")] && !f[key("inside")]) {
        if (s.room === "reactor") return talkBeat(s, "priya", words.who, () => { f[key("inside")] = true; f[introFlag("priya")] = true; met(s, "priya"); });
        if (s.room === "control") return showFlow({ kind: "reveal" });
      }
      if (day < 5 && beat === "call" && later && !f[key("noted")]) {
        noteOut(s);
        return showFlow({ kind: "note" });
      }
      if (day < 5 && beat === "job") return atTheJob(s) ? showFlow({ kind: "job" }) : undefined;
      if (repairDue(s)) return showFlow({ kind: "repair" });
      if (beat === "dusk") return endShift(s);
      if (!a.interact || s.sitting) return;
      const who = beat === "call" && day < 5 ? noteFor(s) ?? facedRef.current ?? s.nearNpc : facedRef.current ?? s.nearNpc;
      if (who) {
        a.interact = false;
        if (day === 5 && !later && beat === "rounds" && who === "priya") {
          playLines(s, Days.DOOR, "priya");
          f[key("door")] = true;
          return;
        }
        if (day === 5 && beat === "call" && who === "priya") return showFlow({ kind: "design" });
        if (day < 5 && beat === "call" && kit && (who === owner || who === kit.desk)) {
          const goes = f[key("to:who")] || f[key("to:hour")] ? owner : f[key("to:holt")] ? kit.desk : null;
          if (!goes) showFlow({ kind: "note" });
          else if (goes !== who) pushMsg(s, who === owner ? kit.note.notYou.who : kit.note.notYou.holt);
          else if (f[key("to:hour")]) {
            // An hour later, either their own name is on it or nobody has said a word.
            const kept = tierOf(s, owner) >= 1;
            addMinutes(s, 60);
            settle(s, kit, kept ? "kept" : "lost");
            playLines(s, [...kit.talk.give, ...(kept ? kit.talk.hour : kit.talk.lost)], owner);
          } else if (who === owner) {
            if (later) settle(s, kit, "told");
            else {
              f[key("told")] = true;
              f[`choice:flow-told-${day}`] = true;
              resolveIncident(s, "peer");
              if (day === 4) bumpTrust(s, "jordan", 12); // sim.ts counts the log as Holt's; he told you, so this is his too
            }
            playLines(s, kit.talk.told, owner);
          } else {
            if (later) settle(s, kit, "wrote");
            else {
              f[key("wrote")] = true;
              f[`choice:flow-wrote-${day}`] = true;
              resolveIncident(s, "report");
              // They heard it from Holt, so it costs you a little with them (sim.ts pays the owner for a report).
              bumpTrust(s, owner, day === 4 ? -4 : -12);
            }
            playLines(s, kit.talk.wrote, kit.desk);
          }
          return;
        }
        // Every talk on these days is this file's. Left alone, the press would go on to sim.ts, which starts its own.
        a.interact = false;
        if (performance.now() < hushUntil) return;
        met(s, who);
        if (later) {
          playLines(s, [], who);
          // Two of them are standing there talking when you walk in, so that's what you walk in on.
          const beside = npcsHere(s).filter((n) => n.id !== who && guestRef.current?.id === n.id && guestRef.current.with === who).map((n) => n.id);
          if (beside.length) addScene(s, false, beside);
          if (!s.dialogue.length) {
            // The last night, who isn't speaking to you, or their weekend come first. If one of those is all there is to
            // say, today's talk keeps for the next time you pass.
            const word = passing(s, who);
            if (word) s.dialogue = copyLines(word.lines);
            const mine = s.dialogue[s.dialogue.length - 1];
            const taken = openingTalk(s, { after: contextOf(f).after ?? null, week: weekOf(f), site: siteKind(s.plant), plant: plantOf(f), issues: readIssues(plantOf(f), weekOf(f)), close: tierOf(s, who) >= 1 });
            if (word && s.dialogue[s.dialogue.length - 1] === mine) {
              word.had();
              let n = 1;
              while (f[talkKey(who, n)]) n += 1;
              f[talkKey(who, n)] = true;
            }
            if (!word && !taken) addScene(s, false, []);
          }
          if (!s.dialogue.length) {
            let n = 0;
            while (f[`flow:again:${who}:${n}`]) n += 1;
            f[`flow:again:${who}:${n}`] = true;
            s.dialogue = [{ speaker: PERSON[who], text: AGAIN_LATER[who][n % 3], mood: "warm" }];
          }
          playLines(s, s.dialogue, who);
          return;
        }
        // What they've been meaning to say about week 1's problems (crewMoments.ts), once their own day is over.
        const due = who !== owner && day > 2 ? dueMoment(s, who) : null;
        // Mabel says that Tommy came in smiling. He didn't, if he heard about his own tag from Holt.
        const moment = due?.id === "mabel-maint" && callOf(f, 2) !== "told" ? null : due;
        if (moment) {
          playLines(s, moment.lines, who);
          markMoment(f, moment.id);
          return;
        }
        // Once a day everybody has a real talk in them. After that, whatever else is due (social.ts), or a word. The
        // person whose day it is isn't up for stories until it's sorted out.
        const talk = smallTalk(day as 2, who, { calls: { 1: callOf(f, 1), 2: callOf(f, 2), 3: callOf(f, 3), 4: callOf(f, 4) }, last: eveningOf(f, day - 1) });
        if (talk && !f[key(`said:${who}`)]) {
          f[key(`said:${who}`)] = true;
          let n = 1;
          while (f[talkKey(who, n)]) n += 1;
          f[talkKey(who, n)] = true;
          playLines(s, talk, who);
          return;
        }
        playLines(s, [], who);
        if (who === owner && talk) s.dialogue = [{ ...talk[0], choices: undefined }];
        else addScene(s, false, []);
        playLines(s, s.dialogue.length ? s.dialogue : [{ speaker: PERSON[who], text: AGAIN[who], mood: "warm" }], who);
        return;
      }
      if (day === 5 && s.nearId === "shuffle" && beat === "call") {
        a.interact = false;
        showFlow({ kind: "design" });
        return;
      }
      if (day === 5 && s.nearId === "shuffle") return; // sim.ts opens Friday's desk
      const stop = dayStopFor(s, s.room, s.nearId);
      if (stop && beat === "rounds") {
        a.interact = false;
        if (!f[key(`look:${stop.id}`)] || !dayFound(s)) showFlow({ kind: "stop", id: stop.id });
        return;
      }
      const quiet = (later ? QUIET_LATER : QUIET)[s.nearId];
      if (stop || quiet) {
        a.interact = false;
        pushMsg(s, stop && beat !== "coffee" && beat !== "brief" ? `You have ${stop.name} in your notebook.` : quiet?.(s) ?? "Not yet. Holt first.");
      }
    };
    /** One frame of the flow: what to show, who is waiting, and which keys the sim must not see. */
    const flowStep = (s: GameState, a: Actions) => {
      if (afterTalk && s.mode !== "dialogue") {
        const done = afterTalk;
        if (s.mode === "play" || s.mode === "menu" || s.mode === "intro") afterTalk = null;
        if (s.mode === "play") done();
      }
      const after = contextOf(s.flags).after ?? null;
      const ropes = ropesNow(after, s.day, !!nightWalkRef.current, plantOf(s.flags), weekOf(s.flags));
      setLocks([...lockedDoors(s), ...ropes]);
      setNewFloor(newFloor(after, s.day));
      const news = nightWalkRef.current || s.flags["rot:nights"] || s.flags.endingWalk ? {} : floorStep(s, after, weekOf(s.flags));
      if (news.toast) pushMsg(s, news.toast);
      if (news.log) pushLog(s, "note", news.log);
      // Walking up to a rope (aftermath/): the sim has already closed the doorway.
      const roped = s.mode === "play" && ropes.length ? ropeAt(s.room, s.x, s.y) : null;
      const rope = roped ? ropes.find((r) => r.room === s.room && r.to === roped) : null;
      if (rope && performance.now() - lockToastRef.current > 6000) {
        lockToastRef.current = performance.now();
        pushMsg(s, ropeLine(after, s.day, !!nightWalkRef.current, weekOf(s.flags), plantOf(s.flags)));
      }
      const on = flowOn(s);
      const later = on && planned(s);
      if (on && s.mode === "play") comeOver(s);
      setThings({ bench: on && s.day < (later ? 5 : 4) && (later || s.day > 1), hallDesk: s.day >= 5 && !s.flags.endingWalk });
      if (on && (s.day > 1 || later)) {
        weekStep(s, a);
        return;
      }
      const beat = on ? beatOf(s) : null;
      setBoardHush(on && (!s.incidentResolved || beat === "job"));
      if (!on || !beat) {
        setMarks([]);
        return;
      }
      s.flags.glitchSeen = true;
      if (s.mode === "dialogue") hushUntil = performance.now() + 900;
      if (a.interact && s.mode === "play" && performance.now() < hushUntil) a.interact = false;
      s.objective = notebookLine(s);
      const stops = beat === "rounds" && s.room === "control" ? stopsLeft(s.flags) : [];
      setMarks(stops.map((id) => {
        const it = ROOMS.control.interacts.find((x) => stopFor(x.id) === id)!;
        return { x: it.rect.x + it.rect.w / 2, y: id === "board" ? it.rect.y + 16 : id === "log" ? 72 : it.rect.y, foot: it.rect.y + it.rect.h };
      }));
      a.peer = false;
      a.report = false;
      a.hide = false;
      if (s.mode === "incident") s.mode = "play";
      if (s.mode !== "play" || s.pendingRoom || roomBeatRef.current || flowRef.current) return;
      const free = s.fade === 0;
      if (free && s.flags[F.letter] && s.flags[F.cup]) {
        showFlow({ kind: "letter" });
        return;
      }
      if (free && beat === "coffee" && s.room === "cafe") {
        talkBeat(s, "mabel", MABEL_BEAT, () => showFlow({ kind: "look", at: "cafe" }));
        return;
      }
      if (free && beat === "brief" && s.room === "gate" && !s.flags[F.elena]) {
        if (!byYou(s, "elena")) return;
        talkBeat(s, "elena", ELENA_BEAT, () => {
          s.flags[F.elena] = true;
          met(s, "elena");
        });
        return;
      }
      if (free && beat === "brief" && s.room === "control") {
        if (!byYou(s, "holt")) return;
        talkBeat(s, "holt", HOLT_BEAT, () => {
          s.flags[F.holt] = true;
          met(s, "holt");
        });
        return;
      }
      if (free && beat === "job") {
        if (atTheJob(s)) showFlow({ kind: "job" });
        return;
      }
      if (free && beat === "dusk") {
        endShift(s);
        return;
      }
      if (!a.interact || s.sitting) return;
      const who = beat === "call" ? noteFor(s) ?? facedRef.current ?? s.nearNpc : facedRef.current ?? s.nearNpc;
      if (beat === "call" && (who === "elena" || who === "holt")) {
        a.interact = false;
        const goes = s.flags[F.toElena] ? "elena" : s.flags[F.toHolt] ? "holt" : null;
        if (!goes) showFlow({ kind: "note" });
        else if (goes !== who) pushMsg(s, NOT_YOU[who]);
        else if (who === "elena") {
          s.flags[F.told] = true;
          s.flags["choice:flow-told"] = true;
          resolveIncident(s, "peer");
          playLines(s, TOLD, "elena");
        } else {
          s.flags[F.wrote] = true;
          s.flags["choice:flow-wrote"] = true;
          resolveIncident(s, "report");
          // sim.ts pays Elena for a report. She heard it from Holt, so it costs you a little with her instead.
          bumpTrust(s, "elena", -12);
          playLines(s, VALVE_CALL.after.report, "holt");
        }
        return;
      }
      if (!who && s.nearId === "academy") {
        a.interact = false;
        pushMsg(s, "Priya's course. It will still be here tomorrow.");
        return;
      }
      const stop = who ? null : stopFor(s.nearId);
      if (!stop) return;
      a.interact = false;
      if (beat === "rounds" && !s.flags[F[stop]]) showFlow({ kind: "look", at: stop });
      else if (beat === "rounds") pushMsg(s, `You have ${STOP_NAME[stop]} in your notebook.`);
    };
    const loop = (now: number) => {
      if (shiftHeld()) {
        lastPaint = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      // Settings win. Auto drops only when pictures are late or the hold is over 14 ms.
      const choice = choiceOf();
      if (choice === "60" && pace !== "full") {
        pace = "full";
        holds.length = 0;
        gaps.length = 0;
      } else if (choice === "30" && pace !== "half") {
        pace = "half";
        holds.length = 0;
        gaps.length = 0;
      }
      if (pace === "half" && now - lastPaint < HALF - 2) {
        raf = requestAnimationFrame(loop);
        return;
      }
      const gap = now - lastPaint;
      lastPaint = now;
      if (record && gap > 0 && gap < 500) record.push(gap);
      if (gap > 0 && gap < 80) gaps.push({ t: now, ms: gap });
      const horizon = now - 2000;
      while (gaps.length && gaps[0].t < horizon) gaps.shift();
      if (choiceOf() === "auto" && pace === "full" && gaps.length > 1) {
        const span = gaps[gaps.length - 1].t - gaps[0].t;
        let sum = 0;
        for (const g of gaps) sum += g.ms;
        if (span >= 1900 && sum / gaps.length > 18) {
          pace = "half";
          holds.length = 0;
          gaps.length = 0;
        }
      }
      const work0 = performance.now();
      const frameSec = gap > 80 ? STEP : Math.min(0.05, gap / 1000);
      simAcc = Math.min(0.1, simAcc + frameSec);
      const s = stateRef.current;
      // A full-screen cabinet keeps the owner at "world". The desk, when it is open, sets its own.
      if (!s.deskHost && getKeyOwner() !== "world") setKeyOwner("world");
      if (getKeyOwner() !== "world") {
        keys.clear();
        edges.clear();
      }
      if (CABINET_MODES.has(s.mode)) {
        for (const code of ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Enter"]) {
          keys.delete(code);
        }
        for (const code of Object.values(binds())) keys.delete(code);
      }
      if (s.flags["rot:nights"] && !nightWalkRef.current) {
        keys.clear();
        edges.clear();
        stickRef.current.x = 0;
        stickRef.current.y = 0;
        stickRef.current.active = false;
      }
      padRef.current = applyPad(padRef.current, readPad(), {
        mode: flowRef.current ? "setup" : s.mode,
        nights: !!s.flags["rot:nights"] && !nightWalkRef.current,
        edges,
      });
      if (flowRef.current) {
        keys.clear();
        edges.clear();
        simAcc = 0;
      }
      const walking = nightWalkRef.current;
      const a = s.flags["rot:nights"] && !walking ? emptyActions() : collectActions(keys, edges, stickRef.current);
      if (walking) {
        // A walk, not a shift: no sitting, peer-checks or reports on the way in. You can say hello to whoever is there.
        if (s.mode !== "dialogue" && !facedRef.current && !s.nearNpc) a.interact = false;
        a.peer = false;
        a.report = false;
        a.hide = false;
      }
      // Day 1: people not yet introduced wait in the room their introduction plays in.
      const pins = introPinsFor(s.day, s.flags);
      const stay = stayRef.current;
      if (stay && s.room === stay.room) pins[stay.id] = stay.post;
      else if (stay && !s.pendingRoom) stayRef.current = null;
      if (!s.pendingRoom && enteredRef.current !== `${s.day}:${s.room}`) {
        enteredRef.current = `${s.day}:${s.room}`;
        guestRef.current = flowOn(s) && planned(s) && !walking && !s.flags.endingWalk && s.mode === "play" ? walkIn(s) : null;
      }
      const guest = guestRef.current;
      if (guest && guest.room === s.room && !pins[guest.id]) pins[guest.id] = guest.post;
      const posts = flowOn(s) ? flowPins(s) : {};
      if (flowOn(s) && planned(s)) pinPeople(contextOf(s.flags).after ?? null, s.day, pins, (id) => posts[id] ?? slotOf(s, id), posts, whoOf(s), beatOf(s) === "brief" && holtAtMabels(contextOf(s.flags).after ?? null, s.day) ? null : neededNow(s));
      else pinPeople(contextOf(s.flags).after ?? null, s.day, { ...pins, ...posts, ...(stay && s.room === stay.room ? { [stay.id]: stay.post } : {}) }, (id) => slotOf(s, id));
      const beat = roomBeatRef.current;
      if (beat) {
        // An introduction is playing: it owns the keys, and the world waits under it.
        beat.lock = Math.max(0, beat.lock - frameSec);
        if ((a.confirm || a.interact || a.heldConfirm) && isRevealing()) requestSkip();
        else if (a.back || a.pause) endRoomBeat(s);
        else if (beat.lock <= 0 && (a.confirm || a.interact)) {
          if (beat.j < beat.intro.beat.exchanges.length - 1) {
            beat.j += 1;
            beat.lock = 0.3;
            setRoomBeat({ intro: beat.intro, j: beat.j });
          } else endRoomBeat(s);
        }
        a.confirm = false;
        a.interact = false;
        a.heldConfirm = false;
        a.back = false;
        a.pause = false;
        a.peer = false;
        a.report = false;
        a.hide = false;
        a.moveX = 0;
        a.moveY = 0;
        simAcc = 0;
      }
      flowStep(s, a);
      // The computer comes last: until then the laptop is Mabel's, and shut (deskLock.ts).
      if (!deskRef.current && s.mode === "play" && s.nearId === "laptop" && a.interact && !facedRef.current && !s.sitting) {
        a.interact = false;
        pushMsg(s, npcsHere(s).some((n) => n.id === "mabel") ? LAPTOP_LOCKED[0] : LAPTOP_LOCKED[1]);
      }
      if (flowOn(s) && s.mode === "play") {
        const door = lockedDoorAt(s.room, s.x, s.y);
        if (door && now - lockToastRef.current > 4500) {
          lockToastRef.current = now;
          if (s.day === 5 && door === "reactor" && s.room === "control" && s.flags[dk(5, "brief")] && !s.flags[dk(5, "door")]) {
            // Walking up to the door is as good as asking her.
            playLines(s, Days.DOOR, "priya");
            s.flags[dk(5, "door")] = true;
          } else pushMsg(s, lockLine(door, s.day));
          playBlip("warn");
        } else if (!door) lockToastRef.current = 0;
      }
      if (!s.flags["rot:nights"] && edges.has("KeyK")) {
        // K is the floor's k, once Monday has said what that is.
        if (flowOn(s) && s.mode === "play" && !flowRef.current && !roomBeatRef.current && !s.pendingRoom && (s.day > 1 || planned(s))) showFlow({ kind: "k" });
        else if (flowOn(s)) pushMsg(s, `Not yet. ${flowLine(s, contextOf(s.flags).after ?? null)}`);
        else tryCloseShift(s);
      }
      // A person in reach beats an object in reach when the player faces them (nearLabel.ts). sim.ts would hand E to
      // the object, so the press goes to the talk here and the sim does not see it.
      // The van closes the week. E used to open a picture of the lot, because sim.ts looks for pictures first. If
      // somebody's still waiting to say good night, it says so once, and then it's up to you.
      if (s.mode === "play" && s.flags.endingWalk && s.flags[F.on] && a.interact && !s.nearNpc && !facedRef.current && s.nearId === "commute") {
        a.interact = false;
        const left = lakeLeft(s).map((id) => PERSON[id]);
        if (left.length && !s.flags["flow:lake:van"]) {
          s.flags["flow:lake:van"] = true;
          pushMsg(s, `${left.length === 1 ? `${left[0]} is` : `${left.slice(0, -1).join(", ")} and ${left[left.length - 1]} are`} still down by the water. The van can wait.`);
        } else {
          s.closePrompt = true;
          tryCloseShift(s);
        }
      }
      const talkTo = s.mode === "play" && a.interact && !s.sitting ? facedRef.current : null;
      if (talkTo && s.nearNpc === talkTo) {
        a.interact = false;
        openTalk(s, talkTo);
      }
      // Valve 14 on day 1 is set up by the introductions. Until Holt has handed over Board A and Elena has been met, the
      // board waits. After that, P at the board opens the call (with the people named) instead of making it at once.
      if (s.mode === "play" && !flowOn(s) && s.day === 1 && dayDef(s.day).incident === "valve" && !s.incidentResolved && !walking &&
        VALVE_JOB_IDS.includes(s.nearId) && (a.peer || a.report || (a.interact && !s.nearNpc && !s.sitting))) {
        const wait = valveWait(s.flags);
        if (wait) {
          a.peer = false;
          a.report = false;
          a.interact = false;
          pushMsg(s, wait === "holt" ? VALVE_CALL.waitHolt : VALVE_CALL.waitElena);
        } else if (a.peer) {
          a.peer = false;
          noticeGlitch(s);
          s.incidentOpen = true;
          s.mode = "incident";
        }
      }
      // Whoever came over to talk gets out of your way when you walk on.
      const by = stayRef.current;
      if (by && s.mode === "play" && s.room === by.room && !s.pendingRoom) {
        const to = stepAside(s, { x: a.moveX, y: a.moveY }, by.post, 130 * frameSec, (x, y) => solidAt(x, y, s, s.room, false));
        if (to) {
          by.post = { ...by.post, ...to };
          const live = s.npcLive[by.id];
          if (live) Object.assign(live, { x: to.x, y: to.y, tx: to.x, ty: to.y, phase: live.phase + frameSec * 8 });
        }
      }
      const tally = { reports: s.reports, catches: s.catches, hides: s.hides };
      const wasResolved = s.incidentResolved;
      // Fixed 1/60 step. A 30 Hz picture runs two of them, so walking speed does not change.
      let edge = true;
      let steps = 0;
      while (simAcc >= STEP - 1e-4 && steps < 4) {
        update(s, edge ? a : held(a), STEP);
        edge = false;
        simAcc -= STEP;
        steps += 1;
      }
      // The prompt says the same thing E will do.
      // Only after a step: the step's resolveNear is what personFacing reads (and what this overrides).
      const shown = steps === 0 ? null : s.mode === "play" ? personFacing(s) : null;
      if (steps > 0) facedRef.current = shown;
      if (shown) {
        s.nearNpc = shown;
        s.nearId = `npc-${shown}`;
        s.nearLabel = `${s.flags[`${shown}Talked`] ? "Greet" : "Meet"} ${NPCS[shown].name.split(" ").slice(-1)[0]}`;
      }
      const dt = steps * STEP;
      // Nobody talks from on top of anybody. You take half a step to where you can both be seen (flow/roomToTalk.ts).
      if (s.mode !== "dialogue") apart = undefined;
      else if (s.talkNpc && !s.sitting) {
        // Somebody who came over while a screen was up hasn't had a frame to move in yet.
        const came = apart === undefined && stayRef.current?.id === s.talkNpc && stayRef.current.room === s.room ? stayRef.current.post : null;
        if (came && s.npcLive[s.talkNpc]) Object.assign(s.npcLive[s.talkNpc]!, { x: came.x, y: came.y, tx: came.x, ty: came.y });
        const them = npcsHere(s).find((n) => n.id === s.talkNpc);
        // They turn round to talk to you. Some of them used to go on facing the wall.
        const live = s.npcLive[s.talkNpc];
        if (live && them && !live.moving) live.facing = Math.abs(s.x - them.x) > Math.abs(s.y - them.y) ? (s.x < them.x ? "left" : "right") : s.y < them.y ? "up" : "down";
        if (apart === undefined) apart = them ? roomToTalk(s, them, (x, y) => solidAt(x, y, s, s.room, false)) : null;
        if (apart && them) {
          const dx = apart.x - s.x, dy = apart.y - s.y, far = Math.hypot(dx, dy), step = Math.min(far, 110 * dt);
          if (far > 0.5) {
            s.x += (dx / far) * step;
            s.y += (dy / far) * step;
            s.walkPhase += dt * 8;
          }
          s.moving = far > 1;
          s.facing = Math.abs(them.x - s.x) > Math.abs(them.y - s.y) ? (them.x < s.x ? "left" : "right") : them.y < s.y ? "up" : "down";
        }
      }
      if (walking && s.room === "control" && !s.pendingRoom && s.fade === 0) {
        walking.arrived += dt;
        if (walking.arrived > 0.9) endNightWalk();
      }
      // sim.ts refreshObjective falls back to the day's first brief item when the jobs are done before the afternoon.
      // The task list shows that item ticked, so as a next step it reads as undone work. Say what is next instead.
      if (s.period !== "afternoon" && s.objective === dayDef(s.day).items[0]) s.objective = UI.jobsDoneEarly;
      // Until you've told them when it began, that is the next step (sim.ts would send you to the first job).
      const lead = s.mode === "play" && !walking && !s.flags.endingWalk ? nextStep(contextOf(s.flags).after ?? null, s) : null;
      if (lead) s.objective = lead;
      if (flowOn(s) && (s.day > 1 || planned(s))) {
        const kit = kitFor(s);
        s.objective = flowLine(s, contextOf(s.flags).after ?? null);
        const beat = beatOf(s);
        const to = beat === "call" && s.day < 5 && s.mode === "play" ? noteFor(s) : null;
        const stop = s.nearNpc ? null : dayStopFor(s, s.room, s.nearId);
        if (to && kit) {
          const has = (name: string) => s.flags[dk(s.day, name)];
          const name = callName(to, NPCS[to].name);
          s.nearNpc = to;
          s.nearId = `npc-${to}`;
          s.nearLabel = to === kit.desk && has("to:holt") ? `Give ${name} your note` : to === kit.who && has("to:hour") ? `Give ${name} an hour` : to === kit.who && has("to:who") ? `${kit.verb} ${name}` : `Greet ${name}`;
        } else if (stop && beat === "rounds") s.nearLabel = `Look at ${stop.name}`;
        else if (s.nearId === "shuffle" && s.day === 5) s.nearLabel = beat === "call" ? "Set your core" : "Friday's job";
        else if (LABEL[s.nearId]) s.nearLabel = LABEL[s.nearId];
      } else if (flowOn(s)) {
        s.objective = notebookLine(s);
        const stop = s.nearNpc ? null : stopFor(s.nearId);
        const to = beatOf(s) === "call" && s.mode === "play" ? noteFor(s) : null;
        if (to) {
          s.nearNpc = to;
          s.nearId = `npc-${to}`;
          s.nearLabel = s.flags[to === "elena" ? F.toElena : F.toHolt] ? (to === "elena" ? "Tell Elena" : "Give Holt your note") : `Greet ${callName(to, NPCS[to].name)}`;
        } else if (stop && beatOf(s) !== "rounds") s.nearLabel = "";
        else if (stop) s.nearLabel = `Look at ${STOP_NAME[stop]}`;
      }
      if (!deskRef.current && s.nearId === "laptop") s.nearLabel = "Mabel's laptop";
      // Friday desk prompt: override the generic "Fuel shuffle desk" for the job this site is running.
      if (s.nearId === "shuffle" && s.day >= 5) {
        const ctx = contextOf(s.flags, s.plant?.type ?? "pwr");
        const job = fridayJob(ctx.week, ctx.kind ?? "pwr");
        const label =
          job === "fluxmap" ? "Flux map desk" :
          job === "tip" ? "TIP desk" :
          job === "passes" ? "Pebble desk" :
          job === "salt" ? "Salt desk" :
          job === "bundle" ? "Bundle bench" :
          s.nearLabel;
        s.nearLabel = label;
      }
      if (!wasResolved && s.incidentResolved && s.day === 1 && dayDef(s.day).incident === "valve") {
        const call = valveCall(tally, s);
        if (call) openValveScene(s, call);
      }
      // Day 1 introductions play on the way into a room (content.ts ROOM_INTROS), once each.
      if (s.mode === "brief" || s.mode === "intro" || s.mode === "build" || s.mode === "menu") introRoomRef.current = null;
      if (!roomBeatRef.current && s.mode === "play" && !s.pendingRoom && !walking && !s.flags["rot:nights"] && !s.flags.endingWalk &&
        introRoomRef.current !== s.room) {
        introRoomRef.current = s.room;
        const due = flowOn(s) ? null : roomIntroDue({ day: s.day, room: s.room, flags: s.flags, here: npcsHere(s).map((n) => n.id) });
        if (due) startRoomBeat(s, due);
      }
      // A conversation just opened: add the person's due scene after what they would have said anyway.
      if (s.mode === "dialogue" && s.dialogue !== talkRef.current.dialogue) {
        talkRef.current.dialogue = s.dialogue;
        introTalkRef.current.on = introTalkRef.current.pending;
        introTalkRef.current.pending = false;
        const npc = s.talkNpc;
        if (npc && !talkAlone.has(s.dialogue)) {
          const first = !s.flags[`social:met:${npc}`];
          s.flags[`social:met:${npc}`] = true;
          const week = weekOf(s.flags);
          const walk = nightWalkRef.current;
          if (walk) nightWalkTalk(s, walk.n, week, heldIssues(s.flags), plantOf(s.flags));
          else {
            // Friday by the lake: a talk about this week, not one line, and not about the first one (flow/lakeTalk.ts).
            if (s.flags.endingWalk && s.flags[F.on]) {
              const again = !!s.flags[lakeKey(npc)];
              s.flags[lakeKey(npc)] = true;
              s.dialogue.splice(0, s.dialogue.length, ...lakeLines(s, npc, s.dialogue, again));
            }
            // What the nights left, who isn't speaking to you, and their weekend come first (weekend/talk.ts). One thing
            // in a conversation, never two.
            const taken = !first && openingTalk(s, {
              after: contextOf(s.flags).after ?? null,
              week,
              site: siteKind(s.plant),
              plant: plantOf(s.flags),
              issues: readIssues(plantOf(s.flags), week),
              close: tierOf(s, npc) >= 1,
            });
            if (!taken) addScene(s, first);
          }
        }
        const voiced = voiceFor(s, s.dialogue);
        if (voiced !== s.dialogue) {
          s.dialogue = voiced;
          talkRef.current.dialogue = s.dialogue;
        }
      }
      // Someone moved up a tier: say so once.
      talkRef.current.acc += dt;
      if (talkRef.current.acc > 0.5 && s.mode === "play") {
        talkRef.current.acc = 0;
        for (const id of Object.keys(NPCS) as NpcId[]) {
          const t = tierOf(s, id);
          const key = `social:tier:${id}:${t}`;
          if (t > 0 && s.flags[`${id}Talked`] && !s.flags[key]) {
            s.flags[key] = true;
            pushMsg(s, `${shortName(id)} · ${TIER_NAME[t as Tier]}.`);
          }
        }
      }
      syncWorld({
        room: s.room,
        period: s.period,
        mode: s.mode,
        valveSteam: s.room === "maintenance" && maintenanceSteamOn(s.day, s.residue.valve, weekOf(s.flags)),
        dt,
        site: siteKind(s.plant),
        power: sitePower(s.run),
        scram: s.run.scram,
        soundOn: !isMuted(),
        night: !!nightWalkRef.current || !!s.flags["rot:nights"],
      });
      if (s.mode === "play" && !nightWalkRef.current) {
        saveAcc += dt;
        // Also save the moment a talk ends or the player changes room: a talk's choice used to be lost if the
        // tab closed in the minute before the next autosave.
        const talkEnded = modeRef.current === "dialogue";
        const moved = savedRoom !== s.room && !s.pendingRoom && s.fade === 0;
        if (saveAcc >= 60 || talkEnded || moved) {
          writeSave(s);
          saveAcc = 0;
          savedRoom = s.room;
        }
      }
      if (s.mode !== modeRef.current) {
        modeRef.current = s.mode;
        setMode(s.mode);
      }
      const sig = [
        s.mode,
        s.introI,
        s.introJ,
        s.dialogueI,
        s.timeLabel,
        s.period,
        s.objective,
        s.nearLabel,
        s.toastT > 0 ? s.toast : "",
        s.announceT > 0.2 ? s.announce : "",
        s.fade > 0.05 ? "f" : "o",
        s.culture,
        s.room,
        s.stillId ?? "",
        s.academyI,
        s.closePrompt ? "c" : "",
        s.day,
        flowOn(s) ? `${s.day}${beatOf(s)}${s.day === 1 && !planned(s) ? stopsLeft(s.flags).length : dayStopsLeft(s).length}` : "",
        s.shuffleDone ? "sh" : "",
        s.weekLog.length,
        s.flags.endingWalk ? "ew" : "",
        s.ended ?? "",
        s.introLock > 0 ? "L" : "",
        isRevealing() ? "R" : "",
      ].join("|");
      if (sig !== sigRef.current) {
        sigRef.current = sig;
        bump((n) => n + 1);
      }
      edges.clear();
      if (s.pendingRoom) preloadRoomArt(s.pendingRoom);
      // A hosted overlay draws in its desktop window; the world behind the desktop is not painted.
      if (PLAY_MODES.includes(s.mode) && !(s.deskHost && s.mode !== "play")) {
        paint(canvasRef.current, wrapRef.current, s, now / 1000, dt);
      }
      const veil = veilRef.current;
      if (veil) {
        if (s.mapHop) {
          veil.style.opacity = String(Math.min(1, s.fade));
          veil.style.pointerEvents = "auto";
        } else if (veil.style.opacity !== "0") {
          veil.style.opacity = "0";
          veil.style.pointerEvents = "none";
        }
      }
      lastWork = performance.now() - work0;
      if (!holdOpen) {
        holdStart = work0;
        holdOpen = true;
        holdBox.port2.postMessage(null);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", holdKey, true);
      window.removeEventListener("keydown", nav, true);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("cc-plant-download", onPlantDl);
      holdBox.port1.close();
      holdBox.port2.close();
      delete window.__controlsTest;
      delete window.__framePace;
    };
  }, []);

  // The pixel title is drawn in both "splash" and "menu" (see the PixelMenu render below), so the
  // saved flag must be read in both. Reading it only in "menu" left Continue dead on a fresh load.
  useEffect(() => {
    if (mode === "splash" || mode === "menu") setSaved(hasSave());
  }, [mode]);

  // The week's verdict (campaign.ts), decided once when its ending is shown: held, stand-down, lifted, transfer,
  // Colt's regroup, or the week-10 finale.
  useEffect(() => {
    if (mode !== "ending") return;
    const st = stateRef.current;
    const fear = cultureOf(st) === "fear";
    const r = decideWeek(readCampaign(), st.flags, fear);
    writeCampaign(r.c);
    setCamp(r.c);
    setVerdict(r.verdict);
  }, [mode]);

  const s = stateRef.current;
  // Which week and plant the shift is in. sim.ts reads its days through dayDef, so this keeps them in step.
  const kindNow = s.plant?.type ?? "pwr";
  const ctxNow = contextOf(s.flags, kindNow);
  setWeekContext(ctxNow);
  setBossArt(plantOf(s.flags));
  const plantNow: PlantId = s.role ? plantOf(s.flags) : camp.plant;
  /** Friday's verdict, for the card at the end of the nights. */
  const decidedNow = runOf(camp, plantNow).decided;
  const dawnVerdict = decidedNow && decidedNow.week === weekOf(s.flags) ? decidedNow.verdict : null;
  /** A line as it reads at this plant, this week. */
  const say = (t: string) => weekText(plantText(t, plantNow), ctxNow);
  const sayCoach = (t: string | null) => (t ? say(t) : null);
  const stage = cultureStage(s.culture);
  const playing = PLAY_MODES.includes(mode);
  const line = s.dialogue[s.dialogueI] as Line | undefined;
  const pendingChoices = line?.choices?.filter((c) => !s.flags[`choice:${c.id}`]) ?? [];

  /**
   * The plant's taskbar: step out of the plant onto the desktop, with one app in front (or the start menu, or
   * nothing for a plain minimize). The same door as the desk in the plant, so sim.ts freezes the clock the same way.
   */
  const stepOut = (app: AppId | "start" | null) => {
    if (s.mode !== "play" || leavingRef.current) return;
    const calm = !!s.desktop.reducedMotion || prefersReducedMotion();
    if (!calm) {
      // Shrink the plant into its tab first, then open the desk. The clock is still running for these 0.2 s.
      leavingRef.current = true;
      setPlantAnim("out");
      window.setTimeout(() => {
        leavingRef.current = false;
        setPlantAnim(null);
        if (s.mode === "play") openOnDesk(app);
      }, 200);
      return;
    }
    openOnDesk(app);
  };

  const openOnDesk = (app: AppId | "start" | null) => {
    keysRef.current.clear();
    edgesRef.current.clear();
    stickRef.current = { x: 0, y: 0, active: false };
    unlockAudio();
    playBlip("click");
    openDesktop(s);
    setDeskReq(app ? { app, n: Date.now() } : null);
    applyMode("desktop");
    refresh();
  };

  const goMenu = (next: Mode) => {
    unlockAudio();
    playBlip("click");
    if (next === "menu") playBed("menu");
    if (next === "play") playBed(bedForRoom(s.room, "play"));
    applyMode(next);
    refresh();
  };

  const pickRole = (id: RoleId) => {
    unlockAudio();
    playBlip("ok");
    playBed("cafe");
    const c = readCampaign();
    const run = runOf(c);
    setWeekContext({ week: run.week, plant: c.plant, standDown: c.plant === "holt" && run.standDown, after: afterFor(readLedger(c.plant), run.week, {}) });
    startShift(s, id, look);
    stampShift(s.flags, c);
    applyCrew(s, readCarry(c.plant));
    setSaved(false);
    setAskWipe(false);
    applyMode("build");
    refresh();
  };

  /**
   * Straight into the week: your badge and your plant carry over, and Monday starts. A first week opens in the café on
   * the flow (flow/model.ts); a week with people who know you opens on Holt's brief.
   *
   * `unread`: nobody has asked you anything yet. You meet Mabel, and she hands you the letter (`openLetter`).
   */
  const walkIn = (you: You, plant?: PlantDesign | null, unread = false) => {
    unlockAudio();
    playBlip("ok");
    playBed("cafe");
    if (!unread) writeYou(you);
    setLook(you.look);
    const c = readCampaign();
    const run = runOf(c);
    setWeekContext({ week: run.week, plant: c.plant, standDown: c.plant === "holt" && run.standDown, after: afterFor(readLedger(c.plant), run.week, {}) });
    s.deskHost = false;
    startShift(s, you.role, you.look);
    applySetup(s, seasonFor(new Date()), stanceOrDefault(s.setup.stance));
    stampShift(s.flags, c);
    applyCrew(s, readCarry(c.plant));
    const unit = plant && plant.type === you.type ? plant : withTypeDefaults(DEFAULT_PLANT, you.type);
    if (s.flags[RETURNING_FLAG]) {
      finishBuilder(s, unit);
      s.mode = "brief";
      s.introLock = 1.05;
      // Every day week after the first is written for the flow (flow/weeks/), and opens at Mabel's.
      if (planned(s)) {
        s.flags[F.on] = true;
        rollSeed(s.flags);
        const kept = (profileGet("floor") as Partial<Record<PlantId, FloorBase | null>> | undefined)?.[c.plant];
        if (kept) stampFloor(s.flags, floorKept(kept));
      }
    } else {
      s.plant = unit;
      s.flags.built = true;
      s.flags[F.on] = true;
      if (unread) s.flags[F.letter] = true;
      rollSeed(s.flags);
      // Monday's meetings have their own beats (flow/monday.ts). Everyone else is met later in the week.
      for (const id of ["mabel", "elena", "door", "holt"] as const) s.flags[introFlag(id)] = true;
      s.room = "cafe";
      s.x = CAFE_SPAWN.x;
      s.y = CAFE_SPAWN.y;
      s.facing = CAFE_SPAWN.facing;
      s.flags["seen:cafe"] = true;
      s.minutes = 400;
      s.timeLabel = "06:40";
      s.toastT = 0;
      s.messages = [];
      unstick(s);
      s.mode = "play";
    }
    flowRef.current = null;
    setFlowUi(null);
    setEveWho(null);
    setSaved(false);
    setAskWipe(false);
    applyMode(s.mode);
    // Saved from the first minute: closing the tab over Mabel's first line used to lose the whole start.
    setSaved(writeSave(s, true));
    refresh();
  };

  /** A first Monday: nobody knows you, and you haven't chosen anything. Later weeks can't start this way. */
  const meetMabel = () => {
    if (runOf(readCampaign()).week > 1) {
      applyMode("setup");
      refresh();
      return;
    }
    walkIn(readYou() ?? NEWCOMER, null, true);
  };
  /** The letter Mabel hands you, once you've read it: what kind of plant this is, and who you are. */
  const openLetter = (you: You) => {
    playBlip("ok");
    writeYou(you);
    setLook(you.look);
    s.playerLook = { ...you.look };
    s.role = you.role;
    s.plant = withTypeDefaults(DEFAULT_PLANT, you.type);
    delete s.flags[F.letter];
    setSaved(writeSave(s, true));
    refresh();
  };

  /** The computer, from the title screen. A saved shift comes with it, so the desk never writes over one. */
  const openDeskFromTitle = () => {
    if (hasSave()) hydrateSave(s);
    openOnDesk(null);
  };

  /** A new week discards the saved shift. The setup and the desktop settings stay. */
  const beginNewWeek = (strangers = false) => {
    // The crew remembers the week being thrown away (crewCarry.ts), unless the player asked to start as a stranger.
    const was = s.role ? s : (peekSave() ?? s);
    const wasPlant = plantOf(was.flags);
    // A first week that never reached its ending starts over from the letter: nobody has met you yet.
    const over = strangers || startsOver(was.flags);
    const unit = over || !was.plant ? null : changeOver(was.plant);
    writeCarry(over ? null : snapshotCrew(was, readCarry(wasPlant)), wasPlant);
    // Half of what the floor built goes with it (flow/model.ts).
    profileSet("floor", { ...((profileGet("floor") as Record<string, unknown> | undefined) ?? {}), [wasPlant]: over ? null : keepFloor(was) });
    // The campaign moves on if the week reached its ending; a week abandoned part-way replays.
    const part = weekOf(was.flags);
    const nextCamp = advanceWeek(readCampaign(), !!was.flags[NIGHTS_STOOD], wasPlant);
    writeCampaign(nextCamp);
    setCamp(nextCamp);
    // What the nights did is felt in the week that follows them (aftermath/model.ts), and only that one.
    const nextPart = runOf(nextCamp, wasPlant).week;
    // Whoever was holding something against you on the Friday still is (weekend/issues.ts).
    writeIssues(wasPlant, over ? null : { week: nextPart, who: heldIssues(was.flags) });
    writeLedger(wasPlant, over ? null : carryInto(readLedger(wasPlant), part, nextPart));
    if (over) clearOutings(wasPlant);
    setVerdict(null);
    wipeSave();
    resetShift(s);
    setSaved(false);
    setAskWipe(false);
    unlockAudio();
    playBlip("ok");
    playBed("menu");
    s.deskHost = false;
    const you = readYou();
    if (over || !you) {
      meetMabel();
      return;
    }
    walkIn(unit ? { ...you, type: unit.type } : you, unit);
  };

  /**
   * The transfer ending (campaign.ts): leave Holt's plant for Colt's. Colt's crew don't know you, and Holt's plant
   * starts over if you ever go back. No wipe question: the player already chose this on the ending card.
   */
  const startAtColt = () => {
    const c = transferTo(readCampaign());
    writeCampaign(c);
    setCamp(c);
    setVerdict(null);
    writeCarry(null, "holt");
    writeCarry(null, "colt");
    writeLedger("holt", null);
    writeLedger("colt", null);
    writeIssues("holt", null);
    writeIssues("colt", null);
    clearOutings("holt");
    clearOutings("colt");
    wipeSave();
    resetShift(s);
    setSaved(false);
    setAskWipe(false);
    unlockAudio();
    playBlip("ok");
    playBed("menu");
    meetMabel();
  };

  /** Pick a plant from the title screen. Each keeps its own week and its own crew memory. */
  const pickPlant = (plant: PlantId) => {
    const c = choosePlant(readCampaign(), plant);
    writeCampaign(c);
    setCamp(c);
    playBlip("ok");
  };

  /** Start shift from the desktop. A running shift asks first, the same way Begin does. */
  const startShiftFromDesk = () => {
    if (s.role) {
      setAskWipe(true);
      return;
    }
    applyMode("setup");
    refresh();
  };

  const pulse = (code: string) => {
    edgesRef.current.add(code);
    refresh();
  };

  /** The night week from night 1 again: the days stay as they were, and what the nights did is wiped. */
  const nightsAgain = () => {
    if (!s.role && !hydrateSave(s)) return;
    const plant = plantOf(s.flags);
    const book = readLedger(plant);
    restartNights(s.flags);
    if (book && pageFor(book, weekOf(s.flags), siteKind(s.plant)) === book) writeLedger(plant, null);
    setAskWipe(false);
    setNightsKey((k) => k + 1);
    unlockAudio();
    playBlip("ok");
    s.mode = "play";
    writeSave(s, true);
    setSaved(true);
    applyMode("play");
    refresh();
  };

  /** In the middle of a night week: the next day week starts when the last night is stood, and no sooner. */
  const wipeNights = askWipe && nightsUnfinished((s.role ? s : (peekSave() ?? s)).flags);
  /** Asking about a first week that never reached its ending. */
  const wipeOver = askWipe && startsOver((s.role ? s : (peekSave() ?? s)).flags);

  const deskHosted = s.deskHost && DESK_HOSTS.includes(mode);
  const deskShown = mode === "desktop" || deskHosted;
  // Sim overlays: full screen from the world, inside a desktop window when the desktop launched them.
  // A game you picked off the arcade's list gives you the list back, so you can play the next one. It used to drop you
  // out to the evening after every game.
  const leaveCab = () => {
    const from = s.returnMode, hall = fromHall.current && s.mode !== "cabs";
    fromHall.current = false;
    abortOverlay(s);
    if (hall) openArcade(s, from);
    applyMode(s.mode);
    playBlip("click");
    refresh();
  };
  const cab = CAB_OF[mode];
  // From a ticket or the evening, or because you walked up to the case.
  const atPrizes = prizes || (s.returnMode === "play" && s.nearId === "cab-prizes");
  const simOverlays = (
    <>
        {mode === "cabs" && atPrizes ? (
          <PrizeRoom
            flags={s.flags}
            back={s.returnMode === "eod" ? "Back" : "Leave"}
            onBought={() => playBlip("ok")}
            onLeave={() => { setPrizes(false); leaveCab(); }}
          />
        ) : null}
        {mode === "cabs" && !atPrizes && (
          <ArcadeHall
            fromEod={s.returnMode === "eod"}
            levelOf={(id: CabId) => (LADDERS[id] ? cabLevel(s.flags, id) : null)}
            onPick={stableHandler("ov1:onPick", (id: CabId) => {
              fromHall.current = true;
              openCab(s, id, s.returnMode === "eod" ? "eod" : "play");
              applyMode(s.mode);
              refresh();
            })}
            onAbort={stableHandler("ov2:onAbort", () => {
              abortOverlay(s);
              applyMode(s.mode);
              refresh();
            })}
          >
            <PrizeShelf flags={s.flags} onBought={() => playBlip("ok")} />
          </ArcadeHall>
        )}

        {cab ? (
          <CabLevelFrame level={LADDERS[cab] ? cabLevel(s.flags, cab) : 0}>
            <CabinetGame
              key={mode}
              id={cab}
              level={cabLevel(s.flags, cab)}
              day={s.day}
              look={look}
              plant={s.plant?.type}
              from={s.flags.physMc ? "mc" : undefined}
              back={s.returnMode === "eod" ? "Back" : "Leave"}
              onPay={(score: number, left: number, way?: string) => { const got = payCab(s, cab, score, left, way); refresh(); return got; }}
              onLeave={leaveCab}
              onPrizes={() => { setPrizes(true); s.mode = "cabs"; applyMode("cabs"); refresh(); }}
            />
          </CabLevelFrame>
        ) : null}
        {mode === "delay" && (
          <DelayGame
            day={s.day}
            look={look}
            back={s.returnMode === "eod" ? "Back" : "Leave"}
            onDone={stableHandler("ov9:onDone", (score: number) => {
              const from = s.returnMode;
              payDelay(s, score);
              finishLeisure(s, score);
              if (fromHall.current) openArcade(s, from);
              fromHall.current = false;
              applyMode(s.mode);
              playBlip("ok");
              refresh();
            })}
            onAbort={stableHandler("ov10:onAbort", leaveCab)}
          />
        )}
        {mode === "reactor" && (
          <ReactorTrainer
            job={flowOn(s) && s.day === 3}
            design={s.plant}
            run={s.run}
            writeRun={(patch) => {
              const r = stateRef.current.run;
              if (patch.powerPct != null) r.powerPct = patch.powerPct;
              if (patch.flowPct != null) r.flowPct = patch.flowPct;
              if (patch.rodsWithdrawnPct != null) r.rodsWithdrawnPct = patch.rodsWithdrawnPct;
              if (patch.scram != null) r.scram = patch.scram;
            }}
            onMinute={(openMinutes) => noteControlMinute(stateRef.current, openMinutes)}
            colorSafe={s.desktop.colorSafe}
            onPass={stableHandler("ov25:onPass", () => {
              finishTrainer(s);
              if (flowOn(s) && s.day === 3) {
                // Marcus asks for the number next (flow/WeekScreens.tsx BenchCard); Priya's toast is from the old loop.
                s.flags[dk(3, "bench")] = true;
                s.messages = [];
                s.toastT = 0;
              }
              applyMode(s.mode);
              playBlip("ok");
              refresh();
            })}
            onAbort={stableHandler("ov26:onAbort", () => {
              abortOverlay(s);
              applyMode(s.mode);
              refresh();
            })}
          />
        )}

        {mode === "shuffle" && <FridayDesk s={s} camp={camp} setCamp={setCamp} done={() => { if (s.shuffleDone && weekOf(s.flags) >= 3) s.flags[RELOAD_SIGNED] = true; applyMode(s.mode); playBlip("ok"); refresh(); }} abort={() => { abortOverlay(s); applyMode(s.mode); refresh(); }} />}

        {mode === "maint" && (
          <MaintGame
            onDone={stableHandler("ov27:onDone", (score: number) => {
              finishMaint(s, score);
              applyMode(s.mode);
              playBlip("ok");
              refresh();
            })}
            onAbort={stableHandler("ov28:onAbort", () => {
              abortOverlay(s);
              applyMode(s.mode);
              refresh();
            })}
          />
        )}

        {mode === "incident" && (
          <IncidentStage
            npc={incidentOwner(dayDef(s.day).incident)}
            title={dayIncident(s).title}
            body={dayIncident(s).body}
            report={dayIncident(s).report}
            peer={dayIncident(s).peer}
            hide={dayIncident(s).hide}
            time={s.timeLabel}
            room={ROOMS[s.room].name}
            calls={s.day === 1 && dayDef(s.day).incident === "valve" ? {
              report: { label: say(VALVE_CALL.report.label), note: say(VALVE_CALL.report.note) },
              peer: { label: say(VALVE_CALL.peer.label), note: say(VALVE_CALL.peer.note) },
              hide: { label: say(VALVE_CALL.hide.label), note: say(VALVE_CALL.hide.note) },
            } : undefined}
            coach={nightWalkNo ? null : sayCoach(coachLine({
              day: s.day,
              mode,
              moved: true,
              mabel: !!s.flags.mabelTalked,
              entered: !!s.flags.plantEntered,
              holt: !!s.flags.holtTalked,
              resolved: s.incidentResolved,
            }))}
            onReport={() => {
              playBlip("ok");
              keysRef.current.clear();
              edgesRef.current.add("KeyR");
              refresh();
            }}
            onPeer={() => {
              playBlip("ok");
              edgesRef.current.add("KeyP");
              refresh();
            }}
            onHide={() => {
              playBlip("warn");
              edgesRef.current.add("KeyH");
              refresh();
            }}
          />
        )}

        {mode === "academy" && (
          <AcademyStage
            index={s.academyI}
            flags={s.flags}
            kind={siteKind(s.plant)}
            stance={s.setup.stance}
            onFlag={(k) => {
              s.flags[k] = true;
              refresh();
            }}
            onPrev={() => {
              s.academyI = (s.academyI + ACADEMY.length - 1) % ACADEMY.length;
              refresh();
            }}
            onNext={() => {
              s.academyI = (s.academyI + 1) % ACADEMY.length;
              refresh();
            }}
            onJump={(i) => {
              s.academyI = i;
              refresh();
            }}
            onBench={(b) => {
              if (b === "shuffle") {
                if (s.day >= 5 || s.plant?.fullCore) {
                  openShufflePractice(s);
                  applyMode("shuffle");
                }
                refresh();
                return;
              }
              const to: Partial<Record<Bench, Mode>> = { delay: "delay", rods: "rods", phys: "phys", mc: "phys", load: "load", trainer: "reactor" };
              const next = to[b];
              if (!next) return;
              s.flags.physMc = b === "mc";
              s.returnMode = "academy";
              applyMode(next);
              refresh();
            }}
            onClose={() => {
              closeAcademy(s);
              applyMode(s.mode);
              refresh();
            }}
            canShuffle={s.day >= 5 || !!s.plant?.fullCore}
            hasPlant={!!s.plant}
            extra={(id) => academyExtra(id, s.plant)}
          />
        )}

    </>
  );

  return (
    <div className={"relative flex h-svh min-h-[100dvh] flex-col overflow-hidden bg-bg text-fg" + (ART.hud || ART.menu ? " art-on" : "") + (s.desktop.reducedMotion ? " cc-calm" : "")}>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3 sm:p-4">
        {!playing && mode !== "splash" && mode !== "brief" && mode !== "intro" && mode !== "role" && mode !== "build" && mode !== "eod" && mode !== "setup" && !(ART.menu && mode === "menu") ? (
          <div className="pointer-events-auto max-w-[58%] border border-border bg-bg-elevated px-3 py-2">
            <p className="font-display text-[11px] uppercase tracking-[0.16em] text-muted">{SITE}</p>
            <p className="font-display text-lg leading-none text-fg">{TITLE}</p>
          </div>
        ) : (
          <div className="pointer-events-none h-8" />
        )}
        <div className="pointer-events-auto flex items-center gap-2">
          {BEZEL_MODES.includes(mode) || deskShown ||
          (ART.menu && (mode === "menu" || mode === "splash" || mode === "role" || mode === "intro" || mode === "brief")) ? null : (
            <>
              {mode === "play" && !desk && !roomBeat && !flowUi && !(s.flags["rot:nights"] && !nightWalkNo) ? (
                <button type="button" className="cc-sound" data-testid="open-pause" onClick={() => goMenu("pause")}>
                  Menu
                </button>
              ) : null}
              <MuteToggle />
            </>
          )}
          <AuthChip />
        </div>
      </header>

      <div ref={wrapRef} className={"relative min-h-0 flex-1" + (plantAnim === "out" ? " cc-plant-out" : plantAnim === "in" ? " cc-plant-in" : "")}>
        {hold ? (
          <HoldSheet
            onResume={() => { setShiftHeld(false); setHold(false); }}
            onLeave={
              CABINET_MODES.has(mode)
                ? () => {
                    setShiftHeld(false);
                    setHold(false);
                    abortOverlay(s);
                    applyMode(s.mode);
                    refresh();
                  }
                : undefined
            }
          />
        ) : null}
        {!playing && !deskShown && !(ART.menu && (mode === "role" || mode === "intro" || mode === "brief")) && (
          <MenuBackdrop season={seasonOrDefault(s.setup.season)} site={siteKind(s.plant)} power={sitePower(s.run)} />
        )}

        <canvas
          ref={canvasRef}
          className={
            "pixel-canvas absolute inset-0 h-full w-full touch-none " + (playing ? "" : "pointer-events-none opacity-0")
          }
          style={{ touchAction: "none", imageRendering: "pixelated" }}
        />

        {!ready && <div className="absolute inset-0 z-50 bg-bg" />}

        {mode === "play" && desk && !s.flags["rot:nights"] && !nightWalkNo ? <CornerMonitor s={s} calm={!!s.desktop.reducedMotion || quietMotion} /> : null}

        {/* The night rotation draws its own scenes; the day's room card and objective stay out from behind them. */}
        {mode === "play" && !flowUi && (!s.flags["rot:nights"] || nightWalkNo > 0) && (
          <Hud
            room={ROOMS[s.room].name}
            roomId={s.room}
            culture={s.culture}
            stage={stage}
            period={s.period}
            dusk={!!s.flags.endingWalk && !nightWalkNo}
            toast={s.toastT > 0 ? say(s.toast) : ""}
            closing={s.closePrompt && !nightWalkNo && !touch}
            touch={touch}
            objective={nightWalkNo ? nightWalkDirection(s.room) : say(s.objective)}
            missions={nightWalkNo ? nightMissions(false) : withReading(missionBoard(s.goals.map((g) => ({ ...g, label: say(g.label) }))), topicForDay(s.day).title, !!s.flags[readFlag(topicForDay(s.day).id)])}
            night={nightWalkNo}
            time={nightWalkNo ? "18:00" : s.timeLabel}
            day={s.day}
            notebook={s.flags[F.on] && s.flags.endingWalk && !nightWalkNo ? (
              <Notebook time={s.timeLabel} room={say(ROOMS[s.room].name)} beat="dusk" day={5} floor={<FloorLine s={s} />} line={lakeNote(s)} />
            ) : flowOn(s) ? (
              <Notebook
                time={s.timeLabel}
                room={ROOMS[s.room].name}
                beat={beatOf(s)}
                day={s.day}
                line={flowLine(s, contextOf(s.flags).after ?? null)}
                first={!planned(s)}
                floor={s.day === 1 && !planned(s) ? null : <FloorLine s={s} onOpen={() => showFlow({ kind: "k" })} />}
                seen={beatOf(s) === "rounds" && s.day < 5 ? `${3 - (s.day === 1 && !planned(s) ? stopsLeft(s.flags).length : dayStopsLeft(s).length)} of 3` : undefined}
                onNote={beatOf(s) === "call" && s.day < 5 ? () => showFlow({ kind: "note" }) : undefined}
              />
            ) : null}
            coach={nightWalkNo || flowOn(s) ? null : sayCoach(coachLine({
              day: s.day,
              mode,
              moved: s.room !== "cafe" || Math.hypot(s.x - 152, s.y - 220) > 8,
              mabel: !!s.flags.mabelTalked,
              entered: !!s.flags.plantEntered,
              holt: !!s.flags.holtTalked,
              resolved: s.incidentResolved,
            }))}
            nearLabel={say(hallLabel(nearPrompt(s.nearLabel, s.nearNpc, s.nearNpc ? NPCS[s.nearNpc]?.name : undefined), siteKind(s.plant), s.room))}
            canSkip={!flowOn(s) && canSkipAhead(s)}
            onSkip={() => {
              const st = stateRef.current;
              addMinutes(st, 14 * 60 - st.minutes);
              refresh();
            }}
          />
        )}

        {mode === "play" && !flowOn(s) && !(s.flags[F.on] && s.flags.endingWalk) && s.announceT > 0.15 && (
          <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-4">
            <p className={ART.hud ? "cc-title" : "font-display text-xl text-fg sm:text-2xl"} style={{ background: "#16110d", padding: "4px 8px" }}>{s.announce}</p>
          </div>
        )}

        {ART.menu && (mode === "menu" || mode === "splash") && (
          <PixelMenu
            canSave={CAN_SAVE}
            saved={saved}
            saveNote={formatSaveNote(saved ? peekSave() : null)}
            onBegin={() => {
              if (saved) {
                setAskWipe(true);
                return;
              }
              beginNewWeek();
            }}
            onContinue={() => {
              if (!hydrateSave(s)) {
                setSaved(false);
                return;
              }
              unlockAudio();
              playBlip("ok");
              const next = "play";
              s.mode = next;
              playBed(bedForRoom(s.room, "play"));
              applyMode(next);
              refresh();
            }}
            onHow={() => goMenu("how")}
            onCredits={() => goMenu("credits")}
            onDesk={desk ? openDeskFromTitle : undefined}
            // Two plants mean nothing before you have been to one.
            plantPick={(saved ? !peekSave()?.flags[F.letter] : readYou()) ? <PlantPick plant={camp.plant} week={runOf(camp).week} nights={savedOnNights(camp.plant)} standDown={camp.plant === "holt" && runOf(camp).standDown} onPick={pickPlant} dark /> : undefined}
          />
        )}

        {!ART.menu && mode === "splash" && (
          <Panel onActivate={() => goMenu("menu")} hint="Click anywhere · Enter">
            <p className="font-display text-xs uppercase tracking-[0.2em] text-muted">Lake Master</p>
            <h1 className="font-display mt-2 max-w-xl text-4xl leading-[1.05] text-fg sm:text-5xl">{TITLE}</h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted">{TAGLINE}</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-subtle">{THESIS}</p>
            <button
              type="button"
              className="btn-primary mt-6"
              onClick={(e) => {
                e.stopPropagation();
                goMenu("menu");
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                goMenu("menu");
              }}
            >
              {UI.menuBegin}
            </button>
          </Panel>
        )}

        {!ART.menu && mode === "menu" && (
          <Panel>
            <h1 className="font-display text-3xl text-fg sm:text-4xl">{TITLE}</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
              Design Unit 1 with Priya. Then walk {SITE} for a week. Catch errors. Do not hide them.
            </p>
            <p className="mt-2 text-xs text-subtle" data-testid="game-version">{GAME_VERSION}</p>
            <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
              <PlantPick plant={camp.plant} week={runOf(camp).week} nights={savedOnNights(camp.plant)} standDown={camp.plant === "holt" && runOf(camp).standDown} onPick={pickPlant} />
              {saved ? (
                <>
                <button
                  type="button"
                  className={peekSave()?.ended ? "btn-ghost" : "btn-primary"}
                  data-testid="continue-shift"
                  onClick={() => {
                    if (!hydrateSave(s)) {
                      setSaved(false);
                      return;
                    }
                    unlockAudio();
                    playBlip("ok");
                    const next = s.mode === "splash" || s.mode === "menu" ? "play" : s.mode;
                    s.mode = next;
                    if (next === "play") playBed(bedForRoom(s.room, "play"));
                    else playBed("menu");
                    applyMode(next);
                    refresh();
                  }}
                >
                  {peekSave()?.ended ? `Review week · Day ${peekSave()?.day ?? 1}` : `Continue · Day ${peekSave()?.day ?? 1}`}
                </button>
                <p className="text-sm text-muted" data-testid="save-note">{formatSaveNote(peekSave())}</p>
                </>
              ) : null}
              <button
                type="button"
                className={saved && !peekSave()?.ended ? "btn-ghost" : "btn-primary"}
                data-testid="new-shift"
                onClick={() => {
                  if (saved) {
                        setAskWipe(true);
                    return;
                  }
                  beginNewWeek();
                }}
              >
                New shift
              </button>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost flex-1" onClick={() => goMenu("how")} onPointerDown={() => goMenu("how")}>
                  {UI.howTitle}
                </button>
                <button type="button" className="btn-ghost flex-1" data-testid="known-issues" onClick={() => setIssues(true)}>
                  {UI.knownIssues}
                </button>
              </div>
              <button type="button" className="btn-ghost" onClick={() => goMenu("credits")} onPointerDown={() => goMenu("credits")}>
                Thesis / credits
              </button>
              <MuteToggle />
            </div>
          </Panel>
        )}

        {issues && !ART.menu ? <KnownIssues onClose={() => setIssues(false)} /> : null}

        {mode === "how" && ART.menu && (
          <PixelRead title="HOW TO PLAY" onBack={() => goMenu("menu")}>
            <ControlsCard />
          </PixelRead>
        )}
        {mode === "how" && !ART.menu && (
          <Panel>
            <ControlsCard />
            <button type="button" className="btn-primary mt-6" onPointerDown={() => goMenu("menu")}>
              {UI.back}
            </button>
          </Panel>
        )}

        {mode === "credits" && ART.menu && (
          <PixelRead title="THESIS" onBack={() => goMenu("menu")}>
            <p>
              A reactor only makes power in the right environment. People are the same. Mistakes are expected. Hiding them
              is the hazard. Catch greater than heroics.
            </p>
            <p>
              Director: Mr. Reginald Holt. Cafe: Dr. Mabel Quinn. Academic designer: Dr. Priya Sharma. Site: {SITE} on Lake
              Master. Education is frozen teaching content, not a license.
            </p>
          </PixelRead>
        )}
        {mode === "credits" && !ART.menu && (
          <Panel>
            <h2 className="font-display text-2xl">Thesis</h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              A reactor only makes power in the right environment. People are the same. Mistakes are expected.
              Hiding them is the hazard. Catch greater than heroics.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-subtle">
              Director: Mr. Reginald Holt. Cafe: Dr. Mabel Quinn. Academic designer: Dr. Priya Sharma. Site: {SITE} on
              Lake Master. Education is frozen teaching content — not a license.
            </p>
            <button type="button" className="btn-primary mt-6" onPointerDown={() => goMenu("menu")}>
              {UI.back}
            </button>
          </Panel>
        )}

        {mode === "setup" && (
          <LetterScreen
            week={runOf(camp).week}
            boss={plantText("Holt", camp.plant)}
            onBack={() => {
              s.deskHost = false;
              goMenu("menu");
            }}
            onBegin={(you) => walkIn(you)}
          />
        )}

        {mode === "role" && (
          <PixelBadge
            look={look}
            onLook={(next) => {
              setLook(next);
              s.playerLook = next;
            }}
            onRole={pickRole}
            onBack={() => {
              // A shift started from the desktop goes back to the desktop. The menu path never reaches here with a desktop.
              if (s.deskHost) {
                applyMode("desktop");
                refresh();
              } else {
                goMenu("menu");
              }
            }}
          />
        )}

        {mode === "build" && (
          <ReactorBuilder
            onDone={(plant) => {
              finishBuilder(s, plant);
              applyMode("intro");
              playBlip("ok");
              refresh();
            }}
          />
        )}

        {mode === "intro" && INTRO[s.introI] && (
          <PixelBeat
            index={s.introI}
            exchange={Math.min(s.introJ, INTRO[s.introI].exchanges.length - 1)}
            beat={{
              ...INTRO[s.introI],
              exchanges: INTRO[s.introI].exchanges.map((ex, j) =>
                j === 0 ? { ...ex, line: coldOpenLine(siteKind(s.plant)) } : ex
              ),
            }}
            look={look}
            onContinue={() => {
              if (isRevealing()) requestSkip();
              else pulse("Enter");
            }}
          />
        )}

        {roomBeat && (
          <div key={roomBeat.intro.id} className="absolute inset-0 z-40" data-testid="room-intro" data-intro={roomBeat.intro.id}>
            <PixelBeat
              index={100}
              exchange={Math.min(roomBeat.j, roomBeat.intro.beat.exchanges.length - 1)}
              beat={{
                ...roomBeat.intro.beat,
                kicker: say(roomBeat.intro.beat.kicker),
                title: say(roomBeat.intro.beat.title),
                exchanges: roomBeat.intro.beat.exchanges.map((e) => ({ ...e, line: say(e.line) })),
              }}
              who={roomBeat.intro.who}
              scene={roomBeat.intro.scene}
              name={roomBeat.intro.who === "player" ? undefined : say(NPCS[roomBeat.intro.who].name)}
              look={look}
              onContinue={() => {
                if (isRevealing()) requestSkip();
                else pulse("Enter");
              }}
            />
          </div>
        )}

        {/* The notebook isn't up in a talk or a job, so what just moved k is said in its place. */}
        {flowOn(s) && (s.day > 1 || planned(s)) && (mode === "dialogue" || (mode === "play" && flowUi && !["k", "design", "weekend"].includes(flowUi.kind))) ? (
          <div className="pointer-events-none absolute left-3 top-2 z-50 w-[280px] max-w-[calc(100vw-120px)]"><KNews s={s} /></div>
        ) : null}
        {mode === "play" && flowUi && flowOn(s) ? <FlowLayer s={s} ui={flowUi} show={showFlow} apply={() => { applyMode(s.mode); writeSave(s, true); refresh(); }} say={say} onLetter={(you) => { showFlow(null); openLetter(you); }} /> : null}

        {mode === "brief" && <WeekStrip s={s} />}
        {mode === "brief" && (
          <PixelBrief
            day={s.day || 1}
            kicker={say(dayDef(s.day || 1).kicker)}
            title={say(dayDef(s.day || 1).title)}
            holt={say(dayDef(s.day || 1).holt)}
            items={dayDef(s.day || 1).items.map(say)}
            yesterday={yesterdayLine(s.day || 1, s.weekLog, s.residue) ?? fromTheNights(ctxNow.after ?? null)}
            onWalk={() => {
              if (isRevealing()) requestSkip();
              else pulse("Enter");
            }}
          />
        )}

        {mode === "dialogue" && line && <TalkBackdrop backdrop={backdropAt(s.dialogue, s.dialogueI)} />}
        {mode === "dialogue" && line && (
          <DialogueStage
            line={line}
            item={backdropAt(s.dialogue, s.dialogueI)?.kind === "memory" ? undefined : heldItem(s.dialogue, s.dialogueI)}
            npc={line.note ? null : (speakerNpc(line.speaker) ?? s.talkNpc)}
            live={!!line.speaker && line.speaker !== LOOK}
            role={line.note || line.speaker === LOOK || line.speaker === "You" || !line.speaker ? "" : (speakerNpc(line.speaker) ?? s.talkNpc) ? NPCS[(speakerNpc(line.speaker) ?? s.talkNpc)!].role : ""}
            who={!s.flags[F.on] && s.talkNpc && s.dialogueI === 0 && line.speaker && line.speaker !== LOOK && !introTalkRef.current.on && (WHO_AT[s.talkNpc] ?? s.room) === s.room ? say(NPC_INTRO[s.talkNpc].who) : undefined}
            place={backdropAt(s.dialogue, s.dialogueI)?.caption}
            hearts={s.talkNpc ? heartCount(s.trust[s.talkNpc]) : 0}
            look={s.playerLook}
            bar={!deskShown && desk && barShown(mode, s.flags)}
            reserve={s.dialogue.map((l) => l.text)}
            pendingChoices={pendingChoices}
            tones={flowOn(s) && (s.day > 1 || planned(s))}
            onChoice={(c) => {
              pickChoice(s, c);
              // The sim gives every answer a warm face. A door shut in yours isn't one.
              const said = s.dialogue[s.dialogueI];
              if (c.mood && said) said.mood = c.mood;
              playBlip("ok");
              refresh();
            }}
            onContinue={() => pulse("Enter")}
          />
        )}

        {mode === "still" && s.stillId === "scores" && (
          <ScoresBoard
            scores={s.scores}
            onClose={() => {
              closeStill(s);
              applyMode("play");
              refresh();
            }}
          />
        )}

        {mode === "still" && s.stillId && s.stillId !== "scores" && STILLS[s.stillId] && (
          <StillStage
            still={STILLS[s.stillId]}
            stillId={s.stillId}
            sitePlant={s.plant}
            live={siteLive(s)}
            onClose={() => {
              closeStill(s);
              applyMode("play");
              refresh();
            }}
          />
        )}

        {!deskHosted && simOverlays ? (
          <div key={mode} className="cc-fade-in">
            {simOverlays}
          </div>
        ) : null}
        {mode === "pause" && (
          <PauseStage
            s={s}
            desk={desk}
            stage={stage}
            onResume={() => goMenu("play")}
            onSave={() => {
              writeSave(s, false);
              setSaved(true);
              refresh();
            }}
            onAcademy={() => {
              openAcademy(s);
              applyMode("academy");
              refresh();
            }}
            onArcade={() => {
              openArcade(s, "play");
              applyMode("cabs");
              refresh();
            }}
            onTravel={(id) => {
              const shut = travelShut(ctxNow.after ?? null, s.day, id);
              if (shut) pushMsg(s, shut);
              else travelTo(s, id);
              applyMode(s.mode);
              refresh();
            }}
            onClose={() => {
              tryCloseShift(s);
              applyMode(s.mode);
              refresh();
            }}
            onMenu={() => {
              writeSave(s);
              setAskWipe(false);
              playBed("menu");
              applyMode("menu");
            }}
            onNewWeek={() => {
              setAskWipe(true);
            }}
            onDesktop={() => {
              openDesktop(s);
              applyMode("desktop");
              refresh();
            }}
          />
        )}

        {sunrise !== null ? <Sunrise key={sunrise} day={sunrise} onOpen={() => { sunriseRef.current = false; }} onGone={() => setSunrise(null)} /> : null}
        {mode === "eod" && flowOn(s) ? (
          <FlowEvening
            s={s}
            say={say}
            who={eveWho}
            setWho={setEveWho}
            onCab={(cab) => {
              openCab(s, cab, "eod");
              applyMode(s.mode);
              refresh();
            }}
            onParlor={() => { openArcade(s, "eod"); applyMode(s.mode); refresh(); }}
            onNext={() => {
              setEveWho(null);
              nextDay(s);
              if (flowOn(s)) {
                sunriseRef.current = true;
                setSunrise(s.day);
              } else if (s.flags.endingWalk) {
                // The notebook says who came and which way to go.
                s.toastT = 0;
                s.messages = [];
              }
              applyMode(s.mode);
              refresh();
            }}
            refresh={() => { writeSave(s, true); refresh(); }}
          />
        ) : null}
        {mode === "eod" && !flowOn(s) && (
          <div className="absolute inset-0 z-30 overflow-y-auto bg-bg/70">
            <div className="flex min-h-full items-start justify-center p-3 pb-28 sm:items-center sm:p-6">
            <div className="paper cc-paper-in mx-auto w-full max-w-xl p-4 sm:p-5" data-testid="paper-eod">
              <div className="relative mb-3 h-[120px] w-[214px] max-w-full overflow-hidden border border-[#3a2818] sm:h-[180px] sm:w-[320px]" data-testid="eod-site">
                <LakeScene season={seasonOrDefault(s.setup.season)} site={siteKind(s.plant)} power={sitePower(s.run)} testId="eod-lake" />
              </div>
              <div className="mb-3 flex gap-2">
                {(["mabel", "elena", "holt", "priya"] as const).map((id) => (
                  <CastFace key={id} id={id} zoom={1} />
                ))}
              </div>
              <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">Shift log · {dayDef(s.day).name}</p>
              <h2 className="font-display mt-2 text-3xl">{s.day < 5 ? "The floor writes back" : "The week writes back"}</h2>
              <p className="mt-3 text-sm leading-relaxed">
                Culture {stage} ({s.culture}). Reports {s.reports}. Catches {s.catches}. Hides {s.hides}.
                {s.shuffleDone ? ` Fq ${s.fq.toFixed(2)}.` : ""}
              </p>
              {s.plant ? <p className="mt-2 font-mono text-xs text-[#3d5c44]">{plantTitle(s.plant)}</p> : null}
              <p className="mt-2 text-sm leading-relaxed text-[#6a4a32]">
                {say(eodNpcLine({ hides: s.hides, ended: s.ended, flags: s.flags }))}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#3a2818]" data-testid="eod-culture">
                The floor today: <strong>{CULTURE_INFO[cultureOf(s)].name}</strong>. {CULTURE_INFO[cultureOf(s)].line}
              </p>
              {s.weekLog.length > 0 ? (
                <ul className="mt-3 space-y-1 text-left text-[12px] leading-relaxed text-[#3a2818]" data-testid="week-log">
                  {s.weekLog.slice(-6).map((e, i) => (
                    <li key={`${e.day}-${e.kind}-${i}`}>
                      {e.kind === "hide" ? "Hid · " : e.kind === "peer" ? "Catch · " : e.kind === "report" ? "Report · " : e.kind === "shuffle" ? "Shuffle · " : ""}
                      {e.text}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-2 text-[11px] text-[#6a4a32]">
                {s.hides >= 3
                  ? "Three things went unsaid. However good the numbers look, a week can't hold on that."
                  : s.ended === "a"
                    ? "More got said out loud than kept quiet. That's something Holt can take to a review."
                    : "You're good at the work. The floor isn't safe enough yet for that to be enough."}
              </p>
              <p className="mt-2 text-[11px] text-[#6a4a32]">Teaching model, not a license.</p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  className="paper-btn"
                  onClick={() => {
                    openArcade(s, "eod");
                    applyMode("cabs");
                    refresh();
                  }}
                >
                  Mabel's arcade
                </button>
                <button
                  type="button"
                  className="paper-btn"
                  onClick={() => {
                    openAcademy(s);
                    applyMode("academy");
                    refresh();
                  }}
                >
                  Academy
                </button>
                <button
                  type="button"
                  className="paper-btn-primary"
                  data-testid="eod-next"
                  onClick={() => {
                    nextDay(s);
                    applyMode(s.mode);
                    refresh();
                  }}
                >
                  {s.day >= 5 ? "Walk the lot at dusk" : "Clock out · next morning"}
                </button>
              </div>
            </div>
            </div>
          </div>
        )}

        {mode === "ending" && (
          <div className="absolute inset-0 z-30 overflow-y-auto bg-bg/55">
            <div className="flex min-h-full items-start justify-center p-3 pb-28 pt-16 sm:items-center sm:p-6">
            <div
              className={"paper cc-paper-in mx-auto w-full max-w-xl p-4 sm:p-5" + (verdict && verdict !== "finale" && weekOf(s.flags) >= 1 && verdictCard(verdict, weekOf(s.flags), plantNow, kindNow).plate ? " md:max-w-[688px]" : "")}
              data-testid="paper-ending"
            >
              <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">
                Dusk · {s.timeLabel} · Lot · Lake north
              </p>
              <h2 className="font-display mt-2 text-3xl">{s.ended === "a" && !(verdict && ["standdown", "transfer", "regroup"].includes(verdict)) ? "The floor holds" : "The week didn't hold"}</h2>
              <p className="mt-3 text-sm leading-relaxed">
                {s.ended === "a"
                  ? say(shoreLine(s.ended, s.residue, s.shuffleDone, !!s.flags.elenaSecondEyes, planned(s) ? [1, 2, 3, 4].map((d) => whoOf({ ...s, day: d })) : undefined))
                  : NOT_HELD_SHORE}
              </p>
              {s.weekLog.length > 0 ? (
                <ul className="mt-3 space-y-1 text-left text-[12px] leading-relaxed text-[#3a2818]" data-testid="week-log-ending">
                  {s.weekLog.slice(-6).map((e, i) => (
                    <li key={`${e.day}-${e.kind}-${i}`}>{e.text}</li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-3 text-[11px] text-[#6a4a32]">Teaching model, not a license.</p>
              {verdict && weekOf(s.flags) >= 1 ? <VerdictBlock verdict={verdict} week={weekOf(s.flags)} plant={plantNow} kind={kindNow} friday /> : null}
              <div className="mt-5 flex flex-col gap-2">
                {verdict === "transfer" ? (
                  <button type="button" className="paper-btn-primary" style={{ minHeight: 44 }} data-testid="transfer-colt" onClick={startAtColt}>
                    {verdictCard("transfer", weekOf(s.flags), plantNow, kindNow).next}
                  </button>
                ) : null}
                {verdict !== "transfer" && s.plant?.next ? (
                  <p className="text-[14px] text-[#3a2818]" data-testid="next-plant">Unit 1 changes over this weekend. Your nights are on {A_REACTOR[s.plant.next.type]}.</p>
                ) : null}
                {verdict === "transfer" ? null : (
                <button
                  type="button"
                  className="paper-btn-primary"
                  style={{ minHeight: 44 }}
                  data-testid="rotate-nights"
                  onClick={() => {
                    // Ending mode is not a shift the menu can continue. Stand on the dusk lot, which can be saved.
                    beginEndingWalk(s);
                    s.flags["rot:nights"] = true;
                    // What the crew holds against you, from this week's own record, before the nights turn the ledger's page.
                    holdIssues(s.flags, issuesOf(s, weekStart(plantNow), readLedger(plantNow), weekOf(s.flags)));
                    // The reactor you signed for on Friday is the one the nights run (ReactorBuilder.tsx).
                    if (s.plant?.next) {
                      s.plant = changeOver(s.plant);
                      s.run.history = [];
                    }
                    s.closePrompt = false;
                    keysRef.current.clear();
                    edgesRef.current.clear();
                    stickRef.current = { x: 0, y: 0, active: false };
                    writeSave(s, true);
                    setSaved(true);
                    applyMode("play");
                    refresh();
                  }}
                >
                  {weekName(Math.max(1, weekOf(s.flags)), true)}
                </button>
                )}
                <button
                  type="button"
                  className="text-[13px] text-[#6a4a32] underline"
                  style={{ minHeight: 40 }}
                  data-testid="ending-menu"
                  onClick={() => {
                    // The card itself can't be continued, so the save stands on the dusk lot, one step before it.
                    beginEndingWalk(s);
                    s.messages = [];
                    writeSave(s, true);
                    setSaved(true);
                    goMenu("menu");
                  }}
                >
                  Save and stop here
                </button>
              </div>
            </div>
            </div>
          </div>
        )}

        {s.flags["rot:nights"] && !nightWalkNo && (!s.flags["rot:complete"] || mode === "play") ? (
          <NightRotation
            key={nightsKey}
            s={s}
            onWalk={startNightWalk}
            issues={heldIssues(s.flags)}
            next={dawnVerdict ? verdictCard(dawnVerdict, weekOf(s.flags), plantNow, kindNow).next : nextDays(Math.max(1, weekOf(s.flags)))}
            close={dawnVerdict === "finale" ? (
              <>
                <VerdictBlock verdict="finale" week={weekOf(s.flags)} plant={plantNow} kind={kindNow} hallShut={hallShutAtDawn(readLedger(plantNow), weekOf(s.flags))} yours={yoursOf(s.flags)} />
                <div className="mt-4 border border-[#6a4a32] bg-[#f8f0de] p-3" data-testid="desk-earned">
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.5, margin: 0 }}>
                    Mabel slides her laptop across the counter and opens the lid. "It's yours now, love. Everyone's put something on it for you."
                  </p>
                  <button type="button" className="paper-btn-primary" style={{ marginTop: 10 }} data-testid="open-desk-earned" onClick={() => openOnDesk(null)}>
                    Open the computer
                  </button>
                </div>
              </>
            ) : null}
            onDawn={() => {
              // Ten weeks done: the computer opens (deskLock.ts), and stays open. The calendar ends on nights.
              if (dawnVerdict === "finale") earnDesk();
            }}
            onNewWeek={() => {
              // The last night is stood, so there is nothing to lose and nothing to ask.
              beginNewWeek();
            }}
            onMenu={() => goMenu("menu")}
            jar={readJar().tokens}
            playing={mode === "cabs" || mode === "delay" || !!cab}
            onParlor={mode === "play" ? () => { openArcade(s, "play"); applyMode(s.mode); refresh(); } : undefined}
          />
        ) : null}

        {mode === "play" && s.closePrompt && !nightWalkNo && !(s.flags.endingWalk && s.flags[F.on] && lakeLeft(s).length > 0) && (
          <div className={"pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 sm:bottom-12 " + (touch ? "bottom-56" : "bottom-20")}>
            <button
              type="button"
              className="pointer-events-auto paper px-4 py-2 font-display text-sm text-[#16110d]"
              data-testid="close-shift"
              onClick={() => {
                tryCloseShift(s);
                applyMode(s.mode);
                refresh();
              }}
            >
              {s.flags.endingWalk ? `${s.timeLabel} · Close the week` : "The light is long · Close the shift"}
            </button>
          </div>
        )}

        {/* Not over a conversation or a decision: those are tapped themselves, and the pad sat on top of the words. */}
        {touch && (!s.flags["rot:nights"] || nightWalkNo > 0) && mode === "play" && !flowUi && !roomBeat && (
          <TouchPad stickRef={stickRef} edges={edgesRef} talkOnly={!!s.flags[F.on] || nightWalkNo > 0} />
        )}
      </div>

      {/* A day-1 introduction is part of walking into the room: no bar under it, so nothing launches mid-beat. */}
      {!deskShown && desk && s.role && barShown(mode, s.flags) && !roomBeat && !flowUi && !(mode === "eod" && flowOn(s)) ? (
        <ShiftBar
          s={s}
          mode={mode}
          onStart={() => stepOut("start")}
          onMinimize={() => stepOut(null)}
          onOpen={(app) => stepOut(app)}
        />
      ) : null}

      {deskShown ? (
        <Desktop
          shown
          s={s}
          simMode={deskHosted ? mode : null}
          simContent={deskHosted ? simOverlays : null}
          openRequest={deskReq}
          plantTask={`Unit 1 · ${dayDef(s.day).name}`}
          onLaunchSim={(app) => {
            if (!app.mode) return;
            launchFromDesk(s, app.mode as Mode);
            applyMode(s.mode);
            playBlip("ok");
            refresh();
          }}
          onAbortSim={() => {
            abortOverlay(s);
            applyMode(s.mode);
            refresh();
          }}
          onLeave={() => {
            leaveDesktop(s);
            playBed(bedForRoom(s.room, "play"));
            applyMode("play");
            refresh();
          }}
          onMenu={() => goMenu("menu")}
          onStartShift={startShiftFromDesk}
          onSaveShift={() => {
            writeSave(s, true);
            setSaved(true);
            refresh();
          }}
          onPatch={(patch) => {
            Object.assign(s.desktop, patch);
            writeSave(s, true);
            refresh();
          }}
          onDesign={(plant) => {
            saveDesign(s, plant);
            refresh();
          }}
          onResults={(patch) => {
            Object.assign(s.results, patch);
            writeSave(s, true);
            refresh();
          }}
          onAcademy={(index) => {
            // The same route as the Academy icon: pick the page, then launch the sim.
            s.academyI = Math.max(0, Math.min(ACADEMY.length - 1, index));
            s.flags.academy = true;
            launchFromDesk(s, "academy" as Mode);
            applyMode(s.mode);
            refresh();
          }}
        />
      ) : null}

      <BrowserOverlay />

      {askWipe ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-bg/85 p-4"
          data-testid="wipe-confirm"
        >
          <div className="paper w-full max-w-sm p-5">
            <p className="font-display text-2xl text-[#16110d]">{wipeNights ? "You're on nights" : wipeOver ? "Start again from Monday?" : "Start this week again?"}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#3a2818]">
              {wipeNights
                ? "The next day shift starts when the last night of this week is stood. You can start the night week again from its first night. Your days stay as they were."
                : `This clears Day ${peekSave()?.day ?? s.day}: the culture, the catches and the saved shift.`}
            </p>
            {wipeNights ? null : (
              <p className="mt-2 text-sm leading-relaxed text-[#3a2818]" data-testid="wipe-crew-note">
                {wipeOver
                  ? "You haven't finished a week yet, so nobody will remember you. You start at Mabel's."
                  : "The crew remembers you: who you've met, what you've been through together, and what they gave you. Your badge and your plant stay too."}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              {wipeNights ? (
                <button type="button" className="paper-btn-primary" style={{ minHeight: 44 }} data-testid="wipe-nights" onClick={nightsAgain}>
                  Start these nights again
                </button>
              ) : (
                <button type="button" className="paper-btn-primary" style={{ minHeight: 44 }} data-testid="wipe-confirm-yes" onClick={() => beginNewWeek()}>
                  {wipeOver ? "Start again" : "Start it again"}
                </button>
              )}
              {wipeOver ? null : (
                <button type="button" className="btn-ghost" data-testid="wipe-confirm-strangers" style={{ color: "#16110d", borderColor: "#16110d" }} onClick={() => beginNewWeek(true)}>
                  Start over, as a stranger
                </button>
              )}
              <button type="button" className="btn-ghost" data-testid="wipe-confirm-no" style={{ color: "#16110d", borderColor: "#16110d" }} onClick={() => setAskWipe(false)}>
                Keep this week
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <div
        ref={veilRef}
        data-testid="map-veil"
        className="pointer-events-none absolute inset-0 z-[80] bg-[#16110d] opacity-0"
        aria-hidden
      />
    </div>
  );
}

/** What a thing says from Tuesday on, when it is not one of today's stops. It never names a problem. */
const QUIET: Record<string, ((s: GameState) => string) | undefined> = {
  board: (s) => (s.residue.valve === "hid" ? "Board A. 14-B is still open." : "Board A. Every line agrees with the paper."),
  "shift-log": () => "The night log, on its stand.",
  valve: (s) => (s.residue.valve === "hid" ? "14-B, still hissing." : "14-B, shut. The wall is quiet."),
  dose: (s) => (s.residue.dose === "hid" ? "The sticker still says 40." : "A row of stickers, one for each place."),
  maint: () => "Tommy's lock board.",
  trainer: () => "Marcus's bench. He'll show you when it's time.",
  phys: () => "A model of one fuel rod. It can wait.",
  shuffle: () => "Marcus's other desk, very tidy.",
  "flow-bench": () => "Tommy's bench. Everything has a place and is in it.",
  "flow-rail": () => "Three pumps behind a rail. You can feel them through your boots.",
};
/** The same things from week 3 on, when none of week 1's problems is on them any more. */
const QUIET_LATER: Record<string, ((s: GameState) => string) | undefined> = {
  board: () => "Board A. You read it top to bottom, out of habit now.",
  "shift-log": () => "The night log, on its stand. Every hour has a name.",
  valve: () => "14-B and 14-R. You know them apart in the dark.",
  dose: () => "A row of stickers, one for each place. The unit is on every one of them.",
  maint: () => "Tommy's lock board. You could find 2A's hook with your eyes shut.",
  trainer: () => "Marcus's bench. Somebody has taped up a note: SAY THE UNIT.",
  phys: () => "A model of one fuel rod. Priya keeps turning it to face the door.",
  shuffle: () => "Marcus's other desk, very tidy.",
  "flow-bench": () => "Tommy's bench. Everything has a place and is in it.",
  "flow-rail": () => "Three pumps behind a rail. You can feel them through your boots.",
};
/** sim.ts names some things by the day's problem ("Unsigned shift log"). On the flow they are just what they are. */
const LABEL: Record<string, string> = { board: "Board A", "shift-log": "The night log", valve: "Two valves", dose: "Wall stickers", shuffle: "Marcus's desk", trainer: "The bench", maint: "The lock board" };

/**
 * A new morning on the flow: 06:40 at Mabel's, straight into the day. sim.ts opens a day on Holt's brief card, which
 * says what is wrong before you have looked; here he says it himself, on the way in.
 */
function openFlowDay(s: GameState) {
  s.mode = "play";
  s.room = "cafe";
  s.x = CAFE_SPAWN.x;
  s.y = CAFE_SPAWN.y;
  s.facing = CAFE_SPAWN.facing;
  s.minutes = 400;
  s.period = "morning";
  s.timeLabel = "06:40";
  s.npcLive = {};
  s.toastT = 0;
  s.messages = [];
  s.introLock = 0;
  // Where the floor stands this morning, so the day can say what moved it (floorCulture.ts).
  stampDawn(s, s.day === 1);
  unstick(s);
}
/** Half past three. The evening's screen takes it from here (FlowEvening), out on the lot, and says how the day went on. */
function endShift(s: GameState): void {
  addMinutes(s, Math.max(0, 930 - s.minutes));
  s.room = "gate";
  s.x = 300;
  s.y = 170;
  s.facing = "up";
  s.npcLive = {};
  finishDay(s);
}
/** A talk that is the whole scene: nothing from the relationship scenes (social.ts) is added after it. */
const talkAlone = new WeakSet<Line[]>();

/** An accident can have Holt at Mabel's. He gives you the morning from there. */
const holtAtMabels = (after: ReturnType<typeof afterFor>, day: number) => !!after && openOn(after, day) && hostOf(after).npc === "holt" && hostOf(after).slot.room === "cafe";
/** Where to go next. After a night week, whoever is waiting to hear about the last night comes first. */
function flowLine(s: GameState, after: ReturnType<typeof afterFor>): string {
  if (planned(s) && beatOf(s) === "rounds" && hostWaiting(after, s.day) && neededNow(s) !== hostOf(after!).npc) return whereTheyWait(after!);
  return notebookLine(s, after ? closedRoom(after, s.day) : null);
}
/** Monday's brief starts with what the nights did, or with a stand-down (week.ts dayDef has already put those together). */
function mondayBrief(s: GameState, beat: RoomIntro["beat"], after: ReturnType<typeof afterFor>, atMabels: boolean): RoomIntro["beat"] {
  const d = dayDef(1);
  if (!after?.second && !after?.trip && !after?.quiet && !contextOf(s.flags).standDown) return beat;
  const line = d.holt.replace(/^(Holt|Colt): /, "");
  const [one, ...rest] = beat.exchanges;
  return { ...beat, ...(atMabels ? { scene: "/art/intro/scene-cafe.png?v=w3", kicker: "The cafe  ·  Holt" } : {}), title: d.title, exchanges: [{ ...one, line: `“${line}”` }, one, ...rest].slice(0, 4) };
}

/** With a note in your pocket, the person it is about or Holt in reach comes before any object, whichever way you are facing. */
/** The note comes out of your pocket once: the time goes on it, and on the log. */
function noteOut(s: GameState): void {
  const kit = kitFor(s);
  if (!kit || s.flags[dk(s.day, "noted")]) return;
  addMinutes(s, Math.max(0, 600 - s.minutes));
  pushLog(s, "note", `Day ${s.day} · ${s.timeLabel} · ${kit.note.log}`);
  s.flags[dk(s.day, "noted")] = true;
}
function noteFor(s: GameState): NpcId | null {
  const owner = whoOf(s);
  const desk = kitFor(s)?.desk ?? "holt";
  for (const n of npcsHere(s)) {
    if ((n.id === owner || n.id === desk) && (n.x - s.x) ** 2 + (n.y - s.y) ** 2 < 900) return n.id;
  }
  return null;
}

/** A first week whose nights were never stood: starting again goes back to the letter, and nobody has met you. */
function startsOver(flags: Record<string, boolean>): boolean {
  return firstWeekAgain(readCampaign(), !!flags[RETURNING_FLAG], !!flags[NIGHTS_STOOD], plantOf(flags));
}

/** The flow's screen over the world (flow/FlowScreens.tsx). It reads the shift, and changes it only through sim.ts. */
function FlowLayer({ s, ui, show, apply, say, onLetter }: { onLetter: (you: You) => void; s: GameState; ui: FlowUi; show: (ui: FlowUi | null) => void; apply: () => void; say: (t: string) => string }) {
  setFlowVoice(say);
  if (ui.kind === "k") return <KPage s={s} onClose={() => show(null)} />;
  if (s.day > 1 || planned(s)) return <WeekLayer s={s} ui={ui} show={show} apply={apply} />;
  const f = s.flags;
  /** After the last look, the note comes out by itself. */
  const looked = () => {
    if (!flowFound(f)) {
      show(null);
      apply();
      return;
    }
    if (!s.weekLog.some((e) => NOTE_LOG.test(e.text))) pushLog(s, "note", `Day 1 · ${s.timeLabel} · Control. 14-B open. The night crew shut 14-R.`);
    show({ kind: "note" });
    apply();
  };
  if (ui.kind === "letter") return <LetterScreen week={1} boss={say("Holt")} fromMabel onBegin={onLetter} />;
  if (ui.kind === "look" && ui.at === "cafe") {
    return (
      <CafeLook
        wrong={cafeWrong(seedOf(f))}
        onMiss={() => {}}
        onDone={() => {
          f[F.cup] = true;
          show(null);
          openTalk(s, "mabel");
          s.dialogue = copyLines(MABEL_AFTER);
          s.dialogueI = 0;
          apply();
        }}
      />
    );
  }
  if (ui.kind === "look" && ui.at === "valves") {
    return (
      <ValveLook
        onMiss={() => addMinutes(s, 5)}
        onDone={() => {
          f[F.valves] = true;
          addMinutes(s, 4);
          looked();
        }}
      />
    );
  }
  if (ui.kind === "look") {
    const at = ui.at as "board" | "log";
    const { board, log, wrong } = lineup(seedOf(f));
    return (
      <SheetLook
        kind={at}
        board={board}
        log={log}
        wrong={wrong}
        other={!!f[F[at === "board" ? "log" : "board"]]}
        onMiss={(all) => addMinutes(s, all ? 10 : 5)}
        onBack={() => {
          show(null);
          apply();
        }}
        onDone={(matched) => {
          f[F[at]] = true;
          if (matched) f[F.match] = true;
          else pushMsg(s, "Copied into your notebook.");
          addMinutes(s, 4);
          looked();
        }}
      />
    );
  }
  if (ui.kind === "note") {
    const kept = s.weekLog.map((e) => NOTE_LOG.exec(e.text)).find(Boolean);
    return (
      <NoteCard
        time={kept ? kept[1] : s.timeLabel}
        chosen={f[F.toElena] ? "elena" : f[F.toHolt] ? "holt" : null}
        onClose={() => {
          show(null);
          apply();
        }}
        onChoose={(id) => {
          delete f[F.toElena];
          delete f[F.toHolt];
          show(null);
          playBlip("ok");
          if (id === "leave") {
            resolveIncident(s, "hide");
            s.toastT = 0;
            s.messages = [];
            s.flags[`social:met:elena`] = true;
            s.dialogue = copyLines(LEFT);
            s.dialogueI = 0;
            s.talkNpc = null;
            s.mode = "dialogue";
          } else f[id === "elena" ? F.toElena : F.toHolt] = true;
          apply();
        }}
      />
    );
  }
  if (ui.kind === "job") {
    return (
      <ValveJob
        call={f[F.wrote] ? "wrote" : "told"}
        onDone={(tight) => {
          f[F.job] = true;
          if (tight) f[F.tight] = true;
          addMinutes(s, 20);
          show(null);
          apply();
        }}
      />
    );
  }
  return null;
}

/** The weekend before a day week (weekend/socials.ts). What it is worth is settled the moment you answer. */
function WeekendLayer({ s, onDone }: { s: GameState; onDone: () => void }) {
  const plant = plantOf(s.flags);
  const issues = readIssues(plant, weekOf(s.flags));
  const been = useRef(readOutings(plant));
  const social = useRef(socialDue(s.flags, s.day, been.current));
  useEffect(() => {
    if (!social.current) onDone();
  });
  const it = social.current;
  if (!it) return null;
  return (
    <WeekendOut
      social={it}
      plant={plant}
      nights={false}
      issues={issues}
      flags={s.flags}
      been={been.current}
      onGo={() => { wentTo(it, s, plant, issues, (npc, n) => bumpTrust(s, npc, n)); writeSave(s, true); }}
      onRest={() => { restedFrom(it, s); writeSave(s, true); }}
      onDone={onDone}
    />
  );
}

/** The core signed at the last outage, if it peaks over Priya's limit: the percent of full power it may run at (reload/outage.ts). */
function heldPower(s: GameState): number | undefined {
  return (s.plant?.type ?? "pwr") === "pwr" ? heldPercent(validReload(runOf(readCampaign(), plantOf(s.flags)).lastDesk?.reload)) : undefined;
}
/** What the morning has to tell you (flow/settle.ts), and on a Monday, what the core you signed is costing. */
function morningsOf(s: GameState, after: Parameters<typeof morningRows>[1]): ReturnType<typeof morningRows> {
  const held = s.day === 1 ? heldPower(s) : undefined;
  const rows = morningRows(s, after);
  return held ? [...rows, { day: 0, from: "Unit 1", text: `The unit is at ${held}% power. The core you signed peaks over Priya's limit, so that's all it gets until the next outage.`, good: false }] : rows;
}

/** Every other day's screens over the world. Like FlowLayer, it changes the shift only through sim.ts and its flags. */
function WeekLayer({ s, ui, show, apply }: { s: GameState; ui: FlowUi; show: (ui: FlowUi | null) => void; apply: () => void }) {
  const f = s.flags;
  const day = s.day;
  const kit = kitFor(s);
  const later = planned(s);
  const week = flowWeek(weekOf(f), s.plant?.type);
  const after = contextOf(f).after ?? null;
  const key = (name: string) => dk(s.day, name);
  const seed = seedOf(f);
  const talk = (lines: Line[], npc: NpcId | null) => {
    s.toastT = 0;
    s.messages = [];
    s.dialogue = copyLines(lines);
    talkAlone.add(s.dialogue);
    s.dialogueI = 0;
    s.talkNpc = npc;
    s.mode = "dialogue";
  };
  const close = () => {
    show(null);
    apply();
  };
  const reach = (minute: number) => addMinutes(s, Math.max(0, minute - s.minutes));
  /** One look done. After the third the note comes out by itself. */
  const looked = (id: string) => {
    f[key(`look:${id}`)] = true;
    addMinutes(s, 4);
    if (!dayFound(s)) return close();
    noteOut(s);
    show({ kind: "note" });
    apply();
  };
  if (ui.kind === "weekend") return <WeekendLayer s={s} onDone={close} />;
  if (ui.kind === "tell" && week) {
    return <TellLook tell={week.tell} onMiss={() => addMinutes(s, 2)} onDone={() => { f["flow:tell"] = true; bumpTrust(s, week.tell.right, 2); close(); }} />;
  }
  if (ui.kind === "morning") {
    return (
      <MorningCard
        rows={morningsOf(s, after)}
        title={day === 1 ? "Since you were last here" : "Since yesterday"}
        onDone={() => { f[key("morning")] = true; close(); }}
        onTell={(d) => {
          const said = tellLate(s, d);
          if (!said) return close();
          addMinutes(s, 10);
          show(null);
          playBlip("ok");
          talk(said.lines, said.who);
          apply();
        }}
      />
    );
  }
  if (ui.kind === "check" && week) {
    const type = s.plant?.type ?? "pwr";
    return (
      <FridayCheck
        check={week.friday.check}
        rows={week.friday.check.rows[type]}
        got={week.friday.check.got[type]}
        onMiss={() => addMinutes(s, 5)}
        onDone={() => {
          f[key("inside")] = true;
          f.priyaTalked = true;
          bumpTrust(s, "priya", 6);
          reach(690);
          show(null);
          talk(speak("priya", week.friday.signed), "priya");
          apply();
        }}
      />
    );
  }
  if (ui.kind === "stop" && kit) {
    const lists = kit.lists(seed);
    const side = lists.a.id === ui.id ? "a" : lists.b.id === ui.id ? "b" : null;
    if (!side) return <ThirdLookView look={kit.third} day={day as 2} onBack={close} onMiss={() => addMinutes(s, 5)} onDone={() => looked(ui.id)} />;
    return (
      <ListLook
        pumps={!later && day === 2}
        button={kit.button}
        lists={lists}
        side={side}
        other={!!f[key(`look:${lists[side === "a" ? "b" : "a"].id}`)]}
        onBack={close}
        name={kit.name}
        onMiss={(all) => {
          addMinutes(s, all ? 10 : 5);
          // Calling a good line wrong costs a little trust, too (docs/GAME-FLOW.md).
          if (!all) bumpTrust(s, kit.who, -2);
        }}
        onClean={() => {
          const said = kit.yours ? signedBlind(s, kit) : saidClean(s, kit);
          if (typeof said === "string") return said;
          f[key(`look:${ui.id}`)] = true;
          addMinutes(s, 4);
          show(null);
          playBlip("ok");
          talk(said.lines, said.who);
          apply();
        }}
        onDone={(matched) => {
          if (matched) f[key("match")] = true;
          else pushMsg(s, lists[side].words.copied);
          looked(ui.id);
        }}
      />
    );
  }
  if (ui.kind === "note" && kit) {
    const kept = s.weekLog.map((e) => new RegExp(`^Day ${day} · (\\d\\d:\\d\\d) · `).exec(e.text)).find(Boolean);
    return (
      <DayNote
        words={kit.note}
        time={kept ? kept[1] : s.timeLabel}
        chosen={f[key("to:who")] ? "who" : f[key("to:holt")] ? "holt" : f[key("to:hour")] ? "hour" : null}
        know={later ? `${tierOf(s, kit.who) >= 1 ? `${kit.name} knows you well enough to be told the truth.` : `You and ${kit.name} don't know each other well yet.`}${day === 1 && restedDays(f) ? " You slept all weekend, so tonight is still yours, whoever you tell." : ""}` : undefined}
        onClose={close}
        onChoose={(id) => {
          for (const to of ["to:who", "to:holt", "to:hour"]) delete f[key(to)];
          show(null);
          playBlip("ok");
          if (id === "leave") {
            if (later) settle(s, kit, "left");
            else resolveIncident(s, "hide");
            talk(kit.talk.left, null);
          } else f[key(`to:${id}`)] = true;
          apply();
        }}
      />
    );
  }
  if (ui.kind === "job") {
    const call = f[key("wrote")] ? "wrote" : f[key("hour:kept")] ? "hour" : "told";
    const done = () => {
      f[key("job")] = true;
      if (day === 2) {
        s.maintDone = true; // so Tuesday night's feed pump is not waiting on a job that was done (nightwatch/carryover.ts)
        f.maint = true;
      }
      reach(780);
      addMinutes(s, 20);
      close();
    };
    if (kit?.job) return <JobScreen job={kit.job} call={call} seed={seed} place={kit.jobAt} onDone={done} />;
    if (day === 2) return <LockoutJob call={call as "told"} onDone={done} />;
    if (day === 4) return <NightJob call={call as "told"} seed={seed} onDone={done} />;
    return (
      <BenchCard
        key={f[key("bench")] ? "ask" : "open"}
        call={call as "told"}
        stage={f[key("bench")] ? "ask" : "open"}
        dT={s.plant ? thermalState(s.plant, s.run).dT : 0}
        onGo={() => {
          reach(780);
          ensureRun(s);
          s.returnMode = "play";
          s.mode = "reactor";
          close();
        }}
        onDone={done}
      />
    );
  }
  if (ui.kind === "reveal") {
    return (
      <DoorReveal onDone={() => {
        show(null);
        const door = ROOMS.reactor.doors.find((d) => d.to === "control")!;
        beginTransition(s, "reactor", { x: door.rect.x + door.rect.w + 34, y: door.rect.y + door.rect.h / 2 + 6 }, "right");
        apply();
      }} />
    );
  }
  if (ui.kind === "design") {
    return (
      <div className="absolute inset-0 z-40" data-testid="flow-design">
        <ReactorBuilder
          running={s.plant?.type ?? "pwr"}
          opening={Days.whichReactor(s.plant?.type ?? "pwr", !later)}
          onKeep={later ? () => { f[key("design")] = true; reach(780); pushMsg(s, week!.friday.redesign!); close(); } : close}
          keepLabel={later ? "Keep the one we have" : "Step back"}
          onDone={(plant) => {
            const swap = !!s.plant && s.plant.type !== plant.type;
            s.plant = swap ? { ...s.plant!, next: plant } : { ...plant, shuffleMap: s.plant?.shuffleMap };
            f[key("design")] = true;
            f.priyaTalked = true;
            bumpTrust(s, "priya", 10);
            playBlip("ok");
            reach(780);
            show(null);
            s.toastT = 0;
            s.messages = [];
            s.dialogue = copyLines(swap ? Days.SIGNED_NEXT : Days.SIGNED);
            talkAlone.add(s.dialogue);
            s.dialogueI = 0;
            s.talkNpc = "priya";
            s.mode = "dialogue";
            apply();
          }}
        />
      </div>
    );
  }
  if (ui.kind === "repair") {
    const left = leftOver(s);
    const late = later ? repairable(s) : null;
    return (
      <RepairCard
        options={REPAIRS.filter((r) => r !== "fixed" || (later ? !!late : left.length > 0))}
        count={writeUps(f)}
        left={later ? (late?.thing ?? "") : left.length ? Days.REPAIR.left[left[0]] : ""}
        onPick={(r) => {
          f[REPAIR_PREFIX + r] = true;
          if (r === "fixed" && late) repair(s, late.day);
          else if (r === "fixed" && left.length) s.residue[left[0]] = "caught";
          close();
        }}
      />
    );
  }
  return null;
}

/** The evening, then what the floor writes back. The day is already closed (sim.ts finishDay). */
function FlowEvening({ s, say, who, setWho, onCab, onParlor, onNext, refresh }: { /** All of Mabel's cabinets, any evening, for as long as you like. */ onParlor: () => void; s: GameState; say: (t: string) => string; who: Evening | null; setWho: (w: Evening | null) => void; onCab: (cab: EveCab) => void; onNext: () => void; refresh: () => void }) {
  setFlowVoice(say);
  /** The page about the floor's k, over the end-of-day card. */
  const [rules, setRules] = useState(false);
  const f = s.flags;
  const day = s.day;
  const call = callOf(f, day);
  const went = eveningOf(f, day);
  // Friday has no evening of its own: everyone is down by the lake.
  const kit = planned(s) ? kitFor(s) : null;
  const week = flowWeek(weekOf(f), s.plant?.type);
  const parlorShut = closedRoom(contextOf(f).after ?? null, day) === "parlor";
  // How the rest of the day went. It was a black screen of its own.
  const later = day === 5 ? (kit === null && week && planned(s) ? week.friday.later : Days.LATER_FRIDAY) : day === 1 && !planned(s) ? LATER[call as "told"] : endOf(s, kitFor(s)!).later;
  if (day < 5 && !went && !who) return <EveningCard call={call} day={day} kit={kit} rested={day === 1 && restedDays(f)} noGames={parlorShut} later={later} jar={readJar().tokens} onParlor={parlorShut ? undefined : onParlor} onPick={(id) => { playBlip("ok"); setWho(id); }} />;
  if (day < 5 && !went && who) {
    const cab = parlorShut ? undefined : evenings(call, day, kit, day === 1 && restedDays(f)).find((e) => e.id === who)?.cab;
    const nth = [1, 2, 3, 4].filter((d) => d < day && f[`${evePrefix(d)}mabel`]).length;
    const go = () => {
      f[evePrefix(day) + who] = true;
      if (who !== "home") {
        f[day === 1 ? `choice:flow-eve-${who}` : `choice:flow-eve-${who}-${day}`] = true;
        bumpTrust(s, who, 3);
        // On Monday she's at the counter too, if you stayed late with her.
        if (day === 1 && !kit && who === "mabel" && call === "told") bumpTrust(s, "elena", 3);
      }
    };
    return (
      <EveningScene
        who={who}
        call={call}
        day={day}
        said={kit && week ? eveLines(week, day, who, nth) : undefined}
        look={s.playerLook}
        hearts={who === "home" ? undefined : heartCount(s.trust[who])}
        shut={parlorShut}
        onPlay={cab ? () => { go(); onCab(cab); } : undefined}
        onEnd={() => { go(); refresh(); }}
      />
    );
  }
  const back =
    kit ? endOf(s, kit).back
    : week && day === 5 ? { plant: week.friday.back[0], person: week.friday.back[1] }
    : day === 1 ? wroteBack(call, !!f[F.tight])
    : day === 5 ? Days.fridayBack(DESIGN_WORD[(s.plant?.next ?? s.plant)?.type ?? "pwr"], coreRun(s.plant?.next ?? s.plant ?? DEFAULT_PLANT).k.toFixed(3), s.trust.priya ?? 0)
    : Days.BACK[day as 2][call as "told"];
  if (rules) return <KPage s={s} back="Back to the evening" onClose={() => setRules(false)} />;
  return <DuskCard day={day} plant={back.plant} person={back.person} floor={<DuskFloor s={s} onOpen={() => setRules(true)} />} marks={chalkMarks(s)} call={day === 5 ? "left" : call} tomorrow={kit?.tomorrow} meet={day === 1 && !kit} later={day === 5 ? later : undefined} jar={readJar().tokens} onParlor={parlorShut ? undefined : onParlor} onNext={onNext} />;
}
const A_REACTOR: Record<PlantDesign["type"], string> = { pwr: "a PWR", bwr: "a BWR", pebble: "a pebble bed", msr: "a molten salt reactor" };
const DESIGN_WORD: Record<PlantDesign["type"], string> = { pwr: "core", bwr: "core", pebble: "pebble bed", msr: "salt" };

/**
 * The floor's culture (floorCulture.ts): which one, what it means, and which way your choices are pulling it.
 */
/**
 * The fuel desk in the reactor hall, by reactor type and week (refuel/byType.ts). The Academy and week 0 (saves from
 * before the campaign) keep the original PWR shuffle. Everything signs through the sim's finishShuffle (sim.ts is
 * frozen); each desk passes its own figure, and the toast and week log are reworded for the desk.
 */
function FridayDesk({
  s,
  camp,
  setCamp,
  done,
  abort,
}: {
  s: GameState;
  camp: Campaign;
  setCamp: (c: Campaign) => void;
  done: () => void;
  abort: () => void;
}) {
  const quiet = usePrefersReducedMotion();
  const kind = s.plant?.type ?? "pwr";
  const week = weekOf(s.flags);
  const academy = s.returnMode === "academy";
  const practice = academy || s.day < 5 || !!s.flags.cabPractice;
  const job = academy ? "legacy" : fridayJob(week, kind);
  const plant = plantOf(s.flags);
  const run = runOf(camp, plant);
  const save = (patch: (r: typeof run) => typeof run) => {
    const c0 = readCampaign();
    const c1 = plant === "colt" ? { ...c0, colt: patch(c0.colt) } : { ...c0, holt: patch(c0.holt) };
    writeCampaign(c1);
    setCamp(c1);
  };
  /** Sign through the sim, then reword its week-log line for this desk. */
  const sign = (figure: number, map: ShuffleCell[], says?: string) => {
    const wasDone = s.shuffleDone;
    finishShuffle(s, figure, map);
    const fresh = s.shuffleDone && !wasDone;
    const line = fresh ? says ?? fridayLog(job, figure) : null;
    if (line) {
      const last = [...s.weekLog].reverse().find((e) => e.kind === "shuffle");
      if (last) last.text = line;
    }
    return fresh;
  };
  const keepMap = s.plant?.shuffleMap ?? [];
  if (job === "bundle" || (practice && !academy && kind === "bwr")) {
    return (
      <BundleBench
        start={validBundle(run.lastDesk?.bundle)}
        practice={practice}
        onAbort={abort}
        onDone={(hot, bundle) => {
          if (sign(hot, keepMap)) save((r) => ({ ...r, lastDesk: { ...r.lastDesk, bundle } }));
          done();
        }}
      />
    );
  }
  if (job === "tip") {
    const cw = cycleWeek(week, "bwr");
    const last = validBundle(run.lastDesk?.bundle);
    return (
      <TipTrace
        bundle={last ?? referenceBundle()}
        phase={cw.phase}
        where={last ? cw.label : "the plant's starting bundle"}
        onAbort={abort}
        onDone={(fz) => {
          sign(fz, keepMap);
          done();
        }}
      />
    );
  }
  if (job === "passes" || (practice && !academy && kind === "pebble")) {
    return (
      <PassDesk
        start={run.lastDesk?.passes ?? null}
        practice={practice}
        onAbort={abort}
        onDone={(k, passes) => {
          if (sign(k, keepMap)) save((r) => ({ ...r, lastDesk: { ...r.lastDesk, passes } }));
          done();
        }}
      />
    );
  }
  if (job === "salt" || (practice && !academy && kind === "msr")) {
    return (
      <SaltDesk
        week={dayWeek(week)}
        start={run.lastDesk?.salt ?? null}
        practice={practice}
        onAbort={abort}
        onDone={(maxC, salt) => {
          if (sign(maxC, keepMap)) save((r) => ({ ...r, lastDesk: { ...r.lastDesk, salt } }));
          done();
        }}
      />
    );
  }
  // The PWR loads the real core at an outage and reads its flux map in between (reload/). Practice and week 0 keep the 6x6 puzzle.
  const cw = cycleWeek(week);
  const reload = validReload(run.lastDesk?.reload);
  if (!practice && job === "shuffle")
    return (
      <ReloadDesk
        outage={cw.cycle}
        last={reload}
        still={!!s.desktop.reducedMotion || quiet}
        onAbort={abort}
        onSign={(r) => {
          if (sign(r.hot, toPlan(r), `Day 5 · Core loaded: ${r.days} days of fuel, hottest assembly ${r.hot.toFixed(2)} times the average.${r.held ? ` Over the limit, so it's held to ${r.held}% power.` : ""} Teaching model only.`)) {
            s.flags.outageOpen = true;
            save((x) => ({ ...x, lastDesk: { ...x.lastDesk, reload: r } }));
          }
          done();
        }}
      />
    );
  if (!practice && job === "fluxmap")
    return (
      <FluxMapDesk
        cycleNo={cw.cycle}
        part={cw.phase === "moc" ? 0.5 : 0.07}
        last={reload}
        onAbort={abort}
        onSign={(hot) => {
          sign(hot, keepMap);
          done();
        }}
      />
    );
  return (
    <FuelShuffle
      plant={s.plant ?? DEFAULT_PLANT}
      practice={practice}
      onDone={(fq, map) => {
        const fresh = sign(fq, map);
        if (fresh && (job === "shuffle" || job === "legacy")) {
          // Signing an outage's plan hands you the outage that carries it out (outage/fridayPlan.ts), and it's the
          // core every Flux map Friday measures until the next one.
          s.flags.outageOpen = true;
          save((r) => ({ ...r, lastMap: map }));
        }
        done();
      }}
      onAbort={abort}
    />
  );
}

/** Holt's plant or Colt's, on the title screen. A saved shift keeps its own plant; this picks the next new one. */
function PlantPick({ plant, week, nights, standDown, onPick, dark = false }: { plant: PlantId; week: number; nights: boolean; standDown: boolean; onPick: (p: PlantId) => void; dark?: boolean }) {
  const ink = dark ? "#f3e6d0" : undefined;
  const chosen = PLANTS.find((p) => p.id === plant) ?? PLANTS[0];
  return (
    <div data-testid="plant-pick" role="radiogroup" aria-label="Which plant">
      <div className="grid grid-cols-2 gap-2">
        {PLANTS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={plant === p.id}
            data-testid={`plant-${p.id}`}
            className={plant === p.id ? "btn-primary" : "btn-ghost"}
            style={{ minHeight: 44 }}
            onClick={() => onPick(p.id)}
          >
            {p.title}
          </button>
        ))}
      </div>
      <div className="mt-1 text-[12px] leading-snug" style={{ color: ink }} data-testid="plant-line">
        {chosen.line} {weekOnWall(week, nights)}{standDown ? ", stand-down" : ""}.
      </div>
    </div>
  );
}

/**
 * Above the morning brief: where this week sits in the fuel cycle (campaign.ts), how much of the core is still the
 * starting fuel, a stand-down notice, and at Colt's plant whatever he left on your desk.
 */
function WeekStrip({ s }: { s: GameState }) {
  const week = weekOf(s.flags);
  const [open, setOpen] = useState(false);
  if (week < 1) return null;
  const kind = s.plant?.type ?? "pwr";
  const cw = cycleWeek(week, kind);
  const colt = plantOf(s.flags) === "colt";
  const standDown = !!s.flags[STANDDOWN_FLAG];
  const held = heldPower(s);
  return (
    <div className="absolute inset-x-0 top-0 z-40 flex justify-center px-2 pt-2" data-testid="week-strip">
      <button
        type="button"
        className="paper w-full max-w-xl px-3 py-2 text-left"
        style={{ minHeight: 44 }}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <div className="font-mono text-[10px] tracking-widest text-[#6a4a32]">
          {cw.label}
          {standDown ? " · STAND-DOWN" : ""}
          {colt ? " · Colt's plant" : ""}
        </div>
        <div className="mt-1 text-[12px] leading-snug text-[#3a2818]" data-testid="week-strip-line">
          {colt && s.day >= 1 ? coltDeskNote(s.day) : standDown ? "Work stops until people talk. Say the small things this week, out loud, to the person." : cw.line.split(". ")[0] + "."}
        </div>
        {open ? (
          <div className="mt-1 space-y-1 text-[12px] leading-snug text-[#3a2818]" data-testid="week-strip-more">
            <div>{cw.line}</div>
            <div>{fuelLine(week, kind)}</div>
            {held ? <div data-testid="week-strip-held">The core you signed peaks over Priya&apos;s limit, so the unit runs at {held}% power until the next outage.</div> : null}
            <div className="font-mono text-[10px] text-[#6a4a32]">
              {cw.numbers} · {cw.friday}
              {held ? ` · Held to ${held}% power` : ""}
            </div>
            <div className="text-[10px] text-[#6a4a32]">Teaching numbers, typical of a large PWR. Not any real plant&apos;s.</div>
          </div>
        ) : (
          <div className="font-mono text-[10px] text-[#6a4a32]">Tap for the cycle</div>
        )}
      </button>
    </div>
  );
}

/** The week's verdict on the ending card: stand-down, lifted, transfer, Colt's regroup or the finale. */
function VerdictBlock({ verdict, week, plant, kind, friday = false, hallShut = false, yours = null }: { verdict: Verdict; week: number; plant: PlantId; kind: PlantType; friday?: boolean; hallShut?: boolean; yours?: Yours | null }) {
  const card = friday && verdict === "finale" ? lastFriday(week) : verdictCard(verdict, week, plant, kind, hallShut, yours);
  if (!card.title) return null;
  return (
    <div className="mt-4 border-t-2 border-[#16110d] pt-3" data-testid={`verdict-${verdict}`}>
      {card.plate ? (
        // 320x180 native, plus a 2px frame (border-box): 1x on a phone, 2x from md up (the ending paper widens to fit it).
        <img
          src={`/art/plates/plate-${card.plate}.png`}
          alt=""
          width={320}
          height={180}
          data-testid="verdict-plate"
          className="mb-3 block h-auto w-[324px] max-w-full border-2 border-[#16110d] md:w-[644px]"
          style={{ imageRendering: "pixelated" }}
        />
      ) : null}
      <div className="font-display text-2xl">{card.title}</div>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">
        {card.body.map((b) => (
          <div key={b}>{b}</div>
        ))}
      </div>
    </div>
  );
}

function FloorCultureCard({ s }: { s: GameState }) {
  const c = cultureOf(s);
  const k = kOf(floorX(s)).toFixed(3);
  return (
    <div className="mt-3 border border-border bg-surface px-2 py-1.5 text-[11px]" data-testid="floor-culture" data-culture={c}>
      <div className="font-mono tracking-wide text-fg">FLOOR CULTURE · {CULTURE_INFO[c].name.toUpperCase()}</div>
      <div className="text-muted">{CULTURE_INFO[c].line}</div>
      <div className="mt-0.5 text-subtle">
        k {k}. 1.000 is steady. Being straight heats it, being kind cools it, and hiding something shuts it down.
      </div>
    </div>
  );
}

/** Whose face goes with a line: an overheard exchange (floorTalks.ts) has more than one speaker. */
function speakerNpc(speaker: string): NpcId | null {
  const id = speaker.toLowerCase();
  if (id === "colt") return "holt"; // Colt's plant: the same chair, the same portrait for now.
  return id in NPCS ? (id as NpcId) : null;
}

/** Whether the screen is this size now. */
/** Not a face: the sheet, the printout or the log you are looking at, with what it says. */
function SheetCard({ text }: { text: string }) {
  return (
    <div className="talk-sheet" data-testid="talk-sheet" aria-hidden>
      {text.split("\n").map((l, i) => (
        <span key={i}>{l || "\u00a0"}</span>
      ))}
    </div>
  );
}

/** The item held up over the talk box: the nearest line at or before this one that carries one. A gift scene is the
 * tail of the talk (social.ts), so a choice's reply line (sim.ts adds it without the item) keeps the toy up. */
function heldItem(lines: Line[], i: number): string | undefined {
  for (let k = Math.min(i, lines.length - 1); k >= 0; k--) {
    const it = lines[k]?.item;
    if (it) return it;
  }
  return undefined;
}

/** When two people ask what you think, one answer is kind and one is straight (floorTalks.ts). Both are honest. */
const toneOf = (id: string): Tone | null => (!id.startsWith("floor-") ? null : pushOf(id) < 0 ? { word: "Kind", color: WAY_COLOR.kind } : { word: "Straight", color: WAY_COLOR.straight });

function DialogueStage({
  line,
  item,
  npc,
  live,
  role,
  who,
  place,
  hearts,
  look,
  bar,
  reserve,
  pendingChoices,
  onChoice,
  onContinue,
  tones = false,
}: {
  /** Say which answers are kind and which are straight, once you know what that does. */
  tones?: boolean;
  /** The computer's bar is along the bottom. */
  bar: boolean;
  look?: PlayerLook;
  line: Line;
  item?: string;
  npc: NpcId | null;
  /** Is it them speaking, or something you see while they're there? */
  live: boolean;
  role: string;
  who?: string;
  place?: string;
  hearts: number;
  reserve: string[];
  pendingChoices: Choice[];
  onChoice: (c: Choice) => void;
  onContinue: () => void;
}) {
  const go = () => (isRevealing() ? requestSkip() : onContinue());
  const you = line.speaker === "You";
  return (
    <div className={"pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-6 " + (bar ? "max-sm:pb-24" : "")}>
      <div className="relative mx-auto w-full max-w-[800px]">
        {item ? (
          <div className="pointer-events-none absolute -top-[92px] right-4 border-2 border-[#3b2318] bg-[#f3e6d0] p-1">
            <img src={item} alt="" width={72} height={72} data-testid="talk-item" className="block" style={{ imageRendering: "pixelated" }} />
          </div>
        ) : null}
        <TalkBox
          testId="paper-talk"
          face={npc}
          you={you && look ? look : undefined}
          sheet={line.note ? <SheetCard text={line.note} /> : undefined}
          name={line.speaker}
          role={role}
          hearts={line.note || !live || you ? undefined : <HeartRow n={hearts} />}
          head={line.head}
          place={place}
          about={who}
          text={line.text}
          voice={you ? "player" : line.speaker || "narrator"}
          mood={line.mood}
          live={live && !you}
          reserve={reserve}
          onTap={go}
        >
          {pendingChoices.length > 0 ? (
            <ChoiceList choices={pendingChoices} onChoice={onChoice} tag={tones ? toneOf : undefined} you={look ? <PlayerFace look={look} /> : undefined} />
          ) : (
            <div className="eve-go mt-2 flex flex-col sm:flex-row sm:justify-end"><GoOn keys testId="talk-next" onClick={go} /></div>
          )}
        </TalkBox>
      </div>
    </div>
  );
}

function IncidentStage({
  npc,
  title,
  body,
  report,
  peer,
  hide,
  time,
  room,
  coach,
  calls,
  onReport,
  onPeer,
  onHide,
}: {
  npc: string;
  title: string;
  body: string;
  report: string;
  peer: string;
  hide: string;
  time: string;
  room: string;
  coach: string | null;
  /** Valve 14 on day 1 names the people the call goes to (content.ts VALVE_CALL). */
  calls?: Record<"report" | "peer" | "hide", { label: string; note: string }>;
  onReport: () => void;
  onPeer: () => void;
  onHide: () => void;
}) {
  return (
    // On a phone the three calls have to be on screen without scrolling: the face goes small beside the title, the
    // card may use most of the height, and the text steps down a size. (Grok's review, 17 Dec: at 390x844 the
    // big face pushed Fetch Elena and Leave it below the screen.)
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-bg/55 p-2 pb-12 sm:items-center sm:p-6">
      <div
        className="paper flex w-full max-w-2xl flex-col gap-2 p-3 sm:flex-row sm:gap-4 sm:p-5 max-h-[calc(100dvh-4rem)] sm:max-h-[min(74vh,36rem)] overflow-y-auto"
        data-testid="paper-incident"
      >
        <div className="hidden sm:block">
          <CastFace id={npc} zoom={4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="shrink-0 sm:hidden">
              <CastFace id={npc} zoom={1} />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-widest text-[#6a4a32]">
                {time} · {room} · Just Culture
              </p>
              <h2 className="font-display mt-1 text-xl sm:text-2xl">{title}</h2>
            </div>
          </div>
          <p className="mt-2 text-[13px] leading-snug sm:text-sm sm:leading-relaxed">{body}</p>
          <p className="mt-2 text-[13px] leading-snug text-[#3a2818] sm:text-sm sm:leading-relaxed">
            A catch changes the board. A hide leaves it wrong. Three hides end the week unfinished.
          </p>
          <p className="mt-1 text-[11px] text-[#6a4a32]">The cheaper truth. Teaching model — not a license.</p>
          {coach ? (
            <p className="mt-2 font-mono text-[12px] text-[#3a2818]" data-testid="day-coach">
              {coach}
            </p>
          ) : null}
          <div className="mt-3 flex flex-col gap-2 sm:mt-4">
            <button type="button" className="paper-btn" onPointerDown={onReport} data-testid="call-report">
              {calls ? (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">R ·</span> <span className="font-semibold">{calls.report.label}</span> {calls.report.note}
                </>
              ) : (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">R · Report.</span> Your name goes on it. The board changes.
                </>
              )}
            </button>
            <button type="button" className="paper-btn" onPointerDown={onPeer} data-testid="call-peer">
              {calls ? (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">P ·</span> <span className="font-semibold">{calls.peer.label}</span> {calls.peer.note}
                </>
              ) : (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">P · Peer-check.</span> Someone looks with you. The board changes.
                </>
              )}
            </button>
            <button type="button" className="paper-btn" onPointerDown={onHide} data-testid="call-hide">
              {calls ? (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">H ·</span> <span className="font-semibold">{calls.hide.label}</span> {calls.hide.note}
                </>
              ) : (
                <>
                  <span className="font-mono text-[11px] text-[#6a4a32]">H · Hide.</span> The board stays wrong.
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoresBoard({ scores, onClose }: { scores: ParlorScores; onClose: () => void }) {
  const row = (label: string, value: string) => (
    <div className="flex items-baseline justify-between border-b border-[#c9a227]/20 py-1.5 font-mono text-sm">
      <span className="tracking-widest text-[#c9a227]">{label}</span>
      <span className="text-[#f3e6d0]">{value}</span>
    </div>
  );
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#16110d]/90 px-4 pb-24 pt-16" data-testid="scores-board">
      <div className="w-full max-w-md border-8 border-[#3a2818] bg-[#1a1410] p-5 shadow-[0_0_0_3px_#c9a227]">
        <p className="font-mono text-xs tracking-widest text-[#c9a227]">MABEL.BOARD  ·  chalk</p>
        <h2 className="font-display mt-2 text-2xl text-[#f3e6d0]">The parlor remembers</h2>
        <div className="mt-4">
          {row("CATCH", scores.catchBest ? `${scores.catchBest}/5  leftover ${scores.catchTime.toFixed(1)}s` : "—")}
          {row("HORDE", scores.hordeBest ? String(scores.hordeBest) : "—")}
          {bestOf("horde:endless") ? row("ENDLESS", `Round ${bestOf("horde:endless")}`) : null}
          {row("GOLF", scores.golfBest ? String(scores.golfBest) : "—")}
          {row("DELAY", scores.delayEvents ? `wave ${scores.delayEvents}` : "—")}
          {row("PHYS", scores.physBest ? String(scores.physBest) : "—")}
          {row("LOAD", scores.loadBest ? String(scores.loadBest) : "—")}
        </div>
        <p className="mt-3 font-mono text-[10px] text-[#b5a48c]">Teaching only. Holt reads the board.</p>
        <button type="button" className="btn-primary mt-5" onClick={onClose}>
          Back
        </button>
      </div>
    </div>
  );
}

/** Plant names for captions. Short labels, not new lesson text. */
const SITE_NAME: Record<"pwr" | "bwr" | "pebble" | "msr", string> = { pwr: "PWR", bwr: "BWR", pebble: "Pebble bed", msr: "MSR" };

/** The hall pipes keep their places; their names follow what the site's pipes carry. */
/** "Dr. Mabel Quinn" → "Mabel", "Mr. Reginald Holt" → "Holt": how the floor says their names. */
function shortName(id: NpcId): string {
  const parts = NPCS[id].name.split(" ");
  if (parts[0] === "Mr.") return parts[parts.length - 1];
  return parts[0] === "Dr." ? parts[1] : parts[0];
}

/** The games Cabinet.tsx runs, by the mode sim.ts calls them. */
const CAB_OF: Partial<Record<Mode, string>> = { fish: "fish", plot: "plot", horde: "horde", golf: "golf", rods: "rods", pebble: "pebble", bowl: "bowl", load: "load", phys: "phys", arcade: "catch" };

/**
 * A finished run at a cabinet: the level it opens, the tokens, the host's day, and what sim.ts does with a score. The
 * player is still standing at the machine, so the mode sim.ts moves on to is put back until they walk away.
 */
function payCab(s: GameState, id: string, score: number, left = 0, way?: string): { tokens: number; jar: number; opened: string | null } {
  const { mode, returnMode } = s;
  // Endless Horde pays its own way. It's got rounds, not levels.
  const got = way === "endless" ? { ...payTokens(s, id, score, score >= 60), opened: null } : noteCab(s, id, score);
  if (id === "catch") {
    finishArcade(s, score, left);
    // sim.ts counts a lost game of Catch as something you hid, and takes it off the floor when you clock out. It's a game.
    if (s.flags.catchMiss) {
      s.flags.catchMiss = false;
      s.messages = s.messages.filter((m) => !/lie on the glass/.test(m.text));
    }
  } else {
    // sim.ts keeps golf's lowest score, from when a score was strokes. It's higher-is-better now, so the board keeps the best.
    const best = s.scores.golfBest;
    finishLeisure(s, score);
    if (id === "golf") s.scores.golfBest = Math.max(best, score);
    // Load's five turns are eight now, and sim.ts still says five.
    if (id === "load") {
      const log = [...s.weekLog].reverse().find((e) => /LOAD\.CAB held five/.test(e.text));
      if (log) log.text = `Day ${s.day} · LOAD.CAB held all eight turns.`;
      if (score >= 9 && s.messages[0]) s.messages[0].text = "Mabel: Eight turns, and it never got past warm. I'll chalk it.";
    }
  }
  s.mode = mode;
  s.returnMode = returnMode;
  return got;
}
/** Tokens for a run, into the jar. */
function payTokens(s: GameState, id: string, score: number, cleared: boolean): { tokens: number; jar: number } {
  const tokens = tokensForRun(s.flags, id, s.day, score, cleared), jar = readJar();
  if (tokens > 0) writeJar({ ...jar, tokens: jar.tokens + tokens });
  return { tokens, jar: jar.tokens + tokens };
}
/** Delay has its own screen (it's frozen), and it pays too: 1 for a run, 2 for holding it. */
function payDelay(s: GameState, score: number) {
  const { tokens, jar } = payTokens(s, "delay", score, score >= 9);
  if (tokens > 0) pushMsg(s, `${tokens} token${tokens === 1 ? "" : "s"}. ${jar} in your jar.`);
}

/** Record a levelled cabinet run: what it paid, and what it opened. */
function noteCab(s: GameState, id: string, score: number): { tokens: number; jar: number; opened: string | null } {
  const ladder = LADDERS[id];
  // Load and Phys haven't got levels. They pay the second token for holding on to the end.
  if (!ladder) return { ...payTokens(s, id, score, score >= (id === "phys" ? 8 : 7)), opened: null };
  const host = ladder.host;
  const level = cabLevel(s.flags, id); // before this run can unlock the next one
  const out = recordCab(s.flags, id, level, score, host ? { trust: s.trust[host], start: NPCS[host].startTrust } : undefined);
  const extra = hostDayTrust(s.flags, id, s.day, score);
  if (extra) bumpTrust(s, extra.npc, extra.trust);
  // A run pays 1, clearing the level's score pays 2, at most 3 a cabinet a day (parlorPrizes.ts).
  const paid = payTokens(s, id, score, score >= ladder.clear[Math.min(level, 2) - 1]);
  const toy = out.unlocked === 2 ? TOYS.find((t) => t.cab === id) : null;
  return {
    ...paid,
    opened: out.unlocked
      ? `Level ${out.unlocked} is open: ${ladder.what[out.unlocked - 1]}.${toy ? ` There's something for ${shortName(toy.npc)} in Mabel's case now.` : ""}`
      : out.waitsOn ? `That clears level 3's score. ${shortName(out.waitsOn)} sets it up once they trust you.` : null,
  };
}

function hallLabel(label: string, site: CutawayKind, room: string): string {
  if (room !== "reactor" || site === "fhr" || site === "msfr") return label;
  const p = HALL_PIPES[site];
  if (label === "Hot leg") return p.outName;
  if (label === "Cold leg") return p.backName;
  return label;
}

/** The site's run as the cutaway reads it. Before the player has run the plant, the crew holds it at power. */
function siteLive(s: GameState): LiveRun | undefined {
  if (!s.plant) return undefined;
  const ran = s.run.history.length > 0 || s.run.powerPct > 0;
  const powerPct = ran ? s.run.powerPct : 100;
  const flowPct = ran ? s.run.flowPct : 100;
  const face = readFace();
  const ts = thermalState(s.plant, { powerPct, flowPct });
  return {
    power: s.run.scram ? 0 : powerPct / 100,
    flow: face.flowMul <= 0 ? 0 : flowPct / 100,
    rods: ran ? s.run.rodsWithdrawnPct / 100 : 0.85,
    scram: s.run.scram,
    tHot: ts.tHot,
    tCold: ts.tCold,
    arrows: face.flowMul > 0,
    tubeMark: face.tubeMark,
  };
}

function StillStage({
  still: given,
  stillId,
  sitePlant,
  live,
  onClose,
}: {
  still: { src: string; title: string; body: string; teaching?: boolean; video?: string; photo?: boolean };
  stillId?: string;
  sitePlant: PlantDesign | null;
  live?: LiveRun;
  onClose: () => void;
}) {
  let still = given;
  // Stills of the plant itself show the site's reactor, with that reactor's caption.
  const site = siteKind(sitePlant);
  const ofSite = stillId === "pwr" || stillId === "mural_criticality" || stillId === "window_reactor";
  const kind = ofSite ? site : stillId ? STILL_CUTAWAY[stillId] : undefined;
  if (stillId === "reactor") {
    still = { ...still, body: siteLine(site, "hallFloor") };
  }
  if (stillId === "msr_fast") {
    still = { ...still, title: "Fast fluoride (MSFR) — no graphite", body: siteLine("msr", "fastSalt") };
  }
  if (ofSite && site !== "pwr") {
    const own = STILLS[site];
    still = { ...own, title: `${SITE_NAME[site]} loop (this site)` };
  }
  if (stillId === "window_reactor") {
    still = { ...still, body: siteLine(site, "windowReactor") };
  }
  const showLoop = stillId === "pwr" || stillId === "mural_criticality";
  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#16110d]" data-testid="still-stage">
      <div className="relative min-h-0 flex-1">
        {kind ? (
          <PlantCutaway kind={kind} fit="contain" className="absolute inset-0 bg-[#16110d]" live={live} />
        ) : still.video ? (
          <video
            key={still.video}
            src={still.video}
            poster={still.src}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <img
            src={still.src}
            alt=""
            className="absolute inset-0 h-full w-full object-contain"
            style={{ imageRendering: still.photo ? "auto" : "pixelated" }}
          />
        )}
      </div>
      <div className="shrink-0 border-t border-border bg-bg-elevated px-4 py-3 pb-6">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-lg text-fg">{still.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{still.body}</p>
              {still.teaching ? <p className="mt-1 text-xs text-subtle">Teaching model only — not a license.</p> : null}
            </div>
            <button type="button" className="btn-primary shrink-0" onClick={onClose}>
              Back
            </button>
          </div>
          {showLoop ? (
            <div className="mt-3">
              <LoopSchematic kind={site} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}


function MuteToggle() {
  const [mute, setMute] = useState(isMuted());
  const toggle = () => {
    unlockAudio();
    setMuted(!mute);
    setMute(!mute);
  };
  if (ART.hud) {
    return (
      <button type="button" data-testid="mute" className="cc-sound" onClick={toggle}>
        {mute ? "SOUND OFF" : "SOUND ON"}
      </button>
    );
  }
  return (
    <button type="button" data-testid="mute" className="btn-ghost" onClick={toggle}>
      {mute ? UI.soundOff : UI.soundOn}
    </button>
  );
}

function PauseStage({
  s,
  desk,
  stage,
  onResume,
  onSave,
  onAcademy,
  onArcade,
  onClose,
  onMenu,
  onNewWeek,
  onDesktop,
  onTravel,
}: {
  s: GameState;
  /** The computer is unlocked (deskLock.ts). */
  desk: boolean;
  stage: string;
  onResume: () => void;
  onSave: () => void;
  onAcademy: () => void;
  onArcade: () => void;
  onClose: () => void;
  onMenu: () => void;
  onNewWeek: () => void;
  onDesktop: () => void;
  onTravel: (id: RoomId) => void;
}) {
  const [focus, setFocus] = useState<RoomId>(s.room);
  const [help, setHelp] = useState(false);
  const [settings, setSettings] = useState(false);
  const [book, setBook] = useState(false);
  const [paintings, setPaintings] = useState(false);
  const album = useMemo(() => {
    backfillAlbum(s.flags);
    return readAlbum();
  }, [s.flags, book]);
  const pages = albumCount(album);
  const here = npcsHere(s);
  // The lines that name week 1's problems are only true in week 1.
  const quiet = s.residue.valve === "hid" || s.residue.tag === "hid" || s.residue.dose === "hid" || s.residue.log === "hid" ? "hid" : "open";
  const ties = floorTies(weekOf(s.flags) > 1 ? { valve: "open", tag: "open", dose: "open", log: quiet } : s.residue, s.flags);
  const pv = (t: string) => plantText(t, plantOf(s.flags));
  const k = s.plant ? coreRun(s.plant).k : null;
  const visited = !!s.flags[`seen:${focus}`];
  // On a shift the flow runs, the day has one thread: no arcade, no Academy, no closing early.
  const flow = flowOn(s);
  return (
    <>
    {settings ? <SettingsSheet onClose={() => setSettings(false)} /> : null}
    {/* Solid enough to read on: the room showed through behind the words. And the way back to the game is at the top. */}
    <div className="absolute inset-0 z-30 overflow-y-auto bg-bg/95 px-4 pb-28 pt-16 sm:px-8 sm:pt-6" data-testid="pause-stage">
      <div className="mx-auto mb-4 flex max-w-5xl items-center gap-3 pr-0 sm:pr-28">
        <button type="button" className="btn-primary" onClick={onResume}>
          Resume
        </button>
        <button type="button" className="btn-ghost" data-testid="pause-settings" onClick={() => setSettings(true)}>
          {UI.menuSettings}
        </button>
        <span className="hidden text-[11px] text-subtle sm:inline">Esc works too.</span>
      </div>
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <p className="instrument inline-block px-2 py-1 font-mono text-[11px] tracking-widest text-fg">
            {s.flags.endingWalk ? `DUSK · DAY ${s.day} · ${s.timeLabel}` : `SHIFT PAUSED · DAY ${s.day} · ${s.timeLabel}`} · {stage}
          </p>
          <h2 className="font-display mt-2 text-2xl">Plant map</h2>
          <MiniMap room={s.room} focus={focus} onFocus={setFocus} flags={s.flags} onTravel={onTravel} period={s.period} kind={siteKind(s.plant)} />
          <p className="mt-2 text-sm text-fg">{hallBlurb(siteKind(s.plant), focus, ROOM_BLURB[focus])}</p>
          <p className="font-mono text-[11px] text-subtle">{roomLinks(focus)}</p>
          {focus !== s.room && visited ? (
            <button type="button" className="btn-primary mt-2" onClick={() => onTravel(focus)}>
              Walk there
            </button>
          ) : focus !== s.room ? (
            <p className="mt-2 font-mono text-[11px] text-subtle">Walk there first. The map remembers rooms you have stood in.</p>
          ) : null}
          {flow ? <p className="mt-4 text-sm text-fg" data-testid="pause-line">{notebookLine(s)}</p> : null}
          <ul className="mt-4 space-y-1 text-sm text-subtle">
            {(flow ? [] : s.goals).map((g) => (
              <li key={g.id} className={g.done ? "text-good" : ""}>
                {g.done ? "Done · " : "Open · "}
                {g.label}
              </li>
            ))}
          </ul>
          {s.weekLog.length > 0 ? (
            <div className="mt-4" data-testid="week-log-pause">
              <p className="font-mono text-[10px] tracking-widest text-subtle">WEEK LOG</p>
              <ul className="mt-1 space-y-1 text-sm text-muted">
                {s.weekLog.slice(-6).map((e, i) => (
                  <li key={`${e.day}-${e.kind}-${i}`}>{e.text}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-3 text-sm text-muted">
            In {ROOMS[s.room].name} now:{" "}
            {here.length ? here.map((n) => callName(n.id, NPCS[n.id].name)).join(", ") : "just you"}
          </p>
          {k && s.plant ? (
            <p className="mt-2 font-mono text-xs text-good">
              {plantTitle(s.plant)} · core k {k.toFixed(3)}, from OpenMC
            </p>
          ) : null}
        </div>
        <div>
          <h2 className="font-display text-2xl">Relationships</h2>
          <p className="mt-1 text-xs text-subtle">Hearts are with you. The lines under the list are between them.</p>
          <button type="button" className="btn-primary mt-2" onClick={() => setBook(true)} data-testid="open-scrapbook">
            Scrapbook · {pages.got}/{pages.of} pages
          </button>
          <button type="button" className="btn-ghost mt-2" onClick={() => setPaintings(true)} data-testid="open-paintings">
            Paintings
          </button>
          {book ? <Scrapbook flags={s.flags} onClose={() => setBook(false)} /> : null}
          {paintings ? <Paintings onClose={() => setPaintings(false)} /> : null}
          <FloorCultureCard s={s} />
          <div className="mt-3 space-y-2">
            {(Object.keys(NPCS) as NpcId[]).map((id) => {
              const met = !!s.flags[`${id}Talked`];
              return (
                <div key={id} className="flex items-center justify-between gap-2 border border-border bg-surface px-2 py-1.5">
                  <div className="flex items-center gap-2">
                    <CastFace id={id} zoom={1} />
                    <div>
                    <div className="text-sm text-fg">{pv(NPCS[id].name)}</div>
                    <div className="text-[11px] text-subtle">
                      {NPCS[id].role} · {met ? trustState(s.trust[id]) : "Not introduced"}
                    </div>
                    {met ? <div className="text-[11px] text-muted">{pv(relationLine(id, s.flags, s.trust[id]))}</div> : null}
                    {met ? (
                      <div className="mt-0.5 text-[11px]" data-testid={`crew-${id}`}>
                        <span className="font-mono tracking-wide text-fg">{TIER_NAME[tierOf(s, id)]}</span>
                        <span className="text-subtle"> · {pv(coldWordsHint(s.flags, id) ?? nextHint(s, id))}</span>
                        <span className="text-subtle"> · pages {personCount(id, album).got}/{personCount(id, album).of}</span>
                        <ul className="mt-0.5 space-y-0.5 text-muted">
                          {knownAbout(s, id).slice(1).map((k) => (
                            <li key={k}>· {pv(k)}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    <div className="text-[11px] text-[#b5a48c]">{pv(met ? NPC_INTRO[id].who : NPC_INTRO[id].beat)}</div>
                    </div>
                  </div>
                  {met ? <HeartRow n={heartCount(s.trust[id])} /> : <span className="text-[11px] text-subtle">—</span>}
                </div>
              );
            })}
          </div>
          {ties.length === 0 ? (
            <p className="mt-3 text-[11px] text-subtle">Meet two of them. The floor between them shows up here.</p>
          ) : (
            <ul className="mt-3 space-y-1" data-testid="floor-ties">
              {ties.map((t) => (
                <li key={t.pair} className="border border-border bg-surface px-2 py-1.5 text-[11px]">
                  <div className="font-mono tracking-wide text-fg">{pv(t.pair)}</div>
                  <div className="text-muted">{pv(t.line)}</div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted">
            {DEPARTMENTS.map((d) => {
              const avg = d.members.reduce((n, id) => n + s.trust[id], 0) / d.members.length;
              return (
                <div key={d.id} className="border border-border px-2 py-1">
                  {d.label}
                  <div className="text-fg">{trustState(avg)}</div>
                </div>
              );
            })}
          </div>
          {s.plant ? <p className="mt-3 font-mono text-xs text-good">{plantTitle(s.plant)}</p> : null}
          <div className="mt-5 flex flex-col gap-2">
            {desk ? (
              <button type="button" className="btn-ghost" data-testid="pause-desktop" onClick={onDesktop}>
                {UI.deskOpen}
              </button>
            ) : null}
            <button type="button" className="btn-ghost" onClick={onSave}>
              Save shift
            </button>
            <MuteToggle />
            <button type="button" className="btn-ghost" data-testid="pause-controls" onClick={() => setHelp(true)}>
              {UI.controls}
            </button>
            {help ? <ControlsCard onClose={() => setHelp(false)} /> : null}
            {flow ? null : (
              <>
                <button type="button" className="btn-ghost" onClick={onAcademy}>
                  Academy
                </button>
                <button type="button" className="btn-ghost" onClick={onArcade}>
                  Mabel's arcade
                </button>
              </>
            )}
            {!flow && canSkipAhead(s) ? (
              <button
                type="button"
                className="btn-ghost"
                data-testid="pause-skip-ahead"
                onClick={() => {
                  addMinutes(s, 14 * 60 - s.minutes);
                  onResume();
                }}
              >
                {UI.skipAhead}
              </button>
            ) : null}
            {flow ? null : (
              <button type="button" className="btn-ghost" onClick={onClose}>
                Close shift
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={onMenu}>
              Main menu
            </button>
            <button type="button" className="btn-ghost" data-testid="pause-new-week" onClick={onNewWeek}>
              New week
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function MiniMap({
  room,
  focus,
  onFocus,
  flags,
  onTravel,
  period,
  kind = "pwr",
}: {
  kind?: string;
  room: string;
  focus?: RoomId;
  onFocus?: (id: RoomId) => void;
  flags?: Record<string, boolean>;
  onTravel?: (id: RoomId) => void;
  period?: string;
}) {
  const active = focus ?? (room as RoomId);
  const wash =
    period === "afternoon" ? "rgba(196,120,58,0.14)" : period === "morning" ? "rgba(120,130,190,0.14)" : "transparent";
  return (
    // The lot itself, painted (tools/roomkit/gate_candy.py), with the reactor building you have.
    <div className="relative mt-3 w-full overflow-hidden border-2 border-[#3b2318] bg-[#83b156]" role="group" aria-label="Plant map">
      <img src={`/art/ui/plant-map-${kind}.png?v=candy1`} alt="" width={768} height={320} className="block h-auto w-full" />
      <span className="pointer-events-none absolute inset-0" style={{ background: wash }} />
      {(Object.keys(MAP_HUD) as RoomId[]).map((id) => {
        const p = MAP_HUD[id];
        const on = id === room;
        const lit = id === active;
        const seen = !!flags?.[`seen:${id}`];
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? "location" : undefined}
            className={
              "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border px-1 py-0.5 text-[10px] leading-none sm:px-1.5 sm:py-1 sm:text-[12px] " +
              (on ? "z-10 border-[#3b2318] bg-[#f0c848] text-[#2a1a14]" : seen ? "border-[#f3e6d0]/50 bg-[#2a1a14] text-[#f3e6d0]" : "border-dashed border-[#f3e6d0]/50 bg-[#2a1a14]/70 text-[#f3e6d0]/80") +
              (lit ? " outline outline-2 outline-offset-1 outline-[#f0c848]" : "")
            }
            style={{ left: `${p.x}%`, top: `${p.y}%`, fontFamily: "var(--font-body)" }}
            onClick={() => {
              if (id === active && seen && id !== room) onTravel?.(id);
              else onFocus?.(id);
            }}
          >
            {on ? <span aria-hidden="true" className="absolute -top-3 left-1/2 -ml-[5px] h-0 w-0 animate-bounce border-x-[5px] border-t-[7px] border-x-transparent border-t-[#f0c848] motion-reduce:animate-none" /> : null}
            <span className="sm:hidden">{p.label}</span>
            <span className="hidden sm:inline">{MAP_NAME[id]}</span>
            {on ? <span className="sr-only"> (you're here)</span> : null}
          </button>
        );
      })}
    </div>
  );
}
/** What the signs say, where there's room for it. */
const MAP_NAME: Record<RoomId, string> = { cafe: "Café", parlor: "Arcade", gate: "Parking lot", corridor: "Main hall", control: "Control room", engineering: "Engineering", breakroom: "Break room", reactor: "Reactor hall", maintenance: "Maintenance" };

function MenuBackdrop({
  scene,
  focus = "50% 50%",
  zoom = 1,
  season = "fall",
  site = "pwr",
  power = 1,
}: {
  scene?: string;
  focus?: string;
  zoom?: number;
  season?: Season;
  site?: CutawayKind;
  power?: number;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-bg">
      {scene ? (
        <img
          key={scene}
          src={scene}
          alt=""
          className="intro-still absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: focus, transform: `scale(${zoom})`, transformOrigin: focus }}
        />
      ) : (
        <LakeScene season={season} testId="lake-backdrop" site={site} power={power} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-bg/80 via-bg/25 to-bg/30" />
    </div>
  );
}

function Panel({
  children,
  dim,
  onActivate,
  hint,
}: {
  children: ReactNode;
  dim?: boolean;
  onActivate?: () => void;
  hint?: string;
}) {
  return (
    <div
      className={
        "absolute inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto px-5 pb-28 pt-24 " +
        (dim ? "bg-bg/70 backdrop-blur-[2px]" : "bg-transparent")
      }
      onPointerDown={
        onActivate
          ? (e) => {
              if (e.button !== 0) return;
              onActivate();
            }
          : undefined
      }
      onClick={onActivate}
    >
      <div className="stage-copy flex w-full max-w-xl flex-col items-center text-center">
        {children}
        {hint ? <p className="stage-hint mt-4 text-sm">{hint}</p> : null}
      </div>
    </div>
  );
}

function PixelLine({ text, color = "#16110d", scale = 2 }: { text: string; color?: string; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const logicalW = Math.max(1, glyphWidth(text, scale));
  const logicalH = 5 * scale;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.ceil(logicalW * dpr));
    c.height = Math.max(1, Math.ceil(logicalH * dpr));
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);
    paintGlyphs(ctx, text, 0, 0, color, scale);
  }, [text, color, scale, logicalW, logicalH]);
  return (
    <canvas
      ref={ref}
      className="pixel-line"
      style={{ width: logicalW, height: logicalH }}
      aria-label={text}
    />
  );
}

/** A 9px pixel tick-box: ticked green when done, amber while it's the thing to do now, empty otherwise. */
function MissionBox({ state }: { state: Mission["state"] }) {
  const fill = state === "done" ? "#6b8f71" : state === "now" ? "#e0a850" : "#fff8e4";
  const edge = state === "optional" ? "#a89478" : "#3b2318";
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden className="mt-[2px] shrink-0">
      <rect x="0" y="0" width="11" height="11" fill={edge} />
      <rect x="1" y="1" width="9" height="9" fill={fill} />
      {state === "done" ? (
        <g fill="#fff8e4">
          <rect x="2" y="5" width="1" height="1" />
          <rect x="3" y="6" width="1" height="1" />
          <rect x="4" y="7" width="1" height="1" />
          <rect x="5" y="6" width="1" height="1" />
          <rect x="6" y="5" width="1" height="1" />
          <rect x="7" y="4" width="1" height="1" />
          <rect x="8" y="3" width="1" height="1" />
        </g>
      ) : state === "now" ? (
        <rect x="4" y="4" width="3" height="3" fill="#3b2318" />
      ) : null}
    </svg>
  );
}

/** What the day (or the night's walk) asks of you, in order, in place of the old corner site plan. */
function MissionBoard({ missions, title }: { missions: Mission[]; title: string }) {
  const required = missions.filter((m) => m.state !== "optional");
  const done = required.filter((m) => m.state === "done").length;
  return (
    <div className="mt-2 border border-[#3b2318]/60 bg-[#fff8e4]/55 px-2 pb-1.5 pt-1" data-testid="mission-board">
      <div className="flex items-center justify-between">
        <span className="cc-label-sm">{title}</span>
        <span className="cc-label-sm" style={{ color: "#8a5a38" }} data-testid="mission-count">
          {done}/{required.length}
        </span>
      </div>
      <ul className="mt-1 space-y-[3px]">
        {missions.map((m) => (
          <li key={m.id} className="flex items-start gap-1.5" data-testid={`mission-${m.id}`} data-state={m.state}>
            <MissionBox state={m.state} />
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "var(--text-small)",
                lineHeight: 1.3,
                color: m.state === "now" ? "#16110d" : m.state === "done" ? "#8a7864" : "#5a4430",
                fontWeight: m.state === "now" ? 600 : 400,
                textDecoration: m.state === "done" ? "line-through" : "none",
              }}
            >
              {m.label}
              {m.state === "optional" ? <span style={{ color: "#7a5a3e" }}> · if you like</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Hud({
  room,
  roomId,
  culture,
  stage,
  time,
  period,
  dusk = false,
  toast,
  objective,
  day,
  coach,
  nearLabel,
  missions,
  night = 0,
  canSkip = false,
  onSkip,
  notebook,
  closing = false,
  touch = false,
}: {
  /** The pad has the bottom corners, so the card goes to the top. */
  touch?: boolean;
  /** The button that closes the shift is up, so a note goes above it. */
  closing?: boolean;
  /** On a shift the flow runs (flow/model.ts), this replaces the task list. */
  notebook?: ReactNode;
  room: string;
  roomId: RoomId;
  culture: number;
  stage: string;
  time: string;
  period: Period;
  dusk?: boolean;
  toast: string;
  objective: string;
  day: number;
  coach: string | null;
  nearLabel: string;
  missions: Mission[];
  /** On the walk in to a night watch: which night. */
  night?: number;
  canSkip?: boolean;
  onSkip?: () => void;
}) {
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 720);
  const when = night ? `${time} NIGHT ${night}` : `${time} D${day} ${dusk ? "DUSK" : periodLabel(period)}`;
  const now = missions.find((m) => m.state === "now");
  const obj = objective;
  const label = (text: string, small = false) =>
    ART.hud ? (
      <span className={small ? "cc-label-sm" : "cc-label"}>{text}</span>
    ) : (
      <PixelLine text={text} color={small ? "#6a4a32" : "#16110d"} scale={small ? 1 : 2} />
    );
  return (
    <>
      <div className={"pixel-panel pointer-events-none absolute left-3 z-10 " + (notebook || touch ? "notebook-panel top-3" : "bottom-14")} data-testid="instrument">
        {notebook ?? (
        <>
        <div className="flex items-start justify-between gap-2">
          {label(when)}
          <button
            type="button"
            className="pixel-fold pointer-events-auto"
            data-testid="hud-fold"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {ART.hud ? (
              <span className="cc-label-sm">{open ? "LESS" : "MORE"}</span>
            ) : (
              <PixelLine text={open ? "LESS" : "MORE"} color="#3b2318" scale={1} />
            )}
          </button>
        </div>
        <div className="mt-1">{label(room)}</div>
        {open ? (
          <>
            <MissionBoard missions={missions} title={night ? "TONIGHT" : "TODAY"} />
            <div className="mt-2 flex items-center gap-2">
              {ART.hud ? <span className="cc-label-sm">{stage}</span> : <PixelLine text={stage} color="#16110d" scale={1} />}
              <div className="pixel-meter" aria-hidden>
                <span style={{ width: `${Math.max(4, Math.min(100, culture))}%` }} />
              </div>
            </div>
            <div className="mt-2 border-t border-[#3b2318]/30 pt-1" data-testid="next-step">
              <span className="cc-label-sm" style={{ color: "#8a5a38" }}>NEXT STEP</span>
              <span style={{ display: "block", marginTop: 2, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: 1.4, color: "#3a2818" }}>{obj}</span>
              {canSkip && onSkip ? (
                <button
                  type="button"
                  className="pointer-events-auto mt-1 border border-[#3b2318] bg-[#f3e6d0] px-2 py-0.5 font-mono text-[10px] text-[#16110d]"
                  data-testid="skip-ahead"
                  onClick={(e) => { onSkip(); (e.target as HTMLButtonElement).blur(); }}
                >
                  {UI.skipAhead}
                </button>
              ) : null}
            </div>
          </>
        ) : now ? (
          <div className="mt-1 flex items-start gap-1.5" data-testid="mission-now-folded">
            <MissionBox state="now" />
            <span style={{ fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: 1.3, color: "#16110d" }}>{now.label}</span>
          </div>
        ) : null}
        {coach ? (
          <span data-testid="day-coach" style={{ display: "block", marginTop: 4, fontFamily: "var(--font-mono, monospace)", fontSize: "var(--text-small)", lineHeight: 1.4, color: "#6a4a32" }}>
            {coach}
          </span>
        ) : null}
        </>
        )}
      </div>
      {nearLabel ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4">
          <div className="pixel-chip">
            {ART.hud ? (
              <span className="cc-label">{`E - ${nearLabel}`}</span>
            ) : (
              <PixelLine text={`E · ${nearLabel}`} color="#3b2318" scale={2} />
            )}
          </div>
        </div>
      ) : null}
      {toast && (
        <div className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4 ${closing ? "bottom-32 sm:bottom-24" : nearLabel ? "bottom-16" : "bottom-4"}`}>
          <div className="pixel-chip">
            {ART.hud ? (
              <span style={{ fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: 1.4, color: "#3b2318" }}>{toast}</span>
            ) : (
              <PixelLine text={toast} color="#3b2318" scale={1} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Choice({ k, label, onClick }: { k: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onPointerDown={onClick}
      className="flex items-center gap-3 rounded-md border border-border bg-surface px-3 py-2.5 text-left hover:border-border-strong hover:bg-surface-hot"
    >
      <span className="grid h-8 w-8 place-items-center rounded-sm border border-border-strong text-xs font-medium text-fg">
        {k}
      </span>
      <span className="text-sm text-fg">{label}</span>
    </button>
  );
}

function TouchPad({
  stickRef,
  edges,
  talkOnly = false,
}: {
  /** Only E does anything here, so only E shows. */
  talkOnly?: boolean;
  stickRef: MutableRefObject<{ x: number; y: number; active: boolean }>;
  edges: MutableRefObject<Set<string>>;
}) {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between p-3 pb-20 sm:pb-3">
      <div
        className="pointer-events-auto h-32 w-32 rounded-full border border-border bg-bg-elevated/50"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          stickRef.current.active = true;
        }}
        onPointerMove={(e) => {
          if (!origin.current || origin.current.id !== e.pointerId) return;
          const dx = e.clientX - origin.current.x;
          const dy = e.clientY - origin.current.y;
          const m = Math.hypot(dx, dy);
          const dz = 12;
          if (m < dz) {
            stickRef.current.x = 0;
            stickRef.current.y = 0;
            return;
          }
          const scale = Math.min(1, (m - dz) / 48);
          stickRef.current.x = (dx / m) * scale;
          stickRef.current.y = (dy / m) * scale;
        }}
        onPointerUp={() => {
          origin.current = null;
          stickRef.current = { x: 0, y: 0, active: false };
        }}
        onPointerCancel={() => {
          origin.current = null;
          stickRef.current = { x: 0, y: 0, active: false };
        }}
      />
      <div className="pointer-events-auto grid grid-cols-2 gap-2">
        {(
          [
            ["E", "KeyE"],
            ["P", "KeyP"],
            ["R", "KeyR"],
            ["H", "KeyH"],
          ] as const
        ).filter(([label]) => !talkOnly || label === "E").map(([label, code]) => (
          <button
            key={code}
            type="button"
            className={(talkOnly ? "col-span-2 h-20 w-20 text-lg" : "h-12 w-12 text-sm") + " rounded-full border border-border bg-bg-elevated/85 font-medium text-fg"}
            onPointerDown={(e) => {
              e.preventDefault();
              edges.current.add(code);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function collectActions(
  keys: Set<string>,
  edges: Set<string>,
  stick: { x: number; y: number; active: boolean },
): Actions {
  const a = emptyActions();
  const b = binds();
  const down = (code: string) => !!code && keys.has(code);
  const hit = (code: string) => !!code && edges.has(code);
  if (down(b.left) || keys.has("ArrowLeft")) a.moveX -= 1;
  if (down(b.right) || keys.has("ArrowRight")) a.moveX += 1;
  if (down(b.up) || keys.has("ArrowUp")) a.moveY -= 1;
  if (down(b.down) || keys.has("ArrowDown")) a.moveY += 1;
  if (typeof navigator !== "undefined") {
    const pads = navigator.getGamepads?.() ?? [];
    for (const pad of pads) {
      if (!pad) continue;
      const lx = pad.axes[0] ?? 0;
      const ly = pad.axes[1] ?? 0;
      const m = Math.hypot(lx, ly);
      if (m >= 0.18) {
        const scale = (m - 0.18) / (1 - 0.18);
        a.moveX += (lx / m) * scale;
        a.moveY += (ly / m) * scale;
      }
      if (pad.buttons[12]?.pressed) a.moveY -= 1;
      if (pad.buttons[13]?.pressed) a.moveY += 1;
      if (pad.buttons[14]?.pressed) a.moveX -= 1;
      if (pad.buttons[15]?.pressed) a.moveX += 1;
    }
  }
  if (stick.active) {
    a.moveX += stick.x;
    a.moveY += stick.y;
  }
  a.moveX = Math.max(-1, Math.min(1, a.moveX));
  a.moveY = Math.max(-1, Math.min(1, a.moveY));
  a.interact = hit(b.interact);
  a.peer = hit(b.peer);
  a.report = hit(b.report);
  a.hide = hit(b.hide);
  a.confirm = hit(b.confirm) || edges.has("Enter");
  a.heldConfirm = down(b.confirm) || keys.has("Enter");
  a.back = edges.has("Escape");
  a.pause = edges.has("Escape");
  return a;
}

/** The person to talk to instead of the object sim.ts picked for E, or null. */
function personFacing(s: GameState): NpcId | null {
  if (s.sitting || s.nearNpc || s.nearId === "stand") return null;
  if (!s.nearId) return inFront(s, npcsHere(s))?.id ?? null;
  const it = ROOMS[s.room].interacts.find((r) => r.id === s.nearId && overlap(s.x, s.y, 14, r.rect));
  if (!it || it.npc) return null;
  const id = npcOverObject({ x: s.x, y: s.y, facing: s.facing }, it.rect, npcsHere(s));
  return (id as NpcId | null) ?? null;
}

/**
 * The task card sits over the left of the room. When the player walks under it (coming in through a west door,
 * say), it fades so the player stays in view, and comes back when they walk out. Style only; no re-render.
 */
function fadeHudOverPlayer(wrap: HTMLDivElement, wrapRect: DOMRect) {
  const card = wrap.parentElement?.querySelector<HTMLElement>("[data-testid=instrument]");
  if (!card) return;
  const r = card.getBoundingClientRect();
  const p = playerOnScreen();
  const px = wrapRect.left + p.x;
  const py = wrapRect.top + p.y;
  const under = p.w > 0 && px < r.right && px + p.w > r.left && py < r.bottom && py + p.h > r.top;
  // On a phone the opened card covers most of the room, and it was opened to be read: leave it solid.
  const reading = window.innerWidth < 720 && card.querySelector("[data-testid=hud-fold]")?.getAttribute("aria-expanded") === "true";
  const want = under && !reading ? "0.28" : "";
  if (card.style.opacity !== want) {
    card.style.transition = "opacity 180ms ease";
    card.style.opacity = want;
  }
}

function paint(
  canvas: HTMLCanvasElement | null,
  wrap: HTMLDivElement | null,
  s: GameState,
  now: number,
  dt: number,
) {
  if (!canvas || !wrap) return;
  const rect = wrap.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawWorld(ctx, s, w, h, now, dt);
  fadeHudOverPlayer(wrap, rect);
}

declare global {
  interface Window {
    __framePace?: {
      rate: () => string;
      work: () => number;
      hold: () => number;
      choice: () => string;
      start: () => void;
      stop: () => number[];
    };
    __controlsTest?: {
      getX: () => number;
      getY: () => number;
      getFacing: () => string;
      getRoom: () => string;
      getMode: () => string;
      getMinutes: () => number;
      getPeriod: () => string;
      getMural: () => number;
      getDay: () => number;
      setKeys: (codes: string[]) => void;
      begin: () => void;
      bootPlay: () => void;
      warp: (room: string, x: number, y: number) => void;
      setMinutes: (n: number) => void;
      setLook: (hoodie: string, hair: string, glasses: boolean) => void;
      finishBuild: () => void;
      setDay: (n: number) => void;
      getPlant: () => unknown;
      openDesk: () => void;
      deskLaunch: (mode: string) => void;
      getDesk: () => object;
      getSetup: () => object;
      getDeskHost: () => boolean;
      getRole: () => string | null;
      save: () => boolean;
      load: () => boolean;
      hasSave: () => boolean;
      wipe: () => boolean;
      getObjective: () => string;
      getCatch: () => number;
      setFlag: (k: string, v: boolean) => void;
      getRoomIntro: () => { id: string; j: number } | null;
      setRoomIntro: (id: string, j?: number) => boolean;
      setTrust: (npc: string, n: number) => void;
      setNightSeed?: (n: number) => void;
      setNightSpeed?: (n: number) => void;
      setResidue?: (key: string, how: string) => void;
      setMaintDone?: (v: boolean) => void;
      canClose: () => boolean;
      reportHere: () => void;
      travel: (room: string) => void;
      startTalk: (npc: string) => void;
      openIncident: () => void;
      setIntro: (i: number, j?: number) => void;
      setRole: () => void;
      setBrief: () => void;
      setHold: (n: number | null) => void;
      setOy: (n: number | null) => void;
      setBuild: () => void;
      setAcademy: (i: number) => void;
      openStillId: (id: string) => void;
      getAcademyTitle: () => string;
      forceEod: () => void;
      beginEnding: () => void;
      resolve: (how: string) => void;
      getLines: () => string[];
      getTrust: (id: string) => number;
      getResidue: () => { valve: string; tag: string; dose: string; log: string };
      setShuffle: (v: boolean) => void;
      getLive: () => Array<{ id: string; room: string; x: number; y: number; face: string; emote: string | null } | null>;
      choose: (id: string) => void;
      getFlags: () => Record<string, boolean>;
      getWeekLog: () => { day: number; kind: string; text: string }[];
      getNpcs: () => string[];
      openCab: (id: string) => void;
      openBench: () => void;
      getRun: () => { powerPct: number; flowPct: number; rodsWithdrawnPct: number; scram: boolean; history: number };
      getEnded: () => "a" | "c" | null;
      getTimeLabel: () => string;
      getClosePrompt: () => boolean;
      setSky: (m: number | null) => void;
      getSitting: () => boolean;
      getMoving: () => boolean;
      getPhase: () => number;
      getAudio: () => ReturnType<typeof getAudioProbe>;
      pose: (opts: {
        x?: number;
        y?: number;
        facing?: string;
        phase?: number;
        moving?: boolean;
        sitting?: boolean;
        hold?: number;
      }) => void;
    };
  }
}

/** Plant-specific pieces the Academy borrows: your site's loop lines, the four types, and Priya's design desk. */
/** The four cores on one page. It loads when it is opened. */
function AcademyLab({ start }: { start: PlantDesign["type"] }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-3 border border-border p-2" data-testid="academy-lab" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm text-fg">All four cores, from the finished runs</summary>
      {open ? <NeutronLife start={start} /> : null}
    </details>
  );
}

function academyExtra(id: TopicId, plant: PlantDesign | null): { left?: ReactNode; right?: ReactNode } {
  const kind = siteKind(plant);
  if (id === "heat") {
    return {
      left: (
        <div className="mt-3 space-y-1 border border-border p-3" data-testid="academy-site">
          <p className="font-mono text-[11px] tracking-widest text-subtle">YOUR PLANT</p>
          <p className="text-[13px] text-fg">{siteLine(kind, "heatLeaves")}</p>
          <p className="text-[13px] text-fg">{siteLine(kind, "vesselNames")}</p>
          <p className="font-mono text-xs text-good">{siteLine(kind, "fluids")}</p>
          <ul className="mt-1 space-y-1 text-sm text-muted">
            {anatomyLines(kind).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ),
    };
  }
  if (id === "types") {
    return {
      right: (
        <div className="grid gap-2" data-testid="academy-types">
          <div className="grid grid-cols-2 gap-2">
            {(["pwr", "bwr", "pebble", "msr"] as const).map((t) => (
              <div key={t} className={"overflow-hidden border " + (plant?.type === t ? "border-accent bg-surface-hot" : "border-border bg-surface")}>
                <img src={TYPE_PICTURE[t] ?? STILLS[t].src} alt="" className="teach-pixel block aspect-video w-full" />
                <p className="px-2 pt-2 text-xs font-medium text-fg">{STILLS[t].title}</p>
                <p className="px-2 pb-2 text-[11px] leading-snug text-muted">{STILLS[t].body}</p>
              </div>
            ))}
          </div>
          {(["msr_fhr", "msr_fast"] as const).map((t) => (
            <div key={t} className="overflow-hidden border border-border bg-surface">
              {STILL_CUTAWAY[t] ? (
                <PlantCutaway kind={STILL_CUTAWAY[t]} className="w-full bg-[#100c14]" />
              ) : (
                <img src={STILLS[t].src} alt="" className="aspect-video w-full object-contain teach-pixel" style={{ imageRendering: "pixelated" }} />
              )}
              <p className="px-2 pt-2 text-xs font-medium text-fg">{STILLS[t].title}</p>
              <p className="px-2 pb-2 text-[11px] leading-snug text-muted">{STILLS[t].body}</p>
            </div>
          ))}
        </div>
      ),
    };
  }
  if (id === "methods") {
    return {
      left: <AcademyLab start={plant?.type ?? "pwr"} />,
    };
  }
  return {};
}
