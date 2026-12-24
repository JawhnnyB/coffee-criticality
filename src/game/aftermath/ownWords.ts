/**
 * The words for a week's own accident (pairs.ts OWN): what happens on the last night when somebody put the week's pair
 * right by day. Nobody's mistake, so nobody has a half to own up to. They tell you what it was, and ask what you saw.
 * Drafts for the owner (docs/decisions-pending.md). House rules as in pairWords.ts.
 *
 * Every cause fits a plant on a lake in Pennsylvania, in any season (region.ts), and is a kind of thing that really has
 * taken plants down: animals in breakers, trees on lines, road salt on insulators, leaves on screens, loose tools.
 */
import type { SiteKind } from "../plantLoops";
import type { SpillWords } from "./pairWords";

export interface OwnWords extends SpillWords {
  /** Jordan on the radio, about an hour before. The only warning. */
  sign: string;
}

type Per = Record<SiteKind, string>;

const MOUSE: OwnWords = {
  why: "A mouse followed the crumbs out of the break room and into the pump's breaker box. It was warm in there.",
  sign: "I can hear something in the wall behind the break room. Really small feet.",
  out: "The crew follows the chewed wires back to the break room. It'll be shut when the day crew comes back.",
  kept: "The pump only stumbles. The break room shuts on Monday morning while they set traps.",
  brief: { title: "It was a mouse.", holt: "Holt: A mouse tripped a feed pump on nights. It lives in the break room, behind the couch. See Tommy." },
  cause: "a mouse tripped a feed pump",
  shut: "The break room is shut. They're looking for a mouse.",
  still: "The break room is still shut. They haven't caught it yet.",
  open: "The break room is open again. No food left out, please.",
  tell: "Tell Tommy what you saw",
  back: "Sit in the break room again",
  rope: {
    lines: [
      ["Go ahead and laugh. A pump the size of a truck, and a mouse took it off line.", "wry"],
      ["It got in the breaker cubicle because it's warm in there. It was in the building at all because there's half a sandwich behind that couch. It might be mine.", "wry"],
      ["If I know how long it was in there before the pump tripped, I know how far back to check the wiring. What did you see?"],
    ],
    owned: "So it was quick. That's one cubicle, then, and not the whole row. You can have your break room back tomorrow.",
    dodge: "I didn't see a mouse.",
    dodged: "I didn't ask about the mouse, boss. I asked about the pump. Okay. I'll open every cubicle on the row. That's Wednesday.",
    again: "I've opened nine cubicles, and they're all fine. Did you see when the pump went?",
    late: "Good. Then it's the one cubicle, and I can close up the rest. Thanks for coming back, boss.",
    after: { owned: "Found the nest. It's made out of a work order. One of mine.", dodged: "Hang on. I think I heard it." },
  },
  during: {
    mabel: "It's always something small, love. I had a snake in the switchgear, once. We were down for two days. It was only looking for somewhere warm.",
    holt: "I have approved twelve mouse traps. Jordan asked if they could be the ones that do not hurt it. I had not known there was a choice. I said yes.",
    elena: "The plant ran back to half power by itself, and the crew let it. I'm very pleased with them. Nobody reached for anything they didn't need.",
    marcus: "We've got a seal on every cubicle door in the drawings. I went and looked. There's one missing. It's been missing for eleven years.",
    priya: "Half the feedwater went, so it cut its own power to match. All by itself, in about a minute. I've watched the trace four times.",
    jordan: "I think it was my sandwich. Tommy says it was his. I wrote it up anyway. I put, food in the break room, possibly mine.",
  },
  mended: {
    jordan: {
      owned: "They caught it. Tommy drove it to the far end of the lake and let it go. He was gone for an hour. It's a ten minute drive.",
      slow: "They caught it in the end. Tommy drove it to the far end of the lake. I went with him. He gave it a cracker.",
    },
  },
  events: ["PA: The break room is closed. Please check your lockers for food.", "Two people walk past, carrying a very small cage between them."],
  again: "PA: The break room is open. No food behind the couch, please.",
  headline: "A mouse has shut the break room.",
  dawn: "There's a row of small traps by the gate, waiting for the day crew. Somebody has already put cheese in them.",
  clean: {
    brief: { title: "They found the mouse.", holt: "Holt: You called the feed pump early. They found a mouse in the breaker box. It is alive. Thank you." },
    shut: "The break room is shut this morning. They're setting traps.",
    tell: "Help Tommy with the traps",
    lines: [
      ["You called that pump while she was still spinning down. We open the cubicle, and there's a mouse sitting there, looking right at me. I don't know which of us jumped higher.", "wry"],
      ["I've got a dozen traps to set before anybody can sit down in there. The ones that don't hurt it. My hands are too big for these springs."],
    ],
    yes: { label: "Hand me half of them.", reply: "That's it. Easy. ...There. Okay. Take the sign down." },
    no: { label: "Leave them overnight. Let it come out.", reply: "Yeah. All right. It's more scared than we are. Nobody goes in till tomorrow." },
  },
};

