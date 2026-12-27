/**
 * Monday's words (docs/GAME-FLOW.md). Lines marked OWNER are the owner's or were approved before today; the rest are
 * AI-drafted by Claude on 22 December 2026, waiting to be read (docs/decisions-pending.md), and count toward the Steam
 * AI disclosure (docs/ai-content.md). Voices: docs/characters.md. Rule 6: never more than four taps of talk in a row.
 */
import type { IntroBeat, Line, NpcId } from "../content";
import type { CafeWrong, Call, Evening } from "./model";
import { two } from "./two";
import type { Ask } from "./weekTalk";

const shot = (focus: string, zoom: number, lean = 0) => ({ focus, zoom, lean });

/** Mabel, before you have touched anything. Two taps, then you look. */
export const MABEL_BEAT: IntroBeat = {
  scene: "/art/intro/scene-cafe.png?v=rooms",
  portrait: "/art/ui/portraits/portrait-mabel-talk.png",
  kicker: "The cafe  ·  Mabel",
  title: "The kettle is still on from the night shift.", // OWNER
  body: "",
  exchanges: [
    // OWNER
    { line: "“Sit down, love. The night shift left that chair warm. I'm Mabel. I ran this floor for twenty years.”", ...shot("50% 78%", 1.06) },
    { line: "“Drink that. Then, before you go in: one thing on my wall is wrong this morning. Find it.”", ...shot("48% 40%", 1.2, 2) },
  ],
};

export const MABEL_AFTER: Line[] = [
  { speaker: "Mabel", text: "There. Nobody asked you to say it, and you said it anyway. I put that one out for you.", mood: "warm" },
  // OWNER
  { speaker: "Mabel", text: "See the chalk on the north wall? Every mark is a time someone caught a problem and said it out loud.", mood: "even" },
  { speaker: "Mabel", text: "So that one's yours. Your first.", mood: "soft" },
  // OWNER
  { speaker: "Mabel", text: "Funny thing. The night operator went straight past my kettle at six. He always stops for a cup.", mood: "soft" },
];

export const ELENA_BEAT: IntroBeat = {
  scene: "/art/intro/scene-lot.png?v=w2",
  portrait: "/art/ui/portraits/portrait-elena-talk.png",
  kicker: "The lot  ·  Elena",
  title: "Child seat first.", // OWNER
  body: "",
  exchanges: [
    // OWNER: the first three
    { line: "“Morning. You're early. Good. I like two sets of eyes on the floor before the sun's up.”", ...shot("36% 22%", 1.1, 2) },
    { you: true, line: "There's a child seat in the back of your van.", ...shot("70% 58%", 1.16, -1) },
    { line: "“My daughter's. I drop her at my sister's at five. I leave the seat in. It reminds me who I work for.”", ...shot("46% 46%", 1.24, -3) },
    { line: "“I've signed for the night log. Handovers are where things slip. If you see anything, come and get me.”", ...shot("28% 70%", 1.12, 1) },
  ],
};

export const HOLT_BEAT: IntroBeat = {
  scene: "/art/intro/scene-control.png?v=rooms",
  portrait: "/art/ui/portraits/portrait-holt-talk.png",
  kicker: "The board  ·  Holt",
  title: "Unit 1 is holding. You are not a hero today.", // OWNER
  body: "",
  exchanges: [
    { line: "“You're the new engineer. Unit 1 is holding. I won't make a speech about it, and please don't.”", ...shot("34% 72%", 1.1) },
    // OWNER: the next two
    { you: true, line: "I'm not here to be the hero of the board.", ...shot("40% 38%", 1.16, -2) },
    { line: "“Good. I can't fund a hero. I can fund a catch. Bring me the time, the place, and what you saw.”", ...shot("48% 40%", 1.2, 1) },
    { line: "“Something in this room doesn't add up this morning. I'd like to know if you see it too.”", ...shot("30% 55%", 1.1, -1) },
  ],
};

// ---------------------------------------------------------------------------------------------------------------
// The looks

