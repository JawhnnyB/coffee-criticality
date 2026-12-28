/**
 * Talking with people, not at them (the owner, 26 December 2026: "their conversations are not conversations but one
 * lines", and the days didn't join up). Everybody you walk past in week 1 now says something, you answer, and they
 * answer you. Mabel's first words know where you spent last night, and Holt's know what you did with yesterday's note.
 *
 * Lines marked OWNER are the owner's or were approved before 23 December 2026, word for word. The rest are AI-drafted by
 * Claude on 26 December 2026, waiting to be read (docs/ai-content.md, docs/decisions-pending.md). Voices:
 * docs/characters.md. Rule 1 still holds: nobody names the problem before you have looked.
 */
import type { Line, NpcId } from "../content";
import type { Call, Evening } from "./model";
import { two } from "./two";

export const PERSON: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", jordan: "Jordan", priya: "Priya" };

/** Two things you can say, and what they say back. */
export type Ask = [[you: string, them: string], [you: string, them: string]];
/** Two answers put on the last line of a talk. The reply lands under the same name (sim.ts pickChoice). */
export function asking(lines: Line[], id: string, ask: Ask, bye?: Line): Line[] {
  const out = lines.map((l) => ({ ...l }));
  const last = out[out.length - 1];
  last.choices = ask.map(([label, reply], i) => ({ id: `${id}:${i ? "b" : "a"}`, label, reply, trust: 1 }));
  return bye ? [...out, bye] : out;
}
const line = (npc: NpcId, text: string, mood: Line["mood"] = "even"): Line => ({ speaker: PERSON[npc], text, mood });

// ---------------------------------------------------------------------------------------------------------------
// The morning after

/** What Mabel knows about last night. She always knows. `day` is this morning. */
const MABEL_SAW: Record<2 | 3 | 4 | 5, Partial<Record<Evening, string | ((call: Call) => string)>>> = {
  2: {
    mabel: (call) => (call === "told" ? "Elena's cup and yours, side by side on my drainer. That's a good start." : "Thank you for last night, love. It's a long counter when it's only me."),
    holt: "Reggie said good morning to me. In a whole sentence. Did you go and sit with him?",
    home: "You went straight home last night. Good. People who never go home start seeing things.",
  },
  3: {
    tommy: "Tommy's been in. He says you're all right. He says it like it's a diagnosis.",
    mabel: "You put the cups back in the wrong order last night. I've left them. I like it.",
    elena: "Elena came by with a drawing. You're in it. You're standing next to the dragon.",
    home: "I saw you go past at half past three yesterday. On time. I nearly clapped.",
  },
  4: {
    marcus: "Marcus bought two coffees this morning. He stood there holding the second one. I think it was for you.",
    tommy: "Tommy came in early and left a tip. He's never left a tip. What did you two talk about?",
    mabel: "My husband asked who I was laughing with last night. I said, nobody, just the help.",
    home: "Did you cook last night? You've got the look of somebody who cooked.",
  },
  5: {
    jordan: (call) => (call === "left" ? "Jordan says you've lovely manners at the lanes. I'd worry about that, if I were you." : "Jordan was in at six, doing your bowling for the whole cafe. It was very good, love. I'm sorry."),
    elena: "Elena left your cup on my step. It was paper, and she'd rinsed it. Who rinses paper?",
    holt: "There were two chairs out in Reggie's office this morning. He hadn't put the second one back.",
    home: "You went home. Good. One of you should look rested, and it's never going to be them.",
  },
};
export function mabelSaw(day: 2 | 3 | 4 | 5, last: Evening | null, call: Call): string | null {
  const said = last ? MABEL_SAW[day][last] : null;
  return !said ? null : typeof said === "string" ? said : said(call);
}