const OAK: OwnWords = {
  why: "The storm dropped an oak across the line and the road. The line took the power. The road kept Elena's relief from getting in.",
  sign: "Wind's getting up. That oak by the fence is leaning really close to the line.",
  out: "The same oak blocks the road. Elena's relief can't get in, so she stays the whole weekend.",
  kept: "The load is moved before the oak falls. Elena still has to wait for the road, so she sleeps in on Monday.",
  brief: { title: "The storm took a line and a road.", holt: "Holt: Elena was here two days, because nobody could get in to relieve her. See her. Quietly." },
  cause: "an oak came down on the power line",
  shut: "Elena is asleep at Mabel's. She was on for two days.",
  still: "Elena is still resting at Mabel's. Nobody is to call her.",
  open: "Elena has slept. She's back on the floor.",
  tell: "Tell Elena what you saw",
  back: "See Elena back on the floor",
  rope: {
    lines: [
      ["I'm awake. I was only resting my eyes.", "tired"],
      ["The oak took the line and the road in one go. My relief sat in his truck on the other side of it for six hours. I could see his headlights."],
      ["They want to cut back every tree that can reach us. If I know when the line went, I know which gust did it. What did you see?"],
    ],
    owned: "Good. That was the big one, then. It's one tree to worry about, not forty. I'm going to go sleep in a bed. I'll be back tomorrow.",
    dodge: "It's all kind of a blur.",
    dodged: "It is for me, too. All right. We'll walk the whole line. I'll be here a little longer.",
    again: "We're still walking the tree line, one trunk at a time. Has anything come back to you?",
    late: "Thank you. That saves us thirty trees. I'll tell them, and then I'm going home.",
    after: { owned: "Mabel's taken my phone. She's right to.", dodged: "Five more minutes." },
  },
  during: {
    mabel: "She fell asleep in the middle of a sentence, love. I put a coat over her. I've stood those. You don't feel it until you sit down.",
    holt: "I asked who relieves the supervisor when the road is closed. Nobody had an answer, and that includes me. We will have one by Friday.",
    tommy: "I cut that oak up myself. A hundred and ten rings. I counted. It was here before any of this.",
    marcus: "We're down to one offsite line, so both diesels are protected, and nobody works in the yard without asking Control. I've got people walking it.",
    priya: "The reactor never moved. All that wind, and the power trace is a straight line. I printed it out for her.",
    jordan: "I've got Elena's walkdown. She gave me her list. It's so careful. I didn't know she looked at half of this stuff every day.",
  },
  mended: {
    elena: {
      owned: "Nine hours, in my own bed. My daughter had put a sign on the door. It said, the shift is over.",
      slow: "I'm back. Two days of people whispering near me. I know why you were doing it. Thank you. You can stop now.",
    },
  },
  events: ["Chainsaws, out by the fence, all morning.", "People lower their voices when they go by the corner table. Elena hasn't moved."],
  again: "PA: Elena is back on the floor.",
  headline: "Elena has gone to sleep.",
  dawn: "The road out is full of oak. Elena's van is still in the lot, with leaves stuck all over it.",
  clean: {
    brief: { title: "One line down. Nobody in the dark.", holt: "Holt: You had the load moved before the oak fell. The road was shut, and Elena is resting. Thank you." },
    shut: "Elena is asleep at Mabel's till somebody brings her a coffee.",
    tell: "Check on Elena",
    lines: [
      ["You called that line while it was still up. I watched the oak come down from the turbine deck, and the lights didn't even blink.", "soft"],
      ["The road's only just open, so I've been here since. Mabel won't let me drive until somebody else says I'm fit to. What do you think?", "wry"],
    ],
    yes: { label: "You look all right. Here's a coffee.", reply: "...Okay. All right, I'm up. Thank you. For this, and for the line." },
    no: { label: "Not yet. Lie down. I'll tell Jordan.", reply: "...That's what I'd have said to you. All right. One day. Tell him to check the west stairs. They get slick." },
  },
};

const BAG: OwnWords = {
  why: "A contractor packed up in a hurry on the last night of his job, and one bag stayed behind at the edge of the pool.",
  sign: "The contractors are packing up on the pool deck tonight. They're going really fast.",
  out: "The bag slides in. The reactor hall will be shut while they recover every last tool.",
  kept: "The bag never touches the water. The reactor hall shuts on Monday morning while they count the tools.",
  brief: { title: "There is a wrench in the fuel pool.", holt: "Holt: A contractor's bag went in on nights. The hall is shut until every tool is out. See Jordan." },
  cause: "a tool bag went in the fuel pool",
  shut: "The reactor hall is roped off. There are tools in the pool.",
  still: "The reactor hall is still shut. One tool is still missing.",
  open: "The reactor hall is open again. Every tool is counted.",
  tell: "Tell Jordan what you saw",
  back: "Walk the reactor hall again",
  rope: {
    lines: [
      ["So there's a guy in there with a thirty-foot pole and a camera, trying to pick up a wrench. He's been at it since five.", "wry"],
      ["It was a contractor's bag. Last night of his job, and he wanted to get home. I get it. It just never got logged out."],
      ["They've got eleven tools out, and the list says twelve. If we know when it went in, we know who was up there to ask. What did you see?"],
    ],
    owned: "That's before the second crew even came on. So it's one guy, and I can just call him. I bet the twelfth one's in his truck. Tomorrow, then.",
    dodge: "I saw a lot of things.",
    dodged: "Sure. Okay. They'll keep fishing till they find it, then. Could be Wednesday.",
    again: "Still eleven. The guy with the pole's so calm about it. Did you think of anything?",
    late: "Oh, nice. Okay. I'm going to call him right now. I'll be nice. I've been that guy.",
    after: { owned: "It was in his truck. He'd been looking for it, too.", dodged: "Eleven. Still eleven." },
  },
  during: {
    mabel: "I saw a wedding ring come out of that pool, once. It took them eleven days. He'd been too frightened to tell anyone for nine of them.",
    holt: "I telephoned the contractor's supervisor. I asked how the man was. He had not expected the question. He is very upset, and I said that we were glad to know.",
    elena: "Nothing goes on that deck without a name and a count. That's always been the rule. Starting today, there's a person standing there, too.",
    tommy: "Every tool I take up there's on a lanyard. Guys give me grief about it. Nobody gave me grief this morning.",
    marcus: "It could have damaged a fuel rod, or blocked the flow to one. It didn't. They've got video of every assembly it landed near. I've watched all of it.",
    priya: "The fuel's all right. I've looked at every frame they have. I still don't like it. I put every one of those bundles there myself.",
  },
  mended: {
    jordan: {
      owned: "Twelve out of twelve. The guy called me back, after. He said nobody'd ever just asked him before.",
      slow: "Twelve. It was under the ladder the whole time. It never even went in.",
    },
  },
  events: ["PA: The reactor hall is closed. Eleven of twelve.", "Through the glass, a man with a very long pole stands completely still, watching a screen."],
  again: "PA: The reactor hall is open. Twelve of twelve.",
  headline: "There's a wrench in the fuel pool.",
  dawn: "Two people cross the lot with a camera case and thirty feet of pole. They look like they've done this before.",
  clean: {
    brief: { title: "The bag stayed dry.", holt: "Holt: You saw a loose bag at the pool before it went in. They are counting tools now. Thank you." },
    shut: "The reactor hall is shut this morning while they count tools.",
    tell: "Count tools with Jordan",
    lines: [
      ["You called that bag while it was still on the edge. I've looked at the picture, like, five times. It was that close."],
      ["The hall's shut till the FME log's closed out. It takes two people, one to read and one to count. Would you?"],
    ],
    yes: { label: "You read. I'll count.", reply: "Ten. Eleven. ...Twelve. Twelve of twelve. Okay. Log's closed. Door's open." },
    no: { label: "The contractor should count them. They're his.", reply: "Yeah. That's better, actually. He'd want to. He can drive back tomorrow. I'll do it with him." },
  },
};

