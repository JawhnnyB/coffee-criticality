/**
 * What you can say back, weeks 3 to 19, and what they say to that. The later weeks had their own lines for everybody you
 * pass, for every evening and for Mabel's mornings, and every one of them was a line said at you: week 1's fault, nine
 * more times (the owner, 26 December 2026: "their conversations are not conversations but one lines", and then "take the
 * lessons learned from this week one debug and apply it to the rest of the weeks").
 *
 * The opening lines stay in weeks/. This file only answers them, in the same order:
 *   small     the two things a person says to you on the floor that week, on two different days
 *   mornings  the last thing Mabel says to you, Monday to Friday
 *   eve       an evening with somebody, by day
 *   mabels    an evening at Mabel's, first to third
 *
 * AI-drafted by Claude, waiting to be read (docs/ai-content.md). Voices: docs/characters.md. Rule 1: the mornings and the
 * floor never name what's wrong before you've looked. Nothing here depends on which reactor you run, or on how the day's
 * note went.
 */
import type { NpcId } from "../content";
import type { Evening } from "./model";
import type { Ask } from "./weekTalk";
import { two, type Two } from "./two";

export interface WeekAsks {
  small: Record<NpcId, [Ask, Ask]>;
  mornings: [Ask, Ask, Ask, Ask, Ask];
  eve: Record<1 | 2 | 3 | 4, Partial<Record<Evening, Ask>>>;
  mabels: [Ask, Ask, Ask];
}
const t = (x: string | Two): string => (typeof x === "string" ? x : two(x));
/** You say this and they say that, or you say this and they say that. His come as a pair: Holt's words, then Colt's. */
const q = (you: string, them: string | Two, or: string, then: string | Two): Ask => [[you, t(them)], [or, t(then)]];