export interface Part {
  id: string;
  name: string;
  say: string;
}

export function cafeParts(wrong: CafeWrong): Part[] {
  return [
    { id: "chalk", name: "Chalk marks", say: "Rows of chalk marks, in fives." },
    { id: "clock", name: "Clock", say: wrong === "clock" ? "The clock says ten past nine." : "The clock says twenty to seven." },
    { id: "calendar", name: "Calendar", say: wrong === "calendar" ? "The calendar says Friday." : "The calendar says Monday." },
    { id: "sign", name: "Sign", say: "The sign says: today, lemon cake." },
    { id: "cake", name: "Cake", say: wrong === "cake" ? "A chocolate cake under a glass dome." : "A lemon cake under a glass dome." },
  ];
}
export const CAFE_NO = "Mabel: No, love. That one's just as it should be. Look again.";

export const LOOK = {
  cafe: { place: "Monday, 06:40", title: "Mabel's wall", ask: "One thing here is wrong. Tap it." },
  board: { place: "Control", title: "Board A", first: "What the plant says right now. Copy it down.", ask: "Your copy of the log is beside it. Tap the line that doesn't match." },
  log: { place: "Control", title: "The night log", first: "What the night crew wrote down. Copy it down.", ask: "Your copy of the board is beside it. Tap the line that doesn't match." },
  valves: { place: "Control", title: "Two valves on the wall", ask: "One of these is open. Which?" },
  order: "Order: shut 14-B",
  now: "Right now",
  lamp: "Lit means open",
  signed: "Accepted: E. Voss",
  same: "You read that line twice. It matches.",
  allSame: "You start to close the notebook. Something on the wall is hissing.",
  got: "One letter apart. The order said B, and the night crew shut R.",
  copied: "Copied into your notebook.",
};
export const VALVE_PARTS: Part[] = [
  { id: "14-B", name: "14-B", say: "14-B. The stem stands tall, and there's steam at the collar." },
  { id: "14-R", name: "14-R", say: "14-R. The stem is right down. Dry." },
];
export const VALVE_NO = "The stem is right down on that one. It's shut.";
export const VALVE_YES = "14-B is open. You can feel the heat from here.";

// ---------------------------------------------------------------------------------------------------------------
// The call

export const NOTE = {
  head: "A time, a place, and what you saw",
  place: "Control",
  saw: "Valve 14-B is open and passing steam. The night crew shut 14-R by mistake.",
  who: "The log is signed: E. Voss.",
  ask: "Nobody is standing near it, so it can wait ten minutes. Who hears about it?",
  after: "You can change your mind until you've said it.",
};
export interface CallOption {
  id: "elena" | "holt" | "leave";
  title: string;
  gain: string;
  cost: string;
}
export const CALLS: CallOption[] = [
  { id: "elena", title: "Tell Elena yourself", gain: "It's fixed today, and she'll trust you more.", cost: "Your evening. You stay and walk it down with her." },
  { id: "holt", title: "Write it up for Holt", gain: "It's on paper. What's on paper can be fixed for good.", cost: "Elena hears it from Holt first." },
  { id: "leave", title: "Leave it", gain: "Your evening is your own, and nobody has a bad morning.", cost: "It stays open. You'll meet it again." },
];
export const NOT_YOU: Record<"elena" | "holt", string> = {
  elena: "You're taking this one to Holt.",
  holt: "You're taking this one to Elena.",
};

export const TOLD: Line[] = [
  { speaker: "", text: "You read her your note. She opens the log on the hood of the van and finds her own name at the bottom.", mood: "even" },
  // OWNER
  { speaker: "Elena", text: "Fourteen-B open on the board. Fourteen-R closed on the paper. Two different valves, and one of them is wrong.", mood: "even" },
  { speaker: "Elena", text: "And I signed it. I was tired, so I read what I expected to read.", mood: "tired" },
  // OWNER
  { speaker: "Elena", text: "We'll walk it down together, now. Thank you for coming to get me. That's the whole job.", mood: "soft" },
];
export const LEFT: Line[] = [
  { speaker: "", text: "You initial under the night shift's line. The page looks tidy. On the wall, 14-B keeps hissing.", mood: "soft" },
  { speaker: "", text: "Nobody asks you about it.", mood: "even" },
];