const STUCK: Per = { pwr: "a steam valve stuck open", bwr: "a relief valve stuck open", pebble: "the pebbles jammed in the hopper", msr: "the gas line plugged with salt" };
const STUCK_WHY: Per = {
  pwr: "A crumb of weld metal was sitting in the valve. It opened the way it should, and then it couldn't shut.",
  bwr: "A crumb of weld metal was sitting in the valve. It lifted the way it should, and then it couldn't shut.",
  pebble: "Two pebbles came down together and wedged in the neck of the hopper. It's rare, and nobody could have seen it coming.",
  msr: "Salt drifts over as mist and sets in the first cool stretch of pipe. This time it built up in a single night.",
};
const WAIT: Per = {
  pwr: "You can't just switch a reactor back on. When it stops, xenon builds up and absorbs neutrons for a day or two. Somebody has to work out when it's safe to try.",
  bwr: "You can't just switch a reactor back on. When it stops, xenon builds up and absorbs neutrons for a day or two. Somebody has to work out when it's safe to try.",
  pebble: "You can't just switch a reactor back on. When it stops, xenon builds up and absorbs neutrons for a day or two. Somebody has to work out when it's safe to try.",
  msr: "You can't just switch a salt reactor back on. Every pipe has to be warm first, or something freezes solid. So you check, and you wait, and you check again.",
};

const RESTART = (site: SiteKind): OwnWords => ({
  why: STUCK_WHY[site],
  sign: "Something ticked twice by the valves, and then stopped. It's probably the pipes. I wrote it down anyway.",
  out: "The reactor has to come down. Priya works the restart all weekend, and she'll be asleep when the day crew comes back.",
  kept: "The plant holds at half power. Priya does one long night of calculations, and she sleeps in on Monday.",
  brief: { title: "We came down. We went back up.", holt: "Holt: The reactor came off on nights, and Priya did the restart. She has not slept much. See her." },
  cause: STUCK[site],
  shut: "Priya is asleep at Mabel's. The restart took her all weekend.",
  still: "Priya is still catching up on sleep at Mabel's.",
  open: "Priya has slept. She's back at her desk.",
  tell: "Tell Priya what you saw",
  back: "See Priya back at her desk",
  rope: {
    lines: [
      ["Hello. Don't mind me. I'm awake, I'm only horizontal.", "tired"],
      [WAIT[site]],
      ["I'd like to know how long it ran before we came off. It changes the restart calculation, and I'd like to get the record right. What did you see?"],
    ],
    owned: "That matches my second calculation. I'd thought it was the second one. Good. I'm going home to lie down. Tomorrow.",
    dodge: "Don't you have that in the log?",
    dodged: "I have a log with a gap in it. I'll do it both ways, then. Wednesday.",
    again: "I've got two answers, and I can't throw either of them out. Do you remember when it started?",
    late: "Then it's this one. Oh, thank you. I hate having two answers. I'm going to bed.",
    after: { owned: "I dreamed about rod worth. It was very quiet, and everything added up.", dodged: "Two answers. I've got them side by side." },
  },
  during: {
    mabel: "I put a pillow under her head, love, and she said thank you, and gave me a rod height. She was fast asleep.",
    holt: "I have seen many restarts. I sat in on this one, at three in the morning, because I could not sleep. I had forgotten how quiet a good one is.",
    elena: "She walked every step of that restart with my crew. Thirty hours. Around the end of it she was calling me by my dad's name, so I drove her over here.",
    tommy: "She stood at that board and told us what it was going to do, and then it did it. Every time. I had goose bumps.",
    marcus: "I did the independent check on her restart calculation. I couldn't find anything. I looked for two hours. It's beautiful work.",
    jordan: "She asked me to wake her if anything came up. Stuff came up. I didn't wake her. I'll take the hit.",
  },
  mended: {
    priya: {
      owned: "Ten hours. I slept ten hours. I'd forgotten that my bedroom gets sun.",
      slow: "I've slept. I've still got two answers for the same restart. I've put them both in the record, and I've said so.",
    },
  },
  events: ["Somebody's phone goes off at the counter, and four people turn around and glare.", "Marcus walks through the café with a blanket. He puts it over Priya, and goes back out without ordering."],
  again: "PA: Priya is back in Engineering.",
  headline: "Unit 1 came down for a weekend.",
  dawn: "It's very quiet out here. Priya's light is on in Engineering, and it isn't going off any time soon.",
  clean: {
    brief: { title: "Half power. No further.", holt: "Holt: You called it before we had to come down. Priya did the numbers overnight. She is at Mabel's." },
    shut: "Priya is asleep at Mabel's after one long night of calculations.",
    tell: "Check on Priya",
    lines: [
      ["You caught it at half power, so we never had to come all the way down. I got to go home on Sunday. I had a bath.", "warm"],
      ["I'm supposed to walk the core map with Marcus this morning. I've read the first line four times. Should I?", "tired"],
    ],
    yes: { label: "Coffee first. Then I'll walk it with you.", reply: "Yes. Good. Talk to me about anything but neutrons for ten minutes. ...There. I'm back." },
    no: { label: "No. Go home and sleep.", reply: "I'd tell you the same. All right. It'll still be true tomorrow." },
  },
});

