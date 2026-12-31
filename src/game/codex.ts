import { NO_PAGES, type Cite } from "./academy/refs";

/**
 * "How real is this?" Draft notes for the owner. Not regulations, and not a procedure.
 */
export interface CodexEntry {
  id: string;
  title: string;
  /** One short note. Draft. */
  body: string;
  /** What opens it, in plain words, for the owner. */
  opens: string;
  /** Where its facts are printed, when it states one. */
  cites?: Cite[];
}

export const CODEX: CodexEntry[] = [
  { id: "teaching-model", title: "Teaching model", opens: "Open from the start.", body: "The plant is a classroom. Numbers are rounded so a shift can be played. Nothing here is a license, a procedure, or a setpoint to take to work." },
  { id: "cherenkov", title: "Cherenkov light", opens: "Look at the fuel pool camera.", body: "The blue in a pool is light from charged particles moving faster than light does in water. DOE describes it that way. The picture in the game is a drawing.", cites: [{ ref: "CHERENKOV", page: NO_PAGES }] },
  { id: "freeze-valve", title: "Freeze valves", opens: "Look at the freeze-valve camera, or catch that event.", body: "MSRE held a plug of salt frozen with cooling air. Stop the air and add heat, and the plug thaws. The fan, the timer, and the trip in the game are not that plant." },
  { id: "beavrs", title: "BEAVRS", opens: "Open the refueling outage.", body: "BEAVRS is a public benchmark of a 4-loop Westinghouse core, with two cycles of measured data from MIT. The outage uses that map. The cycle runner is this game's own model.", cites: [{ ref: "BEAVRS", page: "Table 25, p. 73" }] },
  { id: "rounds", title: "Rounds", opens: "Take a night watch.", body: "Real plants are walked. People look, and they write down what they saw. The cameras, the tablet, and the timer are the game's way of playing that idea." },
  { id: "turnover", title: "Turnover", opens: "Finish a night and read the sheet.", body: "A real watch ends with a turnover: what happened, what is still open, what the next person needs. Elena's sheet is a story version of that, not a form from a plant." },
  { id: "relief-valve", title: "Relief valve", opens: "Catch the steam leak, on the day or on the night board.", body: "A relief valve that weeps can drop pressure. The day hiss and the night pressurizer event are that kind of story. The words to say, and the valve to touch, are not in this game." },
  { id: "primary-pressure", title: "Primary pressure", opens: "Design a plant.", body: "The PWR board sits near 15.5 MPa, about 2250 psia, so the water stays liquid. That matches the public band. It is not one unit's setpoint.", cites: [{ ref: "USEPR", page: "PDF p. 8", pdf: 8 }, { ref: "INL", page: "p. 27", pdf: 39 }] },
  { id: "steam-pressure", title: "Steam pressure", opens: "Design a plant.", body: "The steam-generator gauge sits near 6.9 MPa, about 1,000 psi. A public 4-loop example uses that steam pressure. The alarm band around it is the game's." },
  { id: "bwr-pressure", title: "A boiling core", opens: "Design a BWR, or stand that night.", body: "A BWR boils in the vessel near 7 MPa, about 1,000 psi, on this board and in the builder alike. It is a classroom rounding, not a dome pressure to use.", cites: [{ ref: "INL", page: "p. 34", pdf: 46 }] },
  { id: "pebble-helium", title: "Helium and pebbles", opens: "Design a pebble plant, or stand that night.", body: "Published HTR-PM tables use about 7 MPa helium and an outlet near 750 °C. The night board and the builder both follow that. It is not an NRC plant." },
  { id: "cover-gas", title: "Cover gas", opens: "Design a salt plant, or stand that night.", body: "An ORNL drain note uses 5 psig of helium to move salt. The night gauge says 5 psig. The freeze-plug temperature on that board was not found in the notes that were opened." },
  { id: "pool-depth", title: "Pool depth", opens: "Look at the fuel pool camera.", body: "DOE describes a typical spent-fuel pool as at least 40 feet deep. The night gauge reads about 7.6 meters because it only counts the water above the fuel. Standard specifications ask for at least 23 feet of that, about 7 meters." },
  { id: "pressurizer", title: "Pressurizer", opens: "Catch the day leak, or look at the pressurizer camera.", body: "A PWR pressurizer is the surge tank that keeps primary pressure. The level on the board starts at 55 percent because the game needed a middle. That is not a program band." },
  { id: "sump", title: "Sump", opens: "Call a radiation barrier problem on a night.", body: "Water that does not belong on a floor shows up in a sump. The centimeters on the board are a teaching scale, not an instrument reading." },
  { id: "false-report", title: "A wrong report", opens: "Take a night watch.", body: "Calling in a camera with nothing at risk on it is a false report. Three and Elena takes the chair. That count is a rule of the game." },
  { id: "coffee", title: "Coffee", opens: "Take a night watch.", body: "The pot is the game's stand-in for attention. A real watch does not run on six cups and a tablet. A fresh pot here takes over an hour, and it only keeps the cameras up." },
  { id: "peaking", title: "The peak", opens: "Finish a fuel shuffle.", body: "The shuffle scores assembly peaking: the hottest assembly divided by the average. Plants limit finer things: F_Q(Z), the hottest local spot (tech spec 3.2.1, about 2.3–2.5), and F_ΔH, the hottest whole rod (3.2.2, about 1.5–1.65). The puzzle's line is chosen so the search has a shape; it is not a tech spec limit.", cites: [{ ref: "WTSM22", page: "p. 2.2-11" }, { ref: "WTSM22", page: "p. 2.2-15" }, { ref: "SALEM", page: "Table 4.3-2, page 1 of 2" }, { ref: "TS_FQ", page: "pp. 3/4 2-3 and 3/4 2-9" }] },
  { id: "rim", title: "Rim share", opens: "Finish a fuel shuffle.", body: "On the small 36-cell practice map, the rim share is how much of the power sits on the outside. Holding it under a half is a rule of the puzzle, not of a core." },
  { id: "boron", title: "Boron letdown", opens: "Run a cycle in the outage.", body: "A real PWR lets boron fall as the fuel burns, so the core stays critical. The curve in the outage is this simulator beside the plant's measured points. It is not a prediction to operate on.", cites: [{ ref: "BEAVRS", page: "Table 25, p. 73" }] },
  { id: "discharge", title: "What leaves the core", opens: "Choose a discharge in the outage.", body: "BEAVRS cycle 1 loaded 1.6 percent fuel with no absorbers in a known pattern. The game asks you to pick the once-burned assemblies of that batch. The score is overlap with that pattern." },
  { id: "rods", title: "Control rods", opens: "Play a rod cabinet.", body: "A rod is absorber you can move. In goes down, out goes up, for a thermal water core. Banks, steps, and cooldowns in the cabinet are a toy of that idea." },
  { id: "delayed", title: "Delayed neutrons", opens: "Play the delay cabinet.", body: "A few neutrons arrive late, from fission products. That delay is why a core has a slope instead of a step. The cabinet speeds the groups so you can feel them.", cites: [{ ref: "DOE2", page: "NP-04 p. 12", pdf: 104 }] },
  { id: "xenon", title: "Xenon", opens: "Play the load cabinet.", body: "Xenon-135 eats neutrons and follows power with a lag. The load cabinet's pulses are a sketch of that lag. They are not a xenon-worth calculation.", cites: [{ ref: "DOE2", page: "NP-03 p. 35", pdf: 59 }] },
  { id: "alara", title: "Time, distance, shielding", opens: "Catch the dose story, or open Radiation.", body: "Those three words are the public idea of keeping dose low. The Radiation app has the numbers, with where each one is printed. Standing closer is not a method." },
  { id: "lockout", title: "A tag on a pump", opens: "Catch the tag on day 2.", body: "A tag that says a machine is in service, hung on a machine that is not, is a story about reading the field. The cabinet is a hunt, not a lockout course." },
  { id: "culture", title: "Catch it cheap", opens: "Report something, or hide something.", body: "The week cares whether you say what you saw. That is the game's culture meter. It is not a plant program and it does not score a real crew." },
  { id: "hours", title: "Days off", opens: "Reach the night rotation.", body: "The three days off are a beat in the story. They are not a work-hour limit, and the game does not tell you how long a real watch may be." },
  { id: "grades", title: "The letter", opens: "Finish a night.", body: "A, B, C, D, and F are how this game talks about a watch. A plant does not grade a night that way. A trip or a relief is an F here because the story ends." },
  { id: "four-plants", title: "Four plants", opens: "Design a plant.", body: "PWR, BWR, pebble, and salt are four pictures of heat leaving. The same desk and the same night fit all four, which a real site would not. Comparison only." },
];

