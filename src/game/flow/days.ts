/**
 * Tuesday to Friday's words (docs/GAME-FLOW.md). Lines marked OWNER are the owner's or were approved before 23 December
 * 2026; the rest are AI-drafted by Claude on that day, waiting to be read (docs/decisions-pending.md), and count toward
 * the Steam AI disclosure (docs/ai-content.md). Voices: docs/characters.md. Rule 1: nobody names the problem before you
 * have looked. Rule 6: never more than four taps of talk in a row.
 */
import type { IntroBeat, Line, NpcId } from "../content";
import type { Call, Evening, Repair } from "./model";
import type { EveLine } from "./monday";
import { two } from "./two";

/** Week 1 has three calls. "Give them an hour" comes after it (plan.ts). */
type FirstCall = Exclude<Call, "hour">;

const shot = (focus: string, zoom: number, lean = 0) => ({ focus, zoom, lean });
const face = (id: string) => `/art/ui/portraits/portrait-${id}-talk.png`;
const say = (who: NpcId, name: string, text: string, mood: Line["mood"] = "even"): Line => ({ speaker: name, text, mood });
const told = (text: string): Line => ({ speaker: "", text, mood: "even" });

const CAFE = "/art/intro/scene-cafe.png?v=rooms";
const HALL = "/art/intro/scene-threshold.png?v=rooms";
/** Thursday: Holt is in the chair (tools/artkit/scene_holt_sits.py). */
const CONTROL = "/art/intro/scene-control-sat.png?v=1";

type Beat3 = { mabel: IntroBeat; holt: IntroBeat; who: IntroBeat };

const mabel = (title: string, ...lines: string[]): IntroBeat => ({
  scene: CAFE, portrait: face("mabel"), kicker: "The cafe  ·  Mabel", title, body: "",
  exchanges: lines.map((line, i) => ({ line, ...shot(i ? "48% 40%" : "50% 78%", i ? 1.18 : 1.06, i ? 2 : 0) })),
});
const holt = (scene: string, title: string, ...lines: string[]): IntroBeat => ({
  scene, portrait: face("holt"), kicker: scene === HALL ? "The hall  ·  Holt" : "The board  ·  Holt", title, body: "",
  exchanges: lines.map((line, i) => ({ line, ...shot(["48% 20%", "40% 60%", "56% 40%"][i % 3], [1.08, 1.14, 1.18][i % 3], i % 2 ? 1 : -1) })),
});

