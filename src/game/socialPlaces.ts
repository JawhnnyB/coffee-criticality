/**
 * Where the crew's moments happen (the owner's order, 28 Nov 2026):
 *
 *   1. A gift brings back a memory: after the toy line that names it, the screen fades into one painted memory,
 *      three lines over it, and back.
 *   2. Each person's close (tier 3) scene happens somewhere that means something, not in whatever room you're in.
 *   3. Once you're close and they have your gift, they ask you round one evening.
 *
 * The paintings are public/art/scenes/<id>.png, 320x180, painted by tools/roomkit/social_scenes.py with the cafe's
 * kit (tools/roomkit/scenekit.py). GameApp's DialogueStage shows the backdrop a line asks for until another line
 * changes it ("" clears it). Every line here is AI-drafted and waits for the owner's approval (decisions-pending.md).
 */
import type { Line, NpcId } from "./content";
import type { Toy } from "./parlorPrizes";

export type BackdropKind = "memory" | "place" | "home";

export interface Backdrop {
  id: string;
  src: string;
  kind: BackdropKind;
  /** Shown in the corner while it's up. */
  caption: string;
  /** For screen readers: what the painting shows. */
  alt: string;
}

type ToyNpc = Toy["npc"];

function bd(id: string, kind: BackdropKind, caption: string, alt: string): Backdrop {
  return { id, src: `/art/scenes/${id}.png`, kind, caption, alt };
}

export const BACKDROPS: Record<string, Backdrop> = Object.fromEntries(
  [
    bd("flash-mabel", "memory", "Memory · the old control room, 3 a.m.", "The old analog control room at night. A young Mabel stands at the console; a dented kettle steams on its hot plate."),
    bd("flash-jordan", "memory", "Memory · his last night at the old plant", "A locker room at two in the morning. One locker stands open and empty; a grocery bag sits on the bench."),
    bd("flash-elena", "memory", "Memory · the plant lot, 5:20 a.m.", "A camper van in a dark parking lot before dawn. A flashlight glows in the cab; the child seat in the back is empty."),
    bd("flash-tommy", "memory", "Memory · the kitchen table, years ago", "A kitchen table with a small cake and torn comics paper. Tommy sits at it; a child stands beside him."),
    bd("flash-marcus", "memory", "Memory · his first year as senior", "A meeting room. Slide nine is on the screen. Holt sits at the table; Marcus stands by the screen."),
    bd("flash-priya", "memory", "Memory · her first walkdown", "A dim pipe space. Priya shines a flashlight at a valve hidden behind a pipe, painted over."),
    bd("place-mabel", "place", "The café at closing", "The café at night. Mabel holds out a stick of chalk in front of a wall of tally marks headed SAID OUT LOUD."),
    bd("place-holt", "place", "The board room, dusk", "A walnut board room at dusk, the plant's dome in the window. Seven places at the table; the last nameplate is blank."),
    bd("place-elena", "place", "The pipe gallery, before the lineup", "A pipe gallery. Valve 14 has a red handwheel, valve 41 a yellow one; 41's drain line runs to the sump."),
    bd("place-tommy", "place", "The shop, after shift", "The maintenance shop after hours. A lockout board full of locks with one empty peg; a new lock with a blank tag on the bench."),
    bd("place-marcus", "place", "The board room, the morning after", "The board room in daylight. The whiteboard says FW FLOW -1.3 PCT SINCE MAY."),
    bd("place-priya", "place", "Engineering, late", "An engineering desk at night: two monitors with core maps, a desk lamp, printouts reading 1.38 and 1.36."),
    bd("place-jordan", "place", "The lanes, after close", "A bowling alley after closing. Only lane two is lit, freshly oiled."),
    bd("home-mabel", "home", "That evening · Mabel's kitchen", "A cottage kitchen at night. Mabel and you at the table with a teapot; an empty armchair by the window with a folded paper."),
    bd("home-jordan", "home", "That evening · Jordan's flat", "A small flat with a brick wall and fairy lights. A crew photo on the wall; a taped box in the corner marked OLD JOB."),
    bd("home-elena", "home", "That evening · Elena's kitchen", "A family kitchen. A week's schedule on the wall, a half-packed lunchbox, a toy camper van on the table."),
    bd("home-tommy", "home", "That evening · Tommy's garage", "A garage workshop under one bare bulb. A child's bike upside down on the bench; keys on a hook by the door."),
    bd("home-marcus", "home", "That evening · Marcus's flat", "A very tidy flat. A heat balance on the whiteboard, slide nine framed on the wall, a chess game mid-way."),
    bd("home-priya", "home", "That evening · Priya's flat", "A flat full of books. A plant drawing pinned up with red circles; big muddy boots by the door."),
    bd("crew-together", "home", "After shift · everyone at the café", "The café after closing, the whole crew around two tables pushed together under the string lights, the chalk wall behind them."),
  ].map((b) => [b.id, b]),
);

