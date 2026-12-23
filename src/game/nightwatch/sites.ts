/**
 * What can go wrong on a night, plant by plant.
 *
 * The five calls name what is at risk, not what broke. They follow the safety functions in the NRC's event reporting
 * rules (10 CFR 50.72 and 50.73), simplified for play: control reactivity, remove heat, keep the barriers to
 * radiation, keep electrical power, keep foreign material out. One simplification to know about: the NRC treats an
 * unsecured high radiation door as worker radiation safety, apart from the fuel, coolant and containment barriers.
 *
 * Every problem is a real kind of plant problem and has its own camera picture. `look` is what the picture shows,
 * finishing "I see ...". `why` is what it puts at risk. Problems with no `effect` never reach the board.
 *
 * Numbers: temperatures come from the game's thermal model (plant.ts) for the site. Pressures are the published
 * nominal values for each type (PWR 15.5 MPa primary and 6.9 MPa steam; BWR 7.0 MPa; HTR-PM helium 7 MPa; MSRE cover
 * gas 5 psig). Radiation is shown against its own normal level (×N), not in dose units, under the project's rule
 * that player-visible dose values need an approved source.
 */
import { thermalState } from "../plant";
import type { SiteKind } from "../plantLoops";

export type Category = "reactivity" | "heat" | "barrier" | "power" | "foreign";

export const CATEGORIES: Category[] = ["reactivity", "heat", "barrier", "power", "foreign"];

export const CATEGORY_LABEL: Record<Category, string> = {
  reactivity: "Reactivity control",
  heat: "Heat removal",
  barrier: "Radiation barrier",
  power: "Electrical power",
  foreign: "Foreign material",
};

/** One line under each call, so nobody has to know the words before the first night. */
export const CATEGORY_HINT: Record<Category, string> = {
  reactivity: "Reactor power climbing on its own",
  heat: "Getting heat out of the core or the fuel pool",
  barrier: "Anything between people and radiation",
  power: "Switchyard, transformer, emergency power",
  foreign: "Loose items near fuel, pumps or drains",
};

export type BoardGroup = Exclude<Category, "foreign">;

export interface Metric {
  id: string;
  label: string;
  unit: string;
  base: number;
  /** Alarm when the reading leaves [lo, hi]. */
  lo: number;
  hi: number;
  digits: number;
  /** Shown as a level against normal (radiation) rather than a number. */
  ratio?: boolean;
  /** Which call this window belongs to. The board is laid out by these. */
  group: BoardGroup;
}

export interface Camera {
  id: string;
  name: string;
  /** The name on a phone's camera button. */
  short: string;
  /** The normal picture: a file in public/nightwatch/plates. */
  scene: string;
  /** Nobody walks in there with the plant running. Jordan checks it from the panel outside. */
  sealed?: boolean;
}

export interface EventDef {
  id: string;
  title: string;
  camera: string;
  /** Calls that are right. The first is the one the turnover names. */
  accept: Category[];
  /** Change in each reading when fully developed (added to its base). Empty: only a camera shows it. */
  effect: Record<string, number>;
  /** Game minutes from start until the picture and the readings are fully developed. */
  develop: number;
  /** Game minutes until it runs its course if nobody calls it. The night sets this when it deals. */
  escalate: number;
  consequence: "trip" | "finding";
  /** 1 plain, 2 takes a look, 3 faint. Early nights only deal the plain ones. */
  level: 1 | 2 | 3;
  /** The picture with the problem in it. */
  visual: string;
  look: string;
  why: string;
  /** One line for the shift log afterwards. */
  log: string;
}

/** Strange and harmless. Calling one is a false report. */
export interface Oddity {
  id: string;
  camera: string;
  visual: string;
  /** "You left ___." */
  name: string;
  /** Jordan, if he is sent to look. */
  say: string;
}

export interface SiteWatch {
  metrics: Metric[];
  cameras: Camera[];
  events: EventDef[];
  oddities: Oddity[];
}

const ev = (
  id: string,
  title: string,
  camera: string,
  accept: Category[],
  effect: Record<string, number>,
  develop: number,
  consequence: EventDef["consequence"],
  level: EventDef["level"],
  visual: string,
  look: string,
  why: string,
  log: string,
): EventDef => ({ id, title, camera, accept, effect, develop, escalate: 60, consequence, level, visual, look, why, log });

