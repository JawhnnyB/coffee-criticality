/**
 * What the host says on the Monday, when you were there (socials.ts). When you weren't, weekends.ts has it: the same
 * weekend, told to somebody who missed it. Day weeks only; night weeks have a line each on the outing itself.
 * Drafts for the owner (docs/decisions-pending.md).
 */
import type { Weekend } from "../weekends";

/** By the week on the wall that the outing came after. */
export const YOU_WERE_THERE: Record<number, Weekend> = {
  2: {
    open: ["Eleventh place. I drove by the lanes yesterday just to look at the board.", "warm"],
    more: [["You had a one-oh-four. I know you didn't ask. It's written down in two places."], ["You came back on Monday, too. I mean, you had to, it's work. But last year I'd get four people, and then the next week I'd have two.", "soft"]],
    ask: [
      ["Same time in two weeks?", "Really? Okay. Yeah. I'm putting you down. I'm going to put you down in pen."],
      ["Did Tommy say anything?", "He asked me what night we practice. We don't practice. So now I guess we practice."],
    ],
  },
  4: {
    open: ["My boots are still wet. I've got newspaper in them.", "warm"],
    more: [["I went home and looked at what I'd drawn. The stones, and the note. It's the first thing on that map that isn't his."], ["I'd been correcting him all this time. I hadn't thought that I might be adding to it. I'd like to think he'd have wanted to know about the stones.", "soft"]],
    ask: [
      ["He'd have written it down.", "Yes. With the weather. ...Thank you for standing there with me. I don't think I'd have crossed it by myself."],
      ["What's next?", "A long hill. My mother says that she's coming. She says she'll bring something to sit on."],
    ],
  },
  6: {
    open: ["She wants to know what you thought of the second act.", "warm"],
    more: [["I told her you'd liked the part with the wolf. She said, that wasn't in the play. I said, I know."], ["I've been thinking about it at the desk. How long I wait before I tell somebody. I timed it yesterday. It's about two seconds. She waited for ten.", "soft"]],
    ask: [
      ["Try for five.", "I did, this morning. With Dale. He got there in four. I nearly said something at three."],
      ["Two seconds is pretty short.", "It is, isn't it? Nobody's ever told me. I've had nine years of people not telling me that."],
    ],
  },
  8: {
    open: ["So Sam wrote back. It took, like, four seconds. You were right there.", "soft"],
    more: [["I didn't look at it until I got home. It says, I'm so glad you answered. And then it says, I've been wanting to say something for two years, can we get coffee."], ["I said maybe. I put the phone in the drawer, and I went and watered Unit 2. And I took it back out, and I said, yeah, okay, maybe.", "soft"]],
    ask: [
      ["Maybe's fine.", "It's a real one, too. I've got a polite one. This isn't it."],
      ["Did you see him again? The heron?", "Yesterday. He was back on his post. I told him about it. He didn't have a lot to say."],
    ],
  },
  10: {
    open: ["She's told everybody that you were there. The bus driver knows who you are.", "warm"],
    more: [["She got to the wall, and she counted us. She does that. She said, there were three, so it's true. I don't know if that's you or if that's me."], ["I keep seeing it. Her head coming up in the middle. I'd have ruined it, you know. I had a shoe off. Another two seconds, and I'd have ruined it for her.", "soft"]],
    ask: [
      ["You didn't, though.", "No. I didn't. I stood there. I'm prouder of that than I am of anything I've ever done in a control room."],
      ["Three's a good number.", "It's what we'd want on a lineup. ...Listen to me. She asked if you'd come and see the deep end. I said that we'd ask."],
    ],
  },
  12: {
    open: ["The kid's still talking about your flag."],
    more: [["Wants to know if they can keep it. It's my wife's dish towel. I said, ask her. She'd already hung it up over the workbench.", "warm"], ["We found it, by the way. On ours. Same pin. It hadn't let go yet, but it was bent. Another two laps, boss. If they hadn't gone and looked.", "soft"]],
    ask: [
      ["They knew to look.", "Yeah. I keep hearing it. We look at ours. I've been trying to get a whole shop to say that for twenty years."],
      ["How's the other kid?", "He was at my house all day yesterday. The two of them went through every pin on both karts. With a list. I didn't tell them to make a list."],
    ],
  },
  14: {
    open: ["I haven't told anybody where we went Saturday."],
    more: [["My wife asked, and I said, out with the boss. She smelled my hands and said, that's not from the plant."], ["I called the guy back last night. I didn't say I wanted it. I asked him what the engine number was. He read it to me, and I wrote it down, and I don't know why.", "soft"]],
    ask: [
      ["I think you know why.", "Yeah. ...Yeah. Don't tell the crew. I'll do it. I've just got to work out how it goes."],
      ["Were you being stupid?", "That's what I brought you for. You never said. You just put your hand on the shaft."],
    ],
  },
  16: {
    open: ["You were there, love. I'm going to tell you about it anyway.", "warm"],
    more: [["I had a whole face ready. I'd practiced it in the car mirror. And then he got four notes in, and I forgot that I had one."], ["I've thought about that quiet all weekend. When he'd stopped. Thirty people, and nobody helped him, and nobody laughed. You all just let him have it.", "soft"]],
    ask: [
      ["He knew what to do.", "He did, didn't he? Forty years I've been coming home and telling him what a person ought to do when they get it wrong. I didn't know he was listening."],
      ["How are your feet?", "Tommy only got me twice. He sent me a card. It says, sorry about your foot, thank you for the dance. I've put it in the register."],
    ],
  },
  18: {
    open: ["I finished it. I keep having to say it to myself.", "warm"],
    more: [["I hung the map up, over my desk at home. I'd thought that I'd put it away once it was done. It's got salamander on one corner."], ["My mother called last night, and she talked about him for two hours. She never has. She said it was the bench. She said, he wasn't confused at all, was he?", "soft"]],
    ask: [
      ["No. He wasn't.", "No. ...I'm glad there were people there when I opened it. I'd have stood there on my own and not known what to do with my face."],
      ["Are you going again?", "South. I've ruled the first sheet. It's completely blank. I'd forgotten how frightening that is, and how much I like it."],
    ],
  },
};
