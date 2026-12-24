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
  sign: "There are little feet behind the break room wall. Tiny feet. I said good evening.",
  out: "The crew follows the chewed wires back to the break room. It'll be shut when the day crew comes back.",
  kept: "The pump only stumbles. The break room shuts on Monday morning while they set traps.",
  brief: { title: "It was a mouse.", holt: "Holt: A mouse tripped a feed pump on nights. It lives in the break room, behind the couch. See Tommy." },
  cause: "a mouse tripped a feed pump",
  shut: "The break room is shut. They're looking for a mouse.",
  still: "The break room is still shut. The mouse is still at large.",
  open: "The break room is open again. No food left out, please.",
  tell: "Tell Tommy what you saw",
  back: "Sit in the break room again",
  rope: {
    lines: [
      ["Don't laugh, boss. That pump's the size of a truck, and it lost to a mouse.", "wry"],
      ["It got in the breaker box because the box is warm. It was near the box because there's half a sandwich behind that couch. Some of that sandwich might be mine.", "wry"],
      ["If I know how long it was chewing before she tripped, I know how far back to check the wires. What did you see?"],
    ],
    owned: "So it was quick. That's one box, then, not the whole row. You can have your couch back tomorrow. Eat over a plate.",
    dodge: "I didn't see a mouse.",
    dodged: "Nobody ever sees the mouse, boss. I asked about the pump. Okay. I'll open every box on the row. That's Wednesday.",
    again: "I've opened nine boxes, and they're all fine. Did you see when the pump went?",
    late: "Good. Then it's the one box, and I can stop looking mice in the eye. Thanks for coming back, boss.",
    after: { owned: "Found the nest. It's made out of a work order. One of mine.", dodged: "Shh. I think I heard it." },
  },
  during: {
    mabel: "Crumbs, love. It's always crumbs. I lost a whole Tuesday to a muffin once.",
    holt: "I have approved twelve mouse traps. I was asked whether they could be the kind ones. I said yes.",
    elena: "The spare pump picked up, and nobody's shift got longer. I'll take a mouse over most things.",
    marcus: "I've worked out the cost per crumb. It's the most expensive sandwich in the state.",
    priya: "Half the feedwater went, and the plant ran itself back to match. It did everything right. The mouse did not.",
    jordan: "It was my sandwich. I'm, like, ninety percent sure. I've told Elena. I've told everybody. I'm so sorry about the sandwich.",
  },
  mended: {
    jordan: {
      owned: "They caught it. Tommy drove it to the far end of the lake and let it go. He says he didn't say goodbye to it. He did.",
      slow: "They caught it in the end. Tommy drove it to the far end of the lake. He packed it a cracker.",
    },
  },
  events: ["PA: The break room is closed. Please do not feed anything.", "Two people walk past, carrying a very small cage between them."],
  again: "PA: The break room is open. Please use a plate.",
  headline: "A mouse has shut the break room.",
  dawn: "There's a row of tiny traps by the gate, and somebody has put a bit of the good cheese in each one.",
  clean: {
    brief: { title: "The mouse lost.", holt: "Holt: You called the feed pump early. They found a mouse in the breaker box. It is alive. Thank you." },
    shut: "The break room is shut this morning. They're setting traps.",
    tell: "Help Tommy with the traps",
    lines: [
      ["You called that pump while she was still spinning down. We open the box, and there's a mouse sat in there, looking at me like I'd walked in on it.", "wry"],
      ["I've got a dozen traps to set before anybody can sit down in there. The kind ones. You've got smaller hands than me."],
    ],
    yes: { label: "Hand me half of them.", reply: "That's it. Gently. There. Twelve traps and one cracker. Open her up." },
    no: { label: "Leave them overnight. Let it come out.", reply: "Patience. Look at you. All right. Nobody sits on that couch till tomorrow." },
  },
};