const SHARED_CAMERAS: Camera[] = [
  { id: "turbine", name: "Turbine deck", short: "Turbine", scene: "pwr-4-turbine" },
  { id: "aux", name: "Aux corridor", short: "Corridor", scene: "pwr-5-corridor" },
  { id: "pool", name: "Fuel pool", short: "Pool", scene: "pwr-6-pool" },
  { id: "yard", name: "Switchyard", short: "Yard", scene: "pwr-7-yard" },
  { id: "intake", name: "Water intake", short: "Intake", scene: "pwr-8-intake" },
];

const SHARED_EVENTS: EventDef[] = [
  ev("feed-pump", "Feed pump B tripped", "turbine", ["heat"], { feed: -45, steam: -38, power: -38 }, 12, "trip", 1, "f-pump",
    "the red trip lamp on the right-hand pump",
    "Feedwater carries heat out of the plant. Half of it just stopped, so the plant ran itself back to match one pump.",
    "Feed pump B tripped. Runback to one pump held."),
  ev("intake-debris", "Intake screens blocked by leaves", "intake", ["heat"], { vacuum: -9 }, 20, "trip", 1, "f-leaves",
    "leaves packed across the screens",
    "Blocked screens starve the condenser of cooling water. The plant is losing the place it sends its heat.",
    "Leaves on the traveling screens. Fast wash started, condenser vacuum recovered."),
  ev("jellyfish", "Jellyfish at the intake", "intake", ["heat"], { vacuum: -10 }, 16, "trip", 1, "f-jelly",
    "pale round shapes crowding the water",
    "They clog the screens faster than the screens can be washed. The plant is losing the place it sends its heat.",
    "Jellyfish on the intake screens. Screens on continuous wash, power eased down."),
  ev("pool-cooling", "Fuel pool cooling lost", "pool", ["heat"], {}, 20, "finding", 1, "f-poolhaze",
    "vapor hanging over the water",
    "Stored fuel still makes heat. With no cooling, the pool warms up and starts to boil away.",
    "Fuel pool cooling pump found off. Second pump started."),
  ev("pool-level", "Fuel pool level falling", "pool", ["barrier", "heat"], { pool: -0.85 }, 34, "finding", 2, "f-level",
    "bare wall above the water",
    "The water shields people from the stored fuel, and it keeps the fuel cool.",
    "Fuel pool gate seal leaking by. Makeup started, seal reinflated."),
  ev("pool-fme", "Tool bag at the fuel pool", "pool", ["foreign"], {}, 2, "finding", 1, "f-bag",
    "an orange tool bag on the edge of the pool",
    "If it goes in, it can damage stored fuel or block the water that cools it.",
    "Unattended tool bag inside the pool's foreign material line. Removed and logged."),
  ev("pool-sheet", "Plastic sheet in the fuel pool", "pool", ["foreign"], {}, 2, "finding", 1, "f-sheet",
    "a clear sheet floating on the water",
    "Pulled into the suction line, it can stop pool cooling.",
    "Plastic sheet lifted out of the fuel pool. The job it came from was stopped."),
  ev("radwaste-leak", "Radioactive water on the floor", "aux", ["barrier"], { gAux: 6 }, 14, "finding", 2, "f-radwaste",
    "a drip from the ceiling and a pool on the floor",
    "Radioactive water is outside its piping, where people walk.",
    "Radwaste line weeping into the corridor. Area roped off, flange retorqued."),
  ev("lhra-door", "Locked high radiation door open", "aux", ["barrier"], {}, 2, "finding", 1, "f-door",
    "the big red door standing open",
    "That locked door is what stands between people and a high radiation field.",
    "Locked high radiation door found open. Area surveyed, latch repaired, door locked."),
  ev("boots", "Contamination tracked out", "aux", ["barrier"], {}, 2, "finding", 1, "f-boots",
    "a line of boot prints down the hall",
    "Somebody walked contamination out past the control point, and it is spreading with every step.",
    "Contaminated boot prints in the corridor. Hall closed, surveyed and cleaned."),
  ev("bus-lost", "Emergency bus lost", "aux", ["power"], { bus: -12 }, 3, "finding", 1, "f-bus",
    "the corridor dark, with only the red emergency lamp",
    "That bus feeds safety equipment. One of the two sets has no power.",
    "Emergency bus lost on a relay fault. Diesel picked it up, relay replaced."),
  ev("yard-arc", "Switchyard flashover", "yard", ["power"], { grid: -6 }, 6, "trip", 1, "f-arc",
    "an arc jumping along the line",
    "The plant leans on the grid to run its pumps. That line is about to fault.",
    "Arcing on a switchyard insulator. Line taken out before it faulted."),
  ev("line-down", "Power line down", "yard", ["power"], { grid: -5 }, 4, "trip", 1, "f-linedown",
    "a line hanging down to the ground",
    "One of the plant's outside sources of power is gone.",
    "Offsite line down. Breaker open, load moved to the second line."),
  ev("xfmr-fire", "Main transformer fire", "yard", ["power"], { oil: 32, grid: -4 }, 14, "trip", 1, "f-xfmr",
    "flames and black smoke on the transformer",
    "Lose the main transformer and the plant loses its path to the grid.",
    "Main transformer fire. Deluge on, fire brigade called, transformer isolated."),
];

