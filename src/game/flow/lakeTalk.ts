/**
 * Friday, by the lake. The week is over and whoever is still speaking to you has come down to the water. It used to be
 * one line each, in a gap between two buildings (the owner, 26 December 2026: "it says to talk to everyone but I can't
 * get infront of them and their conversations are not conversations but one lines"). Now they stand along the shore
 * (week.ts duskPost), and each of them says something, hears you, answers, and says good night.
 *
 * AI-drafted by Claude on 26 December 2026, waiting to be read (docs/ai-content.md, docs/decisions-pending.md). What they
 * open with on a later week is that week's own line (weeks/, `lake`), and in week 1 it is sim's (content.ts endingLines)
 * unless what you did says otherwise.
 */
import type { Line, NpcId } from "../content";
import type { Call } from "./model";
import { two, type Two } from "./two";
import { asking, PERSON, type Ask } from "./weekTalk";

type Mood = Line["mood"];
const see = (text: string): Line => ({ speaker: "", text, mood: "soft" });
const line = (npc: NpcId, text: string, mood: Mood = "even"): Line => ({ speaker: PERSON[npc], text, mood });

/** What the first week knows about you by Friday evening. `line` is what sim.ts would have had them say. */
export interface LakeFacts {
  npc: NpcId;
  held: boolean;
  call: Call;
  line: string;
  mood?: Mood;
}

/** You come and stand beside them. */
const FIND: Record<NpcId, string> = {
  mabel: "Mabel has carried the kettle all the way down here, and a bag of cups that don't match.",
  holt: "Holt is standing with his hands behind his back, looking at the water as if it had asked him something.",
  elena: "Elena is leaning on the van. Her keys are in her hand, and she isn't in a hurry.",
  tommy: "Tommy is skipping stones, and wishing each one good luck.",
  marcus: "Marcus is out here without a pencil. He keeps reaching for it.",
  jordan: "Jordan has saved you a place on the bench with his jacket. It's been there for a while.",
  priya: "Priya is watching the steam go up over the towers. She moves over to make room.",
};