const OAK: OwnWords = {
  why: "The storm dropped an oak across the line and the road. The line took the power. The road kept Elena's relief from getting in.",
  sign: "Wind's getting up. That oak by the fence is leaning on the line like it's tired.",
  out: "The same oak blocks the road. Elena's relief can't get in, so she stays the whole weekend.",
  kept: "The load is moved before the oak falls. Elena still has to wait for the road, so she sleeps in on Monday.",
  brief: { title: "The storm took a line and a road.", holt: "Holt: Elena was here two days, because nobody could get in to relieve her. See her. Quietly." },
  cause: "an oak came down on the power line",
  shut: "Elena is asleep at Mabel's. She was on for two days.",
  still: "Elena is still resting at Mabel's. Nobody is to ring her.",
  open: "Elena has slept. She's back on the floor.",
  tell: "Tell Elena what you saw",
  back: "See Elena back on the floor",
  rope: {
    lines: [
      ["I'm awake. I'm resting my eyes at an angle.", "tired"],
      ["The oak took the line and the road in one go. My relief sat in his truck on the other side of it for six hours, waving."],
      ["They want to cut back every tree that can reach us. If I know when the line went, I know which gust did it. What did you see?"],
    ],
    owned: "Good. That was the big one, then. It's one tree to worry about, not forty. I'm going to go and sleep in a bed. I'll be back tomorrow.",
    dodge: "It's all a bit of a blur.",
    dodged: "It is for me, too. All right. We'll walk the whole line. I'll be a bit longer.",
    again: "We're still walking the tree line, one trunk at a time. Has anything come back to you?",
    late: "Thank you. That saves us thirty trees. I'll tell them, and then I'm going home.",
    after: { owned: "Mabel's taken my phone. She's right to.", dodged: "Five more minutes." },
  },
  during: {
    mabel: "She fell asleep holding a spoon, love. I took the spoon.",
    holt: "I asked who relieves the supervisor when the road is closed. Nobody had an answer. I include myself.",
    tommy: "I cut that oak up myself. Best firewood in the county. It can pay us back.",
    marcus: "We're down to one line. One is the number you have before none. I've been told to stop saying that.",
    priya: "The reactor didn't mind the storm at all. It's very good at not noticing weather.",
    jordan: "I've got Elena's rounds. She left me a list. It has a list on the back of it.",
  },
  mended: {
    elena: {
      owned: "Nine hours, in my own bed. My daughter put a sign on the door. It had a drawing of me snoring.",
      slow: "I'm back. That was two days of everybody whispering near me. I'm not made of glass.",
    },
  },
  events: ["Chainsaws, out by the fence, all morning.", "The café goes quiet by the corner table. Elena has a blanket now."],
  again: "PA: Elena is back on the floor.",
  headline: "Elena has gone to sleep.",
  dawn: "The road out is full of oak. Elena's van is still in the lot, with leaves stuck all over it.",
  clean: {
    brief: { title: "One line down. Nobody in the dark.", holt: "Holt: You had the load moved before the oak fell. The road was shut, and Elena is resting. Thank you." },
    shut: "Elena is asleep at Mabel's till somebody brings her a coffee.",
    tell: "Check on Elena",
    lines: [
      ["You called that line while it was still up. I watched the oak come down from the turbine deck, and the lights didn't even blink.", "soft"],
      ["The road's only just open, so I've been here since. I'm allowed up when somebody says I look human. Do I?", "wry"],
    ],
    yes: { label: "You look human. Here's your coffee.", reply: "It's strong. Mabel's told you. All right, I'm up. Thank you for the coffee, and for the line." },
    no: { label: "Not yet. Go home. I'll tell Jordan.", reply: "...You sound like me. All right. One day. Tell him to check the west stairs." },
  },
};