const HEATING_LOST = (effect: Record<string, number>) =>
  ev("feed-heating", "Feedwater heating lost", "turbine", ["reactivity", "heat"], effect, 18, "trip", 2, "f-heaterlost",
    "steam blowing by the left wall",
    "Colder feedwater cools the reactor's own water. Colder water slows more neutrons, so power climbs.",
    "Feedwater heater drain line failed. Heater isolated, power held.");

const SHARED_ODDITIES: Oddity[] = [
  { id: "chair", camera: "aux", visual: "o-chair", name: "the chair", say: "Just a chair. Somebody rests their knees here." },
  { id: "hat", camera: "aux", visual: "o-hat", name: "the hard hat", say: "It's my spare hat. Sorry." },
  { id: "cat", camera: "aux", visual: "o-cat", name: "the cat", say: "It's Mabel's cat. She waited for me to say hello first." },
  { id: "coat", camera: "aux", visual: "o-figure", name: "the coat", say: "It's a coat on a hook. I said good evening to it." },
  { id: "flicker", camera: "aux", visual: "o-flicker", name: "the flicker", say: "One tired light. I'll write it up for days." },
  { id: "cup", camera: "turbine", visual: "o-cup", name: "the cup", say: "Somebody's cup, on the walkway. Cold. I've got it." },
  { id: "glove", camera: "pool", visual: "o-glove", name: "the glove", say: "My glove, outside the rail and well clear of the water. I'll grab it." },
  { id: "fog", camera: "yard", visual: "o-fog", name: "the fog", say: "Only fog. Kind of pretty, actually." },
  { id: "deer", camera: "yard", visual: "o-deer", name: "the deer", say: "A deer, outside the fence. We looked at each other for a while." },
  { id: "gull", camera: "intake", visual: "o-gull", name: "the gull", say: "A gull, asleep. I'm not waking it." },
];

/** Friday's catch, still where you hung it. Only dealt by carryover. */
export const YOUR_TAG: Oddity = {
  id: "tag",
  camera: "turbine",
  visual: "f-tag",
  name: "your own tag",
  say: "Your tag, right where you hung it. Pump's still out. All good.",
};

function shared(prefix: Metric[], cams: Camera[], events: EventDef[], oddities: Oddity[] = []): SiteWatch {
  const common: Metric[] = [
    { id: "feed", label: "Feedwater flow", unit: "%", base: 100, lo: 85, hi: 110, digits: 0, group: "heat" },
    { id: "steam", label: "Steam flow", unit: "%", base: 100, lo: 92, hi: 108, digits: 0, group: "heat" },
    { id: "vacuum", label: "Condenser vacuum", unit: "%", base: 100, lo: 95, hi: 101, digits: 0, group: "heat" },
    // Water over the top of the stored fuel. Standard Tech Specs: at least 23 ft (7.0 m), for shielding, cooling inventory and iodine scrubbing.
    { id: "pool", label: "Pool water over fuel", unit: "m", base: 7.6, lo: 7.0, hi: 7.9, digits: 2, group: "barrier" },
    { id: "gAux", label: "Gamma, aux corridor", unit: "", base: 1, lo: 0, hi: 3, digits: 1, ratio: true, group: "barrier" },
    { id: "grid", label: "Grid voltage", unit: "%", base: 100, lo: 97, hi: 103, digits: 1, group: "power" },
    { id: "oil", label: "Transformer oil", unit: "°C", base: 62, lo: 40, hi: 80, digits: 0, group: "power" },
    { id: "bus", label: "Emergency bus", unit: "%", base: 100, lo: 95, hi: 105, digits: 0, group: "power" },
  ];
  return { metrics: [...prefix, ...common], cameras: [...cams, ...SHARED_CAMERAS], events: [...events, ...SHARED_EVENTS], oddities: [...SHARED_ODDITIES, ...oddities] };
}