// ---------------------------------------------------------------------------------------------------------------
// The job

export const JOB = {
  open: {
    told: "Elena: Two of us, one valve. Put your hand on fourteen-B. Don't turn it yet.",
    wrote: "Elena: I heard it from Holt. I signed that log, so I'd rather have heard it from you. Come on. Hand on fourteen-B.",
  },
  wrongTag: "Elena: Read me the tag. You read it out: fourteen-R. You take your hand away.",
  turn: "Elena: That's the one. Clockwise, and watch the needle. Stop when it reaches zero.",
  shut: "Elena: Stem's down. Needle's on zero. Fourteen-B, shut.",
  tight: "Elena: That's past tight. It's shut, but Tommy will want to look at the seat.",
};

// ---------------------------------------------------------------------------------------------------------------
// The rest of the day, the evening, and what the floor writes back

export const LATER: Record<Exclude<Call, "hour">, string> = {
  told: "It takes you and Elena until three-thirty to check every line on that page against a real valve.",
  wrote: "Holt files your note. The board reads right. The day goes on around you.",
  left: "The day goes on. You hear the hiss each time you pass that wall.",
};

export const EVENING = {
  title: "The evening's yours",
  ask: "Play as long as you like. Nobody's keeping time.",
  /** Over the people. The parlor doesn't use the evening up; one of these does. */
  then: "And when you're done in there:",
  where: "Where do you go?",
  /** After "You stayed late with Tommy." */
  only: "There's time to see one person.",
  spent: "You stayed late with Elena",
  gone: "She went home early",
};
/** Monday, when you've stayed late with her. Why it's Mabel's. */
export const EVE_SHUT = { home: "Mabel has already poured yours" } as const;
export const EVE_NAME: Partial<Record<Evening, string>> = { mabel: "Sit with Mabel a while", elena: "Sit by the lake with Elena", holt: "Sit with Holt", home: "Go home" };
/** Your first evening. Everybody's still a stranger, so it's a cup at the counter. */
export const EVE_NAME_FIRST = "A cup at Mabel's";

export interface EveLine {
  who: NpcId | null;
  text: string;
  mood?: Line["mood"];
  /** Where you are from this line on (eveningPlaces.ts), if the words alone don't say. */
  at?: string;
  /** Two things you can say to it, and what they say back (weekTalk.ts Ask). */
  ask?: Ask;
}
/**
 * Monday. The first one used to be a sunset with Elena, and that's a lot for somebody you met at seven that morning (the
 * owner, 26 December 2026). So she has ten minutes and her keys out, and Mabel's there too. The tailgate is Thursday's.
 */
