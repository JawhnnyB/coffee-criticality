/**
 * The words for each week's pair (pairs.ts): the first half by day, what you hear on the first three nights, what the
 * last night does, and the day week after. A week's own accident is ownWords.ts. Voices and histories: docs/characters.md. Drafts for the owner
 * (docs/decisions-pending.md).
 *
 * House rules, checked by scripts/aftermath.test.mjs: no exclamation marks, no dashes; Holt's lines never hold a time
 * or a number that changes, so each has one Colt version (coltVoice.ts); the painted brief holds a 48-letter title,
 * 102 letters of Holt and 68 of each item, with no accents.
 */
import type { Line, NpcId } from "../content";
import type { SiteKind } from "../plantLoops";

/** `speaker` and `note`: something you can see from where you stand, and what is written on it. */
export type Said = [text: string, mood?: Line["mood"], speaker?: string, note?: string][];

/** One you called in time. It still reached Monday morning: one job, one person, and it is over. Neither answer is wrong. */
export interface Clean {
  brief: { title: string; holt: string };
  /** On Monday's list. */
  shut: string;
  tell: string;
  /** What they say. For a pair, it follows their thanks. */
  lines: Said;
  /** Put right while you stand there. */
  yes: { label: string; reply: string };
  /** Left until tomorrow. */
  no: { label: string; reply: string };
}

/** What every last night's accident needs, whatever is behind it. */
export interface SpillWords {
  /** Why it happened. Plain cause and effect. */
  why: string;
  /** On the turnover: missed, and called in time. */
  out: string;
  kept: string;
  brief: { title: string; holt: string };
  /** "From your last night: ..." */
  cause: string;
  shut: string;
  still: string;
  open: string;
  tell: string;
  back: string;
  /** The Monday after, when you missed it. They say what happened (and their half, if they had one), then ask for yours. */
  rope: {
    lines: Said;
    /** What you can say when you let the first half go. */
    own?: string;
    owned: string;
    dodge: string;
    dodged: string;
    again: string;
    late: string;
    after: { owned: string; dodged: string };
  };
  during: Partial<Record<NpcId, string>>;
  mended: Partial<Record<NpcId, { owned: string; slow: string }>>;
  /** Two small things on the floor each day it lasts: mid-morning and early afternoon. */
  events: [string, string];
  again: string;
  headline: string;
  dawn: string;
  clean: Clean;
}

export interface PairWords extends SpillWords {
  /** The first half. Week 1 has none: valve 14 is Monday's own job. */
  seed: null | {
    goal: string;
    lines: Said;
    speak: { label: string; reply: string };
    let: { label: string; reply: string };
  };
  /** Jordan on the radio, nights 1 to 3, when nobody fixed it. It gets worse. */
  whispers: [string, string, string];
  /** The last night, when somebody did. */
  held: string;
  /** On the card before each night. */
  hand: { left: string; unseen: string; fixed: string };
  rope: SpillWords["rope"] & { own: string };
  /** When it stopped: because of the day, or because of the camera. */
  thanks: { fixed: string[]; caught: string[] };
}

type Per = Record<SiteKind, string>;

// ---------------------------------------------------------------------------------------------------------------

const VALVE: PairWords = {
  why: "Packing that weeps is packing that's wearing out. Every day at pressure opens it a little more.",
  seed: null,
  whispers: [
    "There's a drip tray under valve 14. Was that always there?",
    "Tray under 14 was half full. I put it in the log.",
    "Emptied the tray under 14 twice tonight. It's getting quicker.",
  ],
  held: "I went by valve 14 just to look at it. Bone dry. That was you, on Monday.",
  hand: {
    left: "You saw valve 14 weeping and said nothing. It gets a little worse every night.",
    unseen: "Valve 14 is weeping, and nobody wrote it up. It gets a little worse every night.",
    fixed: "You spoke up about valve 14. Tommy repacked it, and it's dry.",
  },
  out: "The water gets under the door. Engineering will be roped off when the day crew comes back.",
  kept: "It never gets past the door. Engineering shuts for Monday morning, not for the week.",
  clean: {
    brief: { title: "It stopped at the door.", holt: "Holt: You called valve 14 before it got in. The doorway is roped off this morning. See Tommy." },
    shut: "Engineering's doorway is wet. Tommy wants a second name on it.",
    tell: "Sign off the doorway with Tommy",
    lines: [["The doorway's dry, and the smears came back clean. I want a second name on the survey before I take the rope down."]],
    yes: { label: "Hand me the sheet.", reply: "Two names. That's how it should've been on Tuesday, when I walked past it. Okay. Rope's down." },
    no: { label: "Check it once more tomorrow, to be sure.", reply: "Yeah. No harm in that. The rope can stay up a day. I'll sleep better." },
  },
  brief: { title: "Valve 14 let go.", holt: "Holt: It reached Engineering. I have read that Monday's log. Tommy is at the rope. See him before me." },
  cause: "valve 14 let go",
  shut: "Engineering is roped off. Marcus and Priya are in the break room.",
  still: "Engineering is still roped off. Tommy still has no start time.",
  open: "Engineering is open again. Go and stand in it.",
  tell: "Tell Tommy what you saw",
  back: "Look in on Engineering",
  rope: {
    lines: [
      ["You know which valve this is, boss?"],
      ["Fourteen. I walked past it on Tuesday with my hands full, and I told myself I'd come back. That's my half."],
      ["There's days of buildup on it, so I wasn't the only one who walked by. What's your half?", "sharp"],
    ],
    own: "I saw it on Monday and didn't say. Then I missed it on the camera.",
    owned: "Okay. That was ten minutes and a wrench, and we both walked past it. Now I know where to stop cutting. You can have the room tomorrow.",
    dodge: "It should all be in the log.",
    dodged: "The log's got a blank where that goes. Okay. We cut all of it, then. That's Thursday.",
    again: "Still cutting floor. If there's something you want to tell me, I can stop cutting.",
    late: "That's what I needed. Okay, boys, stop cutting. Better today than Thursday. Thank you for coming back.",
    after: { owned: "You were right about when it started. It's coming up clean.", dodged: "Can't stop, boss. Still cutting." },
  },
  thanks: {
    fixed: [
      "That packing you told me about. I opened it up, and there was nothing left of it. Another week, and it lets go right outside Engineering.",
      "Instead it was ten minutes and a wrench, and I got to have a weekend. I sat on my own porch. Thank you.",
    ],
    caught: [
      "You caught 14 on the camera. I'd walked past it on Tuesday and told myself I'd come back, so half of that was mine.",
      "Ten more minutes and I'm cutting up Engineering's floor all week. Thank you.",
    ],
  },
  during: {
    mabel: "I've seen that floor dug up twice, love. Both times, somebody knew before they said.",
    holt: "Priya needed a desk, so she has mine. I am standing. I am told it is good for me.",
    elena: "Two engineers in the break room, and one table. Nobody goes past the rope alone. That includes me.",
    marcus: "I left a mug in there. I keep thinking about it. It's the wrong thing to be thinking about.",
    priya: "My core map is on the other side of that rope. I know it by heart, and I still want to go and look at it.",
    jordan: "Marcus and Priya are working in the break room. It's so quiet in there. I've been eating lunch in the hall so I don't bother them.",
  },
  mended: {
    tommy: {
      owned: "See the new square of floor by the door? It'd be the whole room if you hadn't told me when it started.",
      slow: "Floor's done. Half of it's new. Three days, because I didn't have a time.",
    },
    priya: {
      owned: "My desk is right where I left it. There's one new square of floor by the door, and I keep walking around it.",
      slow: "I have my desk back. It smells of new floor. Three days. I hadn't known how much I think with that window.",
    },
    marcus: { owned: "I have my desk back. My mug was fine. They'd surveyed it, and there was a tag on it with somebody's initials.", slow: "I have my desk back. Three days. I did my best work of the year on that break room table, and I resent it." },
  },
  events: ["PA: Engineering stays closed. Boots and badges at the rope.", "Tommy's crew carries out six yellow bags. Nobody asks."],
  again: "PA: Engineering is open.",
  headline: "Engineering is roped off.",
  dawn: "Past the gate, two people are carrying rope toward Engineering.",
};