const SALT: OwnWords = {
  why: "Old road salt had dried on the insulators. One foggy night made it wet, and wet salt carries electricity.",
  sign: "Fog's come in off the lake. The switchyard's buzzing. You can hear it from the fence.",
  out: "The flash takes a breaker with it. The parlor goes dark so the pumps don't.",
  kept: "The line comes out before it flashes. The parlor's off on Monday morning while they wash the salt away.",
  brief: { title: "It was the fog.", holt: "Holt: Salt and fog took out a breaker on nights. The parlor is dark. Marcus knows why. See him." },
  cause: "the switchyard flashed over",
  shut: "The parlor has no power. The fog took out a breaker.",
  still: "The parlor is still dark. They're still washing insulators.",
  open: "The parlor has its lights back.",
  tell: "Tell Marcus what you saw",
  back: "See the parlor lit again",
  rope: {
    lines: [
      ["It was salt. Road salt, off the highway. I scraped some off an insulator. It's in this jar, if you want to see.", "wry"],
      ["It blows in off the highway and bakes on. Dry, it does nothing. Wet, it conducts, and it flashed over. Nobody missed anything. I looked. I'd half hoped somebody had."],
      ["I need the time it started, so I can match it to the fog. What did you see?"],
    ],
    owned: "That's eleven minutes after the fog came in. So now I know how much salt is too much, and I can write a washing schedule. The parlor's back tomorrow.",
    dodge: "It was foggy.",
    dodged: "Thank you. Yes. I have that part. I'll have them wash all of it, then. Wednesday.",
    again: "I've got the salt, and I've got the fog report, and I haven't got the time. Are you sure you didn't see it start?",
    late: "That's it. That's what I needed. Okay. They can stop at the second row. Thank you for coming back.",
    after: { owned: "I've got a washing schedule. I'm unreasonably happy about it.", dodged: "They're still washing. It's going to be a while." },
  },
  during: {
    mabel: "He sat right there and explained salt to me for half an hour, love. He was so happy. I didn't have the heart to say we'd had one in ninety-one.",
    holt: "Marcus brought me a cause, a date it began, and what it will cost to prevent. It took him six minutes. I have waited years for that meeting.",
    elena: "The breaker opened because it was built to. I'd like to thank whoever built it.",
    tommy: "We've got to wash those insulators with the line dead and grounded. I'm hanging every lock on that myself. That's not a place you get a second try.",
    priya: "It's a lovely piece of work, what Marcus did. He went out there with a jar and a paintbrush, in the fog. Marcus. Outdoors.",
    jordan: "I heard it go. I was on the other side of the yard. It's not like a bang, it's like the air tears. I keep hearing it.",
  },
  mended: {
    mabel: {
      owned: "There they go, every one of them. I do like it better with the lights on, love. I start thinking, in the dark.",
      slow: "There they go at last. Two days. I'd started telling people stories to keep them in here.",
    },
    marcus: {
      owned: "The washing schedule's been approved. It has your time on it, on the first line, as the basis.",
      slow: "They washed all of it, and it was only ever the one row. We couldn't tell, without a time.",
    },
  },
  events: ["Out in the yard, somebody is hosing down a tower, very carefully.", "Marcus comes in with wet shoes and a jar, and asks Mabel if he can borrow a scale."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "The parlor is dark.",
  dawn: "The fog's lifting off the yard. One of the towers has a black mark on it, like a struck match.",
  clean: {
    brief: { title: "The fog did not get us.", holt: "Holt: You called the arc before the line faulted. They are washing off the salt now. Thank you." },
    shut: "The parlor is off this morning while they wash the salt away.",
    tell: "Look at Marcus's jar",
    lines: [
      ["You saw it arcing, and you called it before it flashed over. I went out this morning and scraped off what did it. Road salt. Look.", "wry"],
      ["I could put the parlor back on now. Or I could leave it off and have them wash the second row, too. You were there. What would you do?"],
    ],
    yes: { label: "Put it on. You found the bad row.", reply: "Agreed. I'd half decided, and I wanted somebody else to say it out loud. Lights on." },
    no: { label: "Wash the second row while you're at it.", reply: "Slower and safer. I like it. I like it more than I expected to. Tomorrow, then." },
  },
};

const LEAVES: OwnWords = {
  why: "A storm put every leaf for miles into the lake at once, and the lake put them on our intake screens.",
  sign: "It's blowing so hard out here. There's leaves all over the intake. I can hear the screens running.",
  out: "The screens pack solid. Jordan rakes them by hand in the rain till dawn, and goes home with a fever.",
  kept: "The screens wash clear. Jordan rakes the last of it himself, and he'll have a cold to show for it on Monday.",
  brief: { title: "Jordan raked leaves until dawn.", holt: "Holt: The intake blocked on nights, and he cleared it by hand in the rain. He is at Mabel's." },
  cause: "leaves blocked the water intake",
  shut: "Jordan is at Mabel's with a blanket and a fever.",
  still: "Jordan still has a fever. Mabel won't let him up.",
  open: "Jordan's fever broke. He's on the floor again.",
  tell: "Tell Jordan what you saw",
  back: "See Jordan back on the floor",
  rope: {
    lines: [
      ["I'm fine. Don't sit there, I've been coughing on everything.", "tired"],
      ["It was so many leaves. The screen wash couldn't keep up, and I could see the level dropping behind it. So I got a rake. I didn't really think about it."],
      ["I keep thinking I was slow getting out there. I lost track, like, four leaves in. When did you see it start?"],
    ],
    owned: "Okay. So I wasn't slow. I've been lying here thinking about it since Friday. Thank you. I'm going to go sleep now, for real.",
    dodge: "You got there. That's what counts.",
    dodged: "Yeah. That's nice of you. I still don't know if I was slow.",
    again: "I keep doing the time in my head. The rain, the stairs, the rake. Did you see when it started?",
    late: "Oh. So I was quick. ...I was actually quick. Okay. Thank you. I really needed to know that.",
    after: { owned: "I was quick. I keep thinking about that.", dodged: "I'm okay. Somebody's got my rounds, right?" },
  },
  during: {
    mabel: "He's got a hundred and one, and he keeps asking me who's got his rounds. I've told him three times, love. He forgets.",
    holt: "He was out there by himself for four hours. I have changed that. It will be two people from now on, and one of them will have a radio.",
    elena: "He should have called for hands, and I should have sent them without being asked. We've both been told. By me.",
    tommy: "Kid stood in the rain for four hours, so we'd have a condenser. I ordered him a real rain jacket. It's got his name on it. Don't tell him yet.",
    marcus: "I worked out how close it was. If he'd stopped for ten minutes, we'd have lost condenser vacuum. I haven't told him. I think he should know.",
    priya: "I brought him soup. I started to tell him about condenser vacuum, and he'd fallen asleep. So I just stayed for a while.",
  },
  mended: {
    jordan: {
      owned: "Fever's gone. Tommy gave me this jacket. It's got my name on it. I've never had one with my name on it.",
      slow: "Fever's gone. Tommy gave me this jacket. I put it on and I kind of couldn't talk.",
    },
  },
  events: ["Somebody coughs in the café, and Mabel goes over with a cup before they've finished.", "A dump truck full of wet leaves goes by, and then another one."],
  again: "PA: Jordan has rounds this morning. Welcome back.",
  headline: "Jordan kept the intake clear.",
  dawn: "There's a rake leaning on the gate, and a pair of boots upside down on the fence to drain.",
  clean: {
    brief: { title: "The intake ran clear.", holt: "Holt: You called the leaves early. Jordan raked the last of them himself. He is at Mabel's, sneezing." },
    shut: "Jordan is at Mabel's with a cold. He says it's nothing.",
    tell: "Check on Jordan",
    lines: [
      ["It's just a cold. You called it so early that I only had to rake the corners. I stayed out there longer than I needed to. I wanted to be sure."],
      ["Mabel says I'm here till lunch. I feel kind of okay. Tell me I'm okay?"],
    ],
    yes: { label: "You're okay. Take a dry coat.", reply: "Okay. Thanks. I'm going to go see if the screens are still clear. I'll wear a coat. I'll wear two." },
    no: { label: "Stay here till tomorrow. Somebody's got your rounds.", reply: "...Okay. Yeah. Okay. I just don't like thinking somebody else is doing it because of me." },
  },
};

const ROOF: OwnWords = {
  why: "The wind took the plastic off the parlor roof job and blew it in through the crane door, into the pool. The rain came in where it had been.",
  sign: "The plastic sheeting on the parlor roof's coming loose. I can hear it from the lot.",
  out: "The sheet drifts toward the pool pumps, and nobody looks up. It rains on the pinball machines till morning.",
  kept: "They find the sheet, and then they find the hole it came from. The parlor needs a mop on Monday morning.",
  brief: { title: "It rained in the parlor.", holt: "Holt: The roof sheet blew into the fuel pool, and the rain came in behind it. Mabel is at the counter." },
  cause: "the parlor roof blew into the pool",
  shut: "The parlor is wet. Every machine is unplugged.",
  still: "The parlor is still drying. Every machine has a towel on it.",
  open: "The parlor is dry, and everything still works.",
  tell: "Tell Mabel what you saw",
  back: "See the parlor dry again",
  rope: {
    lines: [
      ["Mind where you step, love. I've got nine buckets out, and I'm a bucket short.", "wry"],
      ["It was only a sheet of plastic. It was keeping the rain off my machines, and then it was over the suction on a cooling pump. Same sheet, love. I keep thinking about that."],
      ["Tommy wants to know how long it rained in there, so he knows which ones to open up. When did you see it in the pool?", "soft"],
    ],
    owned: "Then it only rained on the back row. Oh, that's a relief. Some of those are older than Jordan. We'll have them on tomorrow. Thank you, love.",
    dodge: "Didn't anybody check the roof?",
    dodged: "That's a fair question, love. It isn't an answer. He'll open all of them, then. Wednesday.",
    again: "Tommy's got his head in a pinball machine, and he's only on the second one. Did you see when it blew in?",
    late: "Oh, that's a help. He can leave the front row alone. He's been so careful with them, love. He's laid out every screw.",
    after: { owned: "Nine buckets, and nothing in them since breakfast.", dodged: "Mind the buckets, love. I'll empty them in a minute." },
  },
  during: {
    holt: "I signed for that roof repair. I did not ask how the sheeting would be secured, or what was downwind of it. I ask now.",
    elena: "Somebody saw the sheet, and nobody looked up. When a thing turns up where it shouldn't be, ask where it came from.",
    tommy: "I had that claw machine in eleven pieces last night. My kid came and held the flashlight. It was about the best night I've had in a month.",
    marcus: "Plastic over a pump suction. That's why we don't allow clear sheeting anywhere near that pool. Nobody thought about the roof next door. I didn't.",
    priya: "The pool was never close to trouble. But I like that the answer was upstairs. It's usually somewhere you weren't looking.",
    jordan: "Lane two's warped a little, at the end. Mabel says it'll flatten out. I'm kind of worried about it.",
  },
  mended: {
    mabel: {
      owned: "Hear that? Every one of them. I went around and played each one, to be sure. It took me until midnight.",
      slow: "Every one of them's working. Tommy had to open them all up. He says he didn't mind, and I believe him.",
    },
  },
  events: ["Next door, a drip lands in a bucket. Then another.", "Tommy comes out of the parlor with a wet circuit board, and holds it up to the window to dry."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "It rained in the parlor.",
  dawn: "There's a sheet of plastic folded on the café step, and a ladder against the roof.",
  clean: {
    brief: { title: "It only rained for an hour.", holt: "Holt: You saw a sheet in the pool, and it led them to the roof. The parlor floor is wet. Thank you." },
    shut: "The parlor floor is wet this morning. Mabel has a mop.",
    tell: "Help Mabel mop the parlor",
    lines: [
      ["You found the sheet, and somebody had the sense to ask where it came from. Up the ladder they went. The rain had only just started.", "warm"],
      ["It's one puddle, love. But I've one mop, and my knees aren't what they were."],
    ],
    yes: { label: "Give me the mop.", reply: "Thank you, love. Mind the cords. ...There. That's dry enough. I'll put the lights on." },
    no: { label: "Let it dry. You sit down.", reply: "You sound like my husband. All right. I'll sit. You pour. It'll be dry by tomorrow." },
  },
};

const SEAL: OwnWords = {
  why: "The pool gate has a rubber seal, blown up like a tire. The small compressor that keeps it inflated quit in the night, and water got past it.",
  sign: "The little air compressor by the fuel pool gate keeps starting and stopping. It didn't use to do that.",
  out: "The water runs into the trench under Engineering. They'll have the floor up when the day crew comes back.",
  kept: "The seal is pumped up again. There's a cupful under Engineering, so they'll check the floor on Monday morning.",
  brief: { title: "The pool seal went soft.", holt: "Holt: Pool water ran under Engineering on nights. The fuel stayed covered. Priya is at the rope." },
  cause: "the fuel pool leaked past its seal",
  shut: "Engineering has its floor up. Marcus is in the break room.",
  still: "Engineering still has its floor up.",
  open: "Engineering has a floor again. Go and stand on it.",
  tell: "Tell Priya what you saw",
  back: "Look in on Engineering",
  rope: {
    lines: [
      ["My desk's standing on a grating with nothing under it. I can see the trench, and I keep looking at it.", "wry"],
      ["It's fuel pool water, so it's contaminated. Not very. But not very isn't none. The fuel was deep under water the whole time. I want you to know that first."],
      ["If I know when it started, I know how much went past the seal, and how far along the trench to look. What did you see?"],
    ],
    owned: "That's a good number. About a hundred gallons, then. We can stop at my desk. Everybody can have their floor back tomorrow.",
    dodge: "I wasn't watching the level.",
    dodged: "It's painted on the wall, right there on the camera. ...All right. We'll lift the whole floor, then. Wednesday.",
    again: "We've lifted the whole floor, and most of it's dry. Can you remember when the level started to drop?",
    late: "A hundred gallons. I'd thought it was about a hundred. Thank you. We can start putting it back.",
    after: { owned: "A hundred gallons. The survey agrees with you.", dodged: "Please watch your step." },
  },
  during: {
    mabel: "That seal's been in there since I ran the floor. Nobody ever thinks about it, love. I didn't. Twenty years, and I never once asked what kept it up.",
    holt: "I went down into the trench this morning, in coveralls. I had not worn them in nine years. I wanted to see it before I signed for it.",
    elena: "The seal leaked, and the pool has a level alarm for exactly that. Then it needs a person to say it out loud.",
    tommy: "That compressor was on my list for next week. Next week. I keep looking at the date.",
    marcus: "My chair has wheels, and there's no floor. I've been working in the hall. People stop and ask me things. It's been surprisingly useful.",
    jordan: "I dropped a pen in there, and now it's contaminated. I had to fill out a form for a pen. I kind of love that we do that.",
  },
  mended: {
    priya: {
      owned: "I've got a floor. One new panel, right by my chair. I notice it every time I sit down.",
      slow: "I've got a floor. They had all of it up, and nearly all of it was dry.",
    },
    marcus: {
      owned: "They found a pen of mine under there, from my first week. I remember losing it. I'd thought somebody took it.",
      slow: "They found nine pens down there. One was mine, from my first week. I'd blamed Marcus for that.",
    },
  },
  events: ["PA: Engineering is closed. Floor panels are out.", "Somebody in coveralls climbs out of the trench in Engineering, and holds out both hands to be frisked."],
  again: "PA: Engineering is open.",
  headline: "Engineering has no floor.",
  dawn: "Two people go past the window carrying floor panels, one at each end.",
  clean: {
    brief: { title: "The pool held its level.", holt: "Holt: You saw the level fall before the board did. There is a cupful under Engineering. Thank you." },
    shut: "One floor panel is up in Engineering. It needs a second reading.",
    tell: "Check the floor with Priya",
    lines: [
      ["It hardly dropped at all, because you were looking at the wall and not at the number.", "warm"],
      ["There's a cupful in the trench. I've mopped it and measured it, and it's clean. Now I need a second reading, from somebody who isn't me."],
    ],
    yes: { label: "Give me the meter.", reply: "Slowly. Lower. There. What does it say? ...That's what I got. Floor down." },
    no: { label: "Let it dry, and measure it tomorrow.", reply: "It'll be a better reading dry. You're right. I was in a hurry to get my desk back." },
  },
};

const HER: Per = { pwr: "Pump 1A", bwr: "The recirculation pump", pebble: "The helium blower", msr: "The freeze valve fan" };
const HER_CAUSE: Per = { pwr: "pump 1A burned out a bearing", bwr: "a reactor pump ran out of oil", pebble: "the blower shook itself loose", msr: "the freeze valve fan burned out" };
const HER_WHY: Per = {
  pwr: "Bearings wear. This one had run for twenty years without a complaint, and last night it was done.",
  bwr: "An oil seal the size of a coin gave out after twenty years, and the pump ran dry.",
  pebble: "Bearings wear. This one had run for twenty years without a complaint, and last night it was done.",
  msr: "Fans wear. This one had run for twenty years without a complaint, and last night it was done.",
};

const OLD = (site: SiteKind): OwnWords => ({
  why: HER_WHY[site],
  sign: `${HER[site]} sounds different tonight. Kind of rough. I wrote down what time I noticed.`,
  out: "It's finished. Twelve people from the company that built it fly in, and they'll have the break room when the day crew comes back.",
  kept: "It's stopped, and it's cooling down. Two people from the company that built it want the break room on Monday morning.",
  brief: { title: "She ran for twenty years.", holt: `Holt: ${HER[site]} failed on nights. The makers have the break room. Tommy took it hard.` },
  cause: HER_CAUSE[site],
  shut: "Twelve people from the maker have the break room.",
  still: "The maker's people still have the break room.",
  open: "The break room is yours again.",
  tell: "Tell Tommy what you saw",
  back: "Sit in the break room again",
  rope: {
    lines: [
      ["Twenty years I've been saying good morning to her. I'd have known that sound. I'd have known it, and I was at home in bed.", "soft"],
      ["Nobody did it. That's what the vendor's guy says. Things wear out. He's been real decent about it. I'd like him to go away."],
      ["He wants to know how long she ran like that before she quit. I'd kind of like to know, too. What did you see?", "soft"],
    ],
    owned: "So it was quick. Okay. Good. That's... yeah. Good. I'll tell him. They'll be out of there by tomorrow. Thanks, boss.",
    dodge: "It's a machine, Tommy.",
    dodged: "Yeah. I know what she is. They'll keep looking till Wednesday.",
    again: "They're still trying to work out if it was fast or slow. I keep thinking it was slow. I keep thinking somebody could've heard it.",
    late: "Quick. Okay. Thanks for coming back to tell me that. I know it's only a machine. Thank you.",
    after: { owned: "The spare started on the first try. I stood there with it for a while.", dodged: "Not today, boss." },
  },
  during: {
    mabel: "He came in, and he sat down, and he told me about the day they put it in. Twenty years ago. He'd remembered everybody's name.",
    holt: "Tommy asked if his crew might have ten minutes at noon. I did not ask him why. I have put it on the schedule, and I intend to go.",
    elena: "The spare's running, and it's fine. He still stops where the old one was on his way in.",
    marcus: "They're rated for twelve years. He got twenty. I told him that, and I showed him the numbers. I think I should've just told him.",
    priya: "The vibration data was flat all week, and then it wasn't. I've been over it twice. There wasn't anything to see. I wish there had been.",
    jordan: "He's got her old name plate in his pocket. I'm not supposed to know.",
  },
  mended: {
    tommy: { owned: "The spare's got the job now. She's quiet. We'll get there.", slow: "They've gone home. The spare's got the job now. She doesn't know me yet." },
  },
  events: ["Twelve people in matching jackets carry cases into the break room.", "At noon the shop goes quiet. The whole crew's standing around an empty foundation, with their hats off."],
  again: "PA: The break room is open.",
  headline: "The break room is full of strangers.",
  dawn: "A van from the company that built her is parked by the gate, engine running, waiting for the day crew.",
  clean: {
    brief: { title: "She gets to rest.", holt: `Holt: You had ${HER[site][0].toLowerCase()}${HER[site].slice(1)} stopped in time. Its makers want the break room this morning.` },
    shut: "Two people from the maker have the break room this morning.",
    tell: "Find Tommy",
    lines: [
      ["You got her stopped in time. She's cooling off. They say it's one part, and she's got ten more years in her. Ten.", "warm"],
      ["The two from the company want to go through it all again in the break room. I could run them off, or I could give them the day. They've been nice to her."],
    ],
    yes: { label: "Send them home. You know it better.", reply: "Yeah. I do, don't I? ...There. They've gone. They left us a box of doughnuts. That was decent." },
    no: { label: "Give them the day. It's worth it.", reply: "It is. Okay. I'll get them a coffee, and I'll tell them what I know. Tomorrow, boss." },
  },
});

const WET: OwnWords = {
  why: "The air that works the valves has to be dry. The dryer quit in the night, and the air lines filled with water instead.",
  sign: "The instrument air lines are gurgling. That's supposed to be dry air.",
  out: "Every rover is already on a valve. Holt drains the last air line by hand, and stands in cold water till six.",
  kept: "The air comes back before anything shuts. Holt goes out to look at it, in his good shoes.",
  brief: { title: "I have been standing in water.", holt: "Holt: The air lines filled up, and every rover was busy, so I went. I am at Mabel's with a bucket." },
  cause: "water got into the air lines",
  shut: "Holt is at Mabel's with his feet in a bucket of warm water.",
  still: "Holt is still at Mabel's. He has his feet in a bucket.",
  open: "Holt is back at his desk. He is wearing boots.",
  tell: "Tell Holt what you saw",
  back: "See Holt back on the floor",
  rope: {
    lines: [
      ["Forgive me if I do not stand up.", "wry"],
      ["The air dryer quit. It is nobody's mistake. It was checked last month, and last month it was fine. Every rover was already on a valve, and there was one left."],
      ["I stood in cold water and held a drain open for two hours. I had not held a tool in eleven years. How long had the valve been closing before I got there?"],
    ],
    owned: "Then I was in time. Thank you. I would like to be told that sort of thing more often. I will be at my desk tomorrow, in boots.",
    dodge: "You should have sent someone.",
    dodged: "There was no one left to send. That is why I am asking. They will check every valve, then. Wednesday.",
    again: "I have been going over it. If I was late, I should know. Did you see when it started?",
    late: "Thank you for coming back. I would have wondered about that for a long time.",
    after: { owned: "I am quite well. Mabel does not believe me.", dodged: "I am still here. Mabel has my shoes." },
  },
  during: {
    mabel: "He held that drain open for two hours, and he never called for anyone. I said, why didn't you call? He said, everyone was busy. Oh, Reggie.",
    elena: "He called the desk and said, which one needs me? I didn't know what to say. So I gave him the worst one. He just said, on my way.",
    tommy: "He brought my wrench back. He'd cleaned it. He asked me to show him what he'd done wrong with it, and I did, and he wrote it down.",
    marcus: "The director stood in a trench all night in dress shoes, holding a valve open. I've been a little bit afraid of him for six years.",
    priya: "Those valves need clean, dry air to move. A little water in the line, and they drift shut one at a time. He knew exactly which one to go to.",
    jordan: "I saw him out there up to his ankles, holding a drain open. I took him my gloves, and he asked me to stay. So I did. We didn't talk. It was kind of nice.",
  },
  mended: {
    holt: {
      owned: "I have bought boots. Tommy came with me and chose them. I have walked down four systems in them since Monday.",
      slow: "I have bought boots. They checked every valve on the site. Every one of them was fine.",
    },
  },
  events: ["Mabel pours hot water into a bucket by the window, and checks it with her elbow.", "Jordan hangs a pair of very wet dress shoes over the radiator."],
  again: "PA: The director is back in his office.",
  headline: "The director drained it himself.",
  dawn: "There's one set of wet footprints from the air line to the café, and they're from dress shoes.",
  clean: {
    brief: { title: "Good call. Wet shoes.", holt: "Holt: You called the air line early. I went to look, in the wrong shoes. I am at Mabel's." },
    shut: "Holt is at Mabel's this morning, drying his good shoes.",
    tell: "Check on Holt",
    lines: [
      ["You called it while the valve was still moving. The rover had it fixed before I found my coat. I went anyway. I wanted to see it."],
      ["My shoes are on Mabel's radiator. I have a meeting at nine. I am considering not going to it. What is your view?", "wry"],
    ],
    yes: { label: "Borrow Tommy's spare boots.", reply: "They are two sizes too large. People will hear me coming. That may be an improvement. Thank you." },
    no: { label: "Take the day. We've got the plant.", reply: "...Yes. You do. I had not quite believed it until I heard somebody say so. Thank you. I will have another cup." },
  },
};

/** Parts 1 to 10 of the campaign (calendar.ts). Two of them depend on which reactor the site runs. */
export function ownWords(week: number, site: SiteKind): OwnWords {
  switch (Math.min(10, Math.max(1, Math.floor(week) || 1))) {
    case 1:
      return MOUSE;
    case 2:
      return BAG;
    case 3:
      return OAK;
    case 4:
      return RESTART(site);
    case 5:
      return SALT;
    case 6:
      return SEAL;
    case 7:
      return ROOF;
    case 8:
      return LEAVES;
    case 9:
      return OLD(site);
    default:
      return WET;
  }
}