const BAG: OwnWords = {
  why: "A contractor packed up in a hurry on the last night of his job, and one bag stayed behind at the edge of the pool.",
  sign: "The contractors are packing up tonight. They're being really fast about it.",
  out: "The bag slides in. The reactor hall will be shut while they fish out every last tool.",
  kept: "The bag never touches the water. The reactor hall shuts on Monday morning while they count the tools.",
  brief: { title: "There is a wrench in the fuel pool.", holt: "Holt: A contractor's bag went in on nights. The hall is shut until every tool is out. See Jordan." },
  cause: "a tool bag went in the fuel pool",
  shut: "The reactor hall is roped off. They're fishing for tools.",
  still: "The reactor hall is still shut. One tool is still missing.",
  open: "The reactor hall is open again. Every tool is counted.",
  tell: "Tell Jordan what you saw",
  back: "Walk the reactor hall again",
  rope: {
    lines: [
      ["Okay, so. There's a man in there with a fifteen-foot pole and a camera, and he's fishing for a wrench.", "wry"],
      ["It was some contractor's bag. Last night of his job, and he wanted to get home. I get it. I just wish he'd taken the bag with him."],
      ["They've got eleven tools out, and the list says twelve. If we know when it went in, we know who was up there to ask. What did you see?"],
    ],
    owned: "That's before the second crew even came on. So it's one guy, and I can just ring him. I bet the twelfth one's in his truck. Tomorrow, then.",
    dodge: "I saw a lot of things.",
    dodged: "Sure. Okay. They'll keep fishing till they find it, then. Could be Wednesday.",
    again: "Still eleven. He's very calm about it, the man with the pole. Did you think of anything?",
    late: "Oh, nice. Okay. I'll ring him right now. If it's in his truck, I'm going to be so polite about it.",
    after: { owned: "It was in his truck. It was totally in his truck.", dodged: "Eleven. Still eleven." },
  },
  during: {
    mabel: "Forty years, love, and I've seen a boot, a thermos and a wedding ring come out of that pool.",
    holt: "I have been asked to buy a net on a very long pole. I have signed for two.",
    elena: "Nothing goes on that deck without a name and a count. That was always the rule. Now it's the rule with a person at the door.",
    tommy: "My tools are on strings. People laugh at the strings.",
    marcus: "Loose metal and fuel. It could scratch a rod, or block the water. It probably didn't. I'd like to retire the word probably.",
    priya: "The fuel's fine. I've looked at every picture they have. I'd still like my pool back without a wrench in it.",
  },
  mended: {
    jordan: {
      owned: "Twelve out of twelve. The guy sent a card. It says sorry, and it's got a fish on it.",
      slow: "Twelve. It was under the ladder the whole time. I'm choosing to laugh.",
    },
  },
  events: ["PA: The reactor hall is closed. Eleven of twelve.", "Through the glass, a man with a very long pole stands as still as a heron."],
  again: "PA: The reactor hall is open. Twelve of twelve.",
  headline: "There's a wrench in the fuel pool.",
  dawn: "Somebody crosses the lot with a net on a very long pole. He looks like he's done this before.",
  clean: {
    brief: { title: "The bag stayed dry.", holt: "Holt: You saw a loose bag at the pool before it went in. They are counting tools now. Thank you." },
    shut: "The reactor hall is shut this morning while they count tools.",
    tell: "Count tools with Jordan",
    lines: [
      ["You got that bag called while it was still on the edge. On the edge. I've looked at the picture, like, five times, and my stomach goes every time."],
      ["The hall's shut till the list is signed. It takes two people, one to read and one to count. Want to be two people?"],
    ],
    yes: { label: "You read. I'll count.", reply: "Twelve of twelve. Done. That's the most satisfying thing I've done all month. Door's open." },
    no: { label: "Get the contractor to count them. They're his.", reply: "Ooh. Okay. That's better, actually. He can drive back tomorrow. He's mortified." },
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
  pwr: "You can't just switch a reactor back on. When it stops, xenon builds up and swallows neutrons for a day or two. So you do the sum, and you wait, and you do it again.",
  bwr: "You can't just switch a reactor back on. When it stops, xenon builds up and swallows neutrons for a day or two. So you do the sum, and you wait, and you do it again.",
  pebble: "You can't just switch a reactor back on. When it stops, xenon builds up and swallows neutrons for a day or two. So you do the sum, and you wait, and you do it again.",
  msr: "You can't just switch a salt reactor back on. Every pipe has to be warm first, or something freezes solid. So you check, and you wait, and you check again.",
};

const RESTART = (site: SiteKind): OwnWords => ({
  why: STUCK_WHY[site],
  sign: "Something ticked twice by the valves, and then stopped. It's probably the pipes. I wrote it down anyway.",
  out: "The reactor has to come down. Priya works the restart all weekend, and she'll be asleep when the day crew comes back.",
  kept: "The plant holds at half power. Priya does one long night of sums, and she sleeps in on Monday.",
  brief: { title: "We came down. We went back up.", holt: "Holt: The reactor came off on nights, and Priya did the restart. She has not slept much. See her." },
  cause: STUCK[site],
  shut: "Priya is asleep at Mabel's. The restart took her all weekend.",
  still: "Priya is still catching up on sleep at Mabel's.",
  open: "Priya has slept. She's at her desk with a fresh pencil.",
  tell: "Tell Priya what you saw",
  back: "See Priya back at her desk",
  rope: {
    lines: [
      ["Don't get up. I mean, I'm not getting up.", "tired"],
      [WAIT[site]],
      ["I'd like to know how long it ran before we came off. It changes the sum. What did you see?"],
    ],
    owned: "That matches my second try. I knew it was the second try. Good. I'm going home to lie down on something flat. Tomorrow.",
    dodge: "Don't you have the log?",
    dodged: "I have a log with a gap in it. I'll do it both ways, then. Wednesday.",
    again: "I've got two answers, and I can't throw either of them out. Do you remember when it started?",
    late: "Then it's this one. Oh, that's lovely. Thank you. I'm going to bed.",
    after: { owned: "I dreamt about the sum. It was very polite.", dodged: "Two answers. I'm sitting between them." },
  },
  during: {
    mabel: "I put a cushion under her, and she said thank you in her sleep, love. With the units.",
    holt: "I have seen many restarts. I have not seen one worked out on a napkin. It was correct.",
    elena: "She walked every step of that restart with my crew. Then she walked into a door. So she's resting.",
    tommy: "She did all that with a pencil. I'd have kicked it.",
    marcus: "I checked her restart sheet. It was perfect. It was also partly on a napkin.",
    jordan: "She asked me to wake her if anything interesting happened. I've decided nothing's interesting today.",
  },
  mended: {
    priya: {
      owned: "Ten hours. I slept ten hours. There's a crack in my ceiling shaped like a cooling curve. I'd never noticed.",
      slow: "I've slept. Twice. I still have a napkin in my coat with two answers on it.",
    },
  },
  events: ["Somebody at the counter shushes the kettle.", "Marcus tiptoes through the café with a blanket. He sees you see him."],
  again: "PA: Priya is back in Engineering.",
  headline: "Unit 1 came down for a weekend.",
  dawn: "It's very quiet out here. Priya's light is on in Engineering, and it isn't going off any time soon.",
  clean: {
    brief: { title: "Half power. No further.", holt: "Holt: You called it before we had to come down. Priya did the sums overnight. She is at Mabel's." },
    shut: "Priya is asleep at Mabel's after one long night of sums.",
    tell: "Check on Priya",
    lines: [
      ["You caught it at half power. Do you know how much nicer that is? It's half the sum.", "warm"],
      ["I'm meant to walk the core map with Marcus this morning. I can't feel my face. Should I?", "tired"],
    ],
    yes: { label: "Coffee first. Then I'll walk it with you.", reply: "Yes. Good. Talk to me about anything but neutrons. ...There. I can feel my face." },
    no: { label: "No. Go home and sleep.", reply: "You're very firm. All right. The map will still be true tomorrow." },
  },
});

const SALT: OwnWords = {
  why: "Last winter's road salt had dried on the insulators. One foggy night made it wet, and wet salt carries electricity.",
  sign: "Fog's rolled in off the lake. The yard's buzzing. Like, actually buzzing.",
  out: "The flash takes a breaker with it. The parlor goes dark so the pumps don't.",
  kept: "The line comes out before it flashes. The parlor's off on Monday morning while they wash the salt away.",
  brief: { title: "It was the fog.", holt: "Holt: Salt and fog took out a breaker on nights. The parlor is dark. Marcus has a theory. Let him." },
  cause: "the switchyard flashed over",
  shut: "The parlor has no power. The fog took out a breaker.",
  still: "The parlor is still dark. They're still washing insulators.",
  open: "The parlor has its lights back.",
  tell: "Tell Marcus what you saw",
  back: "See the parlor lit again",
  rope: {
    lines: [
      ["It was salt. Road salt. I know how that sounds. I've got a jar of it.", "wry"],
      ["It blows in off the highway and bakes on. Dry, it does nothing. One foggy night and it's a wire. Nobody missed anything. I checked, because I wanted somebody to have."],
      ["I need the time it started, so I can match it to the fog. What did you see?"],
    ],
    owned: "That's eleven minutes after the fog came in. Eleven. That's beautiful. That's a washing schedule. You'll have your pinball back tomorrow.",
    dodge: "It was foggy.",
    dodged: "Thank you. Yes. I have that part. I'll have them wash all of it, then. Wednesday.",
    again: "I have a jar of salt, a fog report, and a gap between them. Are you sure you didn't see it start?",
    late: "That's it. That's the gap. Okay. They can stop at the second row. Thank you for filling in my graph.",
    after: { owned: "I've named the graph. Don't ask.", dodged: "Would you like to see the jar?" },
  },
  during: {
    mabel: "He showed me a jar of salt, love. I said, I've got one of those.",
    holt: "Marcus brought me a jar of salt and a graph. It was the best meeting I have had this month.",
    elena: "The breaker opened because it was built to. I'd like to thank whoever built it.",
    tommy: "They want me to wash a switchyard in the fog. I said we'd wait for the sun, if that's all right with science.",
    priya: "Dry salt just sits there. Get it wet, and it's full of charges that can move. He's so happy. Let him tell you.",
    jordan: "The parlor's dark, so I've been doing the pinball noises myself. People have asked me to stop.",
  },
  mended: {
    mabel: {
      owned: "There they go, every one of them. I'd nearly got used to Jordan doing the noises.",
      slow: "There they go at last. Two days of Jordan doing the noises, love. Two days.",
    },
    marcus: {
      owned: "The washing schedule's on the wall. It has your time on it. I laminated it.",
      slow: "They washed all of it. It's the cleanest switchyard in the state, and it was only ever the one row.",
    },
  },
  events: ["Out in the yard, somebody is hosing down a tower, very carefully.", "Marcus holds a jar up to the window and writes something down."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "The parlor is dark.",
  dawn: "The fog's lifting off the yard. One of the towers has a black mark on it, like a struck match.",
  clean: {
    brief: { title: "The fog did not get us.", holt: "Holt: You called the arc before the line faulted. They are washing off the salt now. Thank you." },
    shut: "The parlor is off this morning while they wash the salt away.",
    tell: "Look at Marcus's jar",
    lines: [
      ["You saw it arc, and you called it. It never flashed. I've got a jar of road salt here that would like to thank you.", "wry"],
      ["I could put the parlor back on now. Or I could leave it off and have them wash the second row, too. You were there. What would you do?"],
    ],
    yes: { label: "Put it on. You found the bad row.", reply: "Agreed. I'd half decided, and I wanted somebody else to say it out loud. Lights on." },
    no: { label: "Wash the second row while you're at it.", reply: "Slower and safer. I like it. I like it more than I expected to. Tomorrow, then." },
  },
};

const LEAVES: OwnWords = {
  why: "A storm put every leaf for miles into the lake at once, and the lake put them on our intake screens.",
  sign: "It's blowing hard out there. There are leaves stuck to my face. Honestly, everywhere.",
  out: "The screens pack solid. Jordan rakes them by hand in the rain till dawn, and goes home with a fever.",
  kept: "The screens wash clear. Jordan rakes the last of it himself, and he'll have a sniffle to show for it on Monday.",
  brief: { title: "Jordan raked leaves until dawn.", holt: "Holt: The intake blocked on nights, and he cleared it by hand in the rain. He is at Mabel's." },
  cause: "leaves blocked the water intake",
  shut: "Jordan is at Mabel's with a blanket and a fever.",
  still: "Jordan still has a fever. Mabel won't let him up.",
  open: "Jordan's fever broke. He's on the floor again.",
  tell: "Tell Jordan what you saw",
  back: "See Jordan back on the floor",
  rope: {
    lines: [
      ["I'm fine. Don't sit there. That's where I've been sneezing.", "tired"],
      ["It was so many leaves. The wash couldn't keep up, so I got a rake. Did you know it rains upward by the intake? It does."],
      ["I keep thinking I was slow getting out there. I lost track, like, four leaves in. When did you see it start?"],
    ],
    owned: "Okay. So I wasn't slow. That's been going round my head since Friday. Thank you. I'm going to go and sleep now, for real.",
    dodge: "You got there. That's what counts.",
    dodged: "Yeah. That's nice of you. I still don't know if I was slow.",
    again: "I keep doing the time in my head. The rain, the stairs, the rake. Did you see when it started?",
    late: "Oh. So I was quick. I was actually quick. That's the best medicine I've had all week, and Mabel's been giving me ginger.",
    after: { owned: "I was quick. I'm telling everybody.", dodged: "I'm okay. Go do your rounds. Go do my rounds." },
  },
  during: {
    mabel: "He asked for a biscuit in a very small voice, love. I gave him four.",
    holt: "I have ordered a second rake and a second person. In the other order.",
    elena: "He should have called for hands, and I should have sent them without being asked. We've both been told. By me.",
    tommy: "Kid raked a power plant back to life. I've got him a rain jacket with his name on it. Don't tell him yet.",
    marcus: "I worked out how many leaves. It was upsetting. I've stopped.",
    priya: "I told him a condenser needs cold water the way he needs soup. He said, can I just have the soup.",
  },
  mended: {
    jordan: {
      owned: "Fever's gone. And I was quick. Tommy gave me a jacket, and I'm never taking it off.",
      slow: "Fever's gone. Tommy gave me a jacket. It's got my name on it and everything.",
    },
  },
  events: ["Somebody sneezes in the café. Three people say bless you at once.", "A truck full of wet leaves goes by. It takes a long time to go by."],
  again: "PA: Jordan has rounds this morning. Welcome back.",
  headline: "Jordan beat the leaves.",
  dawn: "There's a rake leaning on the gate, and a pair of boots upside down on the fence to drain.",
  clean: {
    brief: { title: "The intake ran clear.", holt: "Holt: You called the leaves early. Jordan raked the last of them himself. He is at Mabel's, sneezing." },
    shut: "Jordan is at Mabel's. It's a sniffle. He says it's a sniffle.",
    tell: "Check on Jordan",
    lines: [
      ["It's a sniffle. You called it so early that I only had to rake the corners. I didn't have to rake the corners. I wanted to."],
      ["Mabel says I'm here till lunch. I feel kind of okay. Tell me I'm okay?"],
    ],
    yes: { label: "You're okay. Take a dry coat.", reply: "I am okay. See, Mabel? An engineer said so. I'm taking your coat, though." },
    no: { label: "You're here till tomorrow. Drink the tea.", reply: "Ugh. Fine. It's got ginger in it. It's, like, all ginger." },
  },
};

const ROOF: OwnWords = {
  why: "The wind took the plastic off the parlor roof job and blew it in through the crane door, into the pool. The rain came in where it had been.",
  sign: "The plastic on the parlor roof's flapping like a sail. It's really loud.",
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
      ["I've nine buckets and ten drips, love. Sit down before I put you under one.", "wry"],
      ["It was only a sheet of plastic. First it was keeping the rain off my machines, and then it was keeping the pumps from breathing. Isn't that something?"],
      ["Tommy wants to know how long it rained in there, so he knows which ones to open up. When did you see it in the pool?", "soft"],
    ],
    owned: "Then it only rained on the back row. The claw machine's had worse from Jordan. Thank you, love. We'll have them on tomorrow.",
    dodge: "Didn't anybody check the roof?",
    dodged: "That's a fair question, love. It isn't an answer. He'll open all of them, then. Wednesday.",
    again: "Tommy's got his head in a pinball machine, and he's only on the second one. Did you see when it blew in?",
    late: "Oh, that's a help. He can leave the front row alone. I'll tell him gently. He's got a spring in his hair.",
    after: { owned: "Nine buckets, and nothing in them since breakfast.", dodged: "Mind the buckets, love." },
  },
  during: {
    holt: "I signed for that roof sheet. I did not sign for enough rope. I have now signed for enough rope.",
    elena: "Somebody saw the sheet, and nobody looked up. When a thing turns up where it shouldn't be, ask where it came from.",
    tommy: "I've got a claw machine in eleven pieces, boss. I've never been happier. Don't tell the pumps.",
    marcus: "Plastic over a suction line. The flow stops, and the fuel warms the water. For a shower curtain, that's ambitious.",
    priya: "The pool was never close to trouble. But I like that the answer was upstairs. It's usually somewhere you weren't looking.",
    jordan: "Lane two has a puddle. I bowled into it. It was honestly kind of great.",
  },
  mended: {
    mabel: {
      owned: "Hear that? Every one of them. The claw machine even gave me a rabbit.",
      slow: "Every one of them's working. Tommy had to open the lot. He says he didn't mind, and I believe him.",
    },
  },
  events: ["Next door, a drip lands in a bucket. Then another.", "Tommy comes out of the parlor with a wet plush rabbit, and squeezes it."],
  again: "Next door, every machine in the parlor starts up at once.",
  headline: "It rained in the parlor.",
  dawn: "There's a sheet of plastic folded on the café step, and a ladder against the roof.",
  clean: {
    brief: { title: "One sheet. One hole. One mop.", holt: "Holt: You saw a sheet in the pool, and it led them to the roof. The parlor floor is wet. Thank you." },
    shut: "The parlor floor is wet this morning. Mabel has a mop.",
    tell: "Help Mabel mop the parlor",
    lines: [
      ["You found the sheet, and somebody had the sense to ask where it came from. Up the ladder they went. The rain had only just started.", "warm"],
      ["It's one puddle, love. But I've one mop, and my knees aren't what they were."],
    ],
    yes: { label: "Give me the mop.", reply: "There's a good one. Mind the claw machine. It spits. There, that's dry enough. In you go." },
    no: { label: "Let it dry. You sit down.", reply: "Sit down, it says. All right. You pour. It'll be dry by tomorrow, and so will I." },
  },
};

