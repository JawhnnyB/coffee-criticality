/**
 * What it is like when somebody isn't speaking to you (issues.ts). You see it before they say anything. Then you can say
 * the thing out loud, or leave it. Nobody lectures. Voices: docs/characters.md. Drafts for the owner
 * (docs/decisions-pending.md). No exclamation marks, no dashes.
 */
import type { NpcId } from "../content";
import type { Issue } from "./issues";
import type { Teller } from "./weekends";

export interface Cold {
  /** What you see when you walk up. */
  see: string;
  /** All they say. */
  say: string;
  /** Saying it. */
  own: string;
  /** What you get back. This is the longest thing they've said to you all week. */
  reply: string;
  /** What you get back if you leave it. */
  left: string;
}

const SAW = "There was something of yours I saw and didn't tell you about. I left it for you to find.";
const START_AGAIN = "I've been hard to work with. I'd like to start again.";

const TAG: Cold = {
  see: "He's got his back to you. He knows you're there. The wrench stops, and then it starts again.",
  say: "Shop's busy.",
  own: "I saw the wrong tag on that pump, and I kept quiet.",
  reply: "Yeah. I know you did. Somebody could've had a hand in there, boss. That isn't paperwork. That's a hand. ...Okay. You said it. Come on in.",
  left: "Door's right there.",
};
const VALVE: Cold = {
  see: "She sees you coming, and looks back down at the log.",
  say: "I'm in the middle of this.",
  own: "I saw valve 14, and I walked past you without saying it.",
  reply: "You did. I was ten feet away. I'd have walked it down with you and said thank you. ...Next time, stop me. Even if I look busy. All right. Good morning.",
  left: "Yes. All right.",
};
const DOSE: Cold = {
  see: "He turns his screen a few degrees away from you.",
  say: "I'm checking something. It'll take a while.",
  own: "I saw the dose sticker was wrong, and I said nothing to you.",
  reply: "It was my survey. If you'd told me on the day, I'd have been angry for an hour. I'd rather have had the hour. ...Thank you for saying it.",
  left: "Right. Well. It's a long check.",
};
const LOG: Cold = {
  see: "He does not stand up when you come in. He always stands up.",
  say: "I am reading. Is it urgent?",
  own: "I knew about the gap in that log, and I left it.",
  reply: "Thank you. I knew there was a gap. I did not know who else knew. That is the part that kept me in the chair. ...Good morning. Please sit down.",
  left: "Then it will keep.",
};
const COLT_LOG: Cold = {
  see: "He's got two coffees in front of him. He slides yours over, but he isn't smiling.",
  say: "I've got something to say, and I'd rather say it than be odd with you. There was a gap in that log, and you knew.",
  own: "I knew about the gap in that log, and I left it.",
  reply: "That's all I wanted. I'm not cross about the log. I was cross that you thought you couldn't tell me. We're square. Now, how are you?",
  left: "Okay. I'll be here. I won't chase you. I won't pretend, either.",
};