export const WEEK_ASKS: Record<number, WeekAsks> = {
  // Week 3: four days out, eight hundred contractors
  2: {
    small: {
      mabel: [
        q("Which one's best?", "The one at the back, that he hid. He's drunk half of it himself.", "How are you holding up?", "Eight hundred cups, and only two complaints. One was about the weather. I'm having a lovely time."),
        q("What do they keep moving?", "Everything. Ladders, signs, meetings. Yesterday it was the bench outside. I went to sit on it, and it was a forklift.", "I'll take one for the road.", "Already poured. The lid's loose, so walk like you're carrying something that matters."),
      ],
      holt: [
        q("Did you find anything?", ["One page with no date on it. I sent it back, with an apology for the trouble.", "Whoever wrote that lunch order put the date, the count and who to call. Best form in the stack."], "Does anybody else read them?", ["Mabel did, when she had the floor. She told me that a signature is a promise to have looked.", "My old boss didn't. I figured that out about a year too late. So now I do."]),
        q("I learned it here.", ["You learned it in a week. It took me considerably longer, and I was being paid more.", "Took you a week. It took me six years, and I was the boss for two of them."], "Is there anything you need?", ["Somebody to ask me that on Saturday. It is a long weekend, and they all look after each other.", "Sleep, and a guy who can find the projector cable. I'll settle for the cable."]),
      ],
      elena: [
        q("What do they ask the most?", "Where's the restroom, and who do I call. If they know those two, I can sleep at night.", "Do you ever say it?", "Twice before breakfast. The second time was to my daughter. She wanted to know where the sun goes."),
        q("Have you had any?", "That's... no. Okay. I'm going to drink this one, and you're going to watch me.", "What happens at two o'clock?", "Somebody says the word obviously in a meeting. Then it's an hour before anybody's friends again."),
      ],
      tommy: [
        q("Where do you even start?", "With the one nobody wants. Get that off the board, and the rest of them quit looking at you.", "How old is your kid now?", "Twelve. Eats like three of me, and has opinions about it."),
        q("What did they do wrong?", "Over the elbow, like an extension cord at a yard sale. You'll never get the twist out of it.", "How do I coil mine?", "You're asking, so you're already all right. Big loops, flat on the floor. I'll show you later."),
      ],
      marcus: [
        q("Can I have one?", "You want... sure. This is revision three. I've added the water fountain.", "You could just point.", "I did point. He came back an hour later, by the other door. He wasn't angry. He'd had a very nice walk."),
        q("It's a good tie.", "Thank you. My mother bought it. It's supposed to be for funerals, but everybody's been very healthy.", "Who told you that?", "A pipefitter called Rhonda. She said, you look like somebody who'd know. And I did know. It was the best part of my day."),
      ],
      priya: [
        q("What did it do that surprised you?", "Nothing. Eighteen months, and nothing. Do you know how rare that is? I keep wanting to show people the flat line.", "Do you get attached to all of them?", "Only the ones I've worried about. So, yes."),
        q("Who did you find?", "A diver. She welds underwater, in the dark, by feel. I asked her eleven questions, and then I was late for my own meeting.", "What should I ask them?", "What do people get wrong about your job? Then don't say anything for a minute. That's the whole trick."),
      ],
      jordan: [
        q("What's the system?", "I write down one thing that isn't work. Dewey, sixty-one outages, hates raisins. You remember a guy who hates raisins.", "Do they know yours?", "One crew calls me Deck. It's not my name, but they yell it across the lot, and I kind of love it."),
        q("What are they making?", "Something with crawfish and about nine steps. I asked for the recipe. They laughed for a really long time.", "Did you get some?", "Two bowls. Then I went back and asked if I could help clean up, so I could stand near it."),
      ],
    },
    mornings: [
      q("Did she sleep?", "She had yesterday's earrings on, love. You tell me.", "I'll go and find her.", "Good. Take her something to eat. She'll say she's had breakfast. Ask her what it was."),
      q("What did he say?", "He said no, thank you, he was very well. That's when I really started to worry.", "Maybe it's nerves.", "Maybe. First time he's had the deck to himself. That's a lot of people walking past one young man with a clipboard."),
      q("Did you fill it?", "I did. He thanked me, and he left it on the counter, full. So now you know as much as I do.", "Is it his family?", "I didn't ask, love. He'd have told me, and then he'd have been late. Go and be nearby."),
      q("Is he nervous?", "He's asked me three times what time it is. He's wearing a watch.", "I like the tie.", "Tell him that. Not me. He's been waiting all morning for somebody to bring it up."),
      q("Do you really get fond of a core?", "Eighteen months, love. I've been fond of worse things for longer.", "Is the other lunch really for me?", "It's got your name on it, and a drawing of a fuel assembly. So I'd say so."),
    ],
    eve: {
      1: {
        elena: q("What would a deputy do first?", "Read my schedule back to me. That's all I'd want. One person with a pencil who wasn't there when I wrote it.", "You could tell him.", "I could. I practiced it in the mirror, and my daughter came in and said, who's budget?"),
        jordan: q("Who's number thirty-two?", "Okay, so that's my problem. He told me, and I nodded, and now it's been four days. I can't ask him now.", "Tell me about one of them.", "Rosa. Insulator. She can tell you what year a blanket was sewn by the stitching. She says nobody's ever asked her."),
      },
      2: {
        jordan: q("Does it bother you?", "A little. I wanted there to be a number, you know? Outage twenty, you're fine now, go to bed.", "What does he count?", "His crew. At the gate, in the truck, at dinner. He counted us, too. I've never been counted before. It was nice."),
        tommy: q("Were you like that?", "I welded my glove to a handrail. It's still there, if you know where to look. Go on and look.", "What are you stuck on?", "Six letters, holds things together. I've got TAPE and a couple of blanks. It isn't tape, is it?"),
      },
      3: {
        tommy: q("What was it about?", "With my brother? A boat. We never even put it in the water. Eleven years, and I couldn't tell you what color it was.", "What happened after eleven years?", "He called, and he said, are you going to eat lunch today or what? So I did. That was the whole thing."),
        marcus: q("Did he find where he was going?", "Oh. No. I don't think he did. I drew him a curve, and he thanked me, and he went the wrong way.", "I'd have stayed and listened.", "You did, once. You asked about the S shape in the middle. I told my mother about that."),
      },
      4: {
        marcus: q("You can let go of it now.", "I know. I know it holds. I just like to be here for it. ...Okay. I'm letting go. There. Look at that.", "What if somebody asks a question?", "Then it works. I left a blank line under every step. People think that's a mistake, and it's the best thing in it."),
        elena: q("What do you look for?", "The step where I'd be tired. There's always one. You find it tonight, and tomorrow it can't surprise you.", "Can I read it with you?", "Get in. You do the steps, and I'll do the answers. If you do voices, I'm putting you out."),
      },
    },
    mabels: [
      q("Who writes to you?", "A welder in Tulsa, mostly. He sends me a picture of his garden, and I send him one of the dome. It's the same picture every year.", "Were you always good with people?", "Heavens, no. I hid in the tool room for a week. Somebody came in for a wrench, and I had to say hello."),
      q("Were you angry?", "I was going to be. Then I saw that they'd lined up their boots. You can't shout at people who've lined up their boots.", "I'll look for the cups.", "Leave them, love. A cup out there means that somebody's sitting down with it."),
      q("I am, a bit.", "Good. So's everybody you like. Drink that, and tell me which part.", "How did you stop?", "I didn't. I told a girl from chemistry, and she said, me too. After that there were two of us."),
    ],
  },

  // Week 5: back at power, and tired
  3: {
    small: {
      mabel: [
        q("What does mine say?", "It says DECAF. It isn't. I just got tired of Marcus taking it.", "They're that tired?", "One of them put his badge in the toaster. We got it out. He thanked the toaster."),
        q("Will you?", "I've a husband at home who's learned to make one thing. It's eggs. So, yes.", "What if I'm needed?", "Then we'll ring you. And you'll be surprised how often we don't."),
      ],
      holt: [
        q("What will you do with it?", ["I have made a list of three things. Mabel looked at it, and she crossed off the two that were work.", "Nothing. I'm told you just sit there and let it happen. I'm going to need some practice."], "You'll come in anyway.", ["I have given Mabel my badge. She has put it in the freezer, for reasons she did not explain.", "I gave Mabel my badge. She put it in the freezer. I didn't ask. She had a look."]),
        q("That was kind.", ["It was practical. A man asleep at his desk is not going to be wiser at eight than at nine.", "It was self-defense. You don't want tired people in a meeting. They agree with everything."], "Did you sleep?", ["I did. In the chair. I would be obliged if that did not reach Mabel.", "In the truck. Twenty minutes. Don't tell Mabel, she'll make me a bed."]),
      ],
      elena: [
        q("What did you find?", "That I'd locked it. Both times. And I'd still go back a third time, so don't laugh.", "Does it help?", "For about a minute. Then I think, did I go back, or did I just think about going back?"),
        q("Sit down for a minute.", "If I sit down, I'll sleep. Ask me again at three, and bring a chair.", "What did you forget, do you think?", "My daughter's library book, it turns out. It was under the seat the whole outage. We owe them a dollar ten."),
      ],
      tommy: [
        q("What's at the top?", "Gutters. It's been gutters since before you were born.", "Pick one thing.", "My wife did. It's the couch. I'm supposed to sit on it. She wrote it down and everything."),
        q("What did you do to your back?", "Nothing. Yet. That's why I'm telling you. I've seen what comes after nine days of this, and it's me on a floor.", "I'll yell.", "Good. Do it loud. I'll say I'm fine, and you say, put it down, Tommy. Practice it."),
      ],
      marcus: [
        q("How different?", "Enough that I put the pencil down. I've never put the pencil down before. It was a strange feeling.", "Who's slept?", "Nobody, strictly. But Dale had a nap, and that puts him ahead of the field."),
        q("What's the best one?", "Number forty. Ask the night crew before you move it. Somebody had underlined it so hard that the pen went through.", "Which ones won't we do?", "Anything with the word synergy in it. I took those out first. That got me down to fifty-eight."),
      ],
      priya: [
        q("What about xenon?", "Don't. I know what you're doing. It eats neutrons, it builds up after you stop, and it's gone in three days. That's all you get.", "I'd like the hour.", "You would? ...Friday. I'm writing it down. You can't take it back, I've written it down."),
        q("What's still moving?", "Xenon, mostly. It takes a couple of days to level out, and the power shape leans while it does. I like to be there for it.", "It's good to see you smile.", "Am I? I think my face is just doing whatever it wants this week."),
      ],
      jordan: [
        q("Did you get his number?", "He gave it to me on a napkin. He wrote, count twice. That's not his number. I had to ask him again.", "They'll be back.", "I know. He said, next time, kid. I've been thinking about next time since about noon."),
        q("Counting what?", "Sockets. Pens. My own feet. I counted the stairs at my apartment, and I've lived there a year.", "That goes away.", "Does it? Okay. Good. Because I counted my cereal."),
      ],
    },
    mornings: [
      q("Is something wrong with that?", "She walks everything, that one. I've never known her boots to be only dusty.", "I'll go now.", "Drink it on the way, then. And if she offers you a chair, sit in it. She'll need the company."),
      q("You still know that room.", "I know what it sounded like. I don't know that I'd trust me, love. Go and look for yourself.", "Why wouldn't I quote you?", "Because it was only the boys talking, and I'm only the one who does the coffee now. It's probably nothing."),
      q("What did he do?", "He put a blanket in the car. He never said a word about it. I used to find it there and be furious.", "How many hours is some?", "Nobody who's had enough ever says some. Go gently. She's got her arms folded."),
      q("What do I say to him?", "Nothing clever. Stand next to him and be ordinary. It wears off on people.", "Did he leave a tip?", "He did, and he straightened the napkins. He's got something on his mind the size of a bus."),
      q("I'm free.", "I know you are, love. I gave them your name for the washing up.", "Is the chicken any good?", "It's dreadful. It's been dreadful since nineteen ninety. You'll have two helpings, and you'll say thank you."),
    ],
    eve: {
      1: {
        priya: q("What did you do without it?", "I slept for two days. Then I asked for it back, and she said, what did you have for dinner? I had to get it right.", "Have you eaten?", "I've had a pretzel, and I've had a look at yours. ...Thank you. My mother would like you."),
        jordan: q("And do you?", "Say hi in week six? I'm working on it. By week six I usually can't find my own locker.", "Which Jordan's winning?", "Him. By, like, sixty. But the board just says JORDAN and JORDAN, so I'm telling everybody it's me."),
      },
      2: {
        tommy: q("What did you break?", "A gauge. Eleven dollars. I'd been sick about it for two days. I'd have told her sooner if I'd known about the donut.", "Did you ever tell her that?", "Mabel? No. She'd only say I was a nervous kid. I was, too. You tell her. Tell her it was jelly."),
      },
      3: {
        elena: q("No fire. It's just her lunch bag.", "She looks in the bag. “That's mine, actually.” She takes it, and she shuts the door very, very slowly.", "Tell her we said sleep.", "She thinks about it. “I can't tell her. She's asleep.” Then you get a thumbs up through the window."),
        holt: q("What did you like about it?", ["That when something was wrong, I could see it from where I sat. Now I must wait to be told.", "You see something, you fix it, you go home. Now I see something, and I schedule a meeting about it."], "Dale's got his coat on.", ["So he has. He has been very polite about it. ...Good night, Dale. It is yours.", "Oh, man. How long have you been standing there? Go, go. Take it. It's all yours."]),
      },
      4: {
        jordan: q("Did you tell anybody?", "That I was scared? You. Just now. It's, like, half the size it was this morning.", "What'll you do with that report?", "Put it on my fridge. Next time my head says a thousand, I'm going to go stand in front of the fridge."),
        priya: q("Can I walk it with you?", "Please. You count, and I'll feel it. Ten steps back, and it's a quarter of what it was at five. Isn't that lovely?", "You couldn't have known.", "I could have, though. It's on my own whiteboard. That isn't me being hard on myself. It's just where the lunch table was."),
      },
    },
    mabels: [
      q("Do you miss it?", "Every night, at about this time. Then somebody orders a toasted cheese, and it passes.", "Can I turn one off?", "That one, by the door. There. Did you hear that? That was Tommy, and he's all the way across the room."),
      q("Do you keep everything?", "Until they ask. I've a left boot back there from before you were born. I'm not giving up on him.", "How did he eat?", "Soup, love. He told me that he'd got to like it."),
      q("What do you see?", "Forty-two years of people coming in cold and going home tired. It doesn't look like much. It never has.", "Say nothing.", "That's it. That's the whole of it. Most people can't manage a minute."),
    ],
  },

  // Week 7: visitors with clipboards, and the core out again
  4: {
    small: {
      mabel: [
        q("What did you tell her?", "I said, it's a lot of people being careful in the dark. She wrote it down, and then she had to go outside for a minute.", "What would you have said at thirty?", "At thirty I'd have told her the megawatts."),
        q("Who tried?", "I'll not say. He's a grandfather now. He had the print of a keyboard on his cheek until lunch.", "Any advice?", "Say the step before you do it, even if there's nobody there. I still say, now I'm turning off the oven."),
      ],
      holt: [
        q("What was at the top?", ["A telephone that does not ring. It was also at the bottom. I had not realized until she read it back.", "That there's somebody out there who knows something, and they think I don't want to hear it."], "Did they give you theirs?", ["One of them did. We were both late for the next meeting, and neither of us apologized.", "Yeah, one of them. Different plant, same list. I felt a whole lot better, honestly."]),
        q("The sign on the east stair is crooked.", ["Thank you. I am serious. I will go and look at it directly.", "See? That's great. I'm going to go fix that. That's the best news I've had all day."], "Everything's fine.", ["I believe you. I would still like to hear it from somebody who is holding a flashlight.", "Yeah, that's what the guy before me used to write in the margin."]),
      ],
      elena: [
        q("Did it ever get you?", "My second board. I walked in like I owned it. They asked me about my own log, and I had to say, can I see that?", "This is my second outage.", "I know. I've got you down as somebody to keep an eye on. Don't be insulted. It's a short list, and I'm on it."),
        q("Whose is taller?", "Hers. But mine can do a cartwheel, so I let it go.", "Does it bother you?", "Being written down? No. I've got a six-year-old. I'm narrated all day."),
      ],
      tommy: [
        q("Which are you?", "Me? I'm on number thirty-something. You get past hurry, and you come out the other side, and you're scared again. It's nice.", "What if I'm both?", "Then tie your boots, and go find somebody to stand next to."),
        q("Read it to him.", "Right. That's what I had. ...I just like to hear it in somebody else's voice. What? I'm allowed.", "Everything okay?", "Sure. Fine. The print on these is getting smaller every year. It's the ink people. They're cutting back."),
      ],
      marcus: [
        q("I'm a bit tired, thanks.", "Good. I mean, not good. I mean, thank you for the real one. Most people say fine, and then I don't know what to do.", "What's the best answer so far?", "A man in the warehouse told me about his knee for twenty minutes. I've asked him twice since. It's healing."),
        q("More than you think.", "That's a relative statement. ...But I'll take it. I'm going to write it on my hand.", "You're behind a filing cabinet.", "I am. I can see how that might... I was looking for something. I'll come out now."),
      ],
      priya: [
        q("What did you show her?", "The transfer canal, from the top stair. It's the best seat in the building. We both just stood there and forgot to be official.", "Did you get it back?", "No. She took it with her to lunch. I think I've been evaluated."),
        q("Isn't that dangerous?", "With twenty-three feet of water over the fuel? No. The water does all the work. You just stand there and feel it.", "How warm is it?", "About like a bath you've been reading in. It was warmer on Monday. It'll be a little cooler every day now."),
      ],
      jordan: [
        q("What did you tell him?", "I said, every socket's got its own line. He didn't even say anything. He just shook my hand.", "How's he doing?", "Sixty-two outages now. He got a dog. He showed me the dog for, like, ten minutes."),
        q("Who wasn't?", "The heron. He's got one leg he likes better. Don't tell people I worry about a bird.", "He'll be back.", "Yeah. He's probably got a thing. Do herons have things?"),
      ],
    },
    mornings: [
      q("How can you tell?", "He wiped his feet on the way out. He only does that when he's somewhere else.", "What are they writing down?", "Everything. One of them wrote down my scones. I'd like to see that report."),
      q("Did the packets survive?", "Two of them went in the coffee. She moved the whole core over by two, and she started again.", "Is she worried?", "No, love. That's how she looks when she's enjoying herself. Go and watch for a minute. It's better than the pictures."),
      q("Has he eaten?", "He ordered toast, and he said please twice. It's still there. I've not had the heart to clear it.", "I'll find him.", "Don't go in with a question, love. Go in with the toast."),
      q("Did he eat it?", "He cut it into quarters, and he squared them up, and he left them in a row. I think he was practicing.", "He'll be fine.", "I know that, and you know that. There's four people in that room tomorrow who've got to hear him say it."),
      q("Which pocket?", "The one without your pen in it. I've done this before.", "What did he tell you?", "That's his, love. Ask him on Monday, when it's got small enough to say out loud."),
    ],
    eve: {
      1: {
        tommy: q("There's a pair behind the bar.", "Those are Mabel's. They've got a chain on them. ...Give them here. Nobody say anything.", "Who else knows?", "You. The menu. My wife's known for a year. She's been ordering for me."),
        marcus: q("Do you want it?", "I think so. I want to be the person who'd be good at it. I'm told that those are two different questions.", "What would you say to eleven people?", "I'd ask them what they'd fix first. And then I'd get out of the way. Is that an answer? Can I use that?"),
      },
      2: {
        priya: q("What'll you write first?", "That I moved a whole core's worth of sugar to show somebody a thing, and she got it before I'd finished.", "Real letters, with stamps?", "With stamps. She's got terrible handwriting. I can't wait."),
        jordan: q("You'd be good at it.", "You think? ...Okay. Don't tell anybody yet. Let me just be somebody who might, for like a week.", "What did they say?", "One of them just nodded, and she wrote it down. So now it's written down. I can't un-say it."),
      },
      3: {
        jordan: q("You told the truth about it.", "After. I told it after. ...I know that counts. I'm just not ready for it to count yet.", "How did you tear that?", "The gate by the diesels. I went back to do the round for real, in the dark, and I was walking too fast."),
        holt: q("Whose handwriting is that?", ["Mine. I was nine. I appear to have believed that every bird was an eagle.", "Mine. I was eight. I wrote eagle next to everything. There's a duck in here I was pretty sure about."], "How long has he been here?", ["Eleven years, by the security logs. Somebody had been writing him down. I found that I wanted to thank them.", "Eleven years. There's a guy in security who writes, heron, present. Every morning. I love that guy."]),
      },
      4: {
        marcus: q("What's the worst they can ask?", "Tell us about a time you were wrong. I've got a folder. I had to get it down to one page.", "You don't look terrified.", "That's the suit. It's doing most of the work. I'm just in here."),
        elena: q("You should tell her.", "I know. I always think, next week. ...Tonight. I'll take her the good chair, and I'll tell her tonight.", "How many laps is that?", "Nineteen. He waves every time, like it's the first. I've waved nineteen times."),
      },
    },
    mabels: [
      q("Who's the one with his eyes shut?", "Every photograph, love. We used to say that he was the only one getting any sleep.", "What about the others?", "Two I lost track of. The rest I go and see, with flowers. I tell them what's on the wall."),
      q("Does it worry you?", "It used to. Now I think, somebody's got to read it, and they may as well spell it right. That's what the pencil's for.", "What would you tell them?", "To come and sit here at six in the morning, and see who walks in. It'd save a great deal of paper."),
      q("Are you letting her win?", "I'm not, love. She's been counting cards. It's what she does for a living.", "What does your husband say?", "That I retired from the job, and not the building. He's been saying it for two years. He's quite pleased with it."),
    ],
  },

  // Week 9: nine weeks in, and the equilibrium core
  5: {
    small: {
      mabel: [
        q("All morning?", "Until half past eleven. You met the whole plant like that. They were very good about it.", "Why didn't you tell me?", "Because you'd have gone red, and you'd have remembered that instead of everybody's names."),
        q("How did that get there?", "You leaned on the wall. Everybody leans on the wall when they think that nobody's looking.", "I'll leave it.", "That's right. It comes off on its own when it's ready."),
      ],
      holt: [
        q("Did they mind?", ["They asked for a metric. I said that on Thursday it was nine.", "They wanted a number. So I counted. Nine times on Thursday. Six of them were right."], "I'll try to do it more.", ["You have only just done it. I believe that is ten.", "You just did. See, that's ten. I'm writing it down."]),
        q("What was funny?", ["I did not ask. I did not want it to be about something by the time I got there.", "No idea. I wasn't going to go in there and ruin it."], "You could have gone in.", ["Next time I believe I will. I have been working up to it.", "Yeah. Next time. I've got a joke and everything. It's about a duck."]),
      ],
      elena: [
        q("What did you tell him?", "I said, that's not the new engineer. That's the one you want to find.", "I still feel new.", "Good. So do I, every time the phone rings. You just get faster at picking it up."),
        q("Are you going to cry?", "No. I've got a schedule. I've put it down for Saturday, about four o'clock.", "Four nights is plenty.", "It is. I've had whole years that were shorter than four nights."),
      ],
      tommy: [
        q("What did your wife say?", "She said, does this one eat? Bring them over. That was nine weeks ago, and I keep forgetting. Come over.", "What did you say to me?", "I said, it's for your hands. And you looked at your hands. That's when I knew."),
        q("What should he call you?", "Tommy. Or nothing. Or, hey, that's live. I'll answer to that one from anywhere.", "He looks up to you.", "He's nineteen. He looks up to the vending machine. ...Yeah. I know. It scares me a little."),
      ],
      marcus: [
        q("How many is it?", "Forty-one. Forty-two, if you count the tie. I went back and forth on that.", "Can I see it?", "You're in it. You're the one who told me, on some of the best ones. I put your initials in the margin."),
        q("It was a good tie.", "I've still got it. I wear it on the days I think I'll need it. That's most Mondays.", "It was a bit much.", "Thank you. Nobody would say. I've had it on a hook for weeks, and I can finally stop looking at it."),
      ],
      priya: [
        q("What did you notice?", "That you can't hear it. All that power, and you stand at the gate, and there's a bird. I nearly knocked.", "You don't usually?", "I come in by the loading dock. It's four minutes faster. Eight years of four minutes, and for what?"),
        q("It'll always need somebody.", "Somebody, yes. That's what I'm getting used to. It's a very nice word, if you say it slowly.", "How do you feel today?", "Proud. And a bit like I've left the stove on."),
      ],
      jordan: [
        q("What's on page twenty?", "More pumps. I looked ahead. It's pumps until forty, and then there's a valve.", "Want me to quiz you?", "Yes. No. Yes. Okay, wait, let me sit down. Ask me the easy one first."),
        q("Will he get it?", "I hope so. We're going to need a system, though. He says he'll be Big Jordan. I'm taller.", "That's a good reference.", "I wrote two pages first. It was all, like, reliable and motivated. Then I crossed it out and wrote the real one."),
      ],
    },
    mornings: [
      q("What's the page for?", "Corporate. One slide, and he's been at it for two days. I've had books of crosswords go faster.", "What was he like at twenty-four?", "Ears, mostly. And sure of himself. We fixed one of those."),
      q("Maybe it was just quiet.", "Maybe. And maybe the cat's asleep. I'd still go and look at the fish.", "What did you do on quiet nights?", "Walked about. Put my hand on things. Drove everybody up the wall."),
      q("What's Wes like?", "Frightened of his own boots. He put his hand up to ask me for sugar.", "What does the mug say?", "It says WES. That's all. Tommy did it himself with a paint pen. He had three goes at it."),
      q("I remember that.", "You sat on the very edge of it. I thought, that one'll be off in a week. I've been wrong before.", "Is it ever easy?", "No. But it's polite of me to say so."),
      q("What is it?", "It's wrapped, that's what it is. Four nights, love. I've waited longer than that for a bus.", "I'm going to miss this.", "You'll be back in here by Tuesday, asking what's for lunch. Go on."),
    ],
    eve: {
      1: {
        holt: q("Put that on the slide.", ["Mabel said the same. I have begun again. It says eleven now, in rather large type.", "Yeah. I did. It says eleven now, great big letters. They're going to hate it."], "Which one's your favorite?", ["The fourth. It is two sentences long, and it begins, this was me.", "This one. Two lines. First line says, this was me. I've read it about six times."]),
        marcus: q("I could guess.", "Please don't. You'd be right, and then it'd be eight.", "How did you stop?", "I put a rubber band on my wrist. I look like I've been mauled. But I've stopped."),
      },
      2: {
        elena: q("What does it say?", "It says we would be delighted. I've read that sentence a lot. I keep thinking there's a second page.", "What do you want?", "Bath time. And the control room. I want it to be a Tuesday, and I want both. That's not one of the boxes."),
        jordan: q("She's right.", "I know. I keep the sheet in the book. Page four. It's, like, a really depressing bookmark.", "How heavy is that thing?", "I weighed it. Nine pounds. I've been using it for curls. That's the most I've got out of it so far."),
      },
      3: {
        tommy: q("What happened to him?", "Breaker let go while he had his arm in it. Eight months off. He told it like a funny story, and nobody laughed.", "Are you telling Wes?", "That's what the napkin is. I'm getting there. I've drawn the breaker. I haven't drawn the guy yet."),
        marcus: q("What would you answer?", "My first calculation here had the wrong plant's name on it. I'd start with that. I'd attach a copy.", "How many are there?", "Sixty-four. One of them lists juggling. I've put that one on top. I don't know why."),
      },
      4: {
        priya: q("I'm glad it was you.", "So am I. That's a strange thing to say about a mistake, isn't it? But I am.", "Show me how.", "Last number first. Say it out loud. Don't look at the words. The words are only there to be nice to you."),
        holt: q("What changed?", ["I made one. It was large, and I told her about it, and she put the kettle on. I had expected a speech.", "I blew one. A big one. I told her, and she said, sit down, love, now we're getting somewhere."], "Is that one mine?", ["It is. It has been there for some time. I was not certain that you would stop.", "It's yours. It's probably cold. I got here early. I was kind of hoping."]),
      },
    },
    mabels: [
      q("Let me hold the ladder.", "Hold it, then. And don't look up. I've got the wrong socks on.", "What's different now?", "They're not better people, love. They were always good. They've just stopped being surprised when somebody says thank you."),
      q("A month before?", "I'd a feeling. And it was on sale.", "What if I stay?", "Then there'll be two cups, won't there? It's a big shelf."),
      q("Did he go and find one?", "He came back the next morning with three. He'd written them out. I've still got the list somewhere.", "You look happy.", "I was. I'd been up for nineteen hours. It's hard to tell the two apart, in a photograph."),
    ],
  },

  // Week 11: after the storm
  6: {
    small: {
      mabel: [
        q("Whose dog was it?", "Nobody's. He's got a tag that says ASK MABEL. I didn't put it there.", "You can enjoy it.", "I know. I just think of all those dark kitchens, and here's me, running out of butter and humming."),
        q("Whose is it?", "I said I'm only saying, love. When I know, it'll have a name on it.", "It's a nice color.", "It is, isn't it? I thought, that's for somebody who'd ask a lot of questions."),
      ],
      holt: [
        q("Did you ask them twice?", ["I have now. Two have accepted. I have had to buy a second towel.", "I quit asking. I just gave Dale a key. He's there now. He does dishes."], "Maybe they don't want to impose.", ["That occurred to me. I have since said that the house is too quiet. It has the advantage of being true.", "So I told them I've got nine pounds of chili and nobody to eat it. That worked."]),
        q("What did she say?", ["That a surgeon had been able to finish what he was doing. She did not say more, and I did not ask her to.", "They had a kid on the table when everybody else went dark. And their lights stayed on. That's all she said."], "I'll tell the crew.", ["Please do. They will say that they only kept it running. Tell them that was the part she meant.", "Do that. They're going to say, we didn't do anything. Don't let them."]),
      ],
      elena: [
        q("Tell me one.", "Dale drove eleven miles around a washed-out road to relieve somebody who'd already said she'd stay. They argued about who got to.", "Go now. I'll walk with you.", "Now? ...Okay. Yes. We'll do the first three, and then they can page me."),
        q("I believe you.", "I know you do. I checked again while you were saying it.", "Is it ringing?", "No. It's on the hook, it's got a dial tone, and I said hello to it. I'm fine. This is fine."),
      ],
      tommy: [
        q("Did the roof hold?", "The roof did. The tarp's in Ohio.", "What did she say?", "Nothing. That's what I'm telling you. Twenty-six years, and I've never heard it this quiet."),
        q("What did you tell him?", "That it's a good sheet if you never have to touch a pump. He laughed. Marcus laughed. I looked around for somebody to tell.", "He's learning.", "We both are. I asked him what a column was for. He was real nice about it."),
      ],
      marcus: [
        q("What did you say?", "I said it was statistically a very rare storm. I heard it come out. There was nothing I could do.", "How is she now?", "She brought me a sandwich. I didn't know what that meant, so I asked. She said, it means it's a sandwich."),
        q("How did it feel?", "Like stepping off a cliff, and it's a curb. ...Is that too much? I've been working on it.", "Who was it?", "The newest one. She looked at the door first. I'd like to get it so that nobody looks at the door."),
      ],
      priya: [
        q("What are their names?", "Bev and Alan. He's a retired dentist. They've got a parrot that says good morning, and it's never right.", "What'll you do for them?", "Samosas. My mother's already on the phone about it. I said there were two people. She's making sixty."),
        q("My own handwriting.", "Yes. Exactly. You'd swear in court that it says seven.", "Like what?", "There's a stain on the ceiling over my desk, the shape of Florida. Somebody pointed it out on Tuesday. I've been here eight years."),
      ],
      jordan: [
        q("Be careful up there.", "I clip on. Even when it's, like, two steps. Elena told me a story about it once, and I didn't sleep.", "Nine in a row?", "Somebody's road was out, and then somebody else's was. It's fine. I've got a really good thermos."),
        q("Like what?", "There's a smiley face painted behind the condensate pump. Somebody's been waiting years for a person to walk the wrong way.", "Is that allowed?", "I asked. Elena said, the sheet says what to look at. It doesn't say which way to walk. So, yeah."),
      ],
    },
    mornings: [
      q("Is his house all right?", "There's a tree in the yard that used to be in the other yard. He says it looks better there.", "Is everybody safe?", "Everybody's here, love. That's not quite the same thing. Go and ask him."),
      q("When did she call?", "Just after seven, before I'd got my apron on. I said I'd pass it on, so I'm passing it on.", "Maybe they were busy.", "That's what I said. And then I stood here with the phone in my hand, and I didn't like it."),
      q("Should I wake him?", "Give him ten minutes. Take his boots off, if you're brave.", "How many nights is that?", "He said seven. Then he said nine. Then I stopped asking, and got a blanket."),
      q("What did she change it to?", "My earrings. I'm not wearing any.", "She's been on her own a lot.", "She has. She told me it was peaceful. I've heard people say that about the lake, just before they fall in it."),
      q("Did he take a cup?", "He took four, and the rest of the crew came in to see where he'd gone. I'm out of scones.", "Did you fix the clocks?", "I fixed two. I rather like the others. It's always lunchtime in my hall."),
    ],
    eve: {
      1: {
        marcus: q("Whose socks are those?", "I don't know. They've got ducks on them. I've decided not to look into it.", "That sounds like the right chapter.", "It isn't in the index, though. I'd like to write it down for the next person. Ask if they've eaten. Page one."),
        elena: q("When can she come?", "I said, when you're thirty. She said, that's in twenty-four years. She did it in her head.", "Where will you sleep?", "Front seat. I've done it before. The trick is to put the wheel up, and pretend that you chose it."),
      },
      2: {
        elena: q("What are you going to say?", "I've been saying both, in the shower. Yes sounds better. No sounds more like me. I don't know what to do with that.", "She just wanted to hear you.", "Yeah. That's the whole phone call, isn't it? That's all any of them are for."),
        jordan: q("Are you hurt?", "No. It got the sleeve. I keep putting my arm in it, and looking at where my arm would've been.", "What'll you do next time?", "Say it. Like, out loud. Arm's fine, where's the phone? In that order. I've been practicing it in the car."),
      },
      3: {
        jordan: q("More than before.", "That's... okay. That's nice. Could you tell me that again when I'm, like, awake?", "I'll help you with the page.", "Can it be tomorrow? If I write it now, it's just going to say sorry forty times."),
        tommy: q("How's the kid?", "Asleep. I put my coat on him. If he says I did, I'll say it was somebody else's coat.", "Did it give any warning?", "Once. In pencil, by the door. That's one more than you usually get."),
      },
      4: {
        priya: q("What's the book?", "It's about a lighthouse keeper. Nobody talks for two hundred pages. I've got to stop doing this to myself.", "Come and sit with us.", "I was hoping somebody'd say that. I've been sitting here for an hour, looking like I was reading."),
        marcus: q("Say just that.", "Just like that? Before or after I tell her about the decimal? ...Before. I'll say it before.", "Is it a big one?", "It's tiny. It doesn't even change the answer. I've never been so nervous in my life."),
      },
    },
    mabels: [
      q("Weren't you scared?", "Not while there was something to do. It came on afterward, in the bath. I laughed for about ten minutes.", "Who looked after you?", "A fellow called Stan, with a hot plate. Beans, love. Three days of beans. I've never eaten one since."),
      q("Who's it for?", "I've not met them yet. But I've got the shelf space, and I've got a feeling.", "You did that with mine?", "Every Sunday, for a month. My husband thought that I'd gone soft. I had."),
      q("Which one's the oldest?", "That faint one, at the bottom. Ask me about it another time. It's a good one, but it's long, and it's late.", "Write them down, then.", "And have it be a list? No, love. If somebody wants to know, they've got to come in and ask. That's how it works."),
    ],
  },

  // Week 13: exercise week, and the county's here
  7: {
    small: {
      mabel: [
        q("What did she say?", "She wrote it down. Then she asked who was authorized, so I gave her a second slice.", "Can I have it?", "The day I'm gone, love. It's in an envelope. It's got your name on it, and underneath it says, MARCUS, NO."),
        q("How did it get there?", "I've decided that it was on a break.", "What did Elena say?", "She shut her eyes. And then she said, thank you for telling me, like I'd found a person."),
      ],
      holt: [
        q("Did you tell Elena that?", ["I did. She asked me whether I was feeling unwell.", "Yeah. She said, don't get hit by a bus. I think that's nice."], "That's a good answer.", ["It was a quick one. I have learned to pay attention to the quick ones.", "It was fast. That's how you know. The slow ones, you're making something up."]),
        q("Since when do you read menus?", ["Since this morning. I have begun with something short.", "Since today. I'm starting small. Tomorrow I'm doing the back of the sugar packet."], "How's the soup?", ["It is leek. I have been walking past it for eleven years.", "It's leek. It's really good. I'm kind of mad about it."]),
      ],
      elena: [
        q("Did you count me?", "First. You were leaning on the extinguisher. Please don't lean on the extinguisher.", "Do you do that everywhere?", "Movies. Church. My daughter's recital. There were forty-one people and one dog. I never found out about the dog."),
        q("What's first?", "That chair. It's squeaked since I was a trainee. I want to walk in there one day and have it not squeak.", "You'll be good at it.", "I'd like somebody to say, she fixed the thing with the door, and not even know who they mean."),
      ],
      tommy: [
        q("What is it today?", "Chicken, no skin. I looked at it, and it looked at me. We came to an understanding.", "You like it, don't you?", "Quiet. If she hears that, it'll be breakfast next."),
        q("What did you hear?", "There's a tick in it. Real soft. I walk past her every day, and it took a painter to tell me.", "Can I hear it?", "Here, take one side. Now wait. ...There. Hear that? That's a bearing clearing its throat."),
      ],
      marcus: [
        q("What'll you teach him?", "I've got a syllabus. He asked if we could just get coffee. I've added that in, as week one.", "They were right.", "That's very kind. I've asked for it in writing. That was a joke. ...It was mostly a joke."),
        q("Did it frighten her?", "Less than before. I think it's the people who say that nothing could happen who frighten her.", "What did she write down?", "The names. I'd told her who'd be standing there at each step. She put her pen down after that."),
      ],
      priya: [
        q("Your shoe's untied. Your shoe's untied.", "Thank you. ...And thank you. See? The first time, I just heard a noise.", "Who are you practicing on?", "Marcus, mostly. He loves it. He's started telling me things three times."),
        q("What does he say?", "What else would be true? That's all. You'd tell him the answer, and he'd tilt his head, and say, what else would be true?", "Did you compare notes?", "We compared impressions. Hers is better. She's got the cough."),
      ],
      jordan: [
        q("Do you have one?", "They gave me one on Monday. It's Spoon Two. I don't want to talk about who Spoon One is.", "Which is the best one?", "The ambulance over in Hollis is called Mother. So somebody says, Mother's on the way, and you just feel better."),
        q("What did you do with it?", "It's taped in the log. Elena initialed it. She didn't even blink.", "How did it get there?", "That's the thing. I checked everybody's pockets. It was mine."),
      ],
    },
    mornings: [
      q("How many did she get?", "Twenty-three. I've got twenty-four. She went a bit pale, and then she went and counted something else.", "Eight minutes is good, though.", "It's very good, love. That's what she said, too. She said it three times."),
      q("What's on the note?", "It's private. It says, EAT THE CARROTS.", "He hates being looked after.", "He does. He told me so for an hour. I've never seen him sit down for an hour."),
      q("You put it in yourself?", "With a man called Vern, who talked to it. I thought he was cracked. I've talked to everything since.", "What's it done?", "Disagreed with her, as far as I can tell. It's been in there forty years, love. It's allowed an opinion."),
      q("Probably fine?", "That's what I said, in that voice. He'd gone by then. He'd left the bagel.", "Is he all right?", "He's behind. It's not the same thing, but it looks the same from the outside. Go and stand in his way."),
      q("Do you know what it's for?", "I've a good idea. If it comes back with a chip in it, I'll pretend I haven't.", "That sounds like Jordan.", "It does, doesn't it? He signed his own name last, very small. I've got it up by the till."),
    ],
    eve: {
      1: {
        elena: q("How do you read it now?", "Slower. And I get to the end of it, and I think, says who?", "You did count, though.", "I counted what was in front of me. That's different. I'm going to have that on a card."),
        tommy: q("What does he do with them?", "Listens. On the bus. He says my shop's his favorite one. I didn't know what to say. So I showed him the pinball.", "What did you hear?", "My own hands. He'd recorded me putting a guard back on. I whistle, did you know that? I had no idea."),
      },
      2: {
        tommy: q("How is it really?", "It's a number. I take the pill, I eat the lunch. I'd like to see that kid get his ticket, that's all.", "What did Wes say after?", "He said, sir, was that a joke? And I said, yes. And he wrote it down. I think he's got a list."),
        elena: q("What'll you do with the lunch?", "Put it in his hand, and stand there. She said that's how it's done.", "She trusts you with him.", "Yeah. Twenty-six years, and she handed me a paper bag. I've been given bigger jobs that weighed less."),
      },
      3: {
        priya: q("I'll come and check.", "Will you? Bring a meter. And don't say, silly old thing, where I can hear it.", "You're good with that machine.", "You have to lean on it just here. It's been telling everybody for years, and they kept hitting the glass."),
        marcus: q("What did she have?", "Egg salad. Partly cloudy. Serial number eight one one six. I feel like I was there.", "Would you do that?", "I've started. Yesterday's says, overcast, leftover soup. One of my engineers asked if it was a code."),
      },
      4: {
        holt: q("How far have you got?", ["Paragraph two. There is a very good sentence in it. I would never have known.", "Second paragraph. It's about keys. It's actually not that boring."], "Who told you that?", ["A man from corporate, with a stopwatch. I was flattered. I have been trying to recall his name, to be annoyed with him.", "Some guy with a stopwatch. I bought him lunch. I'd like that lunch back."]),
        jordan: q("What's her name?", "Mrs. Ostrowski. She's got a cat named Drill. I'm not making that up.", "You should go and see her.", "She said Thursdays are good. She said, bring your own cup. So I guess I'm doing that."),
      },
    },
    mabels: [
      q("What did he say to you?", "He said, did we evacuate? And I said, yes, love, all of us but you. He sends me a card every year, on the date.", "Would you like a hand counting?", "You do the forks. And say them out loud, so that we both hear it."),
      q("What does it sound like?", "There's a sort of sniff, before the third ball drops. If it doesn't sniff, I turn it off, and I let it have a rest.", "Do you want me to hold the tape?", "Just there. Don't press it. You're not fixing it, love. You're only keeping it company."),
      q("Is there anything good?", "There's one from a little girl who wants to know if the towers make the clouds. I've put that on top, and I've underlined it.", "Why does he ask you?", "Because I'll tell him when he's answered a letter he hasn't read. I've caught him twice since supper."),
    ],
  },

  // Week 15: everybody writes down what only they know
  8: {
    small: {
      mabel: [
        q("What does it say about the oven?", "To stand to the left of it. And not to open it while it's talking.", "Who's it for?", "Whoever's standing here next. It's a funny thing, love. I've never once pictured them burning anything."),
        q("What was that year like?", "I woke up at four every morning, and I sat on the stairs with my shoes on. Then one day I took them off.", "What should he buy?", "Nothing with an engine in it. His wife's asked me to say so."),
      ],
      holt: [
        q("What's the trick?", ["One lifts it. I have been using my shoulder since I was promoted.", "You lift it. That's it. I've been kicking that thing for nine years."], "What else is on the list?", ["Number ninety is how to tell when I am displeased. I have asked to see the supporting data.", "Number ninety says, if he's quiet, bring coffee. I can't argue with that."]),
        q("You could tell him that.", ["I intend to. I have been waiting until neither of us is busy, and I have just heard how that sounds.", "Yeah. I keep going down there to do it, and then he shows me a pump."], "There's Wes.", ["There is. He told me this morning that a bearing sounded lonely. I found it very reassuring.", "Yeah. You know what he told me? He said, that one sounds lonely. A bearing. We're going to be okay."]),
      ],
      elena: [
        q("What did he tell you?", "That the third annunciator from the left lights up half a second late. I've sat under it for nine years.", "Are you ready?", "No. That's why I keep telling him things."),
        q("You can wave.", "I'm going to. Every morning. He's going to hate it.", "What'll you see from there?", "The top of Dale's head, and half the board. I measured. I moved the desk twice."),
      ],
      tommy: [
        q("What kind?", "First one was carrot. Second one said GOOD LUCK TONY. They were so embarrassed. I kept that part.", "How's Wes taking it?", "He's eating. When that kid quits eating, I'll worry."),
        q("She'll hear about it.", "Not from me she won't. I've been walking around the other side.", "Want me to come with you?", "...Yeah. Not today. Thursday, maybe. We'll just go and stand there."),
      ],
      marcus: [
        q("Where are they now?", "In a fireproof cabinet, with a label. I drove here at twenty miles an hour. I had a seat belt on them.", "Why your trunk?", "I was going to read them over a weekend. Then it was another weekend. I think everybody's got a trunk."),
        q("All of it?", "All of it. I'll go over here, so I don't make a face.", "What if it's right?", "Then you've lost ten minutes, and I'll sleep. I'd trade that most days."),
      ],
      priya: [
        q("What did you tell them?", "That it's behind the door, and it's upside down, and you've got to mean it. Nobody'd ever told her. She's been working in the dark.", "I'd have asked.", "You would. That's how I know you'll be all right. Most people just feel along the wall."),
        q("What'll you do all day?", "Walk, and then not walk. I've read about it. Apparently there's a view.", "Who's watching the core?", "Marcus, and two of his, and you. I've left nineteen pages. I'm trying to get it down to one and a thank you."),
      ],
      jordan: [
        q("The coffee machine.", "A hundred and ninety-five degrees. Mabel told me. It's the first one I got right all day.", "How wide is the lake?", "That's not a setpoint. ...Is it? Did Elena put you up to this?"),
        q("She's right.", "I know. I just thought normal would be quieter.", "What can I do?", "Could you ask me one thing, every time you see me? Anything. I keep thinking the one I don't know is the next one."),
      ],
    },
    mornings: [
      q("What kind of house?", "One where he's left something on, and he can't remember what. I said, love, everybody's got that house.", "Did he pay you twice?", "He tried to. I gave him a cookie, and he thanked me for it by number."),
      q("How did you know he'd lied?", "I handed him the torch, and he held it like a flower. I hired him anyway. He'd come on the bus, in the rain, to lie to me in person.", "What should I say to him?", "Ask him something that only he'd know. Then listen to all of it. That's the best present there is."),
      q("How do you make it?", "I've no idea, love. That's what I'm telling you. I've had it eleven times, and I couldn't get you past the lentils.", "What do you just know?", "When the milk's going to turn. And which of them's about to cry. I couldn't write either of them down."),
      q("Had what?", "That's what I said. And they both looked at me as if I'd asked them what a door was.", "Did you tell them that?", "I told each of them to go and talk to the other one. They both said that they would. That's when I poured myself one."),
      q("What's in the thermos?", "Mine. I made it. It's the good stuff, and he thinks it's decaf.", "Is he all right?", "He asked me how long I think it takes, to walk from the shop to the gate. Twenty-eight years, and he's never timed it."),
    ],
    eve: {
      1: {
        marcus: q("Did you time it?", "I did. It was thirty-eight. I rounded up, so that he'd be pleasantly surprised.", "What did he say?", "He wrote it on the napkin, and he put it in his wallet. I didn't know what to do, so I asked him if he'd eaten."),
        elena: q("What else is in there?", "A shoe. A birthday card from Tommy, from the year I got my license. It says, don't touch anything. I've kept it for nine years.", "Keep one for the new office.", "What am I going to do with a flashlight in an office? ...I'm keeping one."),
      },
      2: {
        tommy: q("To Wes.", "He's got the ears for it. He's got to quit saying sir to the pumps, but he's got the ears.", "Come back and visit them.", "They let you do that? ...I'd have to wear a visitor's badge. Somebody'd have to sign for me. You'd sign for me?"),
        marcus: q("What was wrong with it?", "I'd called for a six-foot wrench in a five-foot room. It was a very good drawing.", "Tell him that.", "I've been trying to. I got as far as his door, and he said, what? And I said, nothing. And I came here."),
      },
      3: {
        priya: q("How big a hand?", "That's just it. ...Middle-sized. And the salt was a small hill in it. I'm going to have to write, a small hill.", "Can I taste it?", "It's wrong. It's close. My grandmother would say, eat, eat. And that's not an amount either."),
        jordan: q("What did she do?", "She said thank you, and she wrote my name on the card. In pen. It's, like, laminated now.", "Did you read it a seventh time?", "I did. I read it to Dale over the radio. He said, kid, go tell her."),
      },
      4: {
        jordan: q("They'll come.", "That's what Dale says. He says it's like stairs in the dark. You don't count them, your foot just knows.", "Who's winning?", "I'm up nineteen to six. He bought me a soda. He says I'm not allowed to tell Elena."),
        elena: q("Does he?", "I called him at home, to check. He said, Elena, it's eleven at night. I said, I know. I just wanted to hear you say it.", "Stay as long as you want.", "One more lap. ...I'll say good night to the board, and then I'll go. Don't laugh."),
      },
    },
    mabels: [
      q("Does it matter?", "It does to the next person. I'd have let them stand here and wonder why theirs came out flat.", "Why cross it out?", "Some isn't a number, love. I've said that to half this plant, and I never once looked at my own kitchen."),
      q("Does he know he snores?", "He's been told, by a great many people. He says it's the compressor.", "Did it hurt?", "I limped for a week. He carried my tray for me the whole time, and he never once mentioned it."),
      q("What is it?", "I've just told you that you didn't see it.", "I didn't see a thing.", "Good. And you didn't see Wes's handwriting on the tag, either."),
    ],
  },

  // Week 17: everybody's people are coming
  9: {
    small: {
      mabel: [
        q("What did he say?", "He said, I've heard about that chair for forty years. I'd like to see what I was up against.", "Why has he never been?", "We had words, the last time there was one of these. It's a silly story. Ask me when I've got icing on my hands."),
        q("What happened in ninety-seven?", "Somebody put a cup down, love, and then the phone rang. It was a long night, and we were all right.", "I'll wipe around it.", "That's what everybody does. There's a clean patch there the shape of a donut, and it's older than Wes."),
      ],
      holt: [
        q("Who else is coming?", ["Only the two of them. I have cleared my calendar for the dog.", "My sister says twelve. I counted thirteen. One of them isn't ours."], "Are you looking forward to it?", ["I believe so. I have been unable to sit down since the weekend, and I do not think it is my back.", "I've been grinning since the weekend. My face hurts. Is that what that is?"]),
        q("What's on it?", ["The control room, the turbine, and a period for questions. I have allowed an hour and a half for questions.", "Turbine, control room, snack, turbine again. I asked her what she wanted, and she said, the big one."], "Show her something small.", ["That is good advice. There is a very fine valve by the stairs. I have always liked it.", "Yeah. There's a frog that lives by the loading dock. That's the whole tour, right there."]),
      ],
      elena: [
        q("What did yours ask?", "Where does the power go at night? I said, to the night-lights. I'm pretty sure that's right.", "I've had practice.", "You have. You say it really nicely now. The first week, you said it like you'd dropped something."),
        q("That must be hard.", "It's awful. It's also the best thing I've ever heard. Both. At the same time, every morning.", "What did you hear?", "A fan. He had his hand up before I'd put my pen down. I went and got a coffee. I stood there, and I drank it."),
      ],
      tommy: [
        q("What'll you do on day twenty?", "Sleep until six. That's an hour late. I'm going to lie there and feel like a criminal.", "It is a long time.", "It's about three pump rebuilds. That's how I think about it. You want to come do one?"),
        q("Left side.", "This side? ...Still? How long's that been there? Don't answer that.", "You're clean.", "Huh. She's going to be real disappointed. That's how she knows it's me."),
      ],
      marcus: [
        q("What do you want her to see?", "The inside of a pump. I've asked Tommy to take one apart. He said, for your mom? He's polishing it.", "Tell her about the storm.", "I did. She said, were you wearing a coat? I was. She was very proud."),
        q("What's the best line?", "She tells me when I'm wrong before I've finished being wrong. I've put it in bold.", "Two pages?", "I know. It was four. I've kept the appendix in my pocket, in case they've got questions."),
      ],
      priya: [
        q("How many each?", "She's worked it out. It's four, and a fifth for the drive home. There's a spreadsheet. That's where I get it from.", "I'll skip breakfast.", "Skip Thursday."),
        q("What was the view like?", "There was a view, and then there was a bear, and then there was a very quick lunch. I've got pictures of the first one.", "I needed you once.", "Did you? When? ...No, don't tell me. I'm going to enjoy it for a minute."),
      ],
      jordan: [
        q("You passed the written.", "I passed the written. ...Say it again? Nobody's said it back to me yet.", "What did you miss?", "Twelve points, and I could tell you every one. Elena says that's the good part. I'm going to have those twelve forever."),
        q("What does she do?", "She lets it go quiet. And then she says, so, what's Dale doing? And I've forgotten there's a Dale.", "Are you sleeping?", "Yeah, actually. I dream I'm in there, and it's going fine, and then I notice I'm wearing a cape. So, mostly fine."),
      ],
    },
    mornings: [
      q("Isn't that good?", "It's lovely, love. I'm only saying that I looked twice.", "Is her mother nice?", "I've only had her on the phone. She asked me if Priya's eating. I said, yes. She said, the truth, please."),
      q("Whose writing was it?", "Tommy's, and mine, and two that aren't with us any more. And a ring from my own cup, I'd swear to it.", "His mother will like it.", "She will. She'd like it whatever it looked like. It's him I'm thinking of."),
      q("What did you mean?", "You write home, you say that the food's good and you're sleeping. A log's for when you're not.", "Is he nervous?", "He's had his hair cut, love. On a Wednesday."),
      q("What does he usually do?", "He says, that's where it lives. And it's on the floor. And he's right. He can find it with his eyes shut.", "I'll go and admire it.", "Do. Say it's very clean. And then look at him, and not at the bench."),
      q("Did you show him?", "I did. He sat in it. He didn't say anything for a while, and then he said, it's quite a small chair.", "Who's the one in the hat?", "That's Colin's mother. She's already asked me where the exits are. I knew we'd get along."),
    ],
    eve: {
      1: {
        priya: q("What'll you show her?", "The floor. I know how that sounds. It's the cleanest floor in the county, and she'll know what it took.", "What did you find out?", "That she once did a whole week on a broken toe. She told me like it was a recipe. I said, Mom. She said, what? It healed."),
        elena: q("What did you say to that?", "I said, well, your grandmother doesn't. She said, yes, she does. I'm beating these for nobody, and I'm going to finish.", "Is there another broom?", "In the front. Stand upwind. There's six years of crackers in here."),
      },
      2: {
        marcus: q("That's exactly it.", "Could I have that in... no. Thank you. I'm just going to have that.", "What if she asks which numbers?", "Then I'm in trouble. I've got nine follow-up napkins. I'm hoping that she's hungry by then."),
        holt: q("Who did you tell, in the end?", ["Mabel. She handed me a piece of chalk. I did not understand what it was for.", "Mabel. She handed me a piece of chalk, and she pointed at the wall. I thought she'd lost it."], "I'm glad you said it.", ["It does not get easier to say. It does get shorter.", "Yeah. It gets shorter every time. It used to take me an hour and a beer."]),
      },
      3: {
        holt: q("Go on, then.", ["In a moment. I would like it to be straight. ...I am told that it does not need to be straight.", "Give me a second. I want to do it right. ...It's a line. How am I messing up a line?"], "What's it for?", ["For something that I nearly made look better than it was. She says that those are the ones that count.", "Something I almost made look nicer than it was. She says that's the best kind."]),
        elena: q("Why did you open it?", "Because somebody might've been standing there. And because I'd shut it like somebody who shuts doors.", "How did he take it?", "He said, thank you. And he meant it, and that was worse. I'd have liked him to argue."),
      },
      4: {
        tommy: q("What'll you show first?", "The vise. You can't hurt the vise, and it can't hurt you if you've got any sense. That's about my whole philosophy.", "They'll love it.", "You think? I've been telling stories about this place since the kid was four. It's got to hold up."),
        jordan: q("It isn't weird.", "Okay. Because I practiced it. On Dale. He said, kid, that's how you're supposed to do it every day.", "What was it like there?", "You'd ask something, and they'd look at the clock. That's it. Nobody yelled. They just looked at the clock."),
      },
    },
    mabels: [
      q("What was it about?", "Toast, love. It was about toast. And about forty nights that I hadn't come home. But we did it in toast.", "He's coming this time.", "He's had his suit out since Monday. He thinks that I haven't noticed. It's on the back of the door."),
      q("What didn't you say?", "There was a relief valve weeping, and I saw it, and I went home. Nobody was hurt. I've never let it go, though.", "Let me do it.", "No, love. This one I do myself. You can hold the light."),
      q("What does mine say?", "It says your name. And under that it says ASK ME. That's not a joke. They will.", "What if you've got one wrong?", "Then I'll say sorry, and I'll have met somebody. There's no bad end to it."),
    ],
  },

  // Week 19: somebody new
  10: {
    small: {
      mabel: [
        q("When will you tell her?", "Wednesday. She'll need something to laugh at by Wednesday. They all do.", "Does she like it here?", "She's washed her own cup twice. That's how they all start. You did it for a month."),
        q("I saw.", "Did you? ...Well. Good. The chalk's in the blue tin. We needn't say any more about it.", "You're not going anywhere.", "Not today. I've got scones in."),
      ],
      holt: [
        q("What have you got so far?", ["That I listen, and then I sign something. She will ask which is harder.", "So far it just says, meetings, and then there's a drawing of a guy in a chair."], "What would Mabel say you do?", ["She would say that I have finally sat down. I may use it.", "She'd say I'm the one who gets out of the way. Huh. That's pretty good, actually."]),
        q("What did you call your first boss?", ["Sir. Until his retirement party, and for some years after it.", "Mr. Abel. He was great. I never told him. I should've told him."], "She'll come around.", ["Mabel never called me sir in her life. I have come to be grateful for it.", "Nah. I like it. I'm having it put on the door."]),
      ],
      elena: [
        q("What's her name?", "Ruth. After his grandmother, who frowned, too. He's got a picture to prove it.", "Nine?", "This morning. There's one of just her foot. I've got it on my desk."),
        q("What did you say?", "I said, they're on the hook by the door. And then I went and sat in my office for a minute.", "She's going to be good.", "She's going to be a pain. The good ones are. You were."),
      ],
      tommy: [
        q("You tapped it twice.", "I did? ...I did. Why'd I do that? Do I always do that? Write that down. Tap it twice.", "You listened first.", "Before I touched it? Huh. Twenty-eight years, and I'd have told you I start with a wrench."),
        q("Do you want one?", "...Yeah. All right. Make it quick. ...Okay. That was a good one.", "How was the warehouse guy?", "Strong. I think we cracked something. I don't even know his name. He was real broken up."),
      ],
      marcus: [
        q("What did you do?", "I said, so are you. And we both had a good look at the floor.", "Are you?", "I looked in the door of the microwave. I've got a stern forehead. I've had it since I was nine."),
        q("Where are you up to?", "The big bang. I'm not exaggerating. I've sent out for lunch.", "Do you ever not know?", "Twice. I said so. She looked so pleased, I'm thinking of doing it more."),
      ],
      priya: [
        q("What's so good about it?", "When the lights are off, there's a line of blue under the door. You can only see it from that step. I'd stopped to tie my shoe.", "Who showed you?", "Nobody. I've had it to myself for eight years. I didn't know that I'd been waiting to give it away."),
        q("Show me yours.", "There's one. It's coming along. And then... see, you can't do it either. You need at least three hands for fission.", "How did she do?", "She knocked my coffee over. It was a perfect explanation."),
      ],
      jordan: [
        q("What was the joke?", "It doesn't work if I say it twice. It had a pump in it. You'd have had to be there. She was there.", "What does the label say?", "It says, THIS ONE'S A JOKE. I figured I'd better."),
        q("I remember.", "I was so scared of you. You had, like, a notebook. And then you just stood there and waited for the answer.", "What did the plant say?", "Nothing. But it put out a leaf that week. I'm not saying it's related. I'm saying I wrote down the date."),
      ],
    },
    mornings: [
      q("What do I say to her?", "What did I say to you? Sit down, love. It's not complicated. It's only that nobody does it.", "I'm not ready.", "No. Nobody told Elena that, either, when it was you. Off you go. It's hot, so hold it by the handle."),
      q("Did you give them back?", "I've got them here. I thought I'd hang on to them until somebody could walk her to her car.", "How's the baby?", "Seven pounds, and furious. He showed me a picture on his phone, with his thumb over most of it."),
      q("Maybe she's settling in.", "Settling in's louder, love. This is somebody being good.", "I'll ask her.", "Ask her something small. How's the kettle? She'll know what you mean."),
      q("Why did you stop?", "I said sometime. ...She looked for it until ten at night. She thought that she'd missed a page.", "Did you find her one?", "I gave her a cup, and I told her to hold it over the kettle. She laughed. And then she went a bit quiet."),
      q("You were helping me?", "Every minute. With both hands in my pockets.", "What if she gets it wrong?", "Then she'll look around, and she'll see you, right there. That's all I ever had."),
    ],
    eve: {
      1: {
        tommy: q("Did you find out?", "It's the thumb. All these years I've been saying wrist. I've been lying to people.", "Teach me, too.", "Flat one. Get down low. Now don't throw it, just let it leave. ...Four. That's better than my brother."),
        elena: q("When does it?", "I said, I'll tell you when. ...It gets quieter, if you say it to somebody. Go home, you.", "I'll take the notebook to her.", "Don't read it. I read one page. It says ELENA SLEEPS IN VAN, question mark. I've got to have a talk with her."),
      },
      2: {
        elena: q("How's her fever?", "Down. She's asked for pancakes. I read that thermometer three times, and then I read it out loud to the dog next door.", "Go and sleep.", "I'm going to. I wanted to say it standing up, to somebody. Okay. I've said it. Good night."),
        marcus: q("Say, that's very good.", "Just, that's very good? With no percentage? ...I can do that. I can try that.", "What was the fourth one?", "I've been thinking about it. I think the question's wrong. I'm going to have to go and tell her."),
      },
      3: {
        marcus: q("I saw.", "I nearly said something. I had my mouth open. Did you see me not say it?", "How long did that take?", "Forty minutes. I could've told her in one. I'm so glad I didn't. My hand hurts."),
        priya: q("What do you see in it?", "She drew the pipe. And then she drew a little person next to it, for scale. He's holding on to his hat.", "Did you tell Nora that?", "I'm going to. I'm going to take her to stand in front of a fan. A small one. And then we'll do the arithmetic again."),
      },
      4: {
        jordan: q("What was it like?", "It was quiet. And then it wasn't. And I said, Dale, what are you doing? And I heard it. I actually asked.", "You'll hear soon.", "The mail comes at two. I've made friends with the mailman. His name's Curtis. I've told him a lot."),
        holt: q("Does it work?", ["I have not opened it. I do not think that one should.", "I'm not opening it. What if it's regular paint?"], "Thirty years late?", ["I was sent for a can of it in my first week. I looked for two days. I told no one that I had minded.", "They sent me to get some, my first week. I looked in four counties. Nobody ever said sorry. This is pretty close."]),
      },
    },
    mabels: [
      q("It's about time.", "It is. I've been careful with that shelf. I didn't want to frighten anybody.", "What does hers say?", "Nothing yet. She'll tell me. You have to wait for them to tell you what they're called, love. It isn't always on the badge."),
      q("What's the trick again?", "Lift, and then turn. You've been doing it wrong since your first week. I never said, because it works for you.", "Did she get it?", "First time. She looked at it for a good while before she touched it. I thought, oh, hello."),
      q("How does it feel?", "Strange. My feet don't know what to do. They keep waiting for the bell.", "Stay there.", "I intend to. Bring me that cup, would you? The one with the chip. No, love. Mine."),
    ],
  },
};