export interface CodexPlay {
  flags: Record<string, boolean>;
  valve: string;
  tag: string;
  dose: string;
  plant: string;
  shuffleDone: boolean;
}

function nightGrade(flags: Record<string, boolean>): boolean {
  for (let n = 1; n <= 4; n++) for (const letter of ["A", "B", "C", "D", "F"]) if (flags[`night:${n}:grade:${letter}`]) return true;
  return false;
}

function played(flags: Record<string, boolean>, id: string): boolean {
  const prefix = `cab:${id}:`;
  return Object.keys(flags).some((k) => k.startsWith(prefix));
}

/** True once play has earned this note. A fresh week opens only the teaching-model line. */
export function codexUnlocked(id: string, p: CodexPlay): boolean {
  const f = p.flags;
  switch (id) {
    case "teaching-model":
      return true;
    case "cherenkov":
    case "pool-depth":
      return !!f["codex:pool"];
    case "freeze-valve":
      return !!f["codex:freeze"];
    case "beavrs":
      return !!f.outageOpen || !!f["outage:discharged"];
    case "rounds":
    case "coffee":
    case "false-report":
      return !!f["rot:nights"] || nightGrade(f);
    case "turnover":
    case "grades":
      return nightGrade(f);
    case "relief-valve":
      return p.valve === "caught" || !!f["codex:porv"];
    case "primary-pressure":
    case "steam-pressure":
    case "four-plants":
      return !!f.built;
    case "bwr-pressure":
      return p.plant === "bwr" || !!f["codex:bwr"];
    case "pebble-helium":
      return p.plant === "pebble" || !!f["codex:pebble"];
    case "cover-gas":
      return p.plant === "msr" || !!f["codex:msr"];
    case "pressurizer":
      return p.valve === "caught" || !!f["codex:pzr"] || !!f["codex:porv"];
    case "sump":
      return !!f["codex:leak"];
    case "peaking":
    case "rim":
      return p.shuffleDone;
    case "boron":
      return !!f["outage:c2:done"];
    case "discharge":
      return !!f["outage:discharged"];
    case "rods":
      return played(f, "rods");
    case "delayed":
      return played(f, "delay") || !!f.delayBuried || !!f.delayPrompt;
    case "xenon":
      return played(f, "load");
    case "alara":
      return p.dose === "caught" || !!f["codex:rad"];
    case "lockout":
      return p.tag === "caught";
    case "culture":
      return !!f.reported || !!f.hid;
    case "hours":
      return !!f["rot:nights"];
    default:
      return false;
  }
}