/** After week 1, one for every evening, whoever it was with. They go round, so a week never repeats itself. */
const MABEL_LATER: Record<Evening, string[]> = {
  tommy: [
    "Tommy tells me you stayed last night. He told me twice. He'd forgotten he'd told me.",
    "Tommy came in humming. I didn't know that he could. What have you done to him?",
    "Tommy says you're a good listener. He says it as if it's a tool he's been meaning to buy.",
  ],
  marcus: [
    "Marcus has had breakfast. Sitting down, with a plate. I'm putting that down to last night, and to you.",
    "Marcus says that last night was statistically pleasant. I think he had a nice time, love.",
    "Marcus has left a pencil here for you, sharpened. From him, that's flowers.",
  ],
  elena: [
    "Elena looks rested. I asked her why, and she said somebody had kept her company.",
    "Elena came by at five, singing. She doesn't know that she does it, so don't tell her.",
    "Elena says thank you for last night. She was halfway out of the door, and that's how I know she meant it.",
  ],
  holt: [
    "He asked me how you take your coffee. The director of this whole place, love, and he wrote it down.",
    "There were two chairs out in that office this morning. He hadn't put the second one back.",
    "He had his door open when I walked past, and he was smiling at a memo. I put that down to last night.",
  ],
  priya: [
    "Priya's drawn you something on a napkin. I think it's a core. It might be a flower.",
    "Priya says you ask good questions. She told me two of them, and now I can't stop thinking about neutrons.",
    "Priya came in with wet boots and a big smile. I didn't ask. I assumed that it was you.",
  ],
  jordan: [
    "Jordan's been in, telling the one about last night. You come out of it quite well.",
    "Jordan's saved you the end of the good pastry. He never saves anybody the end.",
    "Jordan says the two of you talked until they turned the lights off. He hasn't stopped since, mind you.",
  ],
  mabel: [
    "Thank you for last night, love. It's a big room, once the chairs are up.",
    "You dried the cups last night, and you put them back in the wrong order. I've left them. I like it.",
    "My husband asked who I'd been laughing with. I said, nobody, just the help.",
  ],
  home: [
    "You went home last night. Good. You look like somebody who's met a pillow.",
    "I saw your lights go past yesterday, right on time. I nearly clapped.",
    "Did you cook last night? You've got the look of somebody who cooked.",
  ],
};
export const mabelSawLater = (part: number, day: number, last: Evening): string => MABEL_LATER[last][(part + day) % MABEL_LATER[last].length];

/** Yesterday's note, from the person it went to, or didn't. */
const HOLT_KNOWS: Record<2 | 3 | 4 | 5, Record<"told" | "wrote" | "left", string>> = {
  2: {
    told: two(["Elena has told me about fourteen-B, and who found it. Thank you for walking it down with her.", "Elena told me about fourteen-B, and who found it. Thanks for walking it down with her."]),
    wrote: two(["Your note on fourteen-B is filed, and the valve is shut. That is one.", "I filed your note on fourteen-B, and the valve's shut. That's one."]),
    left: two(["The log says that fourteen is shut. I have no reason to doubt it. I find that I keep looking at it.", "Log says fourteen's shut. No reason to doubt it. I just keep looking at it, and I don't know why."]),
  },
  3: {
    told: two(["Tommy came to see me with a tag in his hand. He said that he hung it, and that you found it. One sentence.", "Tommy came by with a tag in his hand. Said he hung it, and you found it. All in one breath."]),
    wrote: two(["2A is fixed. Tommy asked me who wrote the page. I suggested that he ask you.", "2A's fixed. Tommy wanted to know who wrote it up. I said, go ask."]),
    left: two(["Tommy's job was moved to another day. The reason given was “scheduling”. I have never met him.", "Somebody moved Tommy's job. The reason says “scheduling”. I'd like to meet this Scheduling guy."]),
  },
  4: {
    told: two(["Marcus brought me his own correction, with the unit underlined. He was almost cheerful.", "Marcus handed me his own correction, unit underlined and everything. He was nearly smiling."]),
    wrote: two(["The north stair is open again. Thank you for the page.", "North stair's open again. Thanks for writing that up."]),
    left: two(["People still go around the north stair. I went around it myself this morning, and I could not have told you why.", "Everybody's still going around the north stair. I did it myself this morning. Couldn't tell you why."]),
  },
  5: {
    told: two(["The log is closed. It says that nobody was there, and why. I slept very well.", "Log's closed. It says nobody was there, and it says why. I slept great."]),
    wrote: two(["Jordan asked to read the report before I signed it. He changed one word, to be less kind to himself.", "Jordan read the report before I signed it. He changed one word, and it made him look worse. That kid."]),
    left: two(["The log is closed. Your initials are at three o'clock. I expect that you had a reason.", "Log's closed. Those are your initials at three o'clock. I figure you had a reason."]),
  },
};
export const holtKnows = (day: 2 | 3 | 4 | 5, call: Call): string => HOLT_KNOWS[day][call === "hour" ? "wrote" : call];