const COLD: Record<Teller, Partial<Record<Issue, Cold>>> = {
  tommy: {
    saw: {
      see: "He's put your cup on the far end of the bench. It used to be next to his.",
      say: "Mind the floor. It's wet.",
      own: SAW,
      reply: "I found it at two in the morning, boss. On my own, with a flashlight in my teeth. ...You could've saved me the flashlight. Okay. Thanks for saying it.",
      left: "Yep. It's still wet.",
    },
    tag: TAG,
    half: {
      see: "He holds the door for you. He doesn't say anything while he does it.",
      say: "Need something?",
      own: "You asked me when it started, and I ducked you. I should have told you.",
      reply: "We did three days of work on a guess, boss. I didn't mind the work. I minded asking you twice. ...Okay. It's said. We're good.",
      left: "Okay, then.",
    },
    trust: {
      see: "He gives you half a nod. It's the half you give a stranger.",
      say: "Morning.",
      own: START_AGAIN,
      reply: "Takes a bit to say that. Okay, boss. Clean slate. Don't put anything on it before ten.",
      left: "Yep.",
    },
  },
  mabel: {
    saw: {
      see: "She pours, and she doesn't ask how you slept.",
      say: "There you go, love. It's hot.",
      own: SAW,
      reply: "You did. And I lay awake wondering whether I'd got so old that people had started being careful with me. ...Never be careful with me, love. Be quick. Now sit.",
      left: "Mind it, then. It's still hot.",
    },
    hides: {
      see: "She pours your coffee and sets it down, and she goes back to the sink. She doesn't sit.",
      say: "There you are, love. Drink it while it's hot.",
      own: "I kept three things quiet last time. I didn't even tell you.",
      reply: "I know you did. I've been looking at that wall all morning. Well. Now it's been said out loud, and that's the only part that was ever hard. Shove up. I'm sitting down.",
      left: "Mind how you go, love.",
    },
    half: {
      see: "Your cup's out. She's wiping a clean counter, and she doesn't stop.",
      say: "Milk's there if you want it.",
      own: "You asked me what I saw that night, and I didn't give you a straight answer.",
      reply: "No, you didn't. And I thought, I used to make people that frightened. I don't want to do it from behind a kettle. ...Thank you, love. That took some doing.",
      left: "All right, love.",
    },
    trust: {
      see: "She calls you by your job. She's never done that before.",
      say: "Morning. What can I get the engineer?",
      own: START_AGAIN,
      reply: "There you are, love. I wondered where you'd got to. Sit down. It was never the coffee I was worried about.",
      left: "It'll be on the counter.",
    },
  },
  jordan: {
    saw: {
      see: "He laughs at something on his phone. The screen's off.",
      say: "Hey, you. All good. Busy, though.",
      own: SAW,
      reply: "Okay. So you did see it. I kept thinking maybe you hadn't, and I kind of preferred that. ...Thanks. It's better when it's said. It's not nice, but it's better.",
      left: "Cool. Catch you later.",
    },
    hides: {
      see: "He looks up and smiles, and it's the polite one.",
      say: "Morning. Everything's fine, thanks.",
      own: "I kept quiet about things last time. More than once.",
      reply: "...Yeah. I heard. That's how it started at my last place. One thing, and then another thing, and everybody being really nice about it. Thanks for saying it to my face. Nobody there ever did.",
      left: "No worries. Have a good one.",
    },
    half: {
      see: "He's got his earbuds in. There's nothing playing.",
      say: "Oh, hey. Sorry. Didn't see you.",
      own: "You asked me what I saw, and I brushed you off. You deserved an answer.",
      reply: "I did, kind of. I was the one sitting there. ...Thank you. I'd started writing down the stuff you said to me, and I really don't want to be somebody who does that.",
      left: "Cool. No, it's cool.",
    },
    trust: {
      see: "He moves his bag onto the empty chair.",
      say: "Hey.",
      own: START_AGAIN,
      reply: "Okay. Wow. Yeah. Let's do that. Hi. I'm Jordan. I bowl. ...That's me starting again. Your turn.",
      left: "See you around.",
    },
  },
  elena: {
    saw: {
      see: "She hands you the log to sign. She doesn't walk you through it. She always walks you through it.",
      say: "It's all in there.",
      own: SAW,
      reply: "I tell everybody on this floor, two sets of eyes. Yours were the second set. ...All right. You've said it, and I've heard it. Have you eaten? I'm still cross. Have you eaten?",
      left: "Then it's all in there.",
    },
    valve: VALVE,
    half: {
      see: "She counts something off on her list. It takes her longer than it should.",
      say: "Is it about the shift?",
      own: "You asked me when it started, and I let you guess. I'm sorry.",
      reply: "We cleaned for three days, because I was missing one number. ...I needed you to hear that. And I needed to hear that. Thank you. Have you eaten?",
      left: "Then I'll get on.",
    },
    trust: {
      see: "She reads you the safety brief. All of it, word for word, off the card.",
      say: "Any questions?",
      own: START_AGAIN,
      reply: "I'd like that. I don't need you to be easy. I need to know you'll tell me. All right. From the top. Good morning.",
      left: "Good. Watch your step out there.",
    },
  },
  marcus: {
    saw: {
      see: "He's drawn a box on his whiteboard and written KNOWN ISSUES in it. It's empty. He's looking at you.",
      say: "Good morning. I'm told it's a good morning.",
      own: SAW,
      reply: "I'd worked out that somebody must have seen it. I had it down to three people. I'd hoped I was wrong about one of them. ...That's a compliment, by the way. A badly built one. Thank you.",
      left: "Then the box stays empty.",
    },
    dose: DOSE,
    half: {
      see: "He says good morning to the whiteboard.",
      say: "I'm fine, thank you. Everything's fine.",
      own: "You asked me how long it ran, and I didn't help you.",
      reply: "I assumed the worst for three days. I'm good at it, and I don't enjoy it. ...I told you my number first, you know. I'd hoped you'd go second. Now you have. All right.",
      left: "As I say. Fine.",
    },
    trust: {
      see: "He's built a very small wall of books along the edge of his desk.",
      say: "Was there something?",
      own: START_AGAIN,
      reply: "I haven't been easy, either. That isn't an apology, it's a data point. ...It's also an apology. All right. Again, from the beginning.",
      left: "No? Good.",
    },
  },
  priya: {
    saw: {
      see: "She turns her sheet face down when you come in.",
      say: "Oh. It's nothing. It's only numbers.",
      own: SAW,
      reply: "I looked at that thing for two days, and I thought I was going mad. You'd have saved me by lunchtime. ...Next time, save me by lunchtime. Please.",
      left: "It really is only numbers.",
    },
    half: {
      see: "She's reading a sheet she's already signed.",
      say: "Can it wait? I'm somewhere in the middle.",
      own: "You asked me when it started, and I made a joke of it.",
      reply: "You did. And it was three days of counting. ...Thank you. I don't need you to be right, you know. I need you to tell me what you saw.",
      left: "Later, then.",
    },
    trust: {
      see: "She smiles at you the way she smiles at visitors.",
      say: "Hello. Are you finding everything?",
      own: START_AGAIN,
      reply: "Oh, good. I've hated this. I'm no use at being polite at people. Come here. Look at this graph.",
      left: "The exits are marked.",
    },
  },
  holt: {
    saw: {
      see: "He closes the folder in front of him, and he squares it with the edge of the desk.",
      say: "I am between meetings.",
      own: SAW,
      reply: "Thank you. I had begun to think that nobody had seen it, and that would have been worse. One person looking is a start. One person looking and saying so is a plant. Good morning.",
      left: "Then I will not keep you.",
    },
    log: LOG,
    half: {
      see: "He is writing. He does not look up until he has finished the line, and it is a long line.",
      say: "Yes?",
      own: "You asked me what I saw, and I gave you nothing.",
      reply: "You did. I told you my half first. I do not do that often. I had hoped it would be easier to follow. ...You have followed. Thank you.",
      left: "Very well.",
    },
    trust: {
      see: "He stands when you come in. He does not offer you the chair.",
      say: "What can I do for you?",
      own: START_AGAIN,
      reply: "I would welcome that. I am not easy, either. I am told we should talk about something other than the plant. I have prepared a topic. It is the weather.",
      left: "Good day.",
    },
  },
  colt: {
    saw: {
      see: "He's leaning on the coffee machine with two cups. He's only filled one.",
      say: "I've got a question I don't want to ask you. So I'm asking you. Did you see it?",
      own: SAW,
      reply: "Thank you. That's the whole thing. I'm not mad that it happened, I'm mad that you carried it round on your own. Here. This one's yours. It was always yours.",
      left: "Okay. The cup's here when you want it.",
    },
    log: COLT_LOG,
    half: {
      see: "He waves you in, and he shuts the door behind you. He never shuts the door.",
      say: "I told you my half, and you didn't tell me yours. It's been bugging me all weekend.",
      own: "You asked me what I saw, and I gave you nothing.",
      reply: "There it is. Thank you. I can take a wrong answer all day long. It's the blank that keeps me up. Door's open again.",
      left: "All right. I'd just rather not do this in front of people. Come back when you're ready.",
    },
    trust: {
      see: "He's stopped with his hand on the doorframe. He usually just comes in.",
      say: "You and me are off, I think. I don't like it. Do you?",
      own: START_AGAIN,
      reply: "Me too. Right. Let's start with a coffee, and you tell me one thing I could have done better. Go on. I can take it.",
      left: "Okay. The offer's open. It doesn't expire.",
    },
  },
};

