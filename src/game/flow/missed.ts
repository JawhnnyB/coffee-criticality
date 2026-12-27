/**
 * What happens when you say that both lists match, and they don't (docs/GAME-FLOW.md, "If you miss it": a wrong call isn't
 * corrected on the spot, and you learn at dusk).
 *
 * On a floor that has been steady for a while, somebody asks you to read it back, once. On any other floor nobody does. They take your
 * word for it, the day goes on, and the evening tells you. The next morning it is on the list of things you can still go and
 * say. The place it does damage is the same as if you had seen it and kept quiet (plan.ts `next.left`, aftermath/pairs.ts).
 *
 * Pure. Lines are AI-drafted by Claude, for the owner to read (docs/decisions-pending.md, docs/ai-content.md).
 */
import type { Line, NpcId } from "../content";
import { NAMES, speak, type DayKit, type Said } from "./plan";
import { DAY_NAME } from "./days";
import { two } from "./two";

const HE: Record<NpcId, "He" | "She"> = { mabel: "She", holt: "He", elena: "She", tommy: "He", marcus: "He", priya: "She", jordan: "He" };

/** The person you are closest to, on the radio. `same` is the day's own nudge. */
export const readBack = (who: NpcId, same: string): string => `${NAMES[who]}'s on the radio. ${HE[who]} asks you to read it back. ${same}`;

/** They take your word for it. Two each, for the people who have a day most weeks. */
const TOOK: Record<NpcId, Said[]> = {
  tommy: [
    [["You radio Tommy that it all matches.", "even", "you"], ["Copy that, boss. One less thing.", "warm"], ["You hear him start to whistle before he lets go of the button.", "even", "you"]],
    [["You radio Tommy that it all checks out.", "even", "you"], ["Then it does. I'll take your eyes over mine.", "warm"], ["He doesn't go and look for himself.", "even", "you"]],
  ],
  elena: [
    [["You radio Elena that it all matches.", "even", "you"], ["Copy. Thank you. That's one I don't have to think about tonight.", "warm"], ["You can hear her pen cross it off.", "even", "you"]],
    [["You radio Elena that it all checks out.", "even", "you"], ["Good. You read it, so I'm not going to.", "even"], ["She goes on to the next thing.", "even", "you"]],
  ],
  marcus: [
    [["You radio Marcus that it all matches.", "even", "you"], ["Oh, good. Good. I had a feeling about that one, and I'm so glad it was just a feeling.", "warm"], ["The pencil stops tapping.", "even", "you"]],
    [["You radio Marcus that it all checks out.", "even", "you"], ["That's a relief. I'd have gone over it again, but if you've been over it, I won't.", "warm"], ["He doesn't.", "even", "you"]],
  ],
  priya: [
    [["You radio Priya that it all matches.", "even", "you"], ["Thank you. I'd rather hear it from you than from a form.", "warm"], ["She writes your initials beside it.", "even", "you"]],
    [["You radio Priya that it all checks out.", "even", "you"], ["All of it? Good. Then I can stop wondering.", "warm"], ["She stops wondering.", "even", "you"]],
  ],
  jordan: [
    [["You radio Jordan that it all matches.", "even", "you"], ["Awesome. Thank you so much. I'll put you down for it.", "warm"], ["He writes your name in the log.", "even", "you"]],
    [["You radio Jordan that it all checks out.", "even", "you"], ["For sure? Okay. That's great. Thank you.", "warm"], ["He doesn't ask again.", "even", "you"]],
  ],
  mabel: [[["You tell Mabel that every number adds up.", "even", "you"], ["Well. If you looked, love, then you looked.", "even"], ["It's quiet for a second, and then she goes back to her cups.", "even", "you"]]],
  holt: [[["You radio Holt that it all matches.", "even", "you"], [two(["Thank you. Then I will sign it.", "Good. Then I'll sign it."]), "even"], ["You hear the pen.", "even", "you"]]],
};
/** They knew. They were hoping that you'd say it (day keys are part:day). */
const KNEW = new Set(["3:3", "4:3", "5:1", "8:2", "8:3", "9:3", "9:4"]);
const knew = (who: NpcId): Said => [[`You radio ${NAMES[who]} that it all matches.`, "even", "you"], [`There's a pause. ${HE[who]} says thank you, and there's another one before ${HE[who].toLowerCase()} lets go of the button.`, "even", "you"]];
/** Week 1's Thursday is a log, and saying it matches means putting your initials on it. */
const SIGNED: Said = [["You close the log and put your initials at the bottom. It takes four seconds.", "even", "you"], ["Awesome. Thank you so much. It looks so finished.", "warm"]];

export function took(part: number, kit: DayKit): Line[] {
  if (part === 1 && kit.day === 4) return speak("jordan", SIGNED);
  if (KNEW.has(`${part}:${kit.day}`)) return speak(kit.who, knew(kit.who));
  const all = TOOK[kit.who];
  return speak(kit.who, all[part % all.length]);
}