/** What you can say to Mabel over the cup, and to Holt before you go. */
export const BEAT_ASK: Record<2 | 3 | 4 | 5, { mabel: Ask; holt: Ask }> = {
  2: {
    mabel: [
      ["I'll go and see him.", "You do that. Don't tell him I sent you. He'll know."],
      ["Maybe he just didn't want it.", "Twenty-eight years, and he's never not wanted it. Go and look, love."],
    ],
    holt: [
      ["The same as yesterday.", two(["The same every day. It is a very dull rule, and it has never let me down.", "Same every day. It's a boring rule. It's never let me down."])],
      ["What are you worried about?", two(["That I would tell you, and that you would then look only for that.", "That if I tell you, that's the only thing you'll look for."])],
    ],
  },
  3: {
    mabel: [
      ["What if he doesn't want me there?", "Then he'll say so, at length. And after that he'll show you the number."],
      ["How long has he been at it?", "Long enough that I know the tune."],
    ],
    holt: [
      ["And if the paper's right?", two(["Then you will have confirmed it, and I will sleep. I win either way.", "Then you checked, and I get to sleep. I win either way."])],
      ["Has anyone else asked?", two(["No one. That is the part I do not care for.", "Nope. That's the part I don't like."])],
    ],
  },
  4: {
    mabel: [
      ["What happened?", "If I knew, I'd have said, love. Something in the night. They've both got the same look."],
      ["I'll be careful with him.", "Be careful, and be plain. He can always tell when people are only being careful."],
    ],
    holt: [
      ["In that order?", two(["In that order. I have done it the other way. It does not work.", "In that order. I've done it backwards. It doesn't work."])],
      ["Is he in trouble?", two(["Not with me. I would like him to hear that before he hears anything else.", "Not with me. I'd like that to be the first thing he hears."])],
    ],
  },
  5: {
    mabel: [
      ["Is it really that blue?", "Bluer. I've spent forty years trying to find paint that color."],
      ["Aren't you coming?", "I've seen it, love. I'd like you to see it without somebody telling you about it."],
    ],
    holt: [
      ["I'm ready.", two(["I know. I had this on the calendar for next month. I moved it.", "I know you are. I had this down for next month. I moved it up."])],
      ["What if I get it wrong?", two(["Dr. Sharma will tell you, kindly, and at some length. That is what today is for.", "Priya will tell you. Nicely. For about an hour. That's what today's for."])],
    ],
  },
};

// ---------------------------------------------------------------------------------------------------------------
// On the way past: one talk a day with everybody

/** What you did about each day so far, and where you spent last evening. */
export interface Past {
  calls: Record<1 | 2 | 3 | 4, Call>;
  last: Evening | null;
}
type Small = { open: string; mood?: Line["mood"]; more?: string | null; ask: Ask };
const pick = (call: Call, told: string, wrote: string, left: string) => (call === "told" ? told : call === "left" ? left : wrote);