/** Low power on its own is a plant that ran back to protect itself, so only high power alarms. */
const POWER: Metric = { id: "power", label: "Reactor power", unit: "%", base: 100, lo: -1, hi: 104, digits: 0, group: "reactivity" };

function pwr(hot: number, cold: number): SiteWatch {
  return shared(
    [
      POWER,
      { id: "cold", label: "Cold leg temperature", unit: "°C", base: cold, lo: cold - 5, hi: cold + 4, digits: 0, group: "reactivity" },
      { id: "boron", label: "Boron in the coolant", unit: "ppm", base: 900, lo: 880, hi: 920, digits: 0, group: "reactivity" },
      { id: "hot", label: "Hot leg temperature", unit: "°C", base: hot, lo: hot - 5, hi: hot + 4, digits: 0, group: "heat" },
      { id: "pflow", label: "Primary coolant flow", unit: "%", base: 100, lo: 92, hi: 105, digits: 0, group: "heat" },
      { id: "press", label: "Primary pressure", unit: "MPa", base: 15.5, lo: 15.2, hi: 15.9, digits: 2, group: "barrier" },
      { id: "sump", label: "Containment sump", unit: "cm", base: 10, lo: 0, hi: 25, digits: 0, group: "barrier" },
      { id: "gMsl", label: "Gamma, steam line", unit: "", base: 1, lo: 0.3, hi: 1.5, digits: 1, ratio: true, group: "barrier" },
    ],
    [
      { id: "core", name: "Containment, pump 1A", short: "Pump 1A", scene: "pwr-1-containment", sealed: true },
      { id: "pzr", name: "Pressurizer", short: "Pressur.", scene: "pwr-2-pressurizer", sealed: true },
      { id: "steamline", name: "Steam valve room", short: "Valves", scene: "pwr-3-msiv" },
    ],
    [
      ev("steam-dump", "Steam dump valve stuck open", "steamline", ["reactivity", "heat"], { steam: 11, cold: -7, power: 6 }, 14, "trip", 1, "f-dump",
        "the big vent pipe shaking hard",
        "Too much steam leaving overcools the reactor. Colder water slows more neutrons, so power climbs.",
        "Steam dump valve stuck open. Isolated by hand, temperature recovered."),
      HEATING_LOST({ power: 5.5, cold: -6.5 }),
      ev("boron-dilution", "Boron dilution", "aux", ["reactivity"], { boron: -40, cold: 5.5 }, 26, "trip", 1, "f-dilution",
        "a blue water hose run across the hall",
        "Plain water is thinning the boron. Less boron means fewer neutrons absorbed, so the reactor heats up.",
        "Unborated water hose found connected to makeup. Disconnected, boron restored."),
      ev("rcp-hot", "Reactor coolant pump overheating", "core", ["heat"], { pflow: -11 }, 20, "trip", 1, "f-rcphot",
        "smoke off the pump motor and an amber lamp",
        "If this pump trips, less water moves heat out of the core.",
        "Reactor coolant pump 1A motor hot. Cooling water restored to the motor."),
      ev("msiv-drift", "Main steam valve drifting shut", "steamline", ["heat"], { steam: -14 }, 18, "trip", 2, "f-valveshut",
        "an amber lamp lit beside the valve",
        "A closing steam valve traps heat in the reactor's water.",
        "Main steam valve drifting shut on low air. Air restored, valve full open."),
      ev("sg-packing", "Steam leak at the main valve", "steamline", ["heat"], { steam: -10 }, 22, "finding", 3, "f-packing",
        "a small wisp of steam at the valve",
        "Steam lost here is heat leaving by a road you don't control.",
        "Main steam valve packing leaking. Gland tightened."),
      ev("rcp-seal", "Reactor coolant pump seal leak", "core", ["barrier"], { sump: 28, press: -0.12 }, 26, "trip", 2, "f-seal",
        "water pouring from under the pump",
        "Reactor coolant is getting out through the seal. The coolant piping is the second barrier, and it's leaking.",
        "RCP 1A seal leaking. Pump stopped, power reduced to three loops."),
      ev("porv", "Relief valve weeping", "pzr", ["barrier"], { press: -0.5 }, 22, "trip", 3, "f-porv",
        "steam at the red relief valve, up high",
        "The coolant barrier isn't holding pressure.",
        "Pressurizer relief valve weeping by its seat. Block valve shut, pressure recovered."),
      ev("heater-stuck", "Pressurizer heaters stuck on", "pzr", ["barrier"], { press: 0.55 }, 16, "trip", 1, "f-heaters",
        "a row of red lamps on the heater panel",
        "Pressure is climbing toward the limit of the coolant barrier.",
        "Backup heaters stuck on. Breaker opened before the high-pressure trip."),
      ev("sg-tube", "Steam generator tube leak", "steamline", ["barrier"], { gMsl: 2.6 }, 16, "trip", 2, "f-tube",
        "a red lamp on the radiation monitor",
        "Reactor coolant is crossing into clean steam. That goes past the coolant barrier and around containment.",
        "Steam generator tube leaking primary to secondary. Generator isolated."),
      ev("rad-monitor", "Radiation monitor dead", "steamline", ["barrier"], { gMsl: -1 }, 4, "finding", 1, "f-deadmon",
        "the monitor's box hanging open, wires out",
        "Nobody would see a tube leak now. A barrier you can't watch isn't one you can trust.",
        "Steam line radiation monitor failed. Spare fitted and checked with a source."),
      ev("insulation", "Loose insulation in containment", "core", ["foreign"], {}, 2, "finding", 1, "f-insul",
        "a heap of silver insulation by the pump",
        "In an accident it washes to the sump and can clog the pumps that cool the core.",
        "Loose insulation bagged and removed from containment."),
      ev("ladder", "Ladder left at the pressurizer", "pzr", ["foreign"], {}, 2, "finding", 1, "f-ladder",
        "a yellow ladder standing at the vessel",
        "In an earthquake it's a loose object right beside safety equipment.",
        "Unsecured ladder removed from the pressurizer cubicle."),
    ],
  );
}