const SEAL: OwnWords = {
  why: "The pool gate has a rubber seal, blown up like a tire. The little compressor that keeps it hard quit in the night, and water slid past.",
  sign: "That little compressor by the pool keeps starting and stopping. It's got hiccups.",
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
      ["My desk's standing on a grating with nothing under it. I can see the trench. I'm trying to find it interesting.", "wry"],
      ["It's pool water, so it's barely radioactive, but barely isn't none. The fuel was deep under water the whole time. I want you to know that first."],
      ["If I know when it started, I know how much went past the seal, and how far along the trench to look. What did you see?"],
    ],
    owned: "That's a good clean number. About two bathtubs, then. We can stop at my desk. You'll have your floor back tomorrow.",
    dodge: "I don't read water levels.",
    dodged: "There's a line painted on the wall, right there on the camera. Never mind. We'll lift the whole floor. Wednesday.",
    again: "We've lifted the whole floor, and most of it's dry. Can you remember when the level started to drop?",
    late: "Two bathtubs. I knew it was about two bathtubs. Thank you. We can start putting it back.",
    after: { owned: "Two bathtubs. The meter agrees with you.", dodged: "Mind the step. There isn't one." },
  },
  during: {
    mabel: "Rubber goes soft when nobody's pumping it up, love. So do people.",
    holt: "I have seen the underside of my engineers' floor. It is tidier than the top.",
    elena: "The seal leaked, and the pool has a level alarm for exactly that. Then it needs a person to say it out loud.",
    tommy: "That compressor was on my list for next week, boss. It didn't know that.",
    marcus: "My chair has wheels. The floor has holes. I've been working standing very still.",
    jordan: "I dropped a pen in there. It's gone. It lives down there now.",
  },
  mended: {
    priya: {
      owned: "I've got a floor. One new panel, right by my chair. I keep tapping it with my foot.",
      slow: "I've got a floor. They had all of it up, and nearly all of it was dry.",
    },
    marcus: {
      owned: "Jordan's pen was down there. So was one of mine, from my first week.",
      slow: "They found nine pens down there. Three were mine.",
    },
  },
  events: ["PA: Engineering is closed. There is no floor.", "A hand comes up out of Engineering's floor and passes somebody a pen."],
  again: "PA: Engineering is open. It has a floor.",
  headline: "Engineering has no floor.",
  dawn: "Two people go past with floor panels under their arms, like they're moving house.",
  clean: {
    brief: { title: "The pool held its level.", holt: "Holt: You saw the level fall before the board did. There is a cupful under Engineering. Thank you." },
    shut: "One floor panel is up in Engineering. It needs a second reading.",
    tell: "Check the floor with Priya",
    lines: [
      ["It hardly dropped at all, because you were looking at the wall and not at the number.", "warm"],
      ["There's a cupful in the trench. I've mopped it and measured it, and it's clean. Now I need somebody to measure it again who isn't me."],
    ],
    yes: { label: "Give me the meter.", reply: "Slowly. Lower. There. What does it say? ...That's what I got. Floor down." },
    no: { label: "Let it dry, and measure it tomorrow.", reply: "Dry's a better reading. You're right. I was in a hurry for my desk." },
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
  sign: `${HER[site]} sounds tired tonight. I'd pat it if I could get in there. Tommy says that helps.`,
  out: "It's finished. Twelve people from the company that built it fly in, and they'll have the break room when the day crew comes back.",
  kept: "It's stopped, and it's cooling down. Two people from the company that built it want the break room on Monday morning.",
  brief: { title: "She ran for twenty years.", holt: `Holt: ${HER[site]} failed on nights. The makers have the break room. Tommy took it hard.` },
  cause: HER_CAUSE[site],
  shut: "Twelve people from the maker have the break room.",
  still: "The maker's people still have the break room.",
  open: "The break room is yours again. They left doughnuts.",
  tell: "Tell Tommy what you saw",
  back: "Sit in the break room again",
  rope: {
    lines: [
      ["Twenty years I've been saying good morning to her. I'd have known that sound. I'd have known it, and I was at home in bed.", "soft"],
      ["Nobody did it. That's what the man with the laptop says. Things wear out. He's very kind. I'd like him to go away."],
      ["He wants to know how long she ran like that before she quit. I'd kind of like to know, too. What did you see?", "soft"],
    ],
    owned: "So it was quick. Okay. Good. That's... yeah. Good. I'll tell the laptop. They'll be out of there by tomorrow. Thanks, boss.",
    dodge: "It's a machine, Tommy.",
    dodged: "Yeah. I know what she is. They'll keep looking till Wednesday.",
    again: "They're still running it on the laptop, fast and slow. I keep thinking it was slow.",
    late: "Quick. Okay. Thanks for coming back to tell me that. I know it's only a machine. Thank you.",
    after: { owned: "The spare started first time. I was polite to it.", dodged: "Not today, boss." },
  },
  during: {
    mabel: "He's asked me for a candle, love. I didn't ask what for. I gave him a candle.",
    holt: "Tommy asked for a minute's quiet at noon. I have put it in the schedule. It is one minute.",
    elena: "The spare's running, and it's fine. He still stops where the old one was on his way in.",
    marcus: "They're meant to last twelve years. He got twenty out of her. I told him that, and he had to go and look at something.",
    priya: "We watched the numbers all week, and they were fine until they weren't. Some things just do that.",
    jordan: "He's got her old name plate in his pocket. I'm not supposed to know.",
  },
  mended: {
    tommy: { owned: "The spare's got the job now. She's quiet. We'll get there.", slow: "They've gone home. The spare's got the job now. She doesn't know me yet." },
  },
  events: ["Twelve strangers in matching jackets look for the break room spoons.", "At noon the PA is quiet for one minute. Nobody explains it."],
  again: "PA: The break room is open. Somebody left doughnuts.",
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
    yes: { label: "Run them off. You know her better.", reply: "Ha. Yeah, I do. Give me a minute. ...There. Room's yours. They left doughnuts." },
    no: { label: "Give them the day. She's worth it.", reply: "She is. Okay. I'll get them a coffee. Tomorrow, boss." },
  },
});