const FAN: PairWords = {
  why: "A big transformer gets rid of its heat through its fans. Lose enough of them, and the oil cooks.",
  seed: {
    goal: "Look in on Tommy",
    lines: [
      ["Not now, boss. The school called. My kid's been in a fight, and I'm standing here reading a work order.", "tired"],
      ["It's a cooling fan on the main transformer. One of five. It's noisy. I'll get to it.", "tired"],
      ["Just give me an hour, all right?", "tired"],
    ],
    speak: {
      label: "Take your hour. I'll walk the card over to Elena now.",
      reply: "...Yeah. Okay. Thanks. I'd have sat on that all week and told myself it was only one fan.",
    },
    let: { label: "Take all the time you need. It's one fan.", reply: "Thanks, boss. I appreciate that." },
  },
  whispers: [
    "Yard's louder than usual. One of the transformer fans is grinding.",
    "That fan's stopped now. The one next to it sounds rough.",
    "Three fans down on the big transformer. You can feel the heat from the fence.",
  ],
  held: "All five fans are running out here. The new bearing went in the same day.",
  hand: {
    left: "One fan was grinding on the big transformer. The work order stayed on Tommy's bench, under his lunch.",
    unseen: "Tommy had a bad day, and the fan's work order stayed on his bench. Nobody picked it up.",
    fixed: "You spoke up about the fan on the big transformer. It has a new bearing.",
  },
  out: "The main transformer burns. The parlor will be dark when the day crew comes back.",
  kept: "You keep the transformer. The parlor's off on Monday morning while they swap the fans.",
  clean: {
    brief: { title: "We kept the transformer.", holt: "Holt: You saw the smoke before the fire. Tommy is swapping fans this morning. Thank you." },
    shut: "The parlor is off this morning while Tommy swaps the fans.",
    tell: "Find Tommy by the parlor",
    lines: [["Last fan's going in now. I could close the breaker, or I could leave her unloaded till tomorrow and listen to the fans. What do you think?"]],
    yes: { label: "Lights on. Mabel's waiting.", reply: "Okay. Stand back from the switch for me. ...There they go." },
    no: { label: "Listen to her till tomorrow.", reply: "Yeah. I'd feel better. One quiet night, and then we'll load her up." },
  },
  brief: { title: "We lost a transformer.", holt: "Holt: The main transformer burned on nights. Nobody was near it. Tommy needs to hear from you." },
  cause: "the main transformer burned",
  shut: "The parlor has no power until the transformer's replaced.",
  still: "The parlor is still dark. Tommy still has no start time.",
  open: "The parlor has its lights back.",
  tell: "Tell Tommy what you saw",
  back: "See the parlor lit again",
  rope: {
    lines: [
      ["Don't bother with the switch in there. It's not the bulb.", "wry"],
      ["It was one fan. The work order sat on my bench since Wednesday, under my lunch. My kid's fine, by the way. That's my half."],
      ["I might save some of the fans if I know how long they cooked. What have you got?"],
    ],
    own: "I saw that fan grinding, and I let it go. Then I missed the smoke.",
    owned: "Okay. Then most of the fans are fine, and that's a day, not three. I asked you for an hour, and you were being kind. I know that. We've both got to be better at it.",
    dodge: "I couldn't tell you.",
    dodged: "Okay. New fans, then. That's Thursday.",
    again: "New fans are on order. I can cancel till noon. Anything you want to tell me?",
    late: "Good. I'll cancel the fans. Thanks for coming back, boss. I'd stopped asking.",
    after: { owned: "Fans are good. You were right about the time.", dodged: "Can't talk, boss. Crane's here." },
  },
  thanks: {
    fixed: [
      "That fan of yours. We opened it up, and the bearing had turned blue. That's heat. That transformer had about a week left in it.",
      "I was somewhere else that day, and you weren't. Thank you.",
    ],
    caught: [
      "That transformer you called. The work order was on my bench, under my lunch. I asked you for an hour, and I took a week.",
      "We lost some fans, and we kept the transformer. You know how long it takes to get one of those? Two years. Thank you, boss.",
    ],
  },
  during: {
    mabel: "My parlor's dark, love. I've had people in here all morning, not playing anything. They just wanted to sit with somebody.",
    holt: "Nobody was standing near it. I have asked four people, and I have had the same answer from each, and I am going to ask a fifth.",
    elena: "We're down to one offsite source until Tommy's done, so both diesels are protected. I can hear every truck that goes by the yard.",
    marcus: "We're designed for one transformer down. I've checked it four times. I don't know why I thought it'd be different the fourth time.",
    priya: "The core makes decay heat whether the lights are on or not. So the pumps get the power first, and the parlor waits.",
    jordan: "I went and stood in the parlor for a second. It's so weird with everything off. You can hear the building.",
  },
  mended: {
    mabel: {
      owned: "Listen to that. Every machine at once. Tommy says that was your doing, love.",
      slow: "Listen to that. Every machine at once. I'd never noticed how much I like the noise.",
    },
    tommy: { owned: "Spare's in, and I kept the old fans. That was you, boss.", slow: "Spare's in. New fans. The old ones might've been fine. I'll never know." },
  },
  events: ["The lights dip and come back. Everybody in the room looks up, and nobody says anything.", "A truck backs across the lot with a transformer on it, very slowly."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "The parlor is dark.",
  dawn: "Past the gate, two people are carrying rope toward the café.",
};

const GAUGE: PairWords = {
  why: "The gauge was stuck, so the tank looked fine while it filled. When it ran over, the water came up through the floor drains.",
  seed: {
    goal: "Hear Mabel out",
    lines: [
      ["Sit a minute. It's probably nothing."],
      ["Somebody was saying the radwaste tank's been at sixty percent since Sunday. All that water going in, and it hasn't moved a hair."],
      ["In my day, a level that didn't move was a gauge that was stuck. But I've been out two years, love. Don't quote me.", "soft"],
    ],
    speak: {
      label: "I'm going to quote you. Somebody should sound that tank today.",
      reply: "Well. All right, then. Tell them Mabel Quinn said so. Tell them how long I ran the place.",
    },
    let: { label: "It's a new gauge. I'm sure they've got it.", reply: "I'm sure they have. Drink up. It's getting cold." },
  },
  whispers: [
    "Radwaste holdup tank still says sixty percent. Same as yesterday. Same as Sunday.",
    "I knocked on the side of the holdup tank. It sounds fuller than sixty.",
    "There's water standing in the floor drain by the break room. I've never seen that before.",
  ],
  held: "They sounded the holdup tank by hand. Ninety-four percent, and the indicator said sixty. Tell Mabel she was right.",
  hand: {
    left: "Mabel thought the waste tank's gauge was stuck. It was left at that.",
    unseen: "Mabel thinks the waste tank's gauge is stuck. She's told everyone not to quote her.",
    fixed: "Somebody listened to Mabel. They sounded the waste tank, found it nearly full, and pumped it down.",
  },
  out: "The drains back up. The break room will be roped off when the day crew comes back.",
  kept: "The drains hold. The break room shuts on Monday morning while they decon one corner.",
  clean: {
    brief: { title: "The drains held.", holt: "Holt: You saw the water before it backed up. They are checking one corner this morning. Thank you." },
    shut: "The break room is shut this morning. One wet corner.",
    tell: "Talk to Mabel",
    lines: [["They've one corner to decon, and they want somebody to say where the water stopped. You were looking at it, love."]],
    yes: { label: "It stopped at the drain. I'll show them.", reply: "Go on, then. Stay behind the boundary, and point. ...There. That's them surveying it now." },
    no: { label: "Let them do the whole room.", reply: "I'd have said the same, when I ran the floor. They can eat in here till tomorrow." },
  },
  brief: { title: "The break room is roped off.", holt: "Holt: The waste tank ran over and came up through the drains. Mabel had known. She wants to see you." },
  cause: "the waste tank ran over",
  shut: "The break room is roped off. The floor is contaminated.",
  still: "The break room is still roped off. Nobody knows how long it ran.",
  open: "The break room is open again. Go and sit in it.",
  tell: "Tell Mabel what you saw",
  back: "Sit in the break room again",
  rope: {
    lines: [
      ["I had it, love. I had it on Tuesday, and I told everybody not to quote me.", "tired"],
      ["Forty years I've told people to say it out loud. And I whispered it over a cup of tea, so nobody could be annoyed with me. That's my half."],
      ["They're asking how long it ran. I'd like to give them something better than a guess. What did you see?", "soft"],
    ],
    own: "You told me, and I let it go. Then I missed the water.",
    owned: "There. That was hard, and you did it anyway. They'll have it open tomorrow. I'm putting one mark on the wall for the pair of us.",
    dodge: "It'll be on the board.",
    dodged: "I expect so. That's what I said about the gauge.",
    again: "They're still guessing how long it ran, love. So am I.",
    late: "Thank you. I'd rather have it late than not have it. I'll walk it over to them myself.",
    after: { owned: "I walked your time over there myself. They wrote it down, and they said thank you.", dodged: "Drink your tea, love. It's all right." },
  },
  thanks: {
    fixed: [
      "They sounded that tank because of you. Ninety-four percent, and a gauge that swore it was sixty.",
      "I'd told everybody not to quote me, and you wouldn't let it lie. That's the kindest thing anyone's done for me since I retired, love.",
    ],
    caught: [
      "You saw the water before it got to the drains. I'd known since Tuesday, and I said it so quietly that nobody had to do anything.",
      "There's a mark on the wall for yours. I've left a space next to it for mine.",
    ],
  },
  during: {
    holt: "I was asked where the shift would eat. I had not known that they ate in there. I ought to have known where they eat.",
    elena: "It came up through a floor drain, so we're surveying every drain on that side. Eat at Mabel's. Sit down while you do it.",
    tommy: "The drains all run to the one sump. So when the tank backs up, it comes out at the lowest one, and that's the break room.",
    marcus: "It said sixty percent for a week. A real level moves a little. I look at trends for a living, and I didn't see it, either.",
    priya: "I keep walking to the break room, and stopping at the rope, and walking back. I've done it four times today.",
    jordan: "My mug's in there. It's just a mug. Somebody at my old place gave it to me, before. Honestly, I'm fine.",
  },
  mended: {
    jordan: {
      owned: "My mug made it. They frisked it and everything. I washed it anyway. I washed it, like, twice.",
      slow: "They had to throw my mug out. It's okay. It was contaminated. It's a rule. ...It was a good mug.",
    },
    mabel: {
      owned: "They've got their room back. I've been thinking about it, love. It's not enough to say it. You've got to say it to somebody who can fix it.",
      slow: "They've got their room back. Three days. That's two of us who knew better, love, and I've been at it longer.",
    },
  },
  events: ["PA: The break room is closed. Please use the café.", "Two people in yellow coveralls come out of the break room and get frisked, one hand at a time."],
  again: "PA: The break room is open.",
  headline: "The break room is shut.",
  dawn: "Past the gate, two people are carrying rope toward the break room.",
};

const DOOR: PairWords = {
  why: "The bad latch was on the round sheet, and the sheet was signed without being read. A door that won't latch drifts open.",
  seed: {
    goal: "Catch Jordan before he goes home",
    lines: [
      ["Hey. Round sheet's on the clipboard. It's signed.", "tired"],
      ["Door 5, aux side. Latch sticks. Needs a shove. And under it, in a hurry: J. Peck.", "even", "On the sheet", "DOOR 5\nlatch sticks\n\nJ. Peck"],
      ["I'm going to go home and sleep for, like, a week.", "tired"],
    ],
    speak: {
      label: "You signed under a line about door 5. Did you read it?",
      reply: "...No. I didn't. I said I'd never do that again, and I did it on a Wednesday. Thank you. I'm going to go check that door right now.",
    },
    let: { label: "Go to bed. You look worn out.", reply: "Thanks. I'm so tired. I'll see you tonight." },
  },
  whispers: [
    "Door 5 needed a shove to latch. So I shoved it.",
    "Shoved door 5 again. I'll write it up when I get a minute.",
    "Door 5 was open an inch. I leaned on it till it clicked.",
  ],
  held: "Door 5 latches now. New one. I check it on the way out, and then I check it on the way back.",
  hand: {
    left: "Jordan signed under a line about door 5. You saw it, and he went home to bed.",
    unseen: "Jordan signed his round sheet without reading the line about door 5.",
    fixed: "Somebody read the line about door 5. It has a new latch.",
  },
  out: "Jordan shuts the door himself, and his dosimeter alarms. He'll be out of the plant when the day crew comes back, until his dose is known.",
  kept: "You call it before Jordan gets there. They'll still read his badge on Monday morning, to be safe.",
  clean: {
    brief: { title: "Nobody touched the door.", holt: "Holt: You called the radiation door before Jordan reached it. They are reading his badge anyway." },
    shut: "Jordan is at Mabel's this morning while they read his badge.",
    tell: "Sit with Jordan",
    lines: [["They're reading my badge anyway, since I was close. It'll be nothing. Could you just talk to me about something normal?"]],
    yes: { label: "How's the plant? Unit 2?", reply: "It needs a bigger pot. I've been putting it off, because what if I break the roots? ...Oh, hey. That's the lab. I'm clear." },
    no: { label: "Take the whole day. Nobody minds.", reply: "Really? Okay. Yeah. I didn't sleep much. Thank you." },
  },
  brief: { title: "Jordan is off the floor.", holt: "Holt: He shut a radiation door himself, and his dosimeter alarmed. He is well. See him before me." },
  cause: "a radiation door swung open",
  shut: "Jordan is at Mabel's until his badge is read.",
  still: "Jordan is still at Mabel's. Nobody has said when the door opened.",
  open: "Jordan's badge came back low. He's on the floor again.",
  tell: "Tell Jordan what you saw",
  back: "See Jordan back on the floor",
  rope: {
    lines: [
      ["Hey. I'm okay. Everybody keeps looking at me like I'm not.", "wry"],
      ["Door 5. It was on my own round sheet, and I signed it without reading it. Then it swung open, and I went and shut it, with my dosimeter alarming. That's my half."],
      ["I'm under the limit. I just can't go back in till they've worked out how long it was open. What did you see?"],
    ],
    own: "I saw that line on your sheet and didn't say. Then I missed the door.",
    owned: "Okay. That's the number they need. I can be back out there tomorrow. And thanks for saying it to me, and not to somebody else.",
    dodge: "It was a busy night.",
    dodged: "Yeah. No, sure. I'll tell them what I've got.",
    again: "Still out. They've got to assume my whole shift, since nobody knows when the door opened.",
    late: "Oh. Okay. Thank you. You didn't have to come back and say that. I'm glad you did.",
    after: { owned: "They've got the time. I'm just waiting on the badge now.", dodged: "It's fine. I'm just waiting on the badge." },
  },
  thanks: {
    fixed: [
      "That latch. They took it apart, and the spring was in two pieces. It would've swung open some night when I was tired, and I'd have gone and shut it.",
      "You asked me if I'd read it. I hated that so much. Thank you.",
    ],
    caught: [
      "Door 5. You called it, and I was maybe two minutes from walking over and shutting it myself.",
      "It was on my own sheet, and I'd signed it blind. I'd told everybody I'd never do that again. So. Thank you.",
    ],
  },
  during: {
    mabel: "I gave Jordan the last pastry, and he ate it right in front of me. He's rattled, love.",
    holt: "I have read Jordan's badge number more often today than my own. He did right. I would rather he had not needed to.",
    elena: "I'm walking Jordan's rounds till his badge is back. He never mentioned how many stairs there are.",
    tommy: "Kid saw the door open, and he just went and shut it. I'd have done the same. That's what bothers me.",
    marcus: "Jordan's number is low. Well under. I checked it twice, and then I checked it again.",
    priya: "Time, distance, shielding. He gave up two of the three to shut a door, so that nobody else would walk past it. I made him some tea.",
  },
  mended: {
    jordan: {
      owned: "Badge came back low. They read it fast once they had your time. I'm allowed near doors again.",
      slow: "Badge came back low. It took them till yesterday, since they had to assume my whole shift. It's fine. I'm fine.",
    },
  },
  events: ["PA: Rounds are running late this morning. Elena has them.", "The dosimetry lab calls the café. Everybody goes quiet. It's about something else."],
  again: "PA: Jordan has rounds this morning.",
  headline: "Jordan is waiting on his badge.",
  dawn: "Jordan's locker is shut. His badge went to the lab in an envelope.",
};

const HOT: Per = { pwr: "pump seal", bwr: "pump seal", pebble: "blower seal", msr: "freeze valve air" };
const HOT_WHY: Per = {
  pwr: "The pump seal was running hot, and the sheet said it was cool. Hot seals wear, and then they leak.",
  bwr: "The pump seal was running hot, and the sheet said it was cool. Hot seals wear, and then they leak.",
  pebble: "The blower's water seal was running hot, and the sheet said it was cool. Hot seals wear, and then water gets into the helium.",
  msr: "The freeze valve's cooling air was hot, and the sheet said it was cool. Without cold air, the plug melts.",
};

const SWAPPED = (site: SiteKind): PairWords => ({
  why: HOT_WHY[site],
  seed: {
    goal: "Read back Elena's numbers",
    lines: [
      ["My daughter's got a fever. My sister just called. I'm nearly done here.", "tired"],
      [`${HOT[site][0].toUpperCase()}${HOT[site].slice(1)}: 83 °C.`, "even", "On the printout under her hand", "83 °C"],
      [`Reactor side, all normal. The ${HOT[site]} is at thirty-eight degrees. That's the last one, and then I'm going home.`, "tired"],
    ],
    speak: {
      label: "The printout says eighty-three. You wrote thirty-eight.",
      reply: "...I did. I had the phone on my shoulder. Thank you. I'm getting that looked at now, and then you're going to make me go home.",
    },
    let: { label: "Thirty-eight. Got it. Go home to her.", reply: "I'm going. Thank you." },
  },
  whispers: [
    "The reactor hall's warmer than last week. Is that just me?",
    "Still warm in the hall. The sheet says thirty-eight. It doesn't feel like thirty-eight.",
    "I put my hand near the pipe by the hall door. Then I took it away again.",
  ],
  held: "Hall's cool again. They shifted to the spare cooler the same day. Elena's kid is fine, too. She sent me a drawing.",
  hand: {
    left: "Elena wrote 38 where the printout said 83. Her daughter was sick, so it was left at that.",
    unseen: "Elena wrote up the reactor side with her daughter sick at home. Nobody read it back to her.",
    fixed: "Elena's 38 was an 83. Somebody read it back, and it's been put right.",
  },
  out: "It gets past one barrier, and the building holds it. The reactor hall will be shut when the day crew comes back.",
  kept: "The building holds all of it. The reactor hall shuts on Monday morning while they wipe up.",
  clean: {
    brief: { title: "It stopped at one barrier.", holt: "Holt: You called it early, and the next barrier was never needed. The hall is shut this morning." },
    shut: "The reactor hall is shut this morning for one last survey.",
    tell: "Walk the survey with Elena",
    lines: [["There's one last survey to walk before I open it. I'd like it to be two of us. I don't trust my own reading this week."]],
    yes: { label: "I'll read the meter. You write it down.", reply: "And then you read back what I wrote. ...Yes. We both agree. Open the door." },
    no: { label: "You're worn out. Let's do it tomorrow.", reply: "...Yes. I am. That's how this started. Tomorrow, then." },
  },
  brief: { title: "The reactor hall is closed.", holt: "Holt: A barrier failed on nights, and the building held it. Elena is at the hall door. See her first." },
  cause: "a barrier failed at the reactor",
  shut: "The reactor hall is roped off. Go around through Engineering.",
  still: "The reactor hall is still shut. Elena still has no start time.",
  open: "The reactor hall is open again. Go and stand in it.",
  tell: "Tell Elena what you saw",
  back: "Walk the reactor hall again",
  rope: {
    lines: [
      ["The hall's closed. Everybody's out, and everybody's fine. I counted twice, because I don't trust my counting this week."],
      ["It read eighty-three, and I wrote down thirty-eight. I looked right at it. That's my half."],
      ["I need to know how long it ran before I can say how much there is to clean. What did you see?"],
    ],
    own: "I saw both numbers and let you go home. Then I missed it.",
    owned: "Thank you. Then I know where to stop, and we can open the door tomorrow. I've asked Dale to read back everything I write for a month. I'd like you to do it, too.",
    dodge: "It should be on the board.",
    dodged: "The board has the alarm. It doesn't have the start. All right. We'll clean as if it ran all night. Thursday.",
    again: "We're cleaning as if it ran all night. If you know when it started, it still helps.",
    late: "Thank you for coming back to say it. That can't have been easy. We'll have it open tomorrow.",
    after: { owned: "You were right about when it started. We're nearly done in there.", dodged: "Still cleaning. I'll find you when it's open." },
  },
  thanks: {
    fixed: [
      "That thirty-eight. It was eighty-three, and they had it apart by lunch. It was cracked most of the way through.",
      "You read my own number back to me when I'd have sworn it was right. And I got home before her fever broke. Thank you.",
    ],
    caught: [
      "You called the one at the reactor before it got anywhere. I drove in expecting a closed hall all week, and it's one small area by the pump.",
      "I'd written thirty-eight where it said eighty-three. I sat in the van for a minute before I came in. Thank you.",
    ],
  },
  during: {
    mabel: "Everybody's talking quietly this morning. They don't know they're doing it. It was always like this, love, after. Sit a minute.",
    holt: "I walked to the rope this morning and stood there. It did not help. I will do it again tomorrow.",
    tommy: "I've got four people suited up in there. I count them in, and I count them out.",
    marcus: "One barrier failed, and the next one held. That's the design. I've drawn it on a hundred slides, and I'd never needed it before.",
    priya: "There's always another barrier behind the one that fails. We've used one of them up, and I'd like it back.",
    jordan: "I keep walking up to that rope. I don't know what I'm checking. I just want to see the door open.",
  },
  mended: {
    elena: {
      owned: "The hall's open. We'd still be deconning it if you hadn't told me when it started.",
      slow: "The hall's open. Next time, I'd rather not have to guess.",
    },
  },
  events: ["PA: The reactor hall is closed. Please go around.", "Four people in white coveralls come out of the hall. Elena counts them, and writes it down."],
  again: "PA: The reactor hall is open.",
  headline: "The reactor hall is shut.",
  dawn: "Past the gate, two people are carrying rope toward the reactor hall.",
});

const THIRTY: PairWords = {
  why: "Fuel three days out of the core makes more than twice the heat of fuel thirty days out. One cooler couldn't keep up.",
  seed: {
    goal: "Check on Marcus before his board",
    lines: [
      ["Promotion board's tomorrow. I'm fine. I slept. ...I didn't sleep. I don't know why I said that.", "wry"],
      ["Fuel cools for 30 days, then goes in the pool. The plan, pinned up behind him, says 3.", "even", "On his sheet", "30 days"],
      ["That's the pool cooling, for the next load of spent fuel. One cooler's plenty. I did it in ten minutes."],
    ],
    speak: {
      label: "Your sheet says thirty days. The plan says three.",
      reply: "What. ...No. It's three. That's more than twice the heat. I'd have defended that in front of a room. Three. Thank you. I mean that.",
    },
    let: { label: "You've got your board tomorrow. I won't hold you up.", reply: "Right. Yes. Thanks. I'd like to go over my notes once more." },
  },
  whispers: [
    "Fuel pool deck's muggy. There's fog on the inside of the window.",
    "Pool's at forty-six degrees. It was forty yesterday. One cooler running.",
    "Fifty-two at the pool now. My glasses fogged up when I opened the door.",
  ],
  held: "Pool's cool, and both coolers are running. Marcus left a note on the panel. It says, thank you for checking.",
  hand: {
    left: "Marcus used thirty days, and the plan said three. You didn't want to rattle him before his board.",
    unseen: "Marcus did the pool sheet in ten minutes, the day before his board. Nobody checked it.",
    fixed: "You caught the thirty on Marcus's sheet. Both pool coolers are running.",
  },
  out: "The pool steams, and the vents carry it into Engineering. It'll be roped off until the air is checked.",
  kept: "The pool cools back down. Engineering shuts on Monday morning for one air sample.",
  clean: {
    brief: { title: "The pool only got warm.", holt: "Holt: You called the pool early. One air sample, and Engineering opens. See Marcus." },
    shut: "Engineering is shut this morning for one air sample.",
    tell: "Read the sample with Marcus",
    lines: [["There's one air sample to read. I've read it. I'd like you to read it without me telling you what it says."]],
    yes: { label: "It reads the same as outside.", reply: "That's what I had. I said nothing. Did you notice? I said nothing. Open the room." },
    no: { label: "Take a second sample tomorrow.", reply: "Two samples. Yes. I should have said that. I just wanted it to be over." },
  },
  brief: { title: "Engineering is closed. It is the air.", holt: "Holt: The fuel pool steamed on nights, and the vents carried it here. Marcus needs to hear from you." },
  cause: "the fuel pool overheated",
  shut: "Engineering is roped off. Marcus and Priya are in the break room.",
  still: "Engineering is still roped off. They're still sampling the air.",
  open: "Engineering is open again. Go and stand in it.",
  tell: "Tell Marcus what you saw",
  back: "Look in on Engineering",
  rope: {
    lines: [
      ["It's my number. I'd like to say that first, before anybody works it out."],
      ["I wrote thirty days. It was three. I'd been practicing sounding certain all week, and I'd got good at it. That's my half."],
      ["The air samples only mean something if we know how long it steamed. What did you see?"],
    ],
    own: "I saw the thirty and didn't say. Then I missed the steam.",
    owned: "Thank you. That's a number I can use. One day, then, not three. I got the promotion, by the way. I told them this morning that they could have it back. They said no.",
    dodge: "I'd have to check the log.",
    dodged: "The log has when it alarmed. I need when it started. No, it's fine. I'll assume the worst. I've had the practice.",
    again: "Still sampling. We've got to assume that it steamed all night. If you remember anything at all, I'd like to hear it.",
    late: "You came back. Okay. Thank you. I know what that takes. I've been doing it since Monday.",
    after: { owned: "Your time fits the samples. I checked it twice. It isn't that I didn't believe you.", dodged: "Still sampling. I've been sitting out here on a bucket. It seemed fair." },
  },
  thanks: {
    fixed: [
      "Three days, not thirty. I ran it both ways after you left. With one cooler that pool steams within the week, and the vents put it in Engineering.",
      "So I opened my board with it. My mistake, and who caught it. Nobody said anything for a second. Then one of them wrote something down, and smiled.",
    ],
    caught: [
      "You saw the pool steaming before I'd worked out why it would. It was my sheet. I wrote thirty, and it was three.",
      "I've written both numbers on my whiteboard, and your name. Thank you.",
    ],
  },
  during: {
    mabel: "Marcus has been in twice for a coffee he didn't drink. Be kind to that one, love.",
    holt: "I asked Marcus why it said thirty. He said he was in a hurry to look unhurried. I have been in that hurry.",
    elena: "The air's probably fine. But probably isn't a survey, so there's a rope.",
    tommy: "I've changed every filter between the pool and that room. Bagged them, tagged them, surveyed them. My hands smell like rubber gloves.",
    priya: "Warm pool, cold air, and you get fog, with a little of the pool in it. I've taught that. I'd never had it in my own desk drawer.",
    jordan: "They've got little air samplers humming all over Engineering. It's kind of nice. It sounds like a room full of fish tanks.",
  },
  mended: {
    marcus: {
      owned: "The air's clean. One day. I've left the three up on the whiteboard, and I've asked people not to wipe it off.",
      slow: "The air's clean. It was probably clean on Monday. We'll never know, and I find that I mind.",
    },
    priya: {
      owned: "The samples all came back clean. I got my desk back, and I wiped it down anyway.",
      slow: "I have my desk back. Three days of samples, all clean. I'd still rather have known.",
    },
  },
  events: ["PA: Engineering stays closed while the air is sampled.", "Six air samplers hum in an empty room. Priya changes the filter papers, and labels each one."],
  again: "PA: Engineering is open.",
  headline: "Engineering is roped off.",
  dawn: "Past the gate, two people are carrying rope toward Engineering.",
};

const WHERE: Per = { pwr: "on the steam line", bwr: "in the steam tunnel", pebble: "in the reactor cavity", msr: "by the charcoal beds" };
const DRIFT_WHY: Per = {
  pwr: "The monitor wasn't drifting. A steam generator tube had started to leak, and the reading was the first sign of it.",
  bwr: "The monitor wasn't drifting. A fuel rod had started to leak, and the steam was carrying it past the monitor.",
  pebble: "The monitor wasn't drifting. Something had started to leak in the cavity, and the reading was the first sign of it.",
  msr: "The monitor wasn't drifting. The charcoal beds had started to let gas through, and the reading was the first sign of it.",
};

const DRIFT = (site: SiteKind): PairWords => ({
  why: DRIFT_WHY[site],
  seed: {
    goal: "See what Priya's looking at",
    lines: [
      [`Look at this. The radiation monitor ${WHERE[site]} has crept up three days running.`],
      ["It can't be right. Nothing in my map says it should. And it's a very old monitor."],
      ["I think it's drifting. What do you think?"],
    ],
    speak: {
      label: "What if the monitor's right and the map's wrong?",
      reply: "Then I've been explaining away the only thing out there that's actually looking. ...Yes. All right. Let's go and get a survey.",
    },
    let: { label: "You know that core better than anyone.", reply: "That's kind. I'll put in a request for a new monitor." },
  },
  whispers: [
    "Area monitor 4's up a hair. Priya says it's drifting.",
    "Up again tonight. Do instruments usually drift the same way every time?",
    "That monitor's doubled since Monday. I've started writing it on my hand.",
  ],
  held: "Area monitor 4's back down to normal. It turns out there was never anything wrong with it.",
  hand: {
    left: "A monitor had crept up three days running. It was put down to old age.",
    unseen: "A radiation monitor has been creeping up all week. Priya thinks it's drifting.",
    fixed: "Priya's old monitor was right. They found the leak while it was tiny.",
  },
  out: "It gets into the air of the reactor hall. The hall will be shut when the day crew comes back.",
  kept: "It never reaches the air. The reactor hall shuts on Monday morning while Priya measures it.",
  clean: {
    brief: { title: "You believed the old monitor.", holt: "Holt: You called it while it was small. Priya is measuring the hall this morning. She wants company." },
    shut: "The reactor hall is shut this morning. Priya is measuring it.",
    tell: "Measure the hall with Priya",
    lines: [["I've one reading left to take. I know what I want it to say, so I'd rather you took it."]],
    yes: { label: "Don't tell me what you're hoping for.", reply: "I won't. ...That's it. That's exactly it, and I didn't say a word. The hall's open." },
    no: { label: "Leave it a day, and see if it holds.", reply: "Yes. If it's still true tomorrow, I'll believe it. I'd like to believe it today." },
  },
  brief: { title: "The old monitor was right.", holt: "Holt: It leaked on nights, and the reactor hall is shut. Priya is at the hall door. She asked for you." },
  cause: "the old monitor was right",
  shut: "The reactor hall is roped off. Go around through Engineering.",
  still: "The reactor hall is still shut. They're counting the whole night.",
  open: "The reactor hall is open again. Go and stand in it.",
  tell: "Tell Priya what you saw",
  back: "Walk the reactor hall again",
  rope: {
    lines: [
      ["I had a reading that I didn't like, so I found a reason not to believe the instrument."],
      ["I teach people not to do that. I have a whole lesson about it. That's my half."],
      ["If I know when it started, I can work out how far it traveled. What did you see?"],
    ],
    own: "I told you that you knew best. Then I missed it on the camera.",
    owned: "Good. Then I can work out the release this morning, and we'll have the hall open tomorrow. I'm going to teach this one. With both our names in it.",
    dodge: "Maybe the camera was drifting.",
    dodged: "That's exactly what I said. All right. We'll count the whole night. Thursday.",
    again: "We're still counting as if it leaked all night. It's careful, and it's slow. I'd rather have a real number.",
    late: "Thank you. That's a real number, and I'll take it over careful any day. Tomorrow, then.",
    after: { owned: "Your time was good. The numbers closed on the first try.", dodged: "Still counting. It takes a long time when you don't know where to start." },
  },
  thanks: {
    fixed: [
      "We took a survey, and that old monitor was right to the last digit. I'd already filled out the work request to replace it.",
      "You asked me one question, and it kept that hall open. I've torn up the request. I stop and look at it now, on my way past.",
    ],
    caught: [
      "You called it while it was still small. I'd been calling it drift since Wednesday.",
      "I went back through the readings. It told me every single day. Thank you for listening when I wouldn't.",
    ],
  },
  during: {
    mabel: "Priya's angry with herself. She's been in twice, and both times she wiped down my counter. I let her.",
    holt: "An instrument told us the truth for a week, and we ordered a replacement. I signed the order. I did not ask why.",
    elena: "Nobody's hurt, and nobody got any dose to speak of. I keep telling people that, and I think I'm telling myself.",
    tommy: "That monitor's been up there since before I started. I cleaned the lens on it this morning. Felt like I owed it something.",
    marcus: "Priya asked me to check her calculation. She's never once asked me. I'd imagined that I'd enjoy it.",
    jordan: "I'd been writing that number on my hand every night. I should've called somebody. I had the number.",
  },
  mended: {
    priya: {
      owned: "The hall's open, and it only took me the morning, because I had a start time. Thank you.",
      slow: "The hall's open. Three days, because I didn't have a start time, and I didn't like to guess.",
    },
  },
  events: ["PA: The reactor hall is closed. Please go around.", "Priya comes out, reads the old monitor, writes it down, and goes back in."],
  again: "PA: The reactor hall is open.",
  headline: "The reactor hall is shut.",
  dawn: "Past the gate, two people are carrying rope toward the reactor hall.",
});

const RAG: PairWords = {
  why: "The rag filled up, and the drip kept coming. He walked through it on his rounds, and his boots carried it down the hall.",
  seed: {
    goal: "See what Tommy's up to",
    lines: [
      ["I'm counting the days now, boss. It's up on the wall and everything.", "wry"],
      ["A rag, tied around a flange. It's wet.", "even", "Behind him"],
      ["That? That's a drip. Fixing it's a clearance, and a crawl, and a week of not being able to climb stairs. It can wait for somebody younger.", "tired"],
    ],
    speak: {
      label: "If I'd tied that rag, what would you have said to me?",
      reply: "...I'd have said a lot. All right. Hang the lock with me. You crawl, and I'll talk you through it. I know. I know.",
    },
    let: { label: "It's one drip. Mind your knees.", reply: "Thanks, boss. I'll get to it." },
  },
  whispers: [
    "There's a rag tied on a flange down by the shop. Is that a Tommy thing?",
    "Somebody changed the rag on that flange. The old one's in the trash, soaked. That should've gone in radwaste.",
    "There's a wet patch by the shop door. It wasn't there an hour ago.",
  ],
  held: "No rag on that flange tonight. No drip, either. New gasket. Tommy went in himself, bad knees and all.",
  hand: {
    left: "Tommy tied a rag around a leaking flange. You told him to mind his knees.",
    unseen: "There's a wet rag tied around a flange by the shop. Nobody has said anything.",
    fixed: "Somebody said something about Tommy's rag. The flange has a new gasket, and it's dry.",
  },
  out: "Those are Tommy's boots. He'll be out of the plant when the day crew comes back, until he's been surveyed and cleared.",
  kept: "It's one hallway, and it's clean by dawn. They'll still survey Tommy on Monday morning.",
  clean: {
    brief: { title: "One hallway. No further.", holt: "Holt: You called the boot prints early. They are surveying Tommy this morning. He is not happy." },
    shut: "Tommy is at Mabel's this morning until they've surveyed his boots.",
    tell: "Keep Tommy company",
    lines: [["They want to do a whole body count anyway. I feel fine. I just want to get back to the shop. Tell them I can go, would you?"]],
    yes: { label: "Get the count first. I'll wait with you.", reply: "...Yeah. Okay. You're right. That's what I'd tell Wes. ...There, see? Clean. Come on, walk me back over." },
    no: { label: "Take the day. Let them look at your knees, too.", reply: "You sound like my kid. Fine. One day. They can look at both of them." },
  },
  brief: { title: "Tommy is off the floor.", holt: "Holt: He walked through a leak he had hidden, and he told me so himself. He is well. See him first." },
  cause: "a hidden leak tracked down the hall",
  shut: "Tommy is at Mabel's until he's been cleared.",
  still: "Tommy is still at Mabel's. They're surveying every floor he walked.",
  open: "Tommy is cleared. He's back in the shop.",
  tell: "Tell Tommy what you saw",
  back: "See Tommy back in the shop",
  rope: {
    lines: [
      ["They took my boots, boss. Twenty-eight years, and I'm sitting here in paper booties.", "wry"],
      ["I tied a rag on it. Me. I've sent guys home for that. I thought, it's not my problem in a few months, and I tied a rag on it. That's my half."],
      ["They've got to survey every floor I walked on, back to when it started. What did you see?"],
    ],
    own: "I saw the rag and let you have it. Then I missed the prints.",
    owned: "Okay. Then it's one hallway, not the whole building. I'll be back in the shop tomorrow. Thanks for not going easy on either of us.",
    dodge: "I didn't see anything.",
    dodged: "Huh. Okay. The whole building, then. That's Thursday. I'm not mad at you, boss. I'm not mad at you.",
    again: "Still here. They're surveying floors I haven't walked on in a month.",
    late: "There we go. Thanks, boss. Tell them they can stop at the stairs. I never went up.",
    after: { owned: "One hallway. They're nearly at the end of it.", dodged: "I'm all right. Go do your job, boss." },
  },
  thanks: {
    fixed: [
      "That flange. When you got the bolts off, the gasket came out in four pieces. I'd have been tracking that through the whole plant by Thursday.",
      "I've spent a lot of years telling people that one. It's something, having somebody tell me. Thank you.",
    ],
    caught: [
      "You called those boot prints. They were mine. I'd tied a rag on it on Tuesday, and I walked through it all week.",
      "The hallway's clean. My boots went in a drum. Thank you for calling it when it was only a hallway.",
    ],
  },
  during: {
    mabel: "He's had four cups, love, and he hasn't told me one story. Sit with him when you've got a minute.",
    holt: "He came to me before I had heard. He stood in my office in paper booties, and he said it plainly. I have never thought more highly of him.",
    elena: "Wes is running the shop till he's back. Tommy keeps calling to check on him. Every time, Wes says it's fine, and it is.",
    marcus: "He sent a package of mine back once, and he was right. I went and sat with him. I didn't know what to say, so I told him that.",
    priya: "He asked me how contamination gets fixed to a floor. Twenty-eight years, and he wanted to know exactly how. We talked for an hour.",
    jordan: "He asked me to go by the shop and say good morning for him. So I did. It's weird in there without him.",
  },
  mended: {
    tommy: {
      owned: "New boots. They squeak. Wes heard me coming from the other end of the hall, and he'd put the coffee on.",
      slow: "New boots. Three days sitting there gives you time to think. I didn't enjoy it.",
    },
  },
  events: ["PA: Survey crew to the shop corridor, please.", "Wes stops by a pump, and puts his hand flat on it, the way Tommy does."],
  again: "PA: Tommy is back in the shop.",
  headline: "Tommy is off the floor.",
  dawn: "There's a pair of work boots by the gate, in a clear bag, with a tag on it.",
};

const TIDIED: PairWords = {
  why: "The diesel needed two tries on a good day. The log said one, so nobody looked at it. When the power went, it needed three.",
  seed: {
    goal: "Read the log with Holt",
    lines: [
      ["Thank you for coming up. I am closing the log on last night's diesel test."],
      ["Emergency diesel test. Started on the second try.", "even", "On the night sheet", "Diesel test\n2nd try"],
      ["Emergency diesel test. Started.", "even", "In his log", "Diesel test\nStarted."],
      ["Is there something wrong with it? It did start."],
    ],
    speak: {
      label: "It took two tries. That's the part somebody needs.",
      reply: "Yes. It is. I have corrected that for other people for twenty years. I will write it back in. Both tries, and my initials.",
    },
    let: { label: "It did start.", reply: "It did. Thank you." },
  },
  whispers: [
    "I heard the diesel test the other night. It coughed, and stopped, and then it started.",
    "The log says the diesel started on the first try. That's not what I heard. Did I hear it wrong?",
    "It smells like fuel by the diesel room. Is anybody looking at that?",
  ],
  held: "They ran the diesel tonight. First try. New fuel pump. Somebody had written down that it was struggling.",
  hand: {
    left: "Holt left the diesel's second try out of the log. You saw it, and it was left at that.",
    unseen: "The diesel took two tries to start. Holt's log just says it started.",
    fixed: "The second try went back in Holt's log. The diesel has a new fuel pump.",
  },
  out: "The emergency bus sits dead. The power that can be spared gets cut, and that's the parlor.",
  kept: "The bus comes back in minutes. The parlor's off on Monday morning while they test the diesel.",
  clean: {
    brief: { title: "It needed three tries.", holt: "Holt: You called the dead bus early, and the third try held. I am at Mabel's. Come and see me." },
    shut: "The parlor is off this morning while they test the diesel.",
    tell: "Hear the diesel start with Holt",
    lines: [["They are about to start it again. I would like a witness who will write down what happens, and not what I would prefer."]],
    yes: { label: "I'll count the tries.", reply: "One. It started on one. Write that down. And write down that it used to take three." },
    no: { label: "Run it all day, then write it down.", reply: "All day. Yes. One good start is only one good start. The lights can wait." },
  },
  brief: { title: "Half the lights are off.", holt: "Holt: The emergency bus went dead, and the cause was a line I left out of a log. I am at Mabel's." },
  cause: "the emergency bus went dead",
  shut: "The parlor is dark until the diesel is trusted again.",
  still: "The parlor is still dark. The diesel is still in pieces.",
  open: "The parlor has its lights back.",
  tell: "Tell Holt what you saw",
  back: "See the parlor lit again",
  rope: {
    lines: [
      ["I have been looking at a dark room for some time. Mabel says that is allowed."],
      ["The diesel took two tries. I wrote that it started. I tidied it. That is my half."],
      ["The people rebuilding it need to know how long the bus was dead. What did you see?"],
    ],
    own: "I read both lines and agreed with you. Then I missed it on the camera.",
    owned: "Thank you. That is exact, it is not flattering, and I can use it. The lights will be back tomorrow.",
    dodge: "It should all be in the log.",
    dodged: "Yes. That is what I said.",
    again: "They are testing it as if the bus was dead all night. It would help to know.",
    late: "Thank you for coming back. I know how long that walk is. I made it on Monday.",
    after: { owned: "I gave them your time, and I gave them your name. It was a good line in a log.", dodged: "I am still here. The room is still dark." },
  },
  thanks: {
    fixed: [
      "The second try went back in the log, and somebody read it. The fuel pump was nearly finished. It would have been dead when we needed it.",
      "I have tidied a line like that before, long ago, and I was thanked for it. You did not thank me. You asked me what time it was.",
    ],
    caught: [
      "You called a dead bus while it was still a short one. The diesel needed three tries. I had known about the second.",
      "I have written that down, with the date. Thank you for the time and the place.",
    ],
  },
  during: {
    mabel: "He's been sitting at that table since six, love, and he hasn't opened a folder. I gave him some toast. He ate the crusts.",
    elena: "I read that log on Thursday, and I didn't catch it. It said started. I read right over the word.",
    tommy: "The fuel pump on that diesel was done, boss. Done. All anybody had to do was write down that it coughed.",
    marcus: "The log said started. I put that in the reliability data. So for a month, that diesel's been better on paper than it was.",
    priya: "With the bus dead, there's nothing moving water but what's already moving. We had margin. I went and looked at how much, and then I sat down.",
    jordan: "I heard it take two tries. I figured if the log said one, I'd heard it wrong. I'm not doing that again.",
  },
  mended: {
    mabel: {
      owned: "Lights on, and every machine going. He bought everyone's tokens, and he stood by the door and watched.",
      slow: "Lights on at last. It was three days, love. He came and looked at it every one of them.",
    },
    holt: { owned: "The diesel starts on the first try. I went and listened to it.", slow: "The diesel starts on the first try. It took us three days to trust it." },
  },
  events: ["The lights dip. Somewhere under the floor, a diesel coughs, and catches.", "Two people carry a new fuel pump across the lot between them, very carefully."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "The parlor is dark.",
  dawn: "Half the lot lights are off. A diesel is running somewhere behind the gate, and nobody is taking it for granted.",
};

/** Your own number: what the sheet says, what it should say, and what the plant did to match it. */
const SHEET: Record<SiteKind, { line: string; note: string; found: string; why: string }> = {
  pwr: {
    line: "Boron for the restart: 1,340 parts per million.",
    note: "Boron\n1,340 ppm",
    found: "...Fourteen thirty. You wrote thirteen-forty. Nobody else was going to find that, because it had your name on it. Including me.",
    why: "Your sheet said 1,340. The new core needed 1,430. The crew watered the boron down to match your number.",
  },
  bwr: {
    line: "Feedwater temperature: 128 °C.",
    note: "Feedwater\n128 °C",
    found: "...Two hundred and eighteen. You wrote one-twenty-eight. Nobody else was going to find that, because it had your name on it. Including me.",
    why: "Your sheet said 128 degrees. The plan was 218. The heaters were turned down to match your number, and cold water pushes power up.",
  },
  pebble: {
    line: "Helium at the outlet: 570 °C.",
    note: "Helium out\n570 °C",
    found: "...Seven-fifty. You wrote five-seventy. Nobody else was going to find that, because it had your name on it. Including me.",
    why: "Your sheet said 570 degrees. The plan was 750. The blower ran flat out all week, trying to reach your number.",
  },
  msr: {
    line: "Salt at the outlet: 560 °C.",
    note: "Salt out\n560 °C",
    found: "...Six-fifty. You wrote five-sixty. Nobody else was going to find that, because it had your name on it. Including me.",
    why: "Your sheet said 560 degrees. The plan was 650. The pipe heaters were turned down to match your number.",
  },
};

const YOURS = (site: SiteKind): PairWords => ({
  why: SHEET[site].why,
  seed: {
    goal: "Sign your sheet for Priya",
    lines: [
      ["The last signature of the ten weeks. It's your sheet and your numbers. All I did was type it up.", "warm"],
      [SHEET[site].line, "even", "On your sheet", SHEET[site].note],
      ["You don't have to read it again. It's yours.", "warm"],
    ],
    speak: { label: "It's mine. That's why I'm reading it again.", reply: SHEET[site].found },
    let: { label: "It's my sheet. Signed.", reply: "Ten weeks. I'm getting you a coffee." },
  },
  whispers: [
    "They've got your data sheet up on the wall in here. Priya drew a star on it.",
    "Marcus is running everything off your sheet. He says it's the first one he hasn't checked.",
    "The plant's sitting a little funny tonight. Everyone says it matches your sheet, so.",
  ],
  held: "They're running on your sheet tonight. Everything's steady. It's a nice quiet board.",
  hand: {
    left: "You saw the wrong number on your own sheet, and it went out anyway. The whole plant is running on it.",
    unseen: "The whole plant is set to your sheet. Priya drew a star on it.",
    fixed: "Your own sheet had a wrong number on it, and you said so. The plant is running on the right one.",
  },
  out: "The reactor shuts itself down. The hall will be closed until somebody finds the wrong number.",
  kept: "It's your own number, and you catch it yourself. The reactor hall shuts on Monday morning for one check.",
  clean: {
    brief: { title: "You caught your own mistake.", holt: "Holt: The number was yours, and so was the call. I have seen few people do both. See Priya." },
    shut: "The reactor hall is shut this morning while they check your sheet.",
    tell: "Reread your sheet with Priya",
    lines: [["There's a new sheet, with the right number on it. It needs a signature. Read it first this time. I'll wait."]],
    yes: { label: "Read it. All of it. Signed.", reply: "All of it? What does the last line say? ...Good. You did read it. The hall's open." },
    no: { label: "I'll read it tomorrow, with fresh eyes.", reply: "That's a better answer than the one I'd have given. Tomorrow." },
  },
  brief: { title: "The wrong number was yours.", holt: "Holt: The hall is shut while they look for it. I think you already know. I am at the hall door." },
  cause: "a wrong number on your own sheet",
  shut: "The reactor hall is roped off. Go around through Engineering.",
  still: "The reactor hall is still shut. Nobody has found the number yet.",
  open: "The reactor hall is open again. Go and stand in it.",
  tell: "Tell Holt whose number it was",
  back: "Walk the reactor hall again",
  rope: {
    lines: [
      ["They have been through every sheet but one. Nobody wanted to be the person who checked yours."],
      ["I let them not check it, because it had your name on it. That is my half."],
      ["What do you have for me?"],
    ],
    own: "It was my number, and it was wrong. I signed it.",
    owned: "Thank you. A time, a place, and what you saw. I asked you for that on your first morning. The hall opens tomorrow.",
    dodge: "Maybe somebody copied it down wrong.",
    dodged: "Maybe. Then we will check every copy. That is Thursday.",
    again: "They are on the last stack of sheets. Yours is at the bottom. Nobody has said so out loud.",
    late: "Thank you. I know what that cost. It costs less the sooner you do it. I learned that late.",
    after: { owned: "I told the floor what you told me. Nobody laughed. Two people went back and read their own sheets.", dodged: "They are still reading." },
  },
  thanks: {
    fixed: [
      "I've told eleven people about your sheet. It was your own number, and it was wrong, and you said so out loud.",
      "It would have shut us down on the last night of the ten weeks. Three people have come to me with one of theirs since then.",
    ],
    caught: [
      "It was your own number, and you caught it on your own camera, on the last night of the ten weeks.",
      "I typed it up and didn't check it, because it was yours. I told myself that was trust. It wasn't. I just didn't want to do it. Thank you.",
    ],
  },
  during: {
    mabel: "Everybody gets one, love. Most people get theirs over with in the first week.",
    elena: "I've read that sheet four times now. I should've read it once, when it mattered.",
    tommy: "I don't know numbers, boss. But I've been the guy everybody's waiting on, with a wrong bolt in his hand. It gets easier once you've said it.",
    marcus: "I didn't check it. I check everything. I saw your name on it, and I thought it'd be rude. I'm so angry with both of us.",
    priya: "I drew a star on it. I'm leaving the star up, and I'm writing the right number next to it.",
    jordan: "I said the plant was sitting funny. And then I said, well, it matches the sheet. I had it. I had it, and I talked myself out of it.",
  },
  mended: {
    priya: {
      owned: "The hall's open. The right number's on the wall now, next to the wrong one. I like them together.",
      slow: "The hall's open. Three days, and every one of us had a copy.",
    },
  },
  events: ["PA: The reactor hall is closed. Please go around.", "Somebody has pinned your sheet to the board in Control. Nobody has drawn on it."],
  again: "PA: The reactor hall is open.",
  headline: "The reactor hall is shut.",
  dawn: "Past the gate, two people are carrying rope toward the reactor hall.",
});

/** The ten parts of the campaign (calendar.ts), the first five of them the story. Three depend on the reactor. */
export function pairWords(week: number, site: SiteKind): PairWords {
  switch (Math.min(10, Math.max(1, Math.floor(week) || 1))) {
    case 1:
      return VALVE;
    case 2:
      return FAN;
    case 3:
      return GAUGE;
    case 4:
      return THIRTY;
    case 5:
      return YOURS(site);
    case 6:
      return DOOR;
    case 7:
      return DRIFT(site);
    case 8:
      return RAG;
    case 9:
      return TIDIED;
    default:
      return SWAPPED(site);
  }
}