function bwr(hot: number): SiteWatch {
  return shared(
    [
      POWER,
      { id: "feedT", label: "Feedwater temperature", unit: "°C", base: 216, lo: 205, hi: 225, digits: 0, group: "reactivity" },
      { id: "cflow", label: "Core flow", unit: "%", base: 100, lo: 90, hi: 108, digits: 0, group: "heat" },
      { id: "level", label: "Vessel water level", unit: "cm", base: 0, lo: -30, hi: 30, digits: 0, group: "heat" },
      { id: "steamT", label: "Steam dome", unit: "°C", base: hot, lo: hot - 6, hi: hot + 4, digits: 0, group: "heat" },
      { id: "pool2", label: "Suppression pool", unit: "°C", base: 30, lo: 15, hi: 35, digits: 1, group: "heat" },
      { id: "press", label: "Reactor pressure", unit: "MPa", base: 7.0, lo: 6.8, hi: 7.25, digits: 2, group: "barrier" },
      { id: "dwp", label: "Drywell pressure", unit: "kPa(g)", base: 3, lo: -2, hi: 9, digits: 1, group: "barrier" },
      { id: "gMsl", label: "Gamma, steam lines", unit: "", base: 1, lo: 0.3, hi: 1.5, digits: 1, ratio: true, group: "barrier" },
    ],
    [
      { id: "core", name: "Drywell, pump A", short: "Drywell", scene: "bwr-1-drywell", sealed: true },
      { id: "pzr", name: "Suppression pool", short: "Torus", scene: "bwr-2-torus" },
      { id: "steamline", name: "Steam tunnel", short: "Tunnel", scene: "bwr-3-tunnel", sealed: true },
    ],
    [
      HEATING_LOST({ power: 6, feedT: -18 }),
      ev("recirc-seal", "Recirculation pump seal leak", "core", ["barrier"], { dwp: 8, cflow: -3 }, 24, "trip", 1, "f-recirc-seal",
        "water pouring from under the pump",
        "Reactor water is getting out through the seal. The piping that holds it is a barrier, and it's leaking.",
        "Recirc pump A seal leaking into the drywell. Pump taken off line."),
      ev("dw-floor", "Water on the drywell floor", "core", ["barrier"], { dwp: 8 }, 22, "trip", 2, "f-dw-floor",
        "the floor shining under standing water",
        "Water on this floor came out of the reactor's piping. Something in here is leaking.",
        "Drywell floor drain rate up. Leak found at a valve and isolated."),
      ev("recirc-oil", "Recirculation pump losing oil", "core", ["heat"], { cflow: -14 }, 20, "finding", 2, "f-recirc-oil",
        "a dark puddle under the sight glass",
        "Without oil this pump stops, and less water moves heat out of the core.",
        "Recirc pump A oil level low. Pump taken off before the bearing failed."),
      ev("srv-weep", "Relief valve weeping to the pool", "pzr", ["barrier", "heat"], { pool2: 6, press: -0.08 }, 26, "finding", 3, "f-srv-weep",
        "bubbles and a wisp of steam in the water",
        "Steam is slipping past a valve that is supposed to hold reactor pressure in.",
        "A relief valve weeping to the suppression pool. Pool cooling started."),
      ev("srv-seat", "Relief valve stuck open", "pzr", ["barrier", "heat"], { press: -0.28 }, 16, "trip", 1, "f-srv-seat",
        "water boiling up hard around the pipe",
        "The reactor is blowing down through a valve that should be shut. Pressure isn't being held in.",
        "A relief valve off its seat. Fuses pulled, valve reseated."),
      ev("torus-warm", "Suppression pool warming", "pzr", ["heat"], { pool2: 8 }, 24, "finding", 2, "f-torus-warm",
        "mist rolling over the water",
        "This pool is where the reactor dumps heat in an emergency. A warm pool can't take as much.",
        "Suppression pool warm. Pool cooling started."),
      ev("msl-rad", "Radiation in the steam lines", "steamline", ["barrier"], { gMsl: 2.5 }, 16, "trip", 1, "f-msl-rad",
        "a red light at the end of the tunnel",
        "Fission products are in the steam, so a fuel rod is leaking. Fuel cladding is the first barrier.",
        "Main steam line radiation up. Power reduced to find the leaking fuel."),
      ev("tunnel-rad", "Steam tunnel monitor stepped up", "steamline", ["barrier"], { gMsl: 1.1 }, 14, "trip", 2, "f-tunnel-rad",
        "a red lamp on the right, above the pipe",
        "Steam in this pipe came straight from the core. Rising radiation means a barrier upstream is failing.",
        "Steam tunnel monitor stepped up. Fuel leak check started."),
      ev("tunnel-flow", "Steam flow falling in the tunnel", "steamline", ["heat"], { steam: -12 }, 18, "finding", 3, "f-tunnel-flow",
        "a red lamp on the flow gauge, on the right",
        "Less steam leaving means less heat leaving the reactor.",
        "One steam line flow low. Valve stroked and the flow came back."),
    ],
    [{ id: "moth", camera: "steamline", visual: "o-moth", name: "the moth", say: "There's a moth on the lens. Very large, very close, very calm." }],
  );
}