/** Week 1, when the week held. `open` only where sim's own line would be wrong about what you did. */
const FIRST: Record<NpcId, (f: LakeFacts) => { open?: string; more?: string; ask: Ask; bye: string }> = {
  mabel: () => ({
    more: "Your first one's still up there, top left. I look at it when I'm waiting on the kettle.",
    ask: [
      ["I only told you your wall was wrong.", "That's all anybody ever does, love. You'd be surprised how few of them do."],
      ["Did you do this every Friday?", "Every one. Twenty years on the floor, and I've not missed one since. It's the same job, only with cake."],
    ],
    bye: "Good night, love. I'll see you when you come off nights, and I'll want to hear all of it.",
  }),
  elena: (f) => ({
    open: f.call === "wrote" ? "You went to Holt first, on Monday. I was sore about it until about Wednesday. Then I went and looked at a shut valve." : undefined,
    more: f.call === "told" ? "My daughter asked me who I'm working with now. I said, somebody who comes and gets me." : undefined,
    ask: [
      ["I nearly didn't say anything.", "I know. Everybody nearly doesn't. I've nearly not said things for nine years."],
      ["Were you all right, being told?", "No. For about a minute. Then I was glad it was a person, and not a phone call at three in the morning."],
    ],
    bye: "The van's open. Hop in whenever you're ready, and I'll drop you at your door.",
  }),
  tommy: (f) => ({
    open: f.call === "wrote" ? "I heard about that tag from upstairs, and I was mad for about an hour. Then I looked at my hands. So, thanks." : undefined,
    more: "2A says hi. She doesn't, but I told her that you'd be here.",
    ask: [
      ["Would you have started the job?", "Yeah. That's what gets me. I'd have looked at my own name on that tag, and put my hands right in."],
      ["You'd have caught it.", "I walked past it for three days, boss. No, I wouldn't. That's why there's two of us."],
    ],
    bye: "You've got nights now. Eat before you go in, and don't trust the first pot.",
  }),
  marcus: (f) => ({
    open: f.call === "wrote" ? "I read your note about my sticker. It was correct. It had units in it. I've decided not to be annoyed." : undefined,
    more: "I've put a label on the meter now. It says which unit it's in. It's a very small label.",
    ask: [
      ["How bad would forty milli have been?", "One shift on that stair would have been six years of your limit. So I'm pleased that I was only wrong."],
      ["And forty micro?", "A whole shift there is about a month of just being alive on this planet. Or nine flights across the country."],
    ],
    bye: "Right. Good night. That was a good week. I've checked.",
  }),
  holt: () => ({
    more: two(["I stood up today, for most of it. You may have noticed. I have decided to continue.", "I was on my feet all day today. Felt good. Think I'll keep it up."]),
    ask: [
      ["Were you worried?", two(["On Thursday, yes. A blank in a log is a small thing. What it can mean about people is not.", "Thursday, yeah. A blank in a log's no big deal. What it says about people is."])],
      ["What do I do about nights?", two(["The same thing, with less light. Write down what you see, at the time that you see it.", "Same thing, only darker. Write down what you see, when you see it."])],
    ],
    bye: two(["Good night. I have slept on four nights out of five this week. That is your doing, and I thank you for it.", "Night. I slept four nights out of five this week. That's on you, and I mean it as a compliment."]),
  }),
  priya: () => ({
    more: "I looked in on my way out. It's doing just what you said that it would.",
    ask: [
      ["Is it strange, that it runs without us?", "It doesn't, though. There are people in that control room right now. That's the part that everybody forgets."],
      ["What if I'd got it wrong?", "Then I'd have said so, before we signed. That's what the second name is for."],
    ],
    bye: "It'll still be making heat on Monday. Go and get some sleep.",
  }),
  jordan: (f) => ({
    more: f.call === "told" ? "I told Elena the whole thing, too. Rain, truck, all of it. She just said, did you get dry?" : undefined,
    ask: [
      ["Did the driver ever find the gate?", "Yeah. He left a thank-you card at the desk. It's got a time on it, so I put it in the log."],
      ["Would you do it again?", "Go out there? Every time. I'd just tell somebody first. It's, like, four words. I'm going out there."],
    ],
    bye: "So, nights. I walk, you watch. If I trip over something, write it down. Put a time on it.",
  }),
};

/** A week that didn't hold: only Mabel and Jordan come. Any week, so it names nothing. */
const NOT_HELD: Partial<Record<NpcId, { find: string; ask: Ask; bye: string }>> = {
  mabel: {
    find: "Mabel is on her own by the water, with two cups. She's only poured one.",
    ask: [
      ["I should have said it when I saw it.", "You should. You can still say it on Monday. It'll be harder, and it'll count just as much."],
      ["Is anybody else coming?", "Not tonight, love. They aren't angry. They're tired, and that's easier to be at home."],
    ],
    bye: "Here. Drink that, and then go home. I'll see you when I see you.",
  },
  jordan: {
    find: "Jordan looks at you, and then back at the water. He doesn't leave.",
    ask: [
      ["What would you have needed from me?", "A time and a place. That's all. I'd have gone and looked at it with you."],
      ["I didn't want to make it worse.", "Yeah. I've heard that one before. I think I've said it. It's always worse later."],
    ],
    bye: "Anyway. I'm walking the rounds next week, and you've got the cameras. So we'll be talking.",
  },
};

/** You've had your talk, and you came back. */
export const LAKE_AGAIN: Record<NpcId, string> = {
  mabel: "Still here? Good. So's the kettle.",
  holt: two(["I am still thinking about it. You may stand here, if you like.", "Still thinking. Pull up some lake."]),
  elena: "Whenever you're ready. I'll warm up the van.",
  tommy: "Four skips, just now. You missed it. That's a true four.",
  marcus: "I've thought of something else I should have said, and I'm saving it for Monday.",
  jordan: "Look at that. No radio. Just, like, water.",
  priya: "Listen. If the wind drops, you can hear the towers.",
};