const SMALL: Record<2 | 3 | 4 | 5, Partial<Record<NpcId, (p: Past) => Small>>> = {
  2: {
    mabel: () => ({
      open: "Go on, love. It won't walk up and introduce itself.", mood: "wry",
      ask: [
        ["Any hints?", "Only the one I give everybody. Look at the thing. Then look at what's been written about the thing."],
        ["What's Tommy like?", "Kind, and loud about everything except that. When he's quiet, something's bothering him."],
      ],
    }),
    elena: (p) => ({
      open: "Tommy didn't say good morning. He always says good morning.",
      ask: [
        ["Did you ask him why?", "I asked if he'd eaten. He said yes. He's a terrible liar. It's his shop, though. He'll get to it."],
        pick(p.calls[1], "told", "wrote", "left") === "left"
          ? ["How's your daughter?", "She's decided that she only eats triangles. So that was my morning. Toast, in triangles."]
          : ["How's fourteen-B?", pick(p.calls[1], "Shut, and dry. I walked past at five with a flashlight, just to look at it. I slept, too.", "Shut. I'd have liked to hear it from you. But it's shut, and that's the part that matters.", "")],
      ],
    }),
    holt: () => ({
      open: "Through Engineering. Take your time.",
      ask: [
        ["What if I don't find anything?", two(["Then tell me that, with a time on it. If you looked, nothing is an answer.", "Then tell me that, with a time on it. If you looked, nothing's an answer."])],
        ["Do you always stand out here?", two(["On Tuesdays. People will tell a man in a hallway what they would never bring to his office.", "Tuesdays, yeah. Folks'll tell a guy in a hallway stuff they'd never bring to his office."])],
      ],
    }),
    tommy: () => ({
      open: "Don't mind me, boss. Look at whatever you like.", mood: "tired",
      ask: [
        ["Is everything all right?", "Yeah. Sure. Something's bugging me, and I can't find the end of it. You ever get that?"],
        ["How long have you had this shop?", "Twenty-eight years. Two of these pumps are older than you are, so be nice to them."],
      ],
    }),
  },
  3: {
    mabel: () => ({
      open: "Still tapping. Go and see him.",
      ask: [
        ["Does he always do that?", "Only when he's right and wishes he wasn't, or when he's wrong and doesn't know it. I can't tell which."],
        ["What do I say to him?", "Nothing clever. Ask him what the number is. He can't resist being asked for a number."],
      ],
    }),
    elena: (p) => ({
      open: "Long night. My daughter had a fever. She's fine. I'm running on Mabel's coffee.", mood: "tired", // OWNER
      more: p.last === "elena" ? "We found the crayon, by the way. It was in my coat. She's drawn you. You're next to the dragon." : null,
      ask: [
        ["Should you be here?", "My sister has her. She's sitting up, and she's asked for a popsicle twice. If it gets to three, I'm going."],
        ["Can I take something off your list?", "You can walk the hall for me at ten. Just walk it, and look. Thank you. Not many people offer."],
      ],
    }),
    holt: (p) => ({
      open: "If you see something today, that page is where it goes.", // OWNER
      ask: [
        p.calls[2] === "left"
          ? ["Did you ever meet him?", two(["Scheduling? No. I have asked three people for his extension.", "Scheduling? Nope. I've been asking around. Nobody's got his number."])]
          : ["How was yesterday's?", pick(p.calls[2], two(["There was no page. Tommy came and told me himself. I will take that over a page.", "Wasn't one. Tommy came and told me himself. I'll take that over paper."]), two(["Clear. A time, a place, a pump. I handed it on exactly as it was.", "Real clear. A time, a place, a pump. I passed it along just how you wrote it."]), "")],
        ["Do you read all of them?", two(["Every one, and some of them twice. It is the part of the job that I would do for nothing.", "Every one. Some of them twice. I'd do that part of the job for free."])],
      ],
    }),
    tommy: (p) => ({
      open: "Everybody's walking around the stair today. Adds a minute each way. I counted.", mood: "wry",
      more: p.last === "tommy" ? "Thanks for last night, by the way. I'm usually on my own down there, losing to that thing." : null,
      ask: [
        ["Why don't they use it?", "Ask five people, you get five shrugs. I don't like a shrug. I'd rather have a bad reason."],
        ["How's 2A?", pick(p.calls[2], "Purring. I told her that you said the four words right. She said, who?", "Fixed. Hey, I was short with you yesterday. It wasn't you. It was my name on a card, and I heard it from upstairs.", "Still waiting. They moved my job. Somebody must know why, and nobody's telling me.")],
      ],
    }),
    marcus: () => ({
      open: "Sorry, one second. I'm mid-calculation, and if I stop now I lose the whole thing.", mood: "tired", // OWNER, trimmed
      ask: [
        ["I can wait.", "Done. Thank you. People usually start talking at about the second decimal place."],
        ["What are you working out?", "Whether I'm wrong. It's most of the job. So far I'm not, and that's what's bothering me."],
      ],
    }),
  },
  4: {
    mabel: () => ({
      open: "I put sugar in his. He didn't notice. He always notices.", mood: "soft",
      ask: [
        ["Whose?", "Jordan's, love. He takes it black, and he'll tell you why for ten minutes. Today, not a word."],
        ["What should I do?", "Let him be polite at you for a bit. He'll run out. Nobody can keep that up."],
      ],
    }),
    elena: () => ({
      open: "There's soup in the break room fridge. Nobody's going to claim it.", // OWNER
      ask: [
        ["Is it yours?", "Nobody's going to claim it. It's good soup. Jordan hasn't eaten, if you were wondering who it's for."],
        ["You look after him.", "He came here with one bag and a bad reference. I read the reference. Then I asked him. I believed him."],
      ],
    }),
    holt: () => ({
      open: "I'm all right. I'm only sitting down.", mood: "soft",
      ask: [
        ["You don't usually.", two(["No. I was once told that I never stood up for people, so I began to. It appears that I can do both.", "No, I don't. Feels weird, doesn't it? I might do it again."])],
        ["Can I get you anything?", two(["A second pair of eyes, when you have seen it for yourself. And possibly a cookie.", "Your eyes on something, once you've seen it yourself. And a cookie, if they've got any."])],
      ],
    }),
    tommy: () => ({
      open: "Knees are bad today. Rain last night. Twenty-eight years on concrete does that.", mood: "wry", // OWNER, "coming" to "last night"
      ask: [
        ["Should you be on the stairs?", "I've got a deal with the stairs. I go slow, and they don't tell my doctor."],
        ["Did it rain all night?", "Came down in buckets around three. Woke me up. I live on the lake road, and I'd swear I heard a truck horn."],
      ],
    }),
    marcus: (p) => ({
      open: "I'm told I'm a lot before lunch.", mood: "wry", // OWNER
      more: p.last === "marcus" ? "Thank you for sitting with me last night. I'm also told that I narrate." : null,
      ask: [
        ["Who told you that?", "Priya. And a survey. And my mother, on Sunday, at some length."],
        p.calls[3] === "left"
          ? ["You've stopped tapping.", "Have I? I've moved on to clicking a pen. I've missed something, and it'll come to me, probably at dinner."]
          : ["How are the stickers?", pick(p.calls[3], "All correct. I've checked them three times: with you, without you, and once to see if I still could.", "Corrected. I did it at six in the morning, so that nobody would see. And now I've told you, so there we are.", "")],
      ],
    }),
    jordan: () => ({
      open: "Is there anything I can get you? No? Okay. Thank you.", mood: "soft",
      ask: [
        ["You don't have to get me anything.", "Right. No. Sorry. It's just, when I don't know what to do with my hands, I make people coffee."],
        ["Did you sleep?", "A bit, thank you. I'm fine. Really."],
      ],
    }),
  },
  5: {
    mabel: () => ({
      open: "I always liked Fridays on the floor. Tired people are more honest.", mood: "warm", // OWNER, trimmed
      ask: [
        ["Are you coming down to the lake?", "I'm bringing the kettle. It's lived indoors for forty years. It may as well see some water."],
        ["You're in a good mood.", "I've been counting my wall. I won't say how many. You can come and look when you're done."],
      ],
    }),
    elena: (p) => ({
      open: "Last day. Everybody's rushing. That's when I slow down on purpose.", // OWNER, trimmed
      more: p.last === "elena" ? "Thanks for last night. It's a better tailgate with somebody on the other end of it." : null,
      ask: [
        ["What do you slow down for?", "The pump room door. I try the handle twice on a Friday. It's always locked. I still try it."],
        ["How's your daughter?", "Back at school, telling everybody that her fever was a thousand degrees."],
      ],
    }),
    holt: (p) => ({
      open: "She has been looking forward to this since Monday. She won't say so.", mood: "wry",
      more: p.last === "holt" ? two(["You left your cup in my office. I have washed it. It has a place on the shelf now.", "You left your cup in my office. I washed it. It lives there now."]) : null,
      ask: [
        ["And you?", two(["I drew one, years ago. It came back to me with a note. The note said, “Where does the heat go?”", "I drew one once, a long time ago. It came back with a sticky note on it. “Where's the heat go?”"])],
        ["How's the log?", pick(p.calls[4], two(["Complete. It has a hole in it, and a reason beside the hole. It is the best page I have read all month.", "Done. It's got a hole in it, and a reason next to the hole. Best page I've read all month."]), two(["Complete. Jordan's name is spelled correctly, and so is what he did right. I made sure of both.", "Done. We spelled his name right, and we put down what he did right, too. I made sure."]), two(["Finished, apparently. I have read it twice. I may ask you about it, one of these days.", "It's finished, looks like. I've read it twice. I might ask you about it sometime."]))],
      ],
    }),
    tommy: () => ({
      open: "Do me a favour. Wear the good boots. Not those.", mood: "wry", // OWNER
      ask: [
        ["What's wrong with these?", "Nothing, if you like tripping on a grating in front of Priya. Take mine. They're ugly, and they grip."],
        ["Have you been in there?", "Lots of times, with a wrench. I still go quiet for a second when I walk in. Don't tell the pumps."],
      ],
    }),
    marcus: () => ({
      open: "I'd come and watch, but I'd only correct your units.", mood: "wry",
      ask: [
        ["Come anyway.", "Really? No. Go on. It's your first one. I'll read it afterwards, and I'll be insufferable."],
        ["I'll write every unit down.", "That's the nicest thing that anybody's said to me since Wednesday."],
      ],
    }),
    jordan: (p) => (p.calls[4] === "left"
      ? {
        open: "It's a very nice room, I hear. I hope you enjoy it.", mood: "soft",
        ask: [
          ["How are you today?", "Fine, thank you for asking. Everything's fine."],
          ["Are you coming to the lake?", "I might have some things to do. Thank you, though."],
        ],
      }
      : {
        open: "Go see it! It's the best room in the building. It's also the only one with no snacks.", mood: "warm",
        more: p.last === "jordan" ? "Last night was great. My arm hurts. I'm telling everybody it's from work." : null,
        ask: [
          ["How are you today?", p.calls[4] === "told" ? "Good. Like, actually good. I slept nine hours. It turns out that was half of it." : "I'm okay. I read the report. It's fair, it's all true. I just didn't love seeing my name in one again."],
          ["Bowling tonight?", "It's Friday, so it's the lake. Everybody goes. Well, everybody who's speaking to each other."],
        ],
      }),
    priya: () => ({
      open: "Come and stand here. Everything's easier to understand standing next to it.", mood: "warm", // OWNER, "find me at the tank" to "stand here"
      ask: [
        ["Is it loud in there?", "It hums. You feel it in your feet before you hear it. That's half the reason I ask about boots."],
        ["Were you nervous, your first time?", "I cried in a stairwell. Then I went in, and I forgot to be nervous, because it was so blue."],
      ],
    }),
  },
};
/** The talk of the day with somebody in week 1: they say something, you answer, they answer you. */
export function smallTalk(day: 2 | 3 | 4 | 5, npc: NpcId, past: Past): Line[] | null {
  const s = SMALL[day][npc]?.(past);
  if (!s) return null;
  return asking([line(npc, s.open, s.mood), ...(s.more ? [line(npc, s.more, "warm")] : [])], `say:d${day}:${npc}`, s.ask);
}
/** You've already talked today, and nothing else is waiting to be said. */
export const AGAIN: Record<NpcId, string> = {
  mabel: "Off you go, love. The cup'll still be here.",
  holt: two(["I will be here. You need not report that I am still here.", "Still here. You don't need to write that one up."]),
  elena: "Everything okay? Good. Then I'll see you out there.",
  tommy: "You again. The pumps are starting to talk, boss.",
  marcus: "I've still got the same number. I'll shout if it changes.",
  jordan: "Hey again. I'd walk with you, but I'm supposed to look busy.",
  priya: "Take your time. It isn't going anywhere, and neither am I.",
};
/** The same in the later weeks: a different few words each time, since you're there for eighteen more of them. */
export const AGAIN_LATER: Record<NpcId, [string, string, string]> = {
  mabel: ["Go on, love. I'll be here, and so will the kettle.", "You've had yours. Let somebody else have a go at the counter.", "Twice in one day. I'll have to start charging."],
  holt: [
    two(["I have nothing to add to this morning. I enjoyed it, however.", "That's all I've got. It was good, though."]),
    two(["You are still looking around. Good. Carry on.", "Still looking around? Good. Keep going."]),
    two(["If it is urgent, say so. If it is not, I am glad of the visit.", "If it's urgent, say it. If it's not, hey, good to see you."]),
  ],
  elena: ["I'm all right. Are you all right? Okay, then.", "Nothing new since the last time you asked. I'd tell you.", "Walk with me or walk on. I'm behind."],
  tommy: ["Still here, boss. So are the pumps.", "I told you all my good ones already today.", "Grab a rag, or get out of the light."],
  marcus: ["I haven't thought of anything since. I'm trying to.", "Same as before. To two decimal places.", "Was there a question? I can pretend there was a question."],
  jordan: ["Hey. Still hey.", "I've got, like, nine minutes of round left. Catch me after.", "If anybody asks, I was walking the whole time."],
  priya: ["Go and look at something. Then come back and tell me what it was.", "I'm counting. Give me a minute. ...No, I've lost it. Hello.", "You again. Good. I was starting to talk to the rail."],
};