function pebble(hot: number, cold: number): SiteWatch {
  return shared(
    [
      POWER,
      { id: "hot", label: "Helium outlet", unit: "°C", base: hot, lo: hot - 30, hi: hot + 15, digits: 0, group: "heat" },
      { id: "cold", label: "Helium inlet", unit: "°C", base: cold, lo: cold - 15, hi: cold + 15, digits: 0, group: "heat" },
      { id: "blower", label: "Helium blower", unit: "%", base: 100, lo: 92, hi: 106, digits: 0, group: "heat" },
      { id: "press", label: "Helium pressure", unit: "MPa", base: 7.0, lo: 6.85, hi: 7.15, digits: 2, group: "barrier" },
      { id: "moist", label: "Moisture in helium", unit: "", base: 1, lo: 0, hi: 3, digits: 1, ratio: true, group: "barrier" },
      { id: "gCav", label: "Gamma, fuel handling", unit: "", base: 1, lo: 0, hi: 3, digits: 1, ratio: true, group: "barrier" },
    ],
    [
      { id: "core", name: "Reactor cavity", short: "Cavity", scene: "pebble-1-cavity", sealed: true },
      { id: "pzr", name: "Blower and generator", short: "Blower", scene: "pebble-2-blower" },
      { id: "steamline", name: "Pebble discharge", short: "Pebbles", scene: "pebble-3-discharge" },
    ],
    [
      ev("blower-vib", "Blower shaking", "pzr", ["heat"], { blower: -9, hot: 18 }, 22, "trip", 3, "f-blower-vib",
        "the green motor blurred from shaking",
        "The blower pushes helium through the core. If it trips, heat stops moving.",
        "Helium blower bearing vibrating. Slowed and swapped before it tripped."),
      ev("blower-hot", "Blower motor running hot", "pzr", ["heat"], { blower: -12 }, 18, "trip", 1, "f-blower-hot",
        "an amber lamp and smoke on top of the motor",
        "The blower pushes helium through the core. If it trips, heat stops moving.",
        "Blower motor hot. Speed cut and the spare blower started."),
      ev("cavity-hot", "Cavity outlet running hot", "core", ["heat"], { hot: 22 }, 20, "trip", 3, "f-cavity-hot",
        "the outlet duct shining where it meets the wall",
        "The core is getting hotter than the helium can carry away.",
        "Helium outlet climbing. Blower speed raised before the high-temperature trip."),
      ev("moisture", "Water getting into the helium", "pzr", ["barrier", "reactivity"], { moist: 4, press: 0.18 }, 24, "trip", 2, "f-moisture",
        "water dripping off the lower pipe",
        "Steam is crossing into the helium. It attacks the graphite, and water slows neutrons, so it adds reactivity too.",
        "Steam generator tube weeping into the helium. Generator isolated."),
      ev("tube-weep", "Steam escaping at the generator", "pzr", ["barrier"], { moist: 3.2 }, 22, "trip", 3, "f-tube-weep",
        "a wisp of steam on the right-hand pipe",
        "The steam side and the helium side are supposed to stay apart. That wall is leaking.",
        "Moisture in the helium. Generator isolated."),
      ev("cavity-rad", "Radiation up in the cavity", "core", ["barrier"], { gCav: 2.6 }, 16, "finding", 1, "f-cavity-rad",
        "a bright alarm lamp on the wall",
        "Radiation is getting past where the pebbles and the vessel should hold it.",
        "Cavity monitor up. Fuel handling held and surveyed."),
      ev("pebble-jam", "Pebble jammed in the discharge", "steamline", ["barrier", "foreign"], { gCav: 2.2 }, 18, "finding", 1, "f-pebble-jam",
        "the whole room gone red and an alarm lamp lit",
        "A spent pebble is stuck where it isn't shielded. The pipe and the cask are the barrier for that fuel.",
        "A pebble wedged in the discharge line. Cleared remotely."),
      ev("discharge-bridge", "Pebbles bridged in the hopper", "steamline", ["reactivity", "barrier"], { gCav: 2.4 }, 18, "finding", 2, "f-discharge-bridge",
        "the hopper glowing orange",
        "Fuel has stopped moving through the core, so nobody is choosing which pebbles are in it.",
        "Pebbles bridged above the discharge. Cleared from the panel."),
      ev("pebble-dust", "Graphite dust on the floor", "steamline", ["barrier", "foreign"], { gCav: 2.8 }, 16, "finding", 3, "f-pebble-dust",
        "dark dust under the discharge line",
        "Graphite dust carries fission products. It belongs inside the pipe.",
        "Graphite dust under the discharge. Line sealed, floor vacuumed."),
    ],
  );
}