/** A camera look. The flag stays on the save the night already writes. */
export function noteCodexCamera(flags: Record<string, boolean>, scene: string, site: string) {
  if (scene === "pool") flags["codex:pool"] = true;
  if (scene === "freeze") flags["codex:freeze"] = true;
  if (scene === "pressurizer") flags["codex:pzr"] = true;
  if (site === "bwr") flags["codex:bwr"] = true;
  if (site === "pebble") flags["codex:pebble"] = true;
  if (site === "msr") flags["codex:msr"] = true;
}

/** A logged night report. A pressurizer relief opens the same note as the day steam leak. */
export function noteCodexCatch(flags: Record<string, boolean>, eventId: string, accept: readonly string[]) {
  if (eventId === "porv") flags["codex:porv"] = true;
  if (eventId === "freeze-air") flags["codex:freeze"] = true;
  if (accept.includes("barrier")) flags["codex:leak"] = true;
}
/** Optional commentary. Off unless the player turns it on. Draft for the owner. */
export const WATCHSTANDER: Record<string, string> = {
  "teaching-model": "A real board has procedures behind it. This one has a story and a model, and the story says so.",
  cherenkov: "People use that blue as a sign the fuel is in the pool and still active. The glow is not a dose reading.",
  "freeze-valve": "The air on an MSRE plug was a real machine, checked and logged. The night's fan trip is a sketch of losing that air.",
  beavrs: "The benchmark is public so a student can load the same map the papers use. The game's cycle runner is not those papers.",
  rounds: "A round is someone walking a route and writing what the field showed. The cameras are a stand-in for the walk.",
  turnover: "Turnover is the outgoing watch telling the incoming one what is still open. Elena's lines are a character, not that conversation.",
  "relief-valve": "A weeping relief is a known kind of leak. What a crew does next lives in their procedures, which this game does not teach.",
  "primary-pressure": "2250 psia is a public example, not the number on every plant. The board uses one classroom value for every PWR.",
  "steam-pressure": "Secondary pressure is the steam side. The game's band around 6.9 MPa is wide on purpose.",
  "bwr-pressure": "Boiling in the vessel is the difference. The builder and the night board both use 7 MPa.",
  "pebble-helium": "Helium does not boil, so the pictures have no pressurizer. The builder and the night board both use 7 MPa.",
  "cover-gas": "Cover gas keeps air off the salt. Five psig is from a drain note, not a claim about every salt reactor.",
  "pool-depth": "The water above the fuel is the shield. That is why the gauge counts it, and not the depth of the pool.",
  pressurizer: "Level moves when temperature moves, because water grows. The 55 percent is a middle of the picture.",
  sump: "An unexpected sump rise is a reason to go look. The centimeters are not an instrument.",
  "false-report": "Saying what you did not see costs the watch in this game. The limit of three is not a plant rule.",
  coffee: "Attention is the scarce thing. Coffee is how the game makes it scarce.",
  peaking: "A flat core is a real design aim. The puzzle's line was picked so three swaps is the short answer.",
  rim: "Power on the rim is a loading choice. Half is the puzzle, not a limit from a core.",
  boron: "Letdown is measured on real cycles, including BEAVRS. The curve here is the game's fit beside those points.",
  discharge: "Cycle 1's once-burned batch is in the public pattern. Picking it is a reading exercise.",
  rods: "Rods are one of the absorbers a water core can move. The cabinet's steps are a toy.",
  delayed: "Without delayed neutrons a power change would not have a slope you can watch. The cabinet speeds that up.",
  xenon: "Xenon lags power, so a core can swing after a change. The pulses are the shape of the lag, not a worth.",
  alara: "Time, distance, and shielding are the public three. The readings in the story are the game's own.",
  lockout: "A tag is a claim about a machine. The hunt is about reading a claim that does not match the field.",
  culture: "Saying it early is the week's theme. The meter is not a score a real crew would carry.",
  hours: "Work hours are a real subject, with real rules. This card is not those rules.",
  grades: "Letters make a game readable. They are not how a watch is written up.",
  "four-plants": "One desk for four kinds of plant is the comparison. A site is only one of them.",
};