/** Going back to say it, when what you have to say is that you read it too fast. */
const HEARD: Record<NpcId, Said> = {
  elena: [["You read it, and you didn't see it. That's happened to me, with my own name at the bottom.", "even"], ["What I can't use is somebody who doesn't come back. You came back.", "warm"], ["Show me where. Then you read it to me, out loud, and I'll point.", "even"]],
  tommy: [["So it got by you. It got by me, too, boss, and I walk past it every day.", "even"], ["You know how many people come back and say so? I could count them on this hand.", "warm"], ["Come on. We'll look at it together this time. I'm slow, but I'm two more eyes.", "warm"]],
  marcus: [["It didn't? But you said... No. You said what you saw. That's all anybody can do.", "tired"], ["I'd already built two other things on top of it. It's fine. I'd much rather know.", "even"], ["Would you walk me through it? Slowly. I'm going to write it down this time.", "warm"]],
  priya: [["Oh. And I stopped looking, because you had.", "soft"], ["That's the trouble with two people checking. Each of them thinks the other one is the careful one.", "even"], ["Next time, don't tell me it matches. Tell me what you read. Come on, show me.", "warm"]],
  jordan: [["It didn't? Oh, man. Okay. Thank you for telling me.", "tired"], ["I put your name down, and I didn't even look. So that's kind of both of us.", "even"], ["Should we go and fix it? Like, right now? I'll get the log.", "warm"]],
  mabel: [["I thought so, love. I didn't like to say.", "soft"], ["You've got good eyes. You just didn't give them a minute.", "warm"], ["Hand me the phone. No, I'll do it. I know the extension.", "warm"]],
  holt: [
    [two(["I see. You read it quickly, and you told me that you had read it. Those are two different reports.", "So you skimmed it, and you told me you'd read it. I've done that. Those are two different reports."]), "even"],
    [two(["You have now brought me a third one. That is the one I will keep.", "Now you've brought me a third one, and that's the one I'm keeping."]), "warm"],
    [two(["Show me the line, please. We will correct it while we are both standing here.", "Show me the line. We'll fix it right here, while we're both on our feet."]), "even"],
  ],
};

interface Own {
  /** What you say. Missing: "I said it all matched on Tuesday. It didn't. I missed the tag on 2A." */
  own?: string;
  /** What they say. "next": the words they already had for being told late. "end": these, then the last of those. */
  late?: Said | "next";
  end?: boolean;
  /** What you missed, when the morning's name for it doesn't fit in that sentence. */
  thing?: string;
  later?: string;
  back?: [plant: string, person: string];
  /** The mornings after, by how many days old it is. */
  next?: Record<number, string>;
}
const OWN: Record<string, Own> = {
  "1:4": { thing: "the hole at 03:00" },
  "3:2": { back: ["The holdup tank reads sixty. Every other tank went up today, and that one didn't.", "Mabel mentioned it to one other person. She asked them not to quote her."] },
  "3:3": { own: "You reported twelve hours on Wednesday, and your badge said seventeen. I told you it all matched.", late: "next" },
  "4:3": { own: "Your round sheet has you in the diesel room at 02:14 on Wednesday. That door never opened, and I missed it.", late: "next" },
  "5:1": { own: "The slide said two. There are eleven condition reports. I told you they matched, and I hadn't counted.", late: "next" },
  "5:2": { later: "The day goes on. Nothing rings, and nobody wonders why.", back: ["The vent alarm is still in bypass. It's been quiet all day, and that's the reason.", "Elena told her sister that things have finally settled down."], next: { 2: "The vent alarm is still in bypass. There's paint on the switch from two different nights." } },
  "8:2": { own: "There's a rag on flange C. I told you on Tuesday that it was dry.", late: [["Yeah. There is. I'm the one who tied it.", "tired"], ["I kept walking past it. I think I was hoping somebody'd catch me, so I wouldn't have to say it myself.", "soft"]], end: true },
  "8:3": { own: "The east pool gauge reads eight inches high, and it isn't on the card. I missed it on Wednesday.", back: ["The east pool gauge reads eight inches high. One person knows that, and she keeps it in a notebook.", "Priya took her notebook home in her coat."], late: [["You'd have had to read my notebook to catch it. That's what's wrong with it, isn't it? It's in my notebook.", "soft"], ["I did that for four years, and nobody could have known to ask me. Come on, let's go and write it down.", "warm"]] },
  "9:3": { own: "Diesel 1 took two tries. The log only says it started. I read right past it on Wednesday.", late: [[two(["It was easy to read past. I wrote it so that it would be.", "It was easy to read past. I wrote it that way on purpose."]), "tired"], [two(["I will not do that again. I would ask you to check that I have not.", "I won't do that again. Keep checking me anyway."]), "even"]], end: true },
  "9:4": { own: "Your orange bag is inside the FME boundary on the pool deck. I told you yesterday that everything was back.", late: [["It's still up there. I was going to get it after. I was going to walk my own kid right under it.", "tired"], ["I knew it wasn't back when you said it was. I let you say it.", "soft"]], end: true },
  "10:4": { back: ["Nobody checked door 5 last night. It was on the list, as a joke.", "Jordan told everybody about the bucket of steam. Everybody laughed, and then Nora did."] },
};
const ownFor = (part: number, day: number): Own => OWN[`${part}:${day}`] ?? {};

/** The rest of the day, and the evening, when you learn it. */
export function missedEnd(part: number, kit: DayKit): { later: string; back: { plant: string; person: string } } {
  const o = ownFor(part, kit.day);
  return { later: o.later ?? kit.later.left, back: o.back ? { plant: o.back[0], person: o.back[1] } : kit.back.left };
}
/** The morning, `old` days after you said it matched. */
export function missedMorning(part: number, day: number, left: readonly string[], old: number): string {
  const at = Math.min(old, left.length - 1);
  const text = ownFor(part, day).next?.[at] ?? left[at];
  return old ? text : `You said it all matched. ${text}`;
}
/** What you say when you go back, and what you hear. */
export function missedTell(part: number, day: number, today: number, who: NpcId, next: { thing: string; late: Line[] }): { own: string; late: Line[] } {
  const o = ownFor(part, day);
  const own = o.own ?? `I said it all matched ${today - day === 1 ? "yesterday" : `on ${DAY_NAME[day]}`}. It didn't. I missed ${o.thing ?? next.thing}.`;
  if (o.late === "next") return { own, late: next.late };
  return { own, late: [...speak(who, o.late ?? HEARD[who]), ...(o.end ? next.late.slice(-1) : [])] };
}