export function coldWords(who: Teller, issue: Issue): Cold {
  return COLD[who][issue] ?? COLD[who].trust!;
}

export const LEAVE_IT = "I'll come back later.";

/** You walked away once today already. */
export const STILL: Record<Teller, string> = {
  mabel: "She's wiping the same cup she was wiping before.",
  holt: "He turns a page.",
  colt: "He lifts his cup at you from across the room, and goes back to his list.",
  elena: "She's already walking.",
  tommy: "The wrench doesn't stop.",
  marcus: "He's put headphones on. They aren't plugged in.",
  priya: "She's found something very interesting on page two.",
  jordan: "He gives you a thumbs up. It's the saddest thumbs up on site.",
};

/** In the crew list on the pause screen, so nobody has to guess. */
export const ABOUT: Record<Issue, string> = {
  valve: "Isn't speaking to you. It's about valve 14.",
  tag: "Isn't speaking to you. It's about the wrong tag.",
  dose: "Isn't speaking to you. It's about the dose sticker.",
  log: "Isn't speaking to you. It's about the unsigned log.",
  saw: "Isn't speaking to you. It's about something you saw and left.",
  hides: "Isn't speaking to you. It's about the things you kept quiet.",
  half: "Isn't speaking to you. It's about a question you never answered.",
  trust: "Isn't speaking to you. It's been building up.",
};

/** On the first night of a night week, from the three who are on site. */
export const COLD_NIGHT: Record<"elena" | "jordan" | "mabel", string> = {
  elena: "Elena squares the log on the desk with one finger. She doesn't ask about your weekend.",
  jordan: "Radio check.",
  mabel: "There's a cup out for you, with a saucer on top to keep it warm. She's already gone through to the back.",
};

/** The card before each night, when the person whose half it was had nobody to tell. */
export const NEVER_TOLD: Record<NpcId, string> = {
  tommy: "Tommy had something on his mind. You two weren't speaking, so he didn't say.",
  mabel: "Mabel had something on her mind. You two weren't speaking, so she didn't say.",
  jordan: "Jordan had something on his mind. You two weren't speaking, so he didn't say.",
  elena: "Elena needed a second pair of eyes. You two weren't speaking, so she didn't ask.",
  marcus: "Marcus needed somebody to check a number. You two weren't speaking, so he didn't ask.",
  priya: "Priya wanted a second opinion. You two weren't speaking, so she didn't ask.",
  holt: "Holt wanted a second opinion. You two weren't speaking, so he didn't ask.",
};