const WET: OwnWords = {
  why: "The air that works the valves has to be dry. The dryer quit in the night, and the air lines filled with water instead.",
  sign: "The air lines are gurgling. I've never heard them gurgle before.",
  out: "Every rover is already on a valve. Holt drains the last air line by hand, and stands in cold water till six.",
  kept: "The air comes back before anything shuts. Holt goes out to look at it, in his good shoes.",
  brief: { title: "I have been standing in water.", holt: "Holt: The air lines filled up, and every rover was busy, so I went. I am at Mabel's with a bucket." },
  cause: "water got into the air lines",
  shut: "Holt is at Mabel's with his feet in a bucket of warm water.",
  still: "Holt is still at Mabel's. He can feel two of his toes.",
  open: "Holt is back at his desk. He is wearing boots.",
  tell: "Tell Holt what you saw",
  back: "See Holt back on the floor",
  rope: {
    lines: [
      ["Please do not ask me to stand up.", "wry"],
      ["The air dryer quit. It is nobody's mistake. It was checked last month, and last month it was fine. Every rover was already on a valve, and there was one left."],
      ["I stood in cold water and held a drain open for two hours. I had not held a tool in eleven years. How long had the valve been closing before I got there?"],
    ],
    owned: "Then I was in time. Thank you. I would like to be told that sort of thing more often. I will be at my desk tomorrow, in boots.",
    dodge: "You should have sent someone.",
    dodged: "There was no one left to send. That is why I am asking. They will check every valve, then. Wednesday.",
    again: "I have been going over it. If I was late, I should know. Did you see when it started?",
    late: "Thank you for coming back. In time is a very good pair of words.",
    after: { owned: "I can feel all of my toes. I counted them twice.", dodged: "The bucket is adequate." },
  },
  during: {
    mabel: "All these years I've been telling that man to put his feet up.",
    elena: "He rang the desk and said, which one needs me? I didn't know what to say, so I gave him the worst one.",
    tommy: "He brought my wrench back. Cleaned. With a note.",
    marcus: "The director drained an air line in dress shoes. I've had to rethink him. It's taken all morning.",
    priya: "Dry air pushes a valve. Wet air just sulks in the pipe. It's a very small thing to stop a power station with.",
    jordan: "I saw him out there up to his ankles, in a tie, holding a drain open. I took him my gloves. He said thank you like I'd given him a house.",
  },
  mended: {
    holt: {
      owned: "I have bought boots. Tommy chose them. I am told they are correct.",
      slow: "I have bought boots. They checked every valve on the site. Every one of them was fine.",
    },
  },
  events: ["Somebody tops up a bucket from the kettle. Nobody says a word.", "Jordan hangs a pair of very wet dress shoes over the radiator."],
  again: "PA: The director is back at his desk. In boots.",
  headline: "The director has wet feet.",
  dawn: "There's one set of wet footprints from the air line to the café, and they're from dress shoes.",
  clean: {
    brief: { title: "Good call. Wet shoes.", holt: "Holt: You called the air line early. I went to look, in the wrong shoes. I am at Mabel's." },
    shut: "Holt is at Mabel's this morning, drying his good shoes.",
    tell: "Check on Holt",
    lines: [
      ["You called it while the valve was still moving. The rover had it fixed before I found my coat. I went anyway. I wanted to see it."],
      ["My shoes are on Mabel's radiator. I am told a director does not walk a site in his socks. What is your view?", "wry"],
    ],
    yes: { label: "Borrow Tommy's spare boots.", reply: "They are two sizes too large. I will be very easy to hear. Thank you." },
    no: { label: "Take the day. We've got the plant.", reply: "...You do. That is a strange thing to be sure of. Thank you. I will have another cup." },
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
