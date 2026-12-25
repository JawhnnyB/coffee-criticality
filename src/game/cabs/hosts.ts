/**
 * Whose cabinet it is. The prize for clearing it is theirs too (parlorPrizes.ts), so they're beside the screen while
 * you play, and they notice things. A game says what happened (`says`); this is what they say about it.
 */
import type { Mood, NpcId } from "../content";

type Said = [string, Mood];
export interface Host {
  who: NpcId;
  hello: Said[];
  on: Record<string, Said[]>;
}
export const HOSTS: Record<string, Host> = {
  golf: {
    who: "mabel",
    hello: [["Five holes. I laid them out on the back of a delivery note.", "warm"], ["Take your time. Nobody's behind you.", "soft"]],
    on: {
      ace: [["In one. I'm telling everyone, and I'm adding ten yards to it.", "warm"], ["Well. That's how you're meant to do it, I'd forgotten.", "warm"]],
      under: [["One under. You've stopped trying to hit it hard, haven't you?", "warm"], ["That was tidy.", "soft"]],
      par: [["That's what the card says it should take.", "even"], ["Par. No complaints from the kitchen.", "soft"]],
      over: [["It went in. That's the bit that counts.", "soft"], ["The slope got you. It gets everyone, it got my sister.", "wry"]],
      water: [["That's the lake's now. Have another, it's one on the card.", "wry"], ["There's about forty of them down there.", "wry"]],
      kettle: [["Mind my kettle.", "wry"]],
      van: [["That's Elena's van you've hit. I won't say anything.", "wry"]],
    },
  },
  bowl: {
    who: "jordan",
    hello: [["Stand, aim, then let go. The arrow doesn't wait for you.", "even"], ["Lane two. It leans left. I've stopped fighting it.", "wry"]],
    on: {
      strike: [["All ten. One ball and the pins did the rest of it.", "warm"], ["That's the sound I come here for.", "warm"]],
      spare: [["That counts. A spare's the harder one, honestly.", "soft"], ["Cleaned it up. Nice.", "warm"]],
      split: [["Oh, that's a rotten one to be left with. Pick a side.", "wry"]],
      gutter: [["Gutter. I did three in a row on Thursday, you're fine.", "wry"], ["It drifts. Start a board further over.", "even"]],
      few: [["You've got another ball.", "even"], ["Catch the front one a little off its nose. Dead centre goes straight through.", "even"]],
    },
  },
  fish: {
    who: "elena",
    hello: [["The longer the cast, the bigger they are. And the harder.", "even"], ["Don't pull at a nibble. Wait until it goes right under.", "even"]],
    on: {
      early: [["That was only a nibble.", "wry"], ["You felt it think about it. Let it finish.", "wry"]],
      late: [["It let go. They don't hold on for long.", "even"]],
      snap: [["Line's gone. When it runs, let it.", "even"], ["You held on too hard. I do that too.", "soft"]],
      away: [["It's out in the deep now. Keep the line tight next time.", "even"]],
      small: [["That's a keeper. Just.", "wry"], ["My daughter would name that one.", "soft"]],
      big: [["Look at the size of that. I'm not helping you carry it.", "warm"], ["That's supper for a week.", "warm"]],
      bowfin: [["That's a bowfin. I've been trying for that since June last year.", "warm"]],
    },
  },
  catch: {
    who: "tommy",
    hello: [["Five boards. Some of them have nothing wrong with them, boss. Say so when they don't.", "even"], ["Don't look for the wrong one. Look at each one.", "even"]],
    on: {
      hit: [["That's the one.", "warm"], ["Good. Somebody would've opened that.", "even"]],
      clean: [["Right. Nothing there, and you said so. That's harder.", "warm"], ["Clean board, signed clean. That's the job.", "even"]],
      wrong: [["That one's fine. Read it again.", "even"], ["Slow down, boss.", "even"]],
      missed: [["You signed that, and one of them was wrong.", "sharp"]],
    },
  },
  rods: {
    who: "marcus",
    hello: [["In order, and overlapping. The counts will tell you when you're close.", "even"], ["Pull a little, then wait. It lags. Everybody forgets that it lags.", "even"]],
    on: {
      doubled: [["The counts doubled, so you've come half the way there. The same again and you're critical.", "even"]],
      close: [["Close now. Small steps.", "even"]],
      critical: [["There. The rate's holding on its own. That's critical.", "warm"]],
      fast: [["That's too quick. Put some back in.", "sharp"]],
      sequence: [["Out of order. The one before it has to be further out.", "even"]],
      trip: [["And that's the trip. It did its job. Say the number and we start again.", "even"]],
      hold: [["That's it. You're not driving it, you're leaning on it.", "soft"]],
    },
  },
  load: {
    who: "marcus",
    hello: [["You can see what they'll ask for next. Most people only look at now.", "even"], ["One move a turn. That's about right for a real shift, too.", "wry"]],
    on: {
      warm: [["That one's at three. It can't take another.", "sharp"], ["Three. Put the rods there, or somewhere it crosses.", "even"]],
      leak: [["There's a leak. You've got three turns, so don't use all three.", "even"], ["Another leak. You can fix it or watch it.", "wry"]],
      fixed: [["That's that one done.", "soft"], ["Good. Early's cheap.", "warm"]],
      hot: [["Too hot. Take it back if you've still got one.", "sharp"]],
      held: [["Eight turns, and nobody in town noticed. That's the job.", "warm"]],
    },
  },
  phys: {
    who: "priya",
    hello: [["Every dot's a neutron. White ones are fast and green ones have slowed down.", "even"], ["A gold flash is a fission. A red one just got eaten.", "even"]],
    on: {
      pin: [["One pin first. Get k to one and leave it there.", "even"]],
      xenon: [["Xenon. It eats the slow ones, so k drops. Pull some rod to make up for it.", "even"]],
      doppler: [["Hot fuel catches more of the fast ones on the way down. That's Doppler, and it's on your side.", "warm"]],
      steam: [["Steam in the water. Less of it to slow them down.", "even"]],
      core: [["That's a pin. Now the whole core, and it's never level by itself.", "warm"]],
      tiltxe: [["Xenon's all on the left, so the power goes right. Put the absorber where the power is.", "even"]],
      smaller: [["Smaller core, bigger edge. More of them get out.", "even"]],
      bare: [["No reflector on the right now. What goes out that side doesn't come back.", "even"]],
      leaned: [["It got away to one side. It's quicker than you'd think.", "soft"]],
      mc: [["Now do it by counting. Set the rods, fire some, see what k comes out as.", "even"]],
      toohigh: [["It's over one, and it isn't luck by now. Rods in a bit and start counting again.", "even"]],
      toolow: [["Under one. Pull some rod and count again.", "even"]],
      found: [["That's a critical search. Mine take a weekend, to be fair.", "wry"]],
      late: [["That's the budget. It's always the budget.", "wry"]],
      ran: [["It ran. Rods first, next time.", "even"]],
      died: [["It died on you. Pull some rod sooner.", "soft"]],
    },
  },
  pebble: {
    who: "priya",
    hello: [["Seven pebbles. A real one goes round about six times before it's done.", "even"], ["Wait for the gate. It isn't in a hurry and neither are you.", "even"]],
    on: {
      core: [["Middle of the bed. That one got the flux it came for.", "warm"], ["Centre. Good.", "warm"]],
      round: [["Back up the tube. It's not spent yet.", "even"], ["That's a second pass. They do that.", "even"]],
      out: [["Out at the edge. Fewer neutrons there, they leak.", "even"]],
      gate: [["It hit the gate.", "wry"]],
    },
  },
  plot: {
    who: "mabel",
    hello: [["Seed, water, and watch for the beetles. The can runs out.", "even"], ["Pick them when they're ripe, not after. They sulk.", "wry"]],
    on: {
      ripe: [["That's a good one. Put it by the till.", "warm"], ["There's lunch.", "warm"]],
      wilt: [["That one went over. It's compost, it's not wasted.", "soft"]],
      beetle: [["Beetle. Shoo it, it doesn't mean anything by it.", "wry"]],
      eaten: [["Well, somebody's had their tea.", "wry"]],
      dry: [["The can's empty. The barrel's on the left.", "even"]],
    },
  },
};
/** The next thing to say about it, never the same one twice running. */
export function lineFor(id: string, cue: string, n: number): Said | null {
  const h = HOSTS[id], list = cue === "hello" ? h?.hello : h?.on[cue];
  return list?.length ? list[n % list.length] : null;
}