/** The whole talk. `answers` is a later week's (LAKE_WEEKS below), with that week's own opening line. */
export function lakeTalk(f: LakeFacts, later?: { open: string; answers: LakeAnswers } | null): Line[] {
  const id = `say:lake:${f.npc}`;
  if (!f.held) {
    const n = NOT_HELD[f.npc];
    if (!n) return [line(f.npc, f.line, f.mood)];
    return asking([see(n.find), line(f.npc, f.line, f.mood)], id, n.ask, line(f.npc, n.bye, "soft"));
  }
  if (later) return asking([see(FIND[f.npc]), line(f.npc, later.open, "warm")], id, later.answers.ask, line(f.npc, later.answers.bye, "soft"));
  const t = FIRST[f.npc](f);
  return asking([see(FIND[f.npc]), line(f.npc, t.open ?? f.line, f.mood ?? "warm"), ...(t.more ? [line(f.npc, t.more, "warm")] : [])], id, t.ask, line(f.npc, t.bye, "soft"));
}

// ---------------------------------------------------------------------------------------------------------------
// The later weeks: what you can say to that week's line, what they say to that, and good night

export interface LakeAnswers {
  ask: Ask;
  bye: string;
}
const talk = (a: [string, string | Two], b: [string, string | Two], bye: string | Two): LakeAnswers => {
  const t = (x: string | Two) => (typeof x === "string" ? x : two(x));
  return { ask: [[a[0], t(a[1])], [b[0], t(b[1])]], bye: t(bye) };
};