export function eveningScene(who: Evening, call: Call): EveLine[] {
  if (who === "mabel" && call === "told") {
    return [
      { who: null, text: "Mabel has kept the kettle on for the two of you. Elena's keys are already on the counter.", at: "eve-cafe" },
      // OWNER, both. Only "I'm my daughter's, in ten minutes." is new.
      { who: "elena", text: "That's the whole reason for two sets of eyes. Everybody here is somebody's ride home.", mood: "even" },
      { who: "elena", text: "I'm my daughter's, in ten minutes. She's six. She thinks I drive the reactor. I've stopped correcting her.", mood: "soft",
        ask: [
          ["What did you use to say?", "That it's more like looking after somebody who's very strong, and never sleeps. She said, like Grandma."],
          ["I won't tell her.", "Thank you. One day she'll ask me for a turn, and I don't know what I'm going to do."],
        ] },
      { who: "mabel", text: "Off she goes. She's never once been late for that child. Five holes, love? I don't let new people win.", mood: "wry", at: "eve-counter" },
    ];
  }
  if (who === "mabel" && call === "left") {
    return [
      { who: null, text: "Mabel has the kettle on. Elena is at the counter, and her keys are already out.", at: "eve-cafe" },
      { who: "elena", text: "Good first day? Mine was easy. Clean log, quiet board. I could get used to that.", mood: "warm",
        ask: [
          ["It was a good day.", "I'm glad. If that ever changes, come and find me. Any hour. I mean that."],
          ["I'm still finding my feet.", "That takes a month. Nobody'll tell you that, so I'm telling you."],
        ] },
      { who: "mabel", text: "Off she goes, to pick up her little girl. Five holes, love? I don't let new people win.", mood: "wry", at: "eve-counter" },
    ];
  }
  if (who === "mabel") {
    return [
      { who: null, text: "Mabel has the kettle on. There's a cup on the counter that somebody left half full.", at: "eve-counter" },
      { who: "mabel", text: "That's Elena's. She's gone to get her daughter. She'd sooner have heard it from you, that's all. Sit down.", mood: "even",
        ask: [
          ["Is she angry?", "No. She's proud, and she's tired. It'll be gone in a day or two. Say good morning to her."],
          ["It had to go on paper.", "It did. And telling her as well would have taken four minutes, love. Next time, do both."],
        ] },
      { who: "mabel", text: "Five holes, love, and I don't let new people win. I did it once and he never shut up about it.", mood: "wry" },
    ];
  }
  if (who === "holt") {
    return [
      { who: null, text: "Holt's door is open. He stands up when you come in." },
      { who: "holt", text: "You don't need a reason. Most people who sit there have brought one.", mood: "even",
        ask: [
          ["What are you reading?", two(["A book about bridges that did not fall down. Hardly anyone writes about those, so it is a short one.", "Book about bridges that didn't fall down. Nobody writes about those, so it's pretty short."])],
          ["I just wanted to sit down.", two(["That is the best reason that anyone has brought to that chair.", "Best reason I've heard in that chair all year."])],
        ] },
      { who: "holt", text: "Stay as long as you like. I'm only reading.", mood: "soft" },
    ];
  }
  return [{ who: null, text: "You go home while it's still light. You sleep well." }];
}
export const PLAY_LABEL: Partial<Record<Evening, string>> = { mabel: "Play five holes", elena: "Race her at FISH in the parlor" };
export const STAY_LABEL: Partial<Record<Evening, string>> = { mabel: "Just keep her company", elena: "Say goodnight", holt: "Read for a while", home: "Sleep" };

export function wroteBack(call: Call, tight: boolean): { plant: string; person: string } {
  if (call === "told") {
    return {
      plant: tight ? "14-B is shut, a little past tight. Tommy will look at the seat." : "14-B is shut. The wall is quiet.",
      person: "Elena thanked you twice: once for finding it, once for coming to her.",
    };
  }
  if (call === "wrote") {
    return {
      plant: tight ? "14-B is shut, a little past tight. Tommy will look at the seat." : "14-B is shut. The wall is quiet.",
      person: "Elena heard it from Holt. She thanked you, and she didn't stay to talk.",
    };
  }
  return {
    plant: "14-B is still open.",
    person: "Elena's name is still under the line that says it isn't. She doesn't know.",
  };
}
/** The first time you see it, at the end of the first day. */
export const K_FIRST = "In a reactor, a number called k says whether the reaction keeps itself going. At 1.00, it does. Honesty on a floor works the same way, and so this floor has a k of its own.";
export const K_SHORT = "Below 1.00, honesty fades when you stop pushing. At 1.00, it keeps itself going.";
export const K_LINE = "Below 1.00, honesty fades when you stop pushing. At 1.00 it keeps itself going. It's about people, not the reactor.";
export const TOMORROW = "Tomorrow your badge opens Maintenance. That's Tommy's.";
export const LAPTOP_LOCKED = [
  "Mabel: That one's mine, love. Get through your time here first, and we'll see.",
  "Mabel's laptop, shut. There's a kettle sticker on the lid.",
];
