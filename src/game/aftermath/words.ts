/**
 * Everything anyone says about what the nights left behind. Voices: docs/characters.md. Drafts for the owner
 * (docs/decisions-pending.md). Pure data and small functions, so the tests can read every line.
 *
 * Holt never says a time or a number that changes, so every line of his has one Colt version (coltVoice.ts).
 */
import type { Line, NpcId } from "../content";
import { dodgedDay, HOST, ownedDay, type Accident, type AccidentKind, type After } from "./model";

const at = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(Math.floor(minute) % 60).padStart(2, "0")}`;
export const NAME: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };

export const PLACE: Record<AccidentKind, string> = {
  spill: "Engineering",
  leak: "The reactor hall",
  fire: "The parlor",
  exposure: "Jordan",
};

// ---------------------------------------------------------------------------------------------------------------
// The morning brief

export interface BriefWords {
  title: string;
  holt: string;
}

export const BRIEF: Record<AccidentKind, BriefWords> = {
  spill: {
    title: "Engineering is roped off.",
    holt: "Holt: A waste line let go on nights. Nobody was hurt. Tommy needs to know when it began.",
  },
  leak: {
    title: "The reactor hall is closed.",
    holt: "Holt: A barrier failed on nights, and the building held it. Elena needs to know when it began.",
  },
  fire: {
    title: "We lost a transformer.",
    holt: "Holt: The main transformer burned on nights. Nobody was near it. Tommy needs to know when it began.",
  },
  exposure: {
    title: "Jordan is off the floor.",
    holt: "Holt: He shut a radiation door himself, and his dosimeter alarmed. He is well. See him before me.",
  },
};

/** The spill was valve 14, and you knew. */
export const BRIEF_YOURS: BriefWords = {
  title: "Valve 14 let go.",
  holt: "Holt: It reached Engineering. I have read last Monday's log. Tommy is at the rope. See him before me.",
};

export const BRIEF_TRIP: BriefWords = {
  title: "Unit 1 is back. It did not hold all weekend.",
  holt: "Holt: We tripped on nights. The log has the time and the cause. That is what a log is for.",
};

export const BRIEF_SAVED: BriefWords = {
  title: "Unit 1 held all weekend. That was you.",
  holt: "Holt: You called one on nights before it got out. I expected a closed room today. Thank you.",
};

export const BRIEF_QUIET: BriefWords = {
  title: "Four nights, and nothing to report.",
  holt: "Holt: I read your night log twice and found nothing to ask you about. That is rare. Thank you.",
};

/** The first line under Monday's title: what last week's nights did. */
export function fromTheNights(a: After | null): string | null {
  if (!a) return null;
  if (a.accident) return `From your nights: ${CAUSE[a.accident.kind]}, night ${a.accident.night}, ${at(a.accident.start)}.`;
  if (a.trip) return `From your nights: a reactor trip on night ${a.trip.night}, at ${at(a.trip.at)}.`;
  if (a.quiet) return "From your nights: nothing missed.";
  if (a.small) return `From your nights: day shift fixed ${a.small === 1 ? "one thing" : `${a.small} things`} you missed.`;
  return null;
}

const CAUSE: Record<AccidentKind, string> = {
  spill: "radioactive water on the floor",
  leak: "a barrier failed at the reactor",
  fire: "a transformer fire",
  exposure: "a radiation door left open",
};

/** The line in the brief's list, every day the damage is there. */
export const SHUT_ITEM: Record<AccidentKind, string> = {
  spill: "Engineering is roped off. Marcus and Priya are in the break room.",
  leak: "The reactor hall is roped off. Go round through Engineering.",
  fire: "The parlor has no power. The kettle does.",
  exposure: "Jordan is at Mabel's until his badge is read.",
};

/** The same list on a later day, when still nobody has said when it began. */
export const STILL_ITEM: Record<AccidentKind, string> = {
  spill: "Engineering is still roped off. Tommy still has no start time.",
  leak: "The reactor hall is still shut. Elena still has no start time.",
  fire: "The parlor is still dark. Tommy still has no start time.",
  exposure: "Jordan is still benched. Nobody has said when the door opened.",
};

export const OPEN_ITEM: Record<AccidentKind, string> = {
  spill: "Engineering is open again. Go and stand in it.",
  leak: "The reactor hall is open again. Go and stand in it.",
  fire: "The parlor has its lights back.",
  exposure: "Jordan's badge came back low. He's on the floor again.",
};

/** The day's job, first on the board. */
export const TELL_GOAL: Record<AccidentKind, string> = {
  spill: "Tell Tommy when the leak began",
  leak: "Tell Elena when it began",
  fire: "Tell Tommy when the fire began",
  exposure: "Talk to Jordan",
};

export const BACK_GOAL: Record<AccidentKind, string> = {
  spill: "Look in on Engineering",
  leak: "Walk the reactor hall again",
  fire: "See the parlor lit again",
  exposure: "See Jordan back on the floor",
};

export const ACADEMY_ONLY = "Academy module";
export const BENCH_ROPED = "Academy in Control. Priya's ΔT bench is behind the rope.";

// ---------------------------------------------------------------------------------------------------------------
// At the rope

/** "02:10. I never opened that camera." What you can honestly say, from what your night really did. */
export function ownLabel(a: Accident): string {
  if (a.event === "valve-14") return "I saw it last Monday. I didn't tell you.";
  const door = a.kind === "exposure" ? "It opened at " : "";
  const how = a.looks === 0 ? "I never opened that camera." : "I had it on my screen, and I didn't see it.";
  return `${door}${at(a.start)}. ${how}`;
}

type Said = [text: string, mood?: Line["mood"]][];

const FIRST: Record<AccidentKind, Said> = {
  spill: [
    ["Hold it, boss. Past this rope you need boots you don't own."],
    ["Waste line let go on nights. The water came under the door. I can scrub this floor, or I can cut it out. Depends how long it sat."],
    ["Log says when somebody found it. It doesn't say when it started. You had the cameras. When did it start?"],
  ],
  leak: [
    ["The hall's closed. Everybody's out, and everybody's fine. I counted."],
    ["It got past one barrier, and the building held it. That's what the building is for."],
    ["I need to know how long it ran before I can say how much there is to clean. When did it start?"],
  ],
  fire: [
    ["Don't bother with the switch in there. It's not your bulb.", "wry"],
    ["Main transformer cooked itself on nights. I'm putting the spare in. Till then, anything that isn't safety gets no power, and that's Mabel's games."],
    ["I might save the cooling fans if I know how long it smoked first. When did it start?"],
  ],
  exposure: [
    ["Hey. I'm not glowing. I checked.", "wry"],
    ["There was a door open on the aux side, so I shut it. Took a minute. My dosimeter yelled at me the whole time."],
    ["I'm under the limit. Honestly, I'm fine. I just can't go out there till they've read my badge, and they need to know how long that door was open."],
  ],
};

const FIRST_VALVE: Said = [
  ["You know which valve this is, boss?"],
  ["Fourteen. It let go on nights and ran under the door. That's my whole week, right there on the floor."],
  ["There's days of crust on it. Somebody walked past this before it got bad. Do you know anything about that?", "sharp"],
];

const NUDGED: Said = [["I did say, on the radio. I figured you were busy."]];

const AGAIN: Record<AccidentKind, Said> = {
  spill: [["Still cutting floor. If you've remembered when it started, I can stop cutting."]],
  leak: [["We're cleaning as if it ran all night. If you know when it started, it still helps."]],
  fire: [["New fans are on order. I can cancel till noon. You remember when it started?"]],
  exposure: [["Still benched. They're counting my whole shift, since nobody knows when the door opened."]],
};

const OWNED: Record<AccidentKind, string> = {
  spill: "Okay. Then it never got under the slab. That's a scrub, not a jackhammer. You can have the room tomorrow. Thanks for not making me guess.",
  leak: "Thank you. Then it's one night's worth, and I know where to stop. We can open the door tomorrow. Have you eaten?",
  fire: "Okay. Then the fans are fine, and that's a day, not three. I'll tell Mabel who saved her pinball. Thanks for the straight answer.",
  exposure: "Okay. That's the number they need. I can be back out there tomorrow. And thanks for saying it to me. People mostly don't.",
};
const OWNED_VALVE = "Yeah. I figured. Last Monday that was ten minutes and a wrench. Thank you for telling me to my face. Next time, come find me the same day.";
const OWNED_LATE: Record<AccidentKind, string> = {
  spill: "That's what I needed. Okay, boys, stop cutting. Better today than Thursday. Thank you for coming back.",
  leak: "Thank you for coming back to say it. That can't have been easy. We'll have it open tomorrow.",
  fire: "Good. I'll cancel the fans. Thanks for coming back, boss. I'd stopped asking.",
  exposure: "Oh. Okay. Thank you. You didn't have to come back and say that. I'm glad you did.",
};

export const DODGE_LABEL: Record<AccidentKind, string> = {
  spill: "It should all be in the log.",
  leak: "The board would have it.",
  fire: "I couldn't tell you.",
  exposure: "It was a busy night.",
};
const DODGED: Record<AccidentKind, string> = {
  spill: "The log's got a blank where that goes. Okay. We cut all of it, then. That's Thursday.",
  leak: "The board has the alarm. It doesn't have the start. All right. We'll clean as if it ran all night. Thursday.",
  fire: "Right. New fans, then. That's Thursday.",
  exposure: "Yeah. No, sure. I'll put down what I've got.",
};

/** How the rest of the crew looks while they talk about it. */
export const DURING_MOOD: Record<AccidentKind, Line["mood"]> = { spill: "wry", leak: "tired", fire: "wry", exposure: "soft" };

/** What the person at the rope says, and the two things you can say back. */
export function ropeLines(a: Accident, day: number, again: boolean): Line[] {
  const npc = HOST[a.kind].npc;
  const speaker = NAME[npc];
  const valve = a.event === "valve-14";
  const said = again ? AGAIN[a.kind] : valve ? FIRST_VALVE : a.kind === "exposure" && a.nudged ? [...FIRST.exposure, ...NUDGED] : FIRST[a.kind];
  const lines: Line[] = said.map(([text, mood]) => ({ speaker, text, mood: mood ?? "tired" }));
  lines[lines.length - 1].choices = [
    {
      id: `am-own-${day}`,
      label: ownLabel(a),
      reply: again ? OWNED_LATE[a.kind] : valve ? OWNED_VALVE : OWNED[a.kind],
      trust: again ? 4 : 6,
      culture: 5,
      flag: ownedDay(day),
    },
    { id: `am-dodge-${day}`, label: DODGE_LABEL[a.kind], reply: DODGED[a.kind], trust: -4, culture: -4, flag: dodgedDay(day) },
  ];
  return lines;
}

// ---------------------------------------------------------------------------------------------------------------
// The rest of the crew, once each while it lasts

type Crew = Partial<Record<NpcId, string>>;

export const DURING: Record<AccidentKind, Crew> = {
  spill: {
    mabel: "I've seen that floor dug up twice, love. Both times, somebody knew an hour before they said.",
    holt: "Priya needed a desk, so she has mine. I am standing. I am told it is good for me.",
    elena: "Two engineers in the break room, and one table. Nobody goes past the rope alone. That includes me.",
    marcus: "This table wobbles. Everything I write looks like an earthquake.",
    priya: "My core map is on the other side of that rope. I know it by heart. I still want to look at it.",
    jordan: "So the break room's a laboratory now. I brought Marcus a coaster. He thanked me like it was a kidney.",
  },
  leak: {
    mabel: "Hear how quiet it is? A plant that's had a fright goes quiet. Sit a minute.",
    holt: "I walked to the rope this morning and stood there. It did not help. I will do it again tomorrow.",
    tommy: "I've got four people in suits in there. I count them in and I count them out.",
    marcus: "One barrier failed and the next one held. That's a very dull sentence. I'm extremely fond of it.",
    priya: "There's always another barrier behind the one that fails. We've used one up. I'd like it back before we need it.",
    jordan: "I've swept up to that rope, like, six times. Honestly, I just want to see the door open.",
  },
  fire: {
    mabel: "My parlor's dark. It's all right, love. The kettle's on the safety circuit. I saw to that years ago.",
    holt: "I have had three calls about the transformer and one about the pinball machine. The pinball call was longer.",
    elena: "One way in for the power until Tommy's done. If I look like I'm listening to the ceiling, I am.",
    marcus: "One transformer down is fine. It's designed to be fine. I've checked that it's fine four times.",
    priya: "The core makes heat with the lights on or off. So the pumps get the power, and the games can wait.",
    jordan: "Lane two is dark. I stood there for a second, like at a funeral. Don't tell Tommy.",
  },
  exposure: {
    mabel: "I gave Jordan the last pastry, and he ate it right in front of me. He's rattled, love.",
    holt: "I have read Jordan's badge number more often today than my own. He did right. I would rather he had not needed to.",
    elena: "I'm walking Jordan's rounds till his badge is back. He never mentioned how many stairs there are.",
    tommy: "Kid saw the door open, and he just went and shut it. I'd have done the same. That's what bothers me.",
    marcus: "Jordan's number is low. Well under. I checked it twice, and then I checked it again.",
    priya: "Time, distance, shielding. He gave up all three to shut a door. I made him tea.",
  },
};

/** The person at the rope, once you have answered and before it's put right. */
export const HOST_AFTER: Record<AccidentKind, { owned: string; dodged: string }> = {
  spill: { owned: "Your time was right. It's coming up clean.", dodged: "Can't stop, boss. Still cutting." },
  leak: { owned: "You were right about when it started. We're nearly done in there.", dodged: "Still cleaning. I'll find you when it's open." },
  fire: { owned: "Fans are good. You were right about the time.", dodged: "Can't talk, boss. Crane's here." },
  exposure: { owned: "They've got the time. I'm just waiting on the badge now.", dodged: "It's fine. I'm just waiting on the badge." },
};

/** The first talk after it's put right, from whoever felt it most. */
export const MENDED: Record<AccidentKind, Partial<Record<NpcId, { owned: string; slow: string }>>> = {
  spill: {
    tommy: {
      owned: "See the new square of floor by the door? It'd be the whole room if you hadn't told me when it started.",
      slow: "Floor's done. Half of it's new. Three days, because I didn't have a time.",
    },
    priya: {
      owned: "My desk is right where I left it. There's one new square of floor by the door, and I keep walking round it.",
      slow: "I have my desk back. It smells of new floor. Three days is a long time to miss a desk.",
    },
    marcus: { owned: "A flat table. I'd forgotten what my handwriting looks like.", slow: "A flat table. Three days. I've aged." },
  },
  leak: {
    elena: {
      owned: "The hall's open. We'd still be scrubbing it if you hadn't told me when it started.",
      slow: "The hall's open. Next time, I'd rather not have to guess.",
    },
  },
  fire: {
    mabel: {
      owned: "Listen to that. Every machine at once. Tommy says that was your doing, love.",
      slow: "Listen to that. Every machine at once. I never thought I'd miss the noise.",
    },
    tommy: {
      owned: "Spare's in, and I kept the old fans. That was you, boss.",
      slow: "Spare's in. New fans. The old ones were probably fine.",
    },
  },
  exposure: {
    jordan: {
      owned: "Badge came back low. They read it fast once they had your time. I'm allowed near doors again.",
      slow: "Badge came back low. It took them till yesterday, since they had to count my whole shift. It's fine. I'm fine.",
    },
  },
};

/** An accident that didn't happen, because you called it. From whoever would have had the week you saved. */
export const SAVED: Record<AccidentKind, { npc: NpcId; lines: string[] }> = {
  spill: {
    npc: "tommy",
    lines: [
      "That leak you called on nights. I went and looked at it after. Ten more minutes and it's under the door, and I'm cutting up Engineering's floor all week.",
      "So, thanks. I had a normal weekend. I grilled something.",
    ],
  },
  leak: {
    npc: "elena",
    lines: [
      "You called the one at the reactor before it got anywhere. I drove in expecting a closed hall, and it was just a Monday.",
      "I sat in the van for a minute. Thank you.",
    ],
  },
  fire: {
    npc: "mabel",
    lines: ["Tommy tells me the transformer nearly went, and you rang it in. Every light in that parlor is on because of you, love. Go and play something."],
  },
  exposure: {
    npc: "jordan",
    lines: [
      "That door on the aux side? I was two minutes from walking over and shutting it myself. Then you called it.",
      "I'd have been benched for days. I owe you a coffee. The good one.",
    ],
  },
};

export const TRIPPED = [
  "We had it back by Sunday night. It shut itself down fast and clean. That's the plant doing its part.",
  "Read the cause before you read the time. The cause is the part we get to change.",
];

export const ALL_QUIET = "Four nights, and nobody rang me once. Do you know how rare that is? I didn't know what to do with myself, love.";

/** Small things that happen on the floor while it lasts. Minutes after midnight. */
export const FLOOR_EVENTS: Record<AccidentKind, { at: number; text: string }[]> = {
  spill: [
    { at: 545, text: "PA: Engineering stays closed. Boots and badges at the rope." },
    { at: 790, text: "Tommy's crew carries out six yellow bags. Nobody asks." },
  ],
  leak: [
    { at: 545, text: "PA: The reactor hall is closed. Please go round." },
    { at: 790, text: "Four people in white suits come out of the hall. Elena counts them. Four." },
  ],
  fire: [
    { at: 545, text: "The lights dip and come back. Somewhere outside, Tommy says a word." },
    { at: 790, text: "A truck backs across the lot with a transformer on it, very slowly." },
  ],
  exposure: [
    { at: 545, text: "PA: Rounds are running late this morning. Elena has them." },
    { at: 790, text: "The badge lab rings the café. It's about lunch." },
  ],
};
export const OPEN_AGAIN: Record<AccidentKind, string> = {
  spill: "PA: Engineering is open.",
  leak: "PA: The reactor hall is open.",
  fire: "Next door, every machine in the parlor starts up at once.",
  exposure: "PA: Jordan has rounds this morning.",
};

/** The next step under the day's list, until you've answered. */
export const WHERE_THEY_WAIT: Record<AccidentKind, string> = {
  spill: "Tommy is at the rope outside Engineering.",
  leak: "Elena is in Control, by the reactor door.",
  fire: "Tommy is in the café, by the parlor door.",
  exposure: "Jordan is in the café.",
};

/** Walking up to the rope. */
export function ropeToast(kind: AccidentKind, waiting: boolean, tomorrow: boolean): string {
  const who = NAME[HOST[kind].npc];
  const shut = kind === "fire" ? "No power in the parlor." : `${PLACE[kind]} is roped off.`;
  if (waiting) return `${shut} ${who} wants a word.`;
  return `${shut} ${tomorrow ? "It opens tomorrow." : "It opens on Thursday."}`;
}

export const TRAVEL_SHUT: Record<AccidentKind, string> = {
  spill: "Engineering is roped off today.",
  leak: "The reactor hall is roped off today.",
  fire: "The parlor has no power today.",
  exposure: "",
};

export const TOLD_LOG: Record<AccidentKind, string> = {
  spill: "Told Tommy when the leak began.",
  leak: "Told Elena when it began.",
  fire: "Told Tommy when the fire began.",
  exposure: "Told Jordan when the door opened.",
};

export const DODGED_LOG: Record<AccidentKind, string> = {
  spill: "Tommy asked when the leak began. No answer.",
  leak: "Elena asked when it began. No answer.",
  fire: "Tommy asked when the fire began. No answer.",
  exposure: "Jordan asked about the door. No answer.",
};

// ---------------------------------------------------------------------------------------------------------------
// On the night screens

/** On the turnover, for an accident nobody called. */
export const GETS_OUT: Record<AccidentKind, string> = {
  spill: "The water gets under the door. Engineering will be roped off when the day crew comes back.",
  leak: "It gets past one barrier. The reactor hall will be closed when the day crew comes back.",
  fire: "The main transformer burns. The parlor will be dark when the day crew comes back.",
  exposure: "Jordan shuts the door himself, and his dosimeter alarms. He is off tomorrow night, and benched when the week starts.",
};
export const STAYS = "Standing this night again won't undo it.";
export const FOLDED = "Something worse is already roped off, so this joins the same cleanup.";
export const HELD_IN: Record<AccidentKind, string> = {
  spill: "You kept Engineering open.",
  leak: "You kept the reactor hall open.",
  fire: "You kept the lights on.",
  exposure: "You kept Jordan out of that doorway.",
};
export function dayFixes(count: number): string {
  return `Day shift fixes ${count === 1 ? "one thing" : `${count} things`} you missed. ${count === 1 ? "It costs" : "They cost"} you points, not a room.`;
}
export const RESTART = "A reactor that has to be started again. Nobody is hurt.";
/** An earlier night's accident, on the turnover of a night that added nothing worse. */
export function stillShut(a: Accident): string {
  const what: Record<AccidentKind, string> = { spill: "Engineering is still roped off", leak: "The reactor hall is still closed", fire: "The parlor is still dark", exposure: "Jordan's badge is still at the lab" };
  return `${what[a.kind]}, from night ${a.night}.`;
}
export const NOTHING_LEFT = "Nothing. The day crew gets a quiet plant.";

/** On the card before a night: what an earlier night this week did to this one. */
export function overLine(a: Accident, cameraName: string): string {
  if (a.kind === "exposure") return "Jordan is off tonight while they read his badge. Tommy has the floor. He'll walk for a call, not for a hunch.";
  return `The ${cameraName.toLowerCase()} is roped off after night ${a.night}. The cleanup crew has that camera. Jordan is helping them, so his walks take longer.`;
}

/** Night 2 opens with Jordan on the radio. When he's off, it's Tommy. */
export const TOMMY_OPENER = {
  where: "18:00 · Control · Radio",
  title: "Tommy on the radio",
  face: "tommy" as const,
  lines: [
    { who: "tommy" as const, text: "Radio check. It's Tommy. The kid's home with his feet up, and he's hating it." },
    { who: "tommy" as const, text: "I've got the floor and the shop tonight. Tell me what's wrong and I'll run. Tell me you've got a feeling, and I'll finish my sandwich." },
  ],
};

/** The plant paper at the end of the rotation. */
export const HEADLINE: Record<AccidentKind, string> = {
  spill: "Engineering is roped off.",
  leak: "The reactor hall is shut.",
  fire: "The parlor is dark.",
  exposure: "Jordan is waiting on his badge.",
};

/** The lot at dawn, before the next week. */
export function dawnLeft(a: Accident | null, trip: boolean, quiet: boolean): string {
  if (a?.kind === "exposure") return "Jordan's locker is shut. His badge went to the lab in an envelope.";
  if (a) return `Past the gate, two people are carrying rope toward ${a.kind === "fire" ? "the café" : a.kind === "spill" ? "Engineering" : "the reactor hall"}.`;
  if (trip) return "For a few hours this week you could hear birds from here. A plant shouldn't be that quiet.";
  if (quiet) return "Nothing is roped off. Nobody is running. It's the best view on the site.";
  return "";
}