/** The backdrop up at line i: the nearest line at or before it that sets one ("" means none). */
export function backdropAt(lines: Line[], i: number): Backdrop | undefined {
  for (let k = Math.min(i, lines.length - 1); k >= 0; k--) {
    const id = lines[k]?.backdrop;
    if (id === undefined) continue;
    return id ? BACKDROPS[id] : undefined;
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// 1. Gift flashbacks
// ---------------------------------------------------------------------------------------------------------------

export interface Memory {
  /** The memory plays after this line of the toy scene (the one that brings it back). */
  after: number;
  lines: Line[];
  /** Crew page, once seen. */
  known: string;
}

export const MEMORIES: Record<ToyNpc, Memory> = {
  mabel: {
    after: 1,
    known: "Her first winter, she knocked the control room kettle off the console at 3 a.m. She carried it out herself the day they gutted the room.",
    lines: [
      { speaker: "Mabel", text: "My first winter on the floor. Three in the morning, the boards quiet, and that kettle the loudest thing in the room.", mood: "soft" },
      { speaker: "Mabel", text: "I reached for the phone and knocked it clean off the console. Right in front of the shift supervisor.", mood: "wry" },
      { speaker: "Mabel", text: "He picked it up, looked at the dent, filled it and put it back on. Never said a word. When they gutted that room, I carried it out myself.", mood: "soft" },
    ],
  },
  jordan: {
    after: 1,
    known: "He cleared out his old locker at two in the morning so nobody had to watch, and left the door open.",
    lines: [
      { speaker: "Jordan", text: "My last night at the old plant, I cleared out my locker at two in the morning. So nobody would have to watch.", mood: "soft" },
      { speaker: "Jordan", text: "Four years fit in one grocery bag. Nobody came to say goodbye. I don't blame them.", mood: "tired" },
      { speaker: "Jordan", text: "I left the locker door open. I couldn't be the one who shut it.", mood: "soft" },
    ],
  },
  elena: {
    after: 0,
    known: "Twenty minutes in the lot every morning with the night log and a flashlight, before she relieves anyone. The seat stays in.",
    lines: [
      { speaker: "Elena", text: "Five every morning, I leave her at my sister's. She's asleep. She never sees me go.", mood: "soft" },
      { speaker: "Elena", text: "Then twenty minutes in the lot with the night log and a flashlight, before I relieve anybody.", mood: "even" },
      { speaker: "Elena", text: "I leave the seat in. It reminds me who everybody on that floor is working for.", mood: "soft" },
    ],
  },
  tommy: {
    after: 1,
    known: "The keychain came wrapped in the Sunday comics, from his kid, aged seven: so he'd come home with all his fingers.",
    lines: [
      { speaker: "Tommy", text: "My kid was seven. Wrapped me a present in the Sunday comics. Half a roll of tape on it.", mood: "warm" },
      { speaker: "Tommy", text: "Inside, a keychain with a little plastic wrench. \"So you come home with all your fingers.\"", mood: "soft" },
      { speaker: "Tommy", text: "Didn't say a word. Hung it on my keys right there at the table. It's been on every lock I've hung since.", mood: "soft" },
    ],
  },
  marcus: {
    after: 1,
    known: "Holt read ahead to slide nine while Marcus was still on slide two, and waited for him to get there.",
    lines: [
      { speaker: "Marcus", text: "I rehearsed that meeting three times. Ten slides of good news, in the nicest order I could find.", mood: "wry" },
      { speaker: "Marcus", text: "Holt had the deck in front of him. He read ahead while I was still on slide two. I watched him stop.", mood: "soft" },
      { speaker: "Marcus", text: "Nobody else noticed. He waited until I got there, then asked why it was on slide nine. Quietly. That was worse.", mood: "tired" },
    ],
  },
  priya: {
    after: 1,
    known: "Her first walkdown: ten minutes with a flashlight, sure she was lost. The valve was behind the pipe. She knelt to read the tag, and the boots got their first scuff.",
    lines: [
      { speaker: "Priya", text: "My first walkdown, these boots were so new they squeaked. Everybody heard me coming down the stairs.", mood: "wry" },
      { speaker: "Priya", text: "Ten minutes with a flashlight, looking for a valve the drawing swore was on the left. I was sure it was me that was lost.", mood: "soft" },
      { speaker: "Priya", text: "Then I got down on my knees and looked behind the pipe. First scuff. I've never trusted a clean pair since.", mood: "warm" },
    ],
  },
};

/** The toy scene with its memory inside it: faded in after the line that brings it back, faded out on the next. */
export function withMemory(npc: ToyNpc, scene: Line[]): Line[] {
  const m = MEMORIES[npc];
  const at = Math.min(m.after + 1, scene.length);
  const mem = m.lines.map((l, i) => ({ ...l, ...(i === 0 ? { backdrop: `flash-${npc}` } : {}) }));
  const rest = scene.slice(at).map((l, i) => (i === 0 ? { ...l, backdrop: "" } : l));
  return [...scene.slice(0, at), ...mem, ...rest];
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Where each close (tier 3) scene happens
// ---------------------------------------------------------------------------------------------------------------

export const CLOSE_PLACE: Record<NpcId, string> = {
  mabel: "place-mabel",
  holt: "place-holt",
  elena: "place-elena",
  tommy: "place-tommy",
  marcus: "place-marcus",
  priya: "place-priya",
  jordan: "place-jordan",
};

/** A close scene's lines, set in its place. */
export function inPlace(npc: NpcId, tier: number, lines: Line[]): Line[] {
  if (tier !== 3 || !lines.length) return lines;
  return [{ ...lines[0], backdrop: CLOSE_PLACE[npc] }, ...lines.slice(1)];
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Homes
// ---------------------------------------------------------------------------------------------------------------

export interface Home {
  title: string;
  /** Crew page, once visited. */
  known: string;
  /** Said at work, when they ask you. */
  invite: Line;
  /** That evening, at theirs. The last line asks something. */
  visit: Line[];
}

export const homeKey = (npc: ToyNpc) => `home:${npc}`;

export const HOMES: Record<ToyNpc, Home> = {
  mabel: {
    title: "Supper at Mabel's",
    known: "Forty years her husband waited up on her night shifts and never asked what went wrong. He just put the kettle on.",
    invite: { speaker: "Mabel", text: "Come for supper tonight, love. Seven o'clock. My husband wants to meet the one I keep talking about.", mood: "warm" },
    visit: [
      { speaker: "Mabel", text: "He's gone up already. He says I talk shop at the table, and he's right. That's his chair by the window.", mood: "wry" },
      { speaker: "Mabel", text: "Forty years he waited up on the nights I was on shift. Never once asked me what went wrong. Just put the kettle on.", mood: "soft" },
      { speaker: "Mabel", text: "When I ran the floor, people were scared of me. Scared people hide things. I found out years too late.", mood: "even" },
      {
        speaker: "Mabel",
        text: "Nobody's scared of me in the café. I'd like to keep it that way. Do you think they tell me things now?",
        mood: "soft",
        choices: [
          { id: "home-mabel-a", label: "They tell you everything.", reply: "Not everything. But the important things. That'll do.", trust: 2 },
          { id: "home-mabel-b", label: "They tell the wall.", reply: "Ha. Then the wall's doing my old job better than I did. Good.", trust: 2 },
        ],
      },
    ],
  },
  jordan: {
    title: "Pizza at Jordan's",
    known: "He's put up the crew photo, the first since he moved. The box from his old plant is still taped shut.",
    invite: { speaker: "Jordan", text: "Hey, want to come over tonight? I've got pizza and a couch that's mostly comfortable.", mood: "warm" },
    visit: [
      { speaker: "Jordan", text: "That's the crew photo from Thursday. First one I've put up since I moved. Tommy's blinking. Tommy's always blinking.", mood: "warm" },
      { speaker: "Jordan", text: "The box in the corner is from my old plant. I packed it the night I left. I haven't opened it.", mood: "soft" },
      { speaker: "Jordan", text: "It's nothing bad. Mugs, a jacket, a photo of a crew that stopped talking to me. I just don't want to look at it yet.", mood: "soft" },
      {
        speaker: "Jordan",
        text: "Do you think I should open it?",
        mood: "even",
        choices: [
          { id: "home-jordan-a", label: "When you're ready. Not before.", reply: "Yeah. Maybe when this place has been home longer than that one was.", trust: 2 },
          { id: "home-jordan-b", label: "Open it with us. Thursday, after bowling.", reply: "...With the crew? That's either a great idea or a terrible one. Okay. Thursday.", trust: 2 },
        ],
      },
    ],
  },
  elena: {
    title: "Elena's kitchen",
    known: "Her daughter wouldn't go to bed without the van. The week is on a board in the kitchen: who has her, when, what she eats.",
    invite: { speaker: "Elena", text: "My daughter wants to meet whoever gave her the van. Come by after shift. She's made a list of questions.", mood: "wry" },
    visit: [
      { speaker: "Elena", text: "She's asleep. She tried to stay up for you and lost. The van's on the table because she wouldn't go to bed without it.", mood: "warm" },
      { speaker: "Elena", text: "That board is the week. Who has her, when, what she eats. I'm better at schedules than at being in two places.", mood: "wry" },
      { speaker: "Elena", text: "Tomorrow I'm up at half four. She's at my sister's by five, and I'm in the lot with the night log by twenty past.", mood: "even" },
      {
        speaker: "Elena",
        text: "Her first question was, does the plant make the light in my room. I said yes. Was that right?",
        mood: "soft",
        choices: [
          { id: "home-elena-a", label: "Some of it. Tell her you keep it on.", reply: "...I'll tell her that. She'll make me say it every night now.", trust: 2 },
          { id: "home-elena-b", label: "Close enough for six.", reply: "That's what I thought. She gets the long answer when she's seven.", trust: 2 },
        ],
      },
    ],
  },
  tommy: {
    title: "Tommy's garage",
    known: "He fixes small things in his garage when he thinks about the two times. Your brass lock hangs on his keys, next to the wrench.",
    invite: { speaker: "Tommy", text: "My garage, tonight. I'm fixing my kid's bike and I need someone to hold the light and not give advice.", mood: "wry" },
    visit: [
      { speaker: "Tommy", text: "Chain keeps jumping. Third time I've fixed it. It's the derailleur. I keep telling them.", mood: "wry" },
      { speaker: "Tommy", text: "Keys are on the hook by the door. The little brass lock you gave me's on there, next to the wrench.", mood: "warm" },
      { speaker: "Tommy", text: "Twenty-eight years. Twice, somebody nearly didn't go home in one piece because of me. I come out here and fix small things when I think about it.", mood: "soft" },
      {
        speaker: "Tommy",
        text: "You don't have to say anything. Hold the light.",
        mood: "even",
        choices: [
          { id: "home-tommy-a", label: "Hold the light steady.", reply: "...Good. Right there. See, that's the trouble. Got it.", trust: 2 },
          { id: "home-tommy-b", label: "Want to talk about it?", reply: "Not tonight. Tonight it's a bike. That's the whole point of the garage.", trust: 2 },
        ],
      },
    ],
  },
  marcus: {
    title: "Dinner at Marcus's",
    known: "He has slide nine framed on his wall. The heat balance is on his whiteboard because he can't stop checking it.",
    invite: { speaker: "Marcus", text: "I owe you dinner. Tonight, my place. I'm cooking, so lower your expectations.", mood: "wry" },
    visit: [
      { speaker: "Marcus", text: "Yes, that's slide nine. Framed. Everyone has art. I have the worst moment of my career.", mood: "wry" },
      { speaker: "Marcus", text: "Priya says it's morbid. I say it's a reminder. She says in my case those are the same thing.", mood: "wry" },
      { speaker: "Marcus", text: "The heat balance is on the whiteboard because I can't stop checking it. One point three percent. It's still there.", mood: "soft" },
      {
        speaker: "Marcus",
        text: "Your move, by the way. You've been looking at the board for five minutes. Say what you see.",
        mood: "even",
        choices: [
          { id: "home-marcus-a", label: "Your bishop's hanging.", reply: "It is. I was hoping you'd say it out loud. You did. Good.", trust: 2 },
          { id: "home-marcus-b", label: "I resign. You win.", reply: "Don't resign because I'm the senior engineer. Resign because you've lost. You haven't.", trust: 2 },
        ],
      },
    ],
  },
  priya: {
    title: "Tea at Priya's",
    known: "Every red circle on the drawing on her wall is somewhere the drawing and the plant disagreed. She walked all of them.",
    invite: { speaker: "Priya", text: "Come round tonight. I've a drawing I want a second pair of eyes on, and good tea.", mood: "warm" },
    visit: [
      { speaker: "Priya", text: "Mind the boots. Those are the real ones. The tiny ones stayed on my monitor. They've got a better view.", mood: "wry" },
      { speaker: "Priya", text: "That's the drawing on the wall. Every red circle is somewhere the drawing and the plant disagreed. I walked all of them.", mood: "warm" },
      { speaker: "Priya", text: "I'm scared of turning into someone who knows the model better than the plant. The circles are how I check.", mood: "soft" },
      {
        speaker: "Priya",
        text: "Which one would you walk first?",
        mood: "even",
        choices: [
          { id: "home-priya-a", label: "The one nobody's walked in longest.", reply: "Exactly that one. That's where a drawing gets brave.", trust: 2 },
          { id: "home-priya-b", label: "The one you're surest about.", reply: "Ha. Yes. Sure is where I stop looking. Good answer.", trust: 2 },
        ],
      },
    ],
  },
};

/** Their home visit, if it's due: you're close (their tier 3 scene heard), they have your gift, you haven't been. */
export function homeDue(flags: Record<string, boolean>, npc: NpcId): Home | null {
  if (npc === "holt") return null;
  if (!flags[`social:${npc}:3`] || !flags[`gift:${npc}`] || flags[homeKey(npc)]) return null;
  return HOMES[npc];
}

/** The invitation at work, then the evening at theirs. */
export function homeLines(npc: ToyNpc, home: Home): Line[] {
  return [{ ...home.invite }, ...home.visit.map((l, i) => ({ ...l, ...(i === 0 ? { backdrop: `home-${npc}` } : {}), choices: l.choices?.map((c) => ({ ...c })) }))];
}

/** For the crew page: the memory and the evening, once each has happened. */
export function knownPlaces(flags: Record<string, boolean>, npc: NpcId): string[] {
  if (npc === "holt") return [];
  const out: string[] = [];
  if (flags[`gift:${npc}`]) out.push(MEMORIES[npc].known);
  if (flags[homeKey(npc)]) out.push(HOMES[npc].known);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The last page: once the other nineteen are in your scrapbook (album.ts), Mabel gets everyone to the café.
// ---------------------------------------------------------------------------------------------------------------

export const FINALE_ID = "crew-together";

export const FINALE: { title: string; invite: Line; lines: Line[] } = {
  title: "Everyone at the café",
  invite: { speaker: "Mabel", text: "Café, after shift. Everyone's coming. I've pushed two tables together, so don't argue.", mood: "warm" },
  lines: [
    { speaker: "Mabel", text: "Look at this. Forty years, and I never once got the whole floor in one room off shift.", mood: "warm" },
    { speaker: "Holt", text: "I'm told there's a rule tonight about talking shop. I'm told I'm the one who breaks it.", mood: "wry" },
    { speaker: "Elena", text: "My sister has her till ten. I've got two hours, and I'm spending them here.", mood: "warm" },
    { speaker: "Tommy", text: "All ten fingers, everybody. I counted on the way in.", mood: "warm" },
    { speaker: "Marcus", text: "I'd like to say a number out loud. Eight. That's how many of us there are.", mood: "wry" },
    { speaker: "Priya", text: "Somebody take the photo before Jordan starts bowling at the sugar bowl.", mood: "wry" },
    { speaker: "Jordan", text: "Okay, everybody in. Tommy, don't blink. Tommy. Tommy.", mood: "warm" },
    {
      speaker: "Mabel",
      text: "Well? Say something. It's your wall too, now.",
      mood: "soft",
      choices: [
        { id: "finale-a", label: "Thanks for having me.", reply: "Having you? Love, you're the reason half of them are talking to the other half.", trust: 2 },
        { id: "finale-b", label: "Same time next week?", reply: "Same time next week. I'll get more chalk.", trust: 2 },
      ],
    },
  ],
};

/** The invitation, then the evening at the café. */
export function finaleLines(): Line[] {
  return [{ ...FINALE.invite }, ...FINALE.lines.map((l, i) => ({ ...l, ...(i === 0 ? { backdrop: FINALE_ID } : {}), choices: l.choices?.map((c) => ({ ...c })) }))];
}