export const BEAT: Record<2 | 3 | 4 | 5, Beat3> = {
  2: {
    mabel: mabel(
      "One cup has gone cold.",
      "“Morning, love. I like to see who comes back.”", // OWNER, shortened
      "“That cold one's Tommy's. He poured it at six. He always tells me how his pumps slept, and today, not a word.”",
    ),
    holt: holt(
      HALL,
      "Your badge opens Maintenance.",
      "“Good morning. Go through Engineering. Nobody is in yet, so you won't be in anyone's way.”",
      "“Tommy's crew has work at one o'clock, with their hands inside something. Look around the shop before they start.”",
      "“I won't say what I think. A time, a place, and what you saw.”",
    ),
    who: {
      scene: "/art/intro/scene-wing.png?v=w2", portrait: face("tommy"), kicker: "The wing  ·  Tommy", title: "The four words.", body: "", // OWNER title
      exchanges: [
        { line: "“Hold up, that's pump two. Before you touch anything in my shop, say the four words out loud.”", ...shot("72% 42%", 1.16, 1) }, // OWNER
        { you: true, line: "Isolate. Lock. Tag. Try.", ...shot("28% 50%", 1.08, -1) }, // OWNER
        { line: "“Thank you. Boring is how I've kept all ten fingers. People hate boring until the day it saves them.”", ...shot("80% 36%", 1.1, 2) }, // OWNER
        { line: "“We start at one. Have a look around. I'm just going to stand here a minute.”", ...shot("64% 58%", 1.2, -1) },
      ],
    },
  },
  3: {
    mabel: mabel(
      "Something is tapping.",
      "“Hear that? Two walls away. That's Marcus and his pencil, and he's been at it since five-thirty.”",
      "“He does that when a number is bothering him. Drink up, then go and stand near him. He won't ask.”",
    ),
    holt: holt(
      HALL,
      "Your badge opens Engineering.",
      "“Good morning. Engineering is yours to walk now. Marcus has the bench.”",
      "“Since yesterday, people take the long way around in Maintenance. Nobody has told me why. They only told me it's fine.”",
      "“Start with what's on paper, then go and see. Bring me the number, and where it came from.”",
    ),
    who: {
      scene: "/art/intro/scene-bench.png?v=lot", portrait: face("marcus"), kicker: "The bench  ·  Marcus", title: "Two instruments.", body: "", // OWNER title
      exchanges: [
        { line: "“Two gauges, and they disagree. I trust the one under my hand more than the one on the wall.”", ...shot("40% 16%", 1.14, 0) }, // OWNER
        { you: true, line: "So say the number first, then defend it.", ...shot("40% 30%", 1.08, -2) }, // OWNER
        { line: "“Exactly that. Sorry, I'm lecturing. When two gauges argue, don't pick the polite one.”", ...shot("28% 14%", 1.12, 1) }, // OWNER
        { line: "“My survey sheet's on the other desk. Read it if you want. I've read it eleven times this morning.”", ...shot("72% 68%", 1.18, 2) },
      ],
    },
  },
  4: {
    mabel: mabel(
      "Holt sat down.",
      "“Reggie came in at six and sat down. Thirty years, and I've never seen that man sit before nine.”",
      "“And Jordan said please, and thank you, and no, he's fine. That boy is never fine politely.”",
    ),
    holt: holt(
      CONTROL,
      "He stays in his chair.",
      "“Come in. Forgive me for not getting up.”",
      "“Something about last night doesn't add up. I have read the log three times, and I would like to be wrong.”",
      "“Your badge opens the break room now. Jordan is in there. Be kind first, then be exact.”",
    ),
    who: {
      scene: "/art/intro/scene-break.png?v=rooms", portrait: face("jordan"), kicker: "The break  ·  Jordan", title: "Very good manners.", body: "",
      exchanges: [
        { line: "“Good morning. You must be the new engineer. Please, help yourself to coffee.”", ...shot("58% 42%", 1.1, 3) },
        { you: true, line: "Mabel said you'd talk my ear off.", ...shot("16% 40%", 1.12, -2) },
        { line: "“Not today. I had the desk last night. I'm fine, thank you for asking.”", ...shot("40% 62%", 1.14, 1) },
      ],
    },
  },
  5: {
    mabel: mabel(
      "Safety boots today.",
      "“Priya's been in twice for coffee and hasn't sat down either time. That's not worry, love. That's Friday.”",
      "“Nothing's hiding today. You've earned one of those. Go and see what you've been looking after.”",
    ),
    holt: holt(
      HALL,
      "No list this morning.",
      "“I have nothing for you to find. Priya has the door, in Control.”",
      "“All week you have run a core somebody else set. Today you set it. Take your time. I won't hurry you.”",
    ),
    who: {
      scene: "/art/intro/scene-core.png?v=lot", portrait: face("priya"), kicker: "The core  ·  Priya", title: "Heat still has to leave.", body: "", // OWNER title
      exchanges: [
        { you: true, line: "I've run Unit 1 all week. I've never stood next to it.", ...shot("42% 78%", 1.14, -2) }, // OWNER, for a week on the floor
        { line: "“Most people haven't. That isn't a criticism. I'm glad you came down to see it.”", ...shot("22% 68%", 1.22, 0) }, // OWNER, "designers" to "people"
        { you: true, line: "Then show me. I want to feel it, not just read it.", ...shot("74% 28%", 1.08, 3) }, // OWNER
        { line: "“It looks still from here. It's making heat for a whole city, and every bit of it has to leave.”", ...shot("50% 62%", 1.16, 1) }, // OWNER
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// The looks

/** One line of a list: what it is, and what the list says about it. */
export interface ListRow {
  id: string;
  name: string;
  value: string;
}
export interface ListWords {
  place: string;
  title: string;
  /** Printed at the top of the list itself. */
  head: string;
  foot: string;
  /** Before you have the other list. */
  first: string;
  /** Once you have both. */
  ask: string;
  copied: string;
}

/** Three coin flips decide which spare lines are on the lists, so another first week is not a memorised click. */
export interface DayLists {
  a: { id: string; words: ListWords; rows: ListRow[] };
  b: { id: string; words: ListWords; rows: ListRow[] };
  wrong: string;
  got: string;
}
export const SAME = "You read that line twice. It matches.";
export const ALL_SAME: Record<2 | 3 | 4, string> = {
  2: "You start to walk away. Then you look at the pumps again. Something there isn't true.",
  3: "You start to fold the sheet. Micro and milli. You unfold it again.",
  4: "You start to close the log. There's one line you didn't read aloud.",
};

export function dayLists(day: 2 | 3 | 4, seed: number): DayLists {
  if (day === 2) {
    // 2A is always the one (sim's own words name it). Which of the other two runs is a coin flip.
    const [b, c] = seed % 2 ? ["OUT OF SERVICE", "IN SERVICE"] : ["IN SERVICE", "OUT OF SERVICE"];
    const rows = (a: string): ListRow[] => [
      { id: "2A", name: "Pump 2A", value: a },
      { id: "2B", name: "Pump 2B", value: b },
      { id: "2C", name: "Pump 2C", value: c },
    ];
    return {
      a: {
        id: "sheet",
        words: { place: "Maintenance", title: "The job sheet", head: "Pumps today", foot: "Work starts 13:00", first: "What Tommy's crew will find when they start. Copy it down.", ask: "Your copy of the pump tags is beside it. Tap the line that doesn't match.", copied: "Job sheet copied into your notebook." },
        rows: rows("OUT OF SERVICE"),
      },
      b: {
        id: "pumps",
        words: { place: "Maintenance", title: "Three pumps", head: "Tags on the pumps", foot: "Hung on the rail", first: "Each pump has a tag on the rail. Copy the tags down.", ask: "Your copy of the job sheet is under it. Tap the pump whose tag doesn't match.", copied: "Pump tags copied into your notebook." },
        rows: rows("IN SERVICE"),
      },
      wrong: "2A",
      got: "The sheet says 2A is out of service. The tag on her says IN SERVICE.",
    };
  }
  if (day === 3) {
    // The sheet counts in microsieverts, the stickers in millisieverts. 400 and 0.4 look wrong and are right.
    const spare: [string, string, number][] = [["aisle", "Valve aisle", 30], ["rail", "Pump rail", 20], ["sink", "Sample sink", 400], ["crib", "Tool crib", 10], ["hatch", "Floor hatch", 200]];
    const from = seed % 2;
    const pick = [...spare.slice(from, from + 4)];
    const at = 1 + (seed % 3);
    pick.splice(at, 0, ["stair", "North stair", 40]);
    return {
      a: {
        id: "survey",
        words: { place: "Engineering", title: "Marcus's survey sheet", head: "All in µSv/h", foot: "Signed: M. Hale", first: "What the meter said, place by place. Copy it down, and copy the unit too.", ask: "The stickers are beside it. 1 mSv is 1,000 µSv. Tap the line that doesn't match.", copied: "Survey sheet copied into your notebook." },
        rows: pick.map(([id, name, n]) => ({ id, name, value: `${n}` })),
      },
      b: {
        id: "stickers",
        words: { place: "Maintenance", title: "The wall stickers", head: "All in mSv/h", foot: "Signed: M. Hale", first: "Five stickers, five places. Copy them down, and copy the unit too.", ask: "The survey sheet is beside it. 1 mSv is 1,000 µSv. Tap the line that doesn't match.", copied: "Stickers copied into your notebook." },
        rows: pick.map(([id, name, n]) => ({ id, name, value: id === "stair" ? "40" : `${n / 1000}` })),
      },
      wrong: "stair",
      got: "40 µSv/h is 0.04 mSv/h. The sticker on the north stair says 40.",
    };
  }
  const rota: [string, string][] = [["23", "M. Hale"], ["00", "J. Peck"], ["01", "J. Peck"], ["02", "J. Peck"], ["03", "J. Peck"], ["04", "J. Peck"], ["05", "J. Peck"]];
  return {
    a: {
      id: "log",
      words: { place: "Control", title: "The night log", head: "Who signed each hour", foot: "Accepted: not yet", first: "Seven hours, one line each. Copy it down.", ask: "The night schedule is beside it. Tap the hour that doesn't match.", copied: "Night log copied into your notebook." },
      rows: rota.map(([h, who]) => ({ id: h, name: `${h}:00`, value: h === "03" ? "" : who })),
    },
    b: {
      id: "rota",
      words: { place: "Break room", title: "The night schedule", head: "Who had the desk", foot: "Pinned up by the kettle", first: "Who was meant to be at the desk, hour by hour. Copy it down.", ask: "The log is beside it. Tap the hour that doesn't match.", copied: "Night schedule copied into your notebook." },
      rows: rota.map(([h, who]) => ({ id: h, name: `${h}:00`, value: who })),
    },
    wrong: "03",
    got: "Jordan had the desk at three. Nobody signed for it.",
  };
}

/** The third stop: one thing to look at and tap. It shows why. */
export interface ThirdLook {
  id: string;
  place: string;
  title: string;
  ask: string;
  parts: { id: string; name: string; say: string }[];
  right: string;
  no: string;
  yes: string;
}
export const THIRD: Record<2 | 3 | 4, ThirdLook> = {
  2: {
    id: "locks",
    place: "Maintenance",
    title: "The lock board",
    ask: "A pump with hands in it has its lock on the breaker, not here. One of these should be gone. Which?",
    parts: [
      { id: "2A", name: "Lock 2A", say: "2A's lock, on its hook. The card under it says JOB TODAY." },
      { id: "2B", name: "Lock 2B", say: "2B's lock, on its hook. Nothing on the card." },
      { id: "2C", name: "Lock 2C", say: "2C's lock, on its hook. Nothing on the card." },
    ],
    right: "2A",
    no: "Nobody is working on that one today. Her lock belongs here.",
    yes: "2A's lock is still on its hook. She could start with somebody's hands in her.",
  },
  3: {
    id: "meter",
    place: "Maintenance, north stair",
    title: "The meter",
    ask: "You hold Marcus's meter where he held it. It says 40 too. Tap what explains the sticker.",
    parts: [
      { id: "screen", name: "The number", say: "40. The same as the sticker, and the same as the sheet." },
      { id: "switch", name: "The unit switch", say: "A small switch: µSv/h or mSv/h. It's set to µSv/h." },
      { id: "battery", name: "The battery light", say: "Green. The meter is awake and working." },
      { id: "sticker", name: "The sticker", say: "40 mSv/h, in Marcus's neat handwriting." },
    ],
    right: "switch",
    no: "That's true, but it doesn't explain it.",
    yes: "The meter reads in µSv/h. The number got copied and the unit got left behind. That's a thousand times too much.",
  },
  4: {
    id: "door",
    place: "The hall",
    title: "The door list",
    ask: "Control's door writes down every badge. Tap the line that explains the blank.",
    parts: [
      { id: "0001", name: "00:01  J. Peck in", say: "Jordan takes the desk, a minute after midnight." },
      { id: "0006", name: "00:06  M. Hale out", say: "Marcus goes home, a few minutes late. Nothing odd about that." },
      { id: "0250", name: "02:50  J. Peck out", say: "Jordan goes out at ten to three. The next line is 03:20, when he comes back in." },
      { id: "0320", name: "03:20  J. Peck in", say: "Jordan is back at twenty past three." },
      { id: "0530", name: "05:30  E. Voss in", say: "Elena, early as always." },
    ],
    right: "0250",
    no: "Somebody was at the desk then.",
    yes: "From 02:50 to 03:20 there was nobody at the desk. That's why there's no name.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// The note and the call

export interface NoteWords {
  place: string;
  saw: string;
  who: string;
  /** Someone could get hurt, so that part is already done. Rule: safety is never the question. */
  ask: string;
  /** The one line in the week log. */
  log: string;
  calls: { id: "who" | "holt" | "leave"; title: string; gain: string; cost: string }[];
  notYou: { who: string; holt: string };
}
const PAPER = "It's on paper. Three of those in a week, and Holt can pay for a repair.";
export const NOTES: Record<2 | 3 | 4, NoteWords> = {
  2: {
    place: "Maintenance",
    saw: "Pump 2A is down for work at 13:00. Her tag says IN SERVICE, and her lock is still on the board.",
    who: "The tag is signed: T. Reyes.",
    ask: "You've stopped the job, so nobody's hands are near her. Who hears about it?",
    log: "Maintenance. 2A tagged IN SERVICE, with work due on her. Not locked.",
    calls: [
      { id: "who", title: "Tell Tommy yourself", gain: "She's put right today, and he'll trust you more.", cost: "Your evening. The job runs late, and you stay for it." },
      { id: "holt", title: "Write it up for Holt", gain: PAPER, cost: "Tommy hears it from Holt first." },
      { id: "leave", title: "Leave it", gain: "Your evening is your own. They'll just move the job.", cost: "The tag stays up. You'll meet it again." },
    ],
    notYou: { who: "You're taking this one to Holt.", holt: "You're taking this one to Tommy." },
  },
  3: {
    place: "Maintenance, north stair",
    saw: "The sticker says 40 mSv/h. The meter and the sheet say 40 µSv/h, which is 0.04. The unit got left behind.",
    who: "The sticker is signed: M. Hale.",
    ask: "You've measured it yourself, so nobody is in danger. Who hears about it?",
    log: "North stair. Sticker says 40 mSv/h. Meter says 40 µSv/h.",
    calls: [
      { id: "who", title: "Tell Marcus yourself", gain: "It's fixed today, and he'll trust you more.", cost: "Your evening. He'll want to check every sticker he ever signed." },
      { id: "holt", title: "Write it up for Holt", gain: PAPER, cost: "Marcus hears it from Holt first." },
      { id: "leave", title: "Leave it", gain: "Your evening is your own, and nobody has to be wrong out loud.", cost: "People learn to walk past stickers. You'll meet it again." },
    ],
    notYou: { who: "You're taking this one to Holt.", holt: "You're taking this one to Marcus." },
  },
  4: {
    place: "Control",
    saw: "Nobody signed for 03:00. Jordan had the desk, and the door shows him out from 02:50 to 03:20.",
    who: "There's no name on it. That's the trouble.",
    ask: "You've checked the board, and nothing happened in that half hour. Who hears about it?",
    log: "Control. No name at 03:00. Nobody at the desk, 02:50 to 03:20.",
    calls: [
      { id: "who", title: "Ask Jordan yourself", gain: "You hear what really happened, and he'll trust you more.", cost: "Your evening. You stay and put the whole night in order." },
      { id: "holt", title: "Write it up for Holt", gain: PAPER, cost: "Jordan's name goes in a report. It's happened to him before." },
      { id: "leave", title: "Sign the blank yourself", gain: "The page looks finished, and nobody has to explain anything.", cost: "Your name is on half an hour you didn't see." },
    ],
    notYou: { who: "You're taking this one to Holt.", holt: "You're taking this one to Jordan." },
  },
};

export const TOLD: Record<2 | 3 | 4, Line[]> = {
  2: [
    told("You read him your note. He looks at the tag for a long time."),
    say("tommy", "Tommy", "That's my name. I hung it Friday, when she was running, and I never took it down.", "tired"),
    say("tommy", "Tommy", "That card's going in my drawer. Thank you. If someone had believed it, it'd be my guy's hands in there.", "warm"), // OWNER, one word changed
    say("tommy", "Tommy", "Stay for the lockout? I'd like a witness. Today I'd really like one.", "soft"),
  ],
  3: [
    told("You put the meter down on his bench, next to the sheet. The pencil stops."),
    say("marcus", "Marcus", "Forty. In micro. I wrote forty and I wrote milli. That's my handwriting.", "tired"),
    say("marcus", "Marcus", "I read that sheet eleven times. I was checking the numbers. I never once checked the unit.", "soft"),
    say("marcus", "Marcus", "Thank you for saying it at my bench and not in a meeting. Got a minute? I want to hear a number with a unit on it.", "warm"),
  ],
  4: [
    told("You ask him what happened at three. He puts his cup down very carefully."),
    say("jordan", "Jordan", "A truck at the gate. The driver couldn't read the sign, so I went out in the rain. Half an hour, maybe.", "even"),
    say("jordan", "Jordan", "I saw the blank when I got back. I didn't sign it, I wasn't there. But I didn't tell anyone, either. That part's on me.", "soft"),
    say("jordan", "Jordan", "Can we just write down what happened? Like, all of it?", "soft"),
  ],
};
export const WROTE: Record<2 | 3 | 4, Line[]> = {
  2: [
    say("holt", "Holt", "Pump 2A, thirteen hundred. The sheet says one thing and the tag says another. That is exactly what I need.", "even"),
    say("holt", "Holt", "I will tell him myself, now, before he picks up a wrench. He won't enjoy it. He will still have his hands.", "even"),
    say("holt", "Holt", "Go down and stand witness for him. Thank you.", "soft"),
  ],
  3: [
    say("holt", "Holt", "Forty what. That is the whole of it, isn't it?", "wry"),
    say("holt", "Holt", "Nobody was hurt by this one. But a floor that learns to ignore a wrong sticker will ignore a right one. Thank you.", "even"),
    say("holt", "Holt", "I'll speak to Marcus. Gently. He will do the rest to himself. Go and stand near him, please.", "soft"),
  ],
  4: [
    say("holt", "Holt", "Three in the morning, and no name. Yes. I saw it at six.", "tired"),
    say("holt", "Holt", "I nearly wrote one in. It would have taken four seconds. That is why I'm sitting down.", "soft"),
    say("holt", "Holt", "Thank you for bringing it with a time on it. We'll find Jordan, and we'll do this properly.", "even"),
  ],
};
export const LEFT: Record<2 | 3 | 4, Line[]> = {
  2: [told("You put the note back in your pocket. The job moves to another day, and nobody asks why."), told("On the rail, the tag swings a little. IN SERVICE.")],
  3: [told("You put the meter back in its case. The sticker stays where it is."), told("Two walls away, the pencil starts again.")],
  4: [told("You write your initials beside 03:00. It takes four seconds."), told("The page looks finished. Jordan thanks you, politely, and you both know what for.")],
};

// ---------------------------------------------------------------------------------------------------------------
// Tuesday's job: isolate, lock, tag, try

export const LOCKOUT = {
  title: "Lock out 2A",
  place: "Maintenance, with Tommy",
  words: [
    { id: "isolate", name: "Isolate" },
    { id: "lock", name: "Lock" },
    { id: "tag", name: "Tag" },
    { id: "try", name: "Try" },
  ] as const,
  points: { breaker: "The breaker", valve: "The valve", start: "The START button" },
  open: {
    told: "Tommy: You do it, boss, and I'll watch. Two ways into her: the breaker and the valve. What's the first word?",
    wrote: "Tommy: Holt told me. My tag, my name. I'd have liked it from you, but you're here. Two ways into her. First word?",
  },
  pick: "Tommy: Pick a word first. Then put your hand on it.",
  first: { isolate: "Tommy: That's one. She's got two.", lock: "Tommy: One key in your pocket. One more to go.", tag: "Tommy: Your name, her number, today's date. And the other one." },
  both: {
    isolate: "Tommy: Breaker's off, valve's shut. Nothing in, nothing out. Next word.",
    lock: "Tommy: Nobody can start her now without your key. That's what the key's for.",
    tag: "Tommy: You'd be amazed how many stop at tag.", // OWNER, shortened
  },
  no: {
    lock: "Tommy: Lock it now and you've locked it on. Isolate first.",
    tag: "Tommy: A tag's only paper. Paper never stopped anybody. Lock first.",
    try: "Tommy: Not yet. If we've missed something, that button's how we'd find out.",
    same: "Tommy: That one's done. The other one.",
    start: "Tommy: That's the START button. It's for the last word.",
    hand: "Tommy: Trying means pushing START. Go on.",
  },
  done: "Tommy: Hear that? Nothing. That's the best sound in this building.",
};

// ---------------------------------------------------------------------------------------------------------------
// Wednesday's job: the bench, then a number with a unit on it

export const BENCH = {
  title: "Say the number",
  open: {
    told: "One instrument, one number. Hold the heat steady on that bench, then read me the ΔT. Out loud.",
    wrote: "Holt was kind about it. That's worse, somehow. Will you do something for me? Hold the heat steady, then read me the ΔT. Out loud.",
  },
  go: "Sit down at the bench",
  skip: "Not today",
  skipped: "That's all right. I'll read it to myself. I'm good at that.",
  ask: "So? What does it say?",
  wrong: { bare: "Marcus: %n what? That's how we got here.", rough: "Marcus: Roughly is how a sticker starts. The number, please." },
  right: "Marcus: %n degrees. With a unit. Thank you. You have no idea how good that sounds.",
  /** The three things you can say. %n is the bench's own ΔT. */
  say: { bare: "“%n.”", unit: "“%n degrees Celsius.”", rough: "“About the same as before.”" },
};

// ---------------------------------------------------------------------------------------------------------------
// Thursday's job: rebuild the night

export const NIGHT = {
  title: "Rebuild the night",
  place: "With Holt and Jordan",
  open: {
    told: "Holt: Sit down, both of you. First we put the night in order. Then we write down only what is true.",
    wrote: "Holt: Sit down, Jordan. Nobody is in trouble. First we put the night in order. Then we write down only what is true.",
  },
  order: "Tap what happened first, then what came next.",
  /** In the right order. The time shows once the slip is placed. */
  slips: [
    { id: "desk", time: "00:01", text: "Jordan takes the desk." },
    { id: "round", time: "01:15", text: "First round. Every floor is dry." },
    { id: "horn", time: "02:50", text: "A truck sounds its horn. Jordan goes out in the rain." },
    { id: "boots", time: "03:20", text: "Jordan comes back in with wet boots." },
    { id: "puddle", time: "04:10", text: "Second round. A puddle by the south door." },
    { id: "relief", time: "05:30", text: "Elena comes in and takes over." },
  ] as const,
  /** What someone says when you tap a slip too early. */
  early: {
    desk: "Jordan: Before that.",
    round: "Jordan: I had to take the desk before I could leave it.",
    horn: "Jordan: That was later. It was still quiet then.",
    boots: "Jordan: I couldn't come back in before I'd gone out.",
    puddle: "Jordan: That puddle was me. My boots weren't wet yet.",
    relief: "Jordan: She takes over at the very end.",
  } as Record<string, string>,
  placed: "Jordan: Yeah. That's how it went.",
  gap: "Holt: There it is. 02:50 to 03:20. What do we write for that half hour?",
  gapPicks: [
    { id: "name", text: "J. Peck", say: "Jordan: I wasn't there. I won't sign for it. Not again." },
    { id: "quiet", text: "All quiet", say: "Holt: Quiet is something a person heard. Nobody was there to hear it." },
    { id: "nobody", text: "Nobody at the desk", say: "Holt: Yes. It looks terrible, and it's true. Leave it exactly like that." },
  ],
  gapRight: "nobody",
  sign: "Holt: Now the names. Sign only what you saw yourself.",
  signLines: [
    { id: "a", text: "00:01 to 02:50, at the desk", say: "Jordan: That one's mine." },
    { id: "b", text: "02:50 to 03:20, nobody at the desk", say: "Holt: That one stays without a name. It has a reason beside it now." },
    { id: "c", text: "03:20 to 05:30, at the desk", say: "Jordan: That's me again." },
    { id: "d", text: "This morning, found the blank", say: "Holt: That one is yours. Thank you. It's the first log this month I haven't had to read twice." },
  ],
  signRight: "d",
};

// ---------------------------------------------------------------------------------------------------------------
// The rest of the day, the evening, and what the floor writes back

export const LATER: Record<2 | 3 | 4, Record<FirstCall, string>> = {
  2: {
    told: "The job runs until three-thirty. Then Tommy puts her back together, and he tells her about it the whole time.",
    wrote: "Tommy does the job. He's careful and he's quick, and he doesn't talk to the pump.",
    left: "The day goes on. Nobody works on 2A.",
  },
  3: {
    told: "You and Marcus check every sticker in the wing against the meter. One was wrong. He makes you say them all.",
    wrote: "Marcus changes the sticker, then checks the whole wing again on his own.",
    left: "The day goes on. The north stair stays empty.",
  },
  4: {
    told: "Holt stands up when you both leave. On the way out, Jordan tells you a joke. It isn't good. He's back.",
    wrote: "Holt files the page with a reason where the blank was. He stands up when you leave.",
    left: "The day goes on. The log is closed, and your name is in it.",
  },
};
export const LATER_FRIDAY = "Priya reads your core twice, then signs under you. Down the hall somebody is already putting cups in a box.";

export const EVE: Partial<Record<Evening, { name: string; who: string; play?: string; stay: string }>> = {
  tommy: { name: "Meet Tommy in the parlor", who: "Tommy", play: "Play CATCH with him", stay: "Just watch him play" },
  marcus: { name: "Find Marcus in the parlor", who: "Marcus", play: "Play ROD.BANK with him", stay: "Keep him company" },
  jordan: { name: "Bowling with Jordan", who: "Jordan", play: "Bowl a game", stay: "Keep score for him" },
  priya: { name: "Find Priya in the parlor", who: "Priya", play: "Play PEBBLE with her", stay: "Watch over her shoulder" },
};
export const GONE: Record<2 | 3 | 4, { spent: string; gone: string }> = {
  2: { spent: "You stayed late with Tommy", gone: "He went home early" },
  3: { spent: "You stayed late with Marcus", gone: "He went home early" },
  4: { spent: "You stayed late with Jordan", gone: "He said good night, politely" },
};

/** Evenings from Tuesday on. Mabel, Elena and Holt have a new thing to say each time you choose them. */
export function laterEvening(day: 2 | 3 | 4, who: Evening, call: Call): EveLine[] {
  if (who === "tommy") {
    if (day === 2 && call === "left") return [
      { who: null, text: "Tommy has the CATCH cabinet to himself. He isn't talking to it." },
      { who: "tommy", text: "They moved my job today and nobody'd tell me why. Bugs me a little. Anyway. Your go.", mood: "tired",
        ask: [
          ["Did you ask?", "I asked. I got a shrug. I've been here twenty-eight years, I know what a shrug sounds like over the phone."],
          ["It'll get sorted.", "Yeah. Things do. Usually by me, at two in the morning."],
        ] },
    ];
    if (day === 2) return [
      { who: null, text: "The parlor lights are on. Tommy is telling the CATCH cabinet about his day." },
      { who: "tommy", text: "Same rule as the shop, boss. Look before you grab. Loser buys the coffee.", mood: "wry",
        ask: [
          ["Do you talk to this one, too?", "Sure. She cheats, so I'm extra polite."],
          ["How long have you been losing to it?", "Since they plugged it in. I figure she's about due for a bad day."],
        ] },
    ];
    return [
      { who: null, text: "Tommy waves you over with a wrench he forgot to put down." },
      { who: "tommy", text: "I told 2A about you. She's not impressed yet. Give it time.", mood: "wry",
        ask: [
          ["What did you say?", "That you look before you touch. That's the best thing I say about anybody."],
          ["What would impress her?", "New bearings. Failing that, somebody who says good morning."],
        ] },
    ];
  }
  if (who === "marcus") {
    if (call === "left") return [
      { who: null, text: "Marcus has ROD.BANK on the hardest setting. His pencil is behind his ear." },
      { who: "marcus", text: "Somebody told me people walk around the north stair. I keep meaning to ask why. It's probably nothing.", mood: "tired",
        ask: [
          ["Maybe you should go and look.", "Yes. I will. It's on my list, under “probably nothing”. That's my longest list."],
          ["It's probably nothing.", "That's what I said. It sounded worse when you said it, for some reason."],
        ] },
    ];
    return [
      { who: null, text: "Marcus has ROD.BANK on the hardest setting, and his sleeves rolled up." },
      { who: "marcus", text: "It's a game about moving slowly. I'm terrible at it. Sit down, you can watch me learn something.", mood: "wry",
        ask: [
          ["What are you learning?", "That I don't like waiting. I could have told myself that for free."],
          ["Shall I read you the numbers?", "Would you? With units. I'm completely serious."],
        ] },
    ];
  }
  if (who === "jordan") {
    if (call === "left") return [
      { who: null, text: "Jordan has a lane ready. He holds the door for you." },
      { who: "jordan", text: "Thank you for coming. How was your day? Good. That's good. Mine was fine, thank you.", mood: "soft",
        ask: [
          ["You can tell me if it wasn't.", "No, it was fine. Really. I think it's your turn to bowl."],
          ["Mine was fine, too.", "Great. That's great. It's your turn, I think."],
        ] },
    ];
    return [
      { who: null, text: "Jordan has already put your name up on the screen. It's spelled wrong." },
      { who: "jordan", text: "I owe you one, so I'm only going to win by a little. Honestly. Maybe not honestly.", mood: "warm",
        ask: [
          ["You spelled my name wrong.", "I wanted to see if you'd catch it. You caught it. That's a point. That's how I'm scoring this."],
          ["Loser signs the log?", "Too soon. No, okay, that's actually funny. I'm telling Elena."],
        ] },
    ];
  }
  if (who === "mabel") return day === 3
    ? [{ who: null, text: "Mabel is polishing the golf cabinet with a tea towel." }, { who: "mabel", text: "You've got chalk on your sleeve, love. Leave it. It suits you.", mood: "warm",
        ask: [
          ["Why golf?", "Because you can't hurry it. I've watched some very clever people try."],
          ["Is it off your wall?", "If it is, love, you've earned it."],
        ] }]
    : [{ who: null, text: "Mabel has kept you a chair and a coin." }, { who: "mabel", text: "Second night running that you're here after hours. I did that for forty years. Go home sometimes.", mood: "wry",
        ask: [
          ["Is it so bad, being here?", "It's how it starts. Then one day they give you a clock, and you've missed all the birthdays."],
          ["You're still here.", "I am. I'm paid in cake. It's quite different."],
        ] }];
  if (who === "elena") return day === 4
    ? [{ who: null, text: "Elena has two paper cups on the tailgate. One is for you." }, { who: "elena", text: "I do this most Thursdays, with whoever's still here. Last week it was Tommy. He talked to the fish.", mood: "wry",
        ask: [
          ["What did he say to them?", "He wouldn't tell me. He said it was between him and the fish."],
          ["Do you ever come out here alone?", "Sometimes. It's the one quarter of an hour in the week when nobody needs me to be anything."],
        ] }, { who: "elena", text: "One more day. Fridays are when I slow down on purpose. Everybody else speeds up.", mood: "even" }]
    : [
      { who: null, text: "Elena's in the van, hunting under a seat for a crayon. There's a toy dragon buckled in beside her." },
      { who: "elena", text: "She drew the plant for school. Three towers and a dragon. I said we only have the two towers.", mood: "soft",
        ask: [
          ["What did she say?", "That the third one's where the dragon lives. I couldn't fault it."],
          ["Who's the dragon?", "Me, before coffee. She was very clear about that."],
        ] },
      { who: "elena", text: "The sitter has her until seven tonight. That's one game of FISH, if you're not tired.", mood: "warm" },
    ];
  if (who === "holt") return [
    { who: null, text: "Holt's door is open. He is sitting down, but he stands when he sees you." },
    { who: "holt", text: "I tidied a log once. Years ago. It was a very neat page. Sit, please.", mood: "soft",
        ask: [
          ["What happened to it?", two(["Nothing happened to it. That was the trouble. It sat in a drawer for years, being wrong, very neatly.", "Nothing. That was the trouble. Sat in a drawer for years. Neatest lie you ever saw."])],
          ["Is that why you sat down today?", two(["Yes. I had the pen in my hand, and I know what I once did with a pen. So I sat.", "Yeah. I had the pen in my hand, and I know what I did with a pen once. So I sat."])],
        ] },
  ];
  return [{ who: null, text: day === 4 ? "You go home. You set your boots out by the door." : "You go home while it's still light. You sleep well." }];
}

export const BACK: Record<2 | 3 | 4, Record<FirstCall, { plant: string; person: string }>> = {
  2: {
    told: { plant: "2A is fixed, and back in service for real.", person: "Tommy said good night to the pumps on his way out. Then to you." },
    wrote: { plant: "2A is fixed, and back in service for real.", person: "Tommy heard it from Holt. He nodded at you in the hall and kept walking." },
    left: { plant: "2A still says IN SERVICE. The job is still waiting.", person: "Tommy's name is on that tag. He doesn't know." },
  },
  3: {
    told: { plant: "The sticker says 0.04 mSv/h. People use the north stair again.", person: "Marcus has put his pencil down. He said thank you twice, and sorry once." },
    wrote: { plant: "The sticker says 0.04 mSv/h. People use the north stair again.", person: "Marcus heard it from Holt. He changed the sticker when nobody was looking." },
    left: { plant: "The sticker on the north stair still says 40.", person: "Marcus signed it. He's still tapping." },
  },
  4: {
    told: { plant: "The log says nobody was at the desk for half an hour, and why.", person: "Jordan told the whole story in the break room, where the door can hear." },
    wrote: { plant: "The log says nobody was at the desk for half an hour, and why.", person: "Jordan's name is in a report. He was very polite about it." },
    left: { plant: "The log looks finished. Your initials are on an hour you weren't there.", person: "Holt has read it twice. He hasn't said anything yet." },
  },
};
export const TOMORROW: Record<number, string> = {
  2: "Tomorrow your badge opens Engineering. That's Marcus's.",
  3: "Tomorrow your badge opens the break room. That's Jordan's.",
  4: "Tomorrow, the door with the blue light. Priya has the key.",
  5: "They've gone down to the water. Walk out and see who came.",
};
export const DAY_NAME: Record<number, string> = { 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday" };

// ---------------------------------------------------------------------------------------------------------------
// Friday

export const DOOR: Line[] = [
  say("priya", "Priya", "There you are. Boots? Good. The floor's warm.", "warm"),
  say("priya", "Priya", "I've watched you look at that blue light all week. I kept thinking, not yet, not yet. Go on. It's open.", "warm"),
];
export const REVEAL = "The reactor hall";
export const SIGNED: Line[] = [
  say("priya", "Priya", "That's yours now. Not a drawing of one. Yours.", "warm"),
  say("priya", "Priya", "The desk has Friday's job on it whenever you're ready. This one we do together.", "even"),
];
/** You signed for a different reactor than the one in the hall. Friday's job is still on the old one. */
export const SIGNED_NEXT: Line[] = [
  say("priya", "Priya", "That's yours now. Not a drawing of one. Yours.", "warm"),
  say("priya", "Priya", "It goes in when the week changes over. Your nights will be on this one, so read up on it.", "even"),
  say("priya", "Priya", "Until then we've still got the old one, and it's got Friday's job waiting. This one we do together.", "even"),
];
const RUNNING: Record<"pwr" | "bwr" | "pebble" | "msr", string> = { pwr: "a PWR", bwr: "a BWR", pebble: "a pebble bed", msr: "a molten salt reactor" };
/** Priya, on the builder's first page: the reactor was picked in Monday's letter, and nobody ever said you could change it. */
export const whichReactor = (kind: keyof typeof RUNNING, first: boolean): string =>
  first ? `You picked ${RUNNING[kind]} in Monday's letter, and that's what's been running all week. You're not stuck with it. Draw any of the four.`
    : `We're running ${RUNNING[kind]}. You're not stuck with it, though. Draw any of the four.`;
export const REPAIR = {
  title: "Three is a budget line",
  /** OWNER: the first sentence is Holt's from Day 4. */
  line: "Holt: One catch is a rumor. Three is a budget line. You wrote up %n this week, so I can pay for one repair before nights. You choose.",
  names: {
    coffee: { title: "A second coffee pot for the watch desk", gain: "The next cup is ready sooner, every night." },
    rover: { title: "A second rover", gain: "Someone else walks the plant, and calls in what looks wrong." },
    camera: { title: "New screens for the cameras", gain: "Watching them tires you less, so your coffee lasts." },
    fixed: { title: "Fix what you left", gain: "%w gets fixed for good. You won't meet it on nights." },
  } as Record<Repair, { title: string; gain: string }>,
  left: { valve: "Valve 14", tag: "The tag on 2A", dose: "The sticker on the stair", log: "The log you signed" },
  done: "Holt: It will be in by Sunday. Thank you for the paper.",
};
export function fridayBack(kind: string, k: string, trust: number): { plant: string; person: string } {
  return {
    plant: `Your core is set. OpenMC gives it k = ${k}.`,
    person: trust >= 30 ? "Priya walked the rail with you and didn't look at the clock once." : `Priya signed under you. Her boots are scuffed from walking your ${kind} all day.`,
  };
}