/** By part of the campaign (calendar.ts): part 2 is week 3, part 10 is week 19. */
export const LAKE_WEEKS: Record<number, Record<NpcId, LakeAnswers>> = {
  2: {
    mabel: talk(
      ["When didn't you get to say it?", "My sixth year. A man called Arthur, and a ladder. He's fine. He sends a card. But I count now, love, every time."],
      ["You should sit down more often.", "I've tried it. My husband says that I do it like somebody waiting for a bus."],
      "Good night, love. And bring me back that cup.",
    ),
    holt: talk(
      ["It could have been a prettier record.", ["It could. I have read some very pretty ones. I was never able to use them for anything.", "Sure. I've seen real pretty ones. Not one of them ever helped me fix anything."]],
      ["Are you going home?", ["In a moment. I have always liked to be the last to leave, and I am trying to stop.", "In a minute. I always say that, and then it's nine o'clock."]],
      ["Good night. Thank you for those two digits. I would have read straight past them.", "Night. And thanks for catching those two digits. I'd have read right past them."],
    ),
    elena: talk(
      ["What if the radio goes off?", "Then she'll answer it, and tell them I'm eating. She's done it before. The control room was very polite to her."],
      ["Save me one.", "Come by at nine, and bring syrup. There are two grown women in that house and there's never any syrup."],
      "Go home at a normal time, please. One of us should.",
    ),
    tommy: talk(
      ["You could just look.", "I could. But they asked me not to. You start looking where people asked you not to, they quit telling you stuff."],
      ["Is that garage insured?", "My sister asked me that, in that voice. I said, for what? She said, exactly."],
      "Get some sleep, boss. You've got the cameras next.",
    ),
    marcus: talk(
      ["Did they get it right?", "Every word. One of them did a voice for step four. I've decided to allow it."],
      ["You could have gone in.", "Then they'd have been doing it for me. I wanted to hear how they do it when it's only for them."],
      "Good night. I'm going to go home and read something with no numbers in it. I've been told that they exist.",
    ),
    priya: talk(
      ["What does it sound like?", "Like a house at night, when somebody's left a tap on two floors down. I could listen to it for an hour. I did."],
      ["Do you miss it, when it's quiet?", "A little. It's silly. I know exactly where it is. It hasn't gone anywhere."],
      "There's rice left, if you want it. There's always rice.",
    ),
    jordan: talk(
      ["Would you do that? Sixty-one of them?", "Honestly? I'd miss everybody. He knows people in thirty states, and he eats dinner on his own. So I've been sitting with him."],
      ["Worse than yours?", "He wrote “flange” on Tuesday, and I logged a flamingo. We caught it. It counts as a catch, I asked."],
      "I'm on rounds next week. I'll wave at the cameras. You don't have to wave back. I'll just know.",
    ),
  },
  3: {
    mabel: talk(
      ["You were right about the tank.", "Thank you. Say it again, would you, a bit louder? There are people just over there."],
      ["What made you so sure?", "I wasn't sure, love. I was bothered. I've learned to go and look when I'm bothered."],
      "There's a barbecue tomorrow, and I've got ten tickets. I'm not asking.",
    ),
    holt: talk(
      ["“Very good” is a strong word, from you.", ["I had considered “satisfactory”. Dr. Sharma was standing there, and I thought that she had earned an adjective.", "I know. But you should've seen Priya's face. What was I going to say, “adequate”?"]],
      ["What did your sister say?", ["That she was glad. Then she asked me whether I had eaten. Everyone asks me that.", "She said, great, did you eat? Everybody asks me that."]],
      ["Good night. Please do something unremarkable this weekend. You have earned it.", "Night. Go do something boring this weekend. You earned it."],
    ),
    elena: talk(
      ["Will Dale call anyway?", "He'll call. He'll say that it isn't urgent, and it won't be, and my sister will tell him so. She's very good at it."],
      ["Can you leave it alone until Monday?", "I can do it until Sunday lunch. That's up from last time. Last time I came in on the Saturday, in slippers."],
      "You look tired. Go and be tired at home.",
    ),
    tommy: talk(
      ["Does it run?", "Oh, it runs. It doesn't stop. They did the engine first, and then they told me. So tomorrow we're doing brakes."],
      ["Did you get the wrenches back?", "All but the half-inch. The kid said, it's installed. I said, what do you mean, installed?"],
      "If you want to see a grown man run behind a lawn mower, come by on Sunday.",
    ),
    marcus: talk(
      ["Including you?", "Including me. Twice. I put mine on the same list as everybody else's. It's alphabetical, so I'm in the middle."],
      ["What do you think changed?", "I've got a theory, and it's mostly you. Don't let it go to your head. It's a very small sample."],
      "I'm going to sleep for eleven hours. I've worked it out.",
    ),
    priya: talk(
      ["Can I see it?", "Here. Predicted, and measured. Look how boring that is. You're the fourth person I've shown it to tonight."],
      ["You should frame it.", "I'll fold it into the back of my notebook, next to the one from the year when it didn't match. They can keep each other honest."],
      "Thank you for catching my typing. I'd have been so upset, and about nothing.",
    ),
    jordan: talk(
      ["It's eleven. I counted, too.", "No way. Okay, we have to go back and do it again. That's the rule. Two people, same number."],
      ["Is that a good thing?", "I think so? On the way here I noticed that a light was out. Old me would've just thought, huh, dark."],
      "Get some sleep. You've got nights, and I've got new batteries.",
    ),
  },
  4: {
    mabel: talk(
      ["What happened, that time?", "Nobody shouted. That was the thing. They just stopped telling each other things, and it was months before anyone noticed."],
      ["What keeps it going?", "Cake, and somebody always being willing to go first. It's been you more often than you'd think."],
      "Go on, love. I've had my turn.",
    ),
    holt: talk(
      ["When were you last wrong?", ["Wednesday, at about ten. It is in the log, with my initials. Thank you for asking. Nobody does.", "Wednesday, around ten. It's in the log. Nobody ever asks me that, so, thanks."]],
      ["What did the others say?", ["That they work too hard. I have been told that by a great many people. I wrote it down each time.", "They all work too hard. Every one of them. I've got a whole folder of guys who work too hard."]],
      ["Good night. I was more nervous than he was. I would prefer that he not know that.", "Night. I was more scared than he was. Keep that one to yourself."],
    ),
    elena: talk(
      ["What did Mabel say?", "That she'd wondered when I'd get around to it. Nine years, she let me think that I'd passed that thing on my own."],
      ["Who did sit with you?", "She did. All night, with a flask, asking me questions. I used to tell people I'd studied alone. I thought it sounded better."],
      "So say thank you early. It gets harder to bring up.",
    ),
    tommy: talk(
      ["Purple suits you.", "I look like a wizard. But I can read the date on a quarter from here, so who's laughing?"],
      ["What have you been reading?", "A cereal box. And then a whole procedure. Did you know there's a note on page nine? I've been walking past that note for years."],
      "Night, boss. I can see you leaving. That's new.",
    ),
    marcus: talk(
      ["How did they take it?", "One of them said, good, neither did the last one. I think that was a joke. I've written it down as a joke."],
      ["Who are the other two?", "Night shift. I'm coming in at two in the morning to say hello, which I'm told is strange. I'm doing it anyway."],
      "If I ever start saying “leverage”, stop me. I'm serious. You have my permission.",
    ),
    priya: talk(
      ["What did you tell her?", "That you checked my sheet as though you'd never met me, and you found it. She wrote back one word. Good."],
      ["How do they do it?", "The same way. Two people, out loud, finger on the line. It's nice to know there's somebody in Minnesota with a sore finger."],
      "I owe you two lunches. I've written it down.",
    ),
    jordan: talk(
      ["Where?", "There. No, left. See? He's got one leg up. He does that when he's thinking."],
      ["How do you know it's the same one?", "Bent feather, right side. I put it in the log. Elena asked me why there's a heron in the log, and I said, he was there."],
      "Okay. We should go, quietly. Go around by the lamp.",
    ),
  },
  5: {
    mabel: talk(
      ["I'd like that.", "There, see? Forty years of talking, and this turns out to be the bit I'm best at."],
      ["What have you put by for me?", "Something with your name on it. That's all you're getting, so don't make that face."],
      "Four nights, love. I'll leave the kettle out.",
    ),
    holt: talk(
      ["Can I have the three pages?", ["You may. There are two spelling mistakes. I found them myself, and I have left them in.", "They're yours. My niece checked the spelling. She left one in there, to see if I'd catch it."]],
      ["Thank you for reading everything I brought.", ["It was the best part of most mornings. I would not have predicted that.", "Are you kidding? That was the best part of my morning. Most mornings."]],
      ["Good night. I am going to stand here a little longer. You need not.", "Go on, get some sleep. I'm just going to stand here a minute."],
    ),
    elena: talk(
      ["What do you like about it?", "You put down what you didn't know. Most people leave that part out, and it's the part I can use."],
      ["What if I miss something?", "Then we'll both go and look. That's all that a log is for. It isn't a school report."],
      "Five twenty. Bring your cup out. I'll have coffee.",
    ),
    tommy: talk(
      ["That's a pretty good job description.", "Right? Twenty-eight years, and I never had one sentence for it. Now I hear it every time I can't find my keys."],
      ["What does your kid want to do?", "This week? Race go-karts, or be a dentist. I said, either way, you'll want to know about torque."],
      "Four more, boss. Don't go getting careless on me now.",
    ),
    marcus: talk(
      ["What did it say before?", "“Seems nervous. Asks too many questions.” You can still read it, there's only one line through it. That's the rule."],
      ["When did you change it?", "Your first Thursday. I just didn't tell you until now. I suppose that's an error too. Of omission."],
      "Good luck with the nights. You won't need it. Well. Statistically, you'll need a bit.",
    ),
    priya: talk(
      ["Doesn't it ever surprise you?", "Every time I look. It's the same number, and I'm still pleased to see it. Like a person, really."],
      ["What comes after this one?", "Another one just like it. And one day somebody else signs it, and I go for a very long walk. Not yet, though."],
      "Come and stand at the rail sometimes. You don't need a reason.",
    ),
    jordan: talk(
      ["We could do this every Friday.", "We do do this every Friday. That's, like, the best thing about it. Okay, talk about bowling, or I'm going to cry."],
      ["What'll you say on the radio?", "The usual. Turbine deck's dry, the heron says hi. I'll probably sing a bit around three. You can turn me down."],
      "Keep your radio on, okay?",
    ),
  },
  6: {
    mabel: talk(
      ["Did you have power at home?", "Not until ten last night. We had candles, and my husband played the piano in his coat. I didn't mind it one bit."],
      ["That's a lot of lights.", "It is. And every one of them is somebody looking for their slippers. I like to think about that."],
      "Get home, love, while it's all still on.",
    ),
    holt: talk(
      ["What was his name?", ["Walter. He has two daughters, and he does not like heights. I had not known that was possible.", "Walter. Two girls. Hates heights. Can you believe that?"]],
      ["What did you do for him?", ["I gave him my raincoat. It was borrowed. I have since had to explain that to its owner.", "I paid for his whole crew, and I drove him home. He slept the whole way there."]],
      ["Good night. There is still nothing on my calendar. I have checked it again.", "Night. Calendar's still empty. I might actually go fishing."],
    ),
    elena: talk(
      ["Congratulations. Are you all right?", "I think so. I cried in the van, and then I ate a granola bar. So I think so."],
      ["Who's going to take the shift?", "Dale. He doesn't know it yet, either. He's going to say that he isn't ready, and that's how I know."],
      "Keep it to yourself for now. It isn't a secret. I just want to tell them properly.",
    ),
    tommy: talk(
      ["What else have we stopped hearing?", "See, now I'm not going to sleep. It's a good question, though. I'm going to walk the shop Monday, and just listen."],
      ["It's nice, this.", "Yeah. My kid asked me once what quiet sounds like. I said, I'll get back to you. It's this."],
      "All right. Night, boss. Quietly.",
    ),
    marcus: talk(
      ["The couch misses you, too.", "There's a dent. I saw it this morning. So I've finally made an impression on this place."],
      ["What did you do with the quiet?", "I reset eleven clocks, and checked them against each other. Two of them disagreed. It took an hour. It was wonderful."],
      "Good night. I'd tell you the time, but I've become difficult about it.",
    ),
    priya: talk(
      ["What was it?", "A minus sign that I'd written as a plus. First he brought me a chair, and a glass of water. I thought that somebody had died."],
      ["Was it a big one?", "Small. It wouldn't have hurt anything. But he found it, and he came and told me, and I've been happy about it all day."],
      "Go and sleep in a bed. I recommend it.",
    ),
    jordan: talk(
      ["What does it say?", "What happened at my old place. My name, the hour, that I signed it, and that I hadn't read it. One page. It took me two years."],
      ["How does it feel?", "Like, lighter? And also like I'm going to throw up. Elena says that's normal. She said to have some soup."],
      "Anyway. Thanks for being somebody I could tell.",
    ),
  },
  7: {
    mabel: talk(
      ["What did you ask it to do?", "Tell me if anything goes by that shouldn't. That's all. I must have said it very clearly."],
      ["Who put it up there?", "I did, on a ladder, with a man called Frank holding it. He said nobody would ever look at it. Well, Frank."],
      "Good night, love. I'm going to go up there tomorrow and give it a wipe.",
    ),
    holt: talk(
      ["What did you learn?", ["That a heron will stand still for an hour to be sure of one thing. I may bring that up at the review board.", "They'll stand there an hour for one fish. A whole hour. I know guys who won't read one page."]],
      ["The whole book?", ["Every page. For some time I had been reading the first line of things, and then the signature.", "Every page. I'd gotten into reading the top and the bottom of stuff. Turns out there's a middle."]],
      ["Good night. I initialed the last page. The library may object.", "Night. I initialed the last page. Don't tell the library."],
    ),
    elena: talk(
      ["Who's missing?", "Nobody. That's what I like about it. I get to the end, and there's nobody missing."],
      ["Do you count us every time?", "Since Monday, yes. I counted my daughter twice this morning, and there's only one of her."],
      "Off you go. I'll cross you off when I see your lights leave.",
    ),
    tommy: talk(
      ["Was he right?", "He was right. It was a gasket. I'd told him the wrong one, and he looked it up. He looked it up, boss."],
      ["What kind of sandwich?", "The good one, with the peppers. He said, it's only a gasket. I said, eat your sandwich."],
      "I'm going to sleep great. That kid's going to be better at this than me.",
    ),
    marcus: talk(
      ["What do you wish you'd known?", "That nobody was keeping score. I was the only one with a pencil. That's quite good, actually. I might use that."],
      ["Tell him about slide nine.", "In front of everybody, with the wrong number on it. Yes. All right. I'll start there."],
      "I'm going to write it down before I improve it.",
    ),
    priya: talk(
      ["Where will you start?", "At the top, with a notebook, and one question. What did somebody put you here to tell us?"],
      ["Can I come?", "I hoped that you'd ask. Bring boots. Some of them are in places I haven't been since I was hired."],
      "There's cake left, and it's yours. It was the monitor's, but it won't mind.",
    ),
    jordan: talk(
      ["That's a good thing to do.", "She's eighty-one. She runs the test, and nobody ever calls to say they heard it. And she's got, like, amazing stories."],
      ["What did you say?", "I said, do you want mine? She already had a pen out."],
      "If I'm off that day, you're calling her. I'm serious. I'll remind you.",
    ),
  },
  8: {
    mabel: talk(
      ["Is that why you put it on a wall?", "Partly. A wall doesn't retire, and it doesn't get ideas about itself."],
      ["What about the cafe?", "My husband knows where the key is, and he can do the coffee. The cake he can't do. I'm working on him."],
      "Stand here a minute, love. Nobody needs you. Isn't it nice?",
    ),
    holt: talk(
      ["Which one's the best?", ["There is one that he calls Reginald. The reason given is “slow to start, never stops”. I have read that page several times.", "There's one named after me. It says, “loud, means well”. I can't even argue."]],
      ["Do you have to give it back?", ["He says that I may keep it until I can find every one of them without him. I suspect that was the plan.", "He says I can hang on to it till I can find every one on my own. He gave me homework."]],
      ["Good night. I have a hundred and forty pages to go.", "Night. I've got a hundred and forty pages to go."],
    ),
    elena: talk(
      ["What did he say?", "Nothing. He went and looked at his tire for a while. There's nothing wrong with his tire."],
      ["And you'll still be here?", "In a nicer jacket. Same cup, same rail. I had them put it in the job description."],
      "There's always a chair for you, too. You know that, don't you?",
    ),
    tommy: talk(
      ["What did you hear?", "Everything winding down, one at a time. And then ducks. I never knew that you could hear the ducks from up there."],
      ["Do you want some company?", "Yeah. Don't talk, though. Okay, you can talk a little."],
      "I'm going to stay a bit, boss. You go ahead.",
    ),
    marcus: talk(
      ["How does that feel?", "Dreadful, and sort of nice. I could be off by one. Anything could happen."],
      ["How many did you get?", "I'm not going to say, because then you'll count, and then it's been checked. Let me have this."],
      "Good night. Roughly.",
    ),
    priya: talk(
      ["Who has the two copies?", "My mother, and Marcus. Hers is on the fridge. He's made his into a spreadsheet."],
      ["Are you nervous?", "Not about the walking. About the phone being off, a little. It's a good procedure, though. Somebody read it back."],
      "If it rains, think of me, and be glad you're indoors.",
    ),
    jordan: talk(
      ["What did the room say?", "Nothing. It's a room. But one of the lights on the panel blinked, so it kind of looked like it heard."],
      ["I won't say anything.", "I know. That's why I told you. I'm, like, eighty percent sure that she knew I was there."],
      "I said it, too, after she left. Good night, control room. It's actually really nice.",
    ),
  },
  9: {
    mabel: talk(
      ["What did you say?", "I said yes. Then I showed him where the kettle used to sit. He wanted to know which way I'd faced."],
      ["Did he like it?", "He said that it was smaller than he'd thought. He'd always pictured somewhere very big, with me in the middle."],
      "He's waiting by the car in his good shoes. I won't be long.",
    ),
    holt: talk(
      ["Is it going on the wall?", ["It is on the wall, beside my license. Nobody has asked about the license since.", "Already up. Right next to my license. Nobody asks about the license anymore."]],
      ["What were the snacks?", ["Raisins. I have been advised that raisins are not a snack. I am preparing a corrective action.", "Fruit snacks. The good kind. I coach soccer, I know what I'm doing."]],
      ["Good night. She counted Mabel's wall twice, and got the same number. I have offered her a job.", "Night. She counted Mabel's wall twice, and got the same number. I told her she's hired."],
    ),
    elena: talk(
      ["What did she think?", "She still thinks that I drive it. I said, I've got some people who help."],
      ["So what did you tell her?", "I said, see all those people down there? That part."],
      "She's asleep in the van, holding a visitor badge. I'm not allowed to take it off her.",
    ),
    tommy: talk(
      ["Take your time.", "Did the four words, too. Real quiet, one at a time. I never taught those at home. Must've just heard me."],
      ["Did any of them open?", "Nope. Not one. And I hear, okay, good. That's it. That's all I ever want anybody to say, boss."],
      "All right. I'm good. Go see the others.",
    ),
    marcus: talk(
      ["What did you say?", "I said, no, it isn't. Then she fixed my collar, and asked me if I was eating. So I think that it went well."],
      ["Was she angry?", "For about a minute. Then she asked who makes sure when I'm asleep. So I introduced her to all of them."],
      "She wants to meet you. I've told her that you're very thorough. Stand up straight.",
    ),
    priya: talk(
      ["What did she ask?", "Why I'd circled it, and not rubbed it out. I said, because it's true. She said, that's what I tell people about you."],
      ["What had you been trying to say?", "That I don't mind when something's wrong. She always thought I came home upset. I was coming home interested."],
      "She's asked me for a copy of the chart. With the dot.",
    ),
    jordan: talk(
      ["How was it, seeing Sam?", "Weird, for, like, four minutes. And then it was just Sam. We're getting breakfast. I owe them about two years of breakfasts."],
      ["Does their place do that?", "They're going to ask on Monday. I gave them one of our blank sheets, so they've got somewhere to start."],
      "I'd better go. I said that I'd walk them to the gate. Thanks for being normal.",
    ),
  },
  10: {
    mabel: talk(
      ["Somebody standing a bit too far away.", "There you go. That's Nora. She doesn't know yet that she's allowed. I'll take her a cup in a minute, and you'll help me carry."],
      ["Nothing's wrong.", "No. Nothing is. It takes people years to be able to see that. You didn't even have to look twice."],
      "There. You don't need me for this anymore, love. Stay anyway.",
    ),
    holt: talk(
      ["Put me down as a witness.", ["I have. Your name is under hers. It is the shortest report that I have ever filed, and I will not be editing it.", "Already did. You're right under her. Shortest report I ever filed, and I'm not touching a word of it."]],
      ["Is it accurate?", ["I walked down here to verify it. It is.", "I came down here to check. Yeah. It is."]],
      ["Good night. I will see you in the morning. I have come to like saying that.", "Night. See you in the morning. I like saying that."],
    ),
    elena: talk(
      ["When did you stop watching me?", "I don't know. That's what I'm telling you. I looked up one day, and I'd been reading my own log for an hour."],
      ["What did she say to that?", "She asked if she could write it down. I said, no, just go and do it. And then I let her write it down."],
      "Go and eat something. That, I haven't stopped watching.",
    ),
    tommy: talk(
      ["Show me.", "Low, and flat, and the finger goes last. Two. Go on, write down two. I'm an honest man."],
      ["How many can you do?", "Nine, once. My father was there, so there's a witness. He put it in the log. We had a log."],
      "Nice out here, isn't it? I'm going to do a lot of this.",
    ),
    marcus: talk(
      ["What did you tell the library?", "Page sixty-one, second equation, the sign. With an apology. They said that nobody's ever asked them for that before."],
      ["Were you upset?", "For eleven seconds. I timed it. The first time I was wrong it was about four years, so I'm improving."],
      "She's very good. I've told her so. I gave her a number, so that she knows I mean it.",
    ),
    priya: talk(
      ["Where did I get stuck?", "On the second line. You thought that it was you. You kept going back to check whether it was you. It was the page, all along."],
      ["What did you do for nine minutes?", "I counted the bolts on the rail. There are forty. I've never told anybody that, and now you're going to count them, too."],
      "It'll be your turn to wait for somebody, soon. Count the bolts.",
    ),
    jordan: talk(
      ["So?", "So I'm not saying it. If I say it, it isn't official. But, like. So."],
      ["Jordan.", "I know. I know. Don't look at me, or I'll go. I've got to hold it together until Monday."],
      "Somebody's name is on a log tonight, and he read every single line of it first. That's all I'm saying.",
    ),
  },
};