function msr(hot: number, cold: number): SiteWatch {
  return shared(
    [
      POWER,
      { id: "cold", label: "Fuel salt in", unit: "°C", base: cold, lo: cold - 12, hi: cold + 10, digits: 0, group: "heat" },
      { id: "hot", label: "Fuel salt out", unit: "°C", base: hot, lo: hot - 15, hi: hot + 10, digits: 0, group: "heat" },
      { id: "pump", label: "Fuel pump speed", unit: "%", base: 100, lo: 95, hi: 104, digits: 0, group: "heat" },
      { id: "plug", label: "Freeze plug", unit: "°C", base: 380, lo: 300, hi: 420, digits: 0, group: "barrier" },
      { id: "cover", label: "Cover gas", unit: "psig", base: 5, lo: 3, hi: 7, digits: 1, group: "barrier" },
      { id: "gOff", label: "Gamma, off-gas", unit: "", base: 1, lo: 0, hi: 3, digits: 1, ratio: true, group: "barrier" },
    ],
    [
      { id: "core", name: "Reactor cell window", short: "Cell", scene: "salt-1-cell", sealed: true },
      { id: "pzr", name: "Freeze valve", short: "Freeze", scene: "salt-2-freeze" },
      { id: "steamline", name: "Off-gas beds", short: "Off-gas", scene: "salt-3-offgas" },
    ],
    [
      ev("cell-heater", "Pipe heater out on the return line", "core", ["heat", "power"], { cold: -16 }, 24, "trip", 2, "f-cell-heater",
        "the lower pipe gone dark",
        "Salt freezes solid if the pipe cools. A frozen pipe can't carry heat.",
        "A heater zone failed on the return line. Spare zone energized before the salt froze."),
      ev("trace-out", "Pipe heater out on the hot line", "core", ["heat", "power"], { cold: -18 }, 22, "trip", 3, "f-trace-out",
        "the upper right pipe gone dark",
        "Salt freezes solid if the pipe cools. A frozen pipe can't carry heat.",
        "A second heater zone out. The spare bus was closed."),
      ev("cell-band", "Cold band on the heat exchanger", "core", ["heat", "power"], { cold: -16 }, 20, "finding", 1, "f-cell-band",
        "a blue band around the heat exchanger",
        "That's where the heat leaves the salt. A cold spot there can freeze and shut it off.",
        "Cold band on the heat exchanger. Heater behind it replaced."),
      ev("freeze-air", "Freeze valve losing its cooling air", "pzr", ["barrier"], { plug: 55 }, 22, "trip", 1, "f-freeze-air",
        "the plug glowing red between its flanges",
        "Only that frozen plug holds the fuel salt in the loop. It's thawing.",
        "Freeze valve cooling air low. Second fan started before the plug thawed."),
      ev("fan-down", "Freeze valve fan stopped", "pzr", ["barrier"], { plug: 55 }, 20, "trip", 1, "f-fan-down",
        "a red lamp on the stopped fan, lower left",
        "Cold air keeps the plug frozen, and only the plug holds the fuel salt in the loop.",
        "Freeze valve fan stopped. The second fan was started."),
      ev("plug-warm", "Freeze plug running warm", "pzr", ["barrier"], { plug: 48 }, 24, "finding", 2, "f-plug-warm",
        "a dull red plug between its flanges",
        "Only that frozen plug holds the fuel salt in the loop, and it's softening.",
        "Freeze plug warm, still frozen. Cooling air raised."),
      ev("offgas-press", "Off-gas pressure rising", "steamline", ["barrier"], { cover: 2.4, gOff: 2.5 }, 22, "finding", 2, "f-offgas-press",
        "a lit lamp on the left-hand tank",
        "These beds hold radioactive gas until it decays. Pressure is pushing it toward the way out.",
        "Off-gas line partly plugged with salt mist. Line heated and cleared."),
      ev("bed-rad", "Charcoal bed monitor up", "steamline", ["barrier"], { gOff: 2.6 }, 16, "trip", 1, "f-bed-rad",
        "a red beacon by the right-hand tank",
        "Radioactive gas is getting through the beds that are meant to hold it.",
        "Off-gas charcoal bed monitor up. Flow shifted to the spare bed."),
      ev("bed-plug", "Off-gas line plugging", "steamline", ["barrier"], { cover: 2.6 }, 20, "finding", 1, "f-bed-plug",
        "white crust on the valves between the tanks",
        "The gas has nowhere to go but back, and those pipes are its barrier.",
        "Off-gas line plugging with salt. Heat put on and the pressure came down."),
    ],
  );
}

/** Nominal readings and the site's own cameras and events. */
export function siteWatch(site: SiteKind): SiteWatch {
  const t = thermalState(site, { powerPct: 100, flowPct: 100 });
  const hot = Math.round(t.tHot);
  const cold = Math.round(t.tCold);
  if (site === "bwr") return bwr(hot);
  if (site === "pebble") return pebble(hot, cold);
  if (site === "msr") return msr(hot, cold);
  return pwr(hot, cold);
}
