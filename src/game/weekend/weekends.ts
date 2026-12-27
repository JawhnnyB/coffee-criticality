/**
 * What the crew did at the weekend.
 *
 * The owner, 23 December 2026: "Does each first day of each week have a new conversation from each character talking
 * about their weekend if you are on good terms with them?"
 *
 * Everybody has one story, and it moves on every time you come back: Tommy's kid and a go-kart, Mabel's husband and a
 * piano, Priya's grandfather's map. Told on the first day of each day week (parts 2 to 10 of the campaign), and on the
 * first night of each night week by the three who are on site then: Elena at the turnover, Mabel locking up, Jordan at
 * the gate. In calendar order the nights of part 1 come before the Monday of part 2.
 *
 * On good terms you get all of it, and they ask you back. If they only know you a little, you get the first line. If
 * something is wrong between you, you get none of it (coldWords.ts). Nothing here is about the plant, on purpose.
 *
 * Voices and histories: docs/characters.md. Nothing repeats or contradicts what is told there. Drafts for the owner
 * (docs/decisions-pending.md). No exclamation marks, no dashes. The plant is on a lake in Pennsylvania.
 */
import type { NpcId } from "../content";
import type { Said } from "../aftermath/pairWords";

export interface Weekend {
  /** The first line. Everybody who is speaking to you says this much. */
  open: Said[number];
  /** The rest, on good terms. */
  more: Said;
  /** They look at you. Both answers are kind; they lead to different things. */
  ask: [label: string, reply: string][];
}

/** Holt's plant has Holt. Colt's has Colt, and his weekends are his own. */
export type Teller = NpcId | "colt";

const TOMMY: Weekend[] = [
  {
    open: ["I cleaned the gutters. That's my whole weekend, boss."],
    more: [["The kid held the ladder. Eleven years old, both hands on it, feet planted, wouldn't talk to me the whole time."], ["I came down, and I said, you did that right. And the kid said, I was watching your feet. I don't know where they get it.", "soft"]],
    ask: [
      ["They get it from you.", "I never said a word about ladders. That's what gets me. I never said one word."],
      ["How are the knees after that?", "Talking to me. Rain by tonight, if you want to bring your boots."],
    ],
  },
  {
    open: ["Drove my kid over to say sorry to that other kid.", "tired"],
    more: [["They sat on the porch and didn't look at each other. His mom and I drank about a gallon of iced tea and didn't look at each other, either."], ["Then one of them said, do you want to see something in the garage? That was one o'clock. I picked mine up at eight.", "warm"]],
    ask: [
      ["What's in the garage?", "Nobody will tell me. I'm missing a set of wrenches. My good ones."],
      ["It takes a while, saying sorry.", "Took me a lot longer than one afternoon, the time I had to do it. I'll tell you about that someday."],
    ],
  },
  {
    open: ["The go-kart runs. It turns out it doesn't stop."],
    more: [["They'd built a beautiful engine mount. Lock washers and everything. I said, where's the brake? They looked at each other."], ["So we sat down on the driveway, and I made them tell me how it stops, first, and then how it goes. In that order. We did it for an hour.", "warm"]],
    ask: [
      ["What did stop it?", "A hedge. Nobody hurt. I walked around the back of the house for a minute, and then I came back."],
      ["They built an engine mount?", "With a torque wrench. I checked it. It was dead on. Don't tell them, I haven't told them yet."],
    ],
  },
  {
    open: ["I slept. Twelve hours. Got up, ate something, and went back.", "tired"],
    more: [["I lay down on the garage floor for a minute, because my back hurt, and I woke up with a blanket on me."], ["There was a piece of paper on top of the blanket. It's the manual, for the go-kart. The kid wrote it. The first page is all brakes.", "soft"]],
    ask: [
      ["You should keep that page.", "It's on the fridge. I took down the school picture to make room."],
      ["Take it easier this week.", "I'll sit down for one job in three. That's as good as you're going to get out of me."],
    ],
  },
  {
    open: ["My niece got married. I danced. I'm paying for it."],
    more: [["I haven't danced since my own. My wife had to show me where my hand goes."], ["She said, twenty-six years, and I still have to show you where your hand goes. I thought about that the whole drive home.", "soft"]],
    ask: [
      ["Sounds like a good night.", "It was. I don't get a lot of nights with her where I'm not half asleep. I'd kind of forgotten."],
      ["Can you walk?", "Down the stairs. Not up. I've sent the kid up for everything since Saturday."],
    ],
  },
  {
    open: ["Go-kart race was Sunday. Out at the fairgrounds."],
    more: [["Third lap, the other kid's brake let go, and he went in the hay. Mine was in second place. Mine pulled over, and got out, and went back.", "soft"], ["Fourth, in the end. Out of five. I don't think the kid even noticed. I've been in the trade twenty-eight years, and I've worked with guys who'd have kept driving.", "soft"]],
    ask: [
      ["What let go?", "A pin. Somebody'd used a nail for it. And then my kid says, we'd better go look at ours. I had to go stand by the pie table."],
      ["You raised that kid.", "Their mom did. I was here for a lot of it. ...I was there for the brakes, though."],
    ],
  },
  {
    open: ["I went and looked at a boat. I didn't buy it."],
    more: [["It's an old wooden thing. Hasn't been in the water in twenty-five years. The shaft bearing's shot, and I told the guy so before he sold it to somebody who'd find out the hard way."], ["I keep thinking about it. It's a two-dollar bearing. It's the forty hours to get to it.", "wry"]],
    ask: [
      ["What would you do with a boat?", "Fix it. I haven't thought past that."],
      ["You'd have to have the time.", "Yeah. You would, wouldn't you. ...Anyway. Four words, boss."],
    ],
  },
  {
    open: ["Had Wes over for dinner. I burned the chicken, so the smoke alarm went off."],
    more: [["He got up on a chair and took it down. Then he tested it, put it back up, and tested it again. He didn't look at me. He wasn't showing off. He just did it."], ["I sat there with a pot holder in my hand. My wife said, what's wrong with you? I said, nothing. Nothing's wrong.", "soft"]],
    ask: [
      ["He's ready.", "He's close. ...I had three seconds there where I didn't want him to be. I'm not proud of it."],
      ["Did you tell him?", "I gave him the good piece of chicken. He'll figure it out in about ten years."],
    ],
  },
  {
    open: ["I went back and bought the boat.", "warm"],
    more: [["My wife drove. She said, if you're going to stand in the driveway thinking about it for one more month, I'd rather look at it than listen to it."], ["The kid named it already. Second Try. I'd told them once why you always do the try. I didn't think anybody was listening.", "soft"]],
    ask: [
      ["That's a good name.", "I had to go check on something in the truck. There wasn't anything in the truck."],
      ["When does it go in the water?", "A year, if I'm careful. I'm going to be careful. I don't have to be anyplace."],
    ],
  },
];

const MARCUS: Weekend[] = [
  {
    open: ["I lost at chess to a nine-year-old. Twice.", "wry"],
    more: [["It's a club, on Saturdays, above the library. I thought she was somebody's daughter. She's their second-best player."], ["She told me I speed up when I'm winning. I've had performance reviews that didn't find that.", "soft"]],
    ask: [
      ["Are you going back?", "Next Saturday. I've bought a book. I'm not going to tell her that I've bought a book."],
      ["Do you speed up?", "I went home and thought about it. Slide nine. I was winning, on slide eight."],
    ],
  },
  {
    open: ["I tried to cook. The recipe said to season to taste, and I didn't know what to do."],
    more: [["I'd never thought about it. I eat at my desk. I couldn't tell you what I like."], ["So I made the same soup three times, with different amounts of salt, and wrote down which one I finished. It was the second one.", "soft"]],
    ask: [
      ["So now you know.", "Now I know. I'm thirty-five. It's a strange thing to find out on a Sunday."],
      ["Bring me some.", "It isn't good. I liked it best of the three. Those are different claims."],
    ],
  },
  {
    open: ["I practiced my answers for the promotion board. To the bathroom mirror.", "tired"],
    more: [["They always ask what your biggest weakness is. I'd written a good answer. It was one of those that's really a strength."], ["I said it out loud, and I didn't believe the person saying it. So I threw it out. I haven't got another one yet.", "soft"]],
    ask: [
      ["Tell them that.", "That I had an answer, and it was dishonest, so I threw it out? ...That might be the answer."],
      ["You'll be fine.", "People keep telling me so. I'd like it better if one of them had checked."],
    ],
  },
  {
    open: ["I found out about the last two. Of my eleven."],
    more: [["One raises bees. The other one has a brother who's sick, and she's been driving four hours every Sunday, and no one here knew. She's been taking the early shift on Mondays on top of it."], ["I'd had her down as quiet.", "soft"]],
    ask: [
      ["What did you do?", "I moved her off Mondays. It took me ninety seconds. She's been here two years."],
      ["You asked. Nobody else had.", "I nearly didn't. It was next to her name on a card, and I nearly wrote, prefers not to say."],
    ],
  },
  {
    open: ["I called my mother. She asked me what I do. Again."],
    more: [["I said that I make sure the numbers are right. She said, so you're an accountant, and I could hear how relieved she was."], ["She grew up a mile from a refinery. There was a fire when she was ten. I've never known how to get past that, so I don't try.", "soft"]],
    ask: [
      ["She worries about you.", "She asks what I'm eating. That's how she does it. I hadn't put that together until about Sunday night."],
      ["Would you ever tell her?", "I'd have to do it well. I'd have to do it so that she could sleep afterward. I don't know how to say it that well yet."],
    ],
  },
  {
    open: ["The nine-year-old is coaching me now. We have an arrangement.", "wry"],
    more: [["I have to say my move out loud before I'm allowed to touch the piece. I told her that's what I make people do with a number at work."], ["She said, then why don't you do it? So now I do. I'm slower. I drew with a retired bus driver on Saturday, and I've never drawn with him before.", "warm"]],
    ask: [
      ["What does she charge?", "Gummy worms. She wanted a contract. I'm to give two weeks' notice."],
      ["Is it hard, being slower?", "It's awful. I can see the move, and I have to sit there being polite to it."],
    ],
  },
  {
    open: ["I cooked for six people. On purpose."],
    more: [["My parents, my sister and her boyfriend, and Priya. I made the soup. I didn't measure the salt."], ["My father had two bowls. He's never said anything to me about anything I've made. He held out the bowl.", "soft"]],
    ask: [
      ["What did you say?", "I took the bowl. I didn't say anything. I'm learning."],
      ["You didn't measure?", "I tasted it. That's what they mean, it turns out. You just taste it."],
    ],
  },
  {
    open: ["I won my section. At the club tournament.", "warm"],
    more: [["It's a small section. But in the last game I saw a winning move, and I sat on my hands. I actually sat on them. And there was a better one."], ["She was standing behind my chair the whole time, and she hadn't said a thing. She'd just let me find it. I'd like to be able to do that for somebody.", "soft"]],
    ask: [
      ["You've got somebody to do it for.", "He came to me on Friday with a wrong number, and I waited. Eleven minutes. He got it. I don't think I've ever been so tired."],
      ["Where's the trophy?", "On my desk, under some drawings. You can see it from the door if you stand to the left."],
    ],
  },
  {
    open: ["I'm teaching the beginners now, on Saturdays. There are eight of them, and they all rush."],
    more: [["One boy lost his queen, and he got under the table. So I got under the table, too, and I told him about slide nine."], ["I told him all of it. And he thought about it, and he said, is that all that happened?", "soft"]],
    ask: [
      ["Was it?", "...I've been carrying that around for six years. And I was lying there under a table, and I thought, yes. I think that was all."],
      ["What did you tell him?", "I said, yes. Then we got out and put the queen back, and looked at how it happened."],
    ],
  },
];

const PRIYA: Weekend[] = [
  {
    open: ["I walked eleven miles. The map said eight.", "warm"],
    more: [["It's my grandfather's map. He walked the whole ridge trail the year I was born, and he drew it as he went. I'm doing it a stretch at a time."], ["The trail has moved since. I've started marking where, in red. I didn't mean to turn it into work, but I can't seem to look at a map and not.", "wry"]],
    ask: [
      ["How long is it, all together?", "He says ninety miles. So I expect it's about a hundred and ten."],
      ["Why now?", "I found it when my mother moved. It was in with the tax returns. He'd never mentioned it. He'd walked ninety miles, and he'd never thought to mention it."],
    ],
  },
  {
    open: ["It rained the whole way, and I loved it.", "warm"],
    more: [["There's a bridge on the map that isn't there. I stood where it should have been for quite some time, trying to make the stream agree with me."], ["Then a farmer came down with his dog, and walked straight across. There are stepping stones, just under the water. He'd no idea it had ever been a bridge.", "warm"]],
    ask: [
      ["So the map was wrong.", "It was right when he drew it. That's what I keep thinking about. Everything I've ever drawn was right when I drew it."],
      ["Did you cross?", "I did. The fourth stone rocks. I've put that on the map."],
    ],
  },
  {
    open: ["My mother came walking with me. In sandals."],
    more: [["I'd sent her a list of what to bring, with the weights. She brought samosas and a folding chair. She carried the chair four miles, and she wouldn't let me take it."], ["At the top she unfolded it and sat down, and looked at the valley for an hour. I'd planned ten minutes. I've never seen her sit for an hour.", "soft"]],
    ask: [
      ["What did you do?", "I sat on the ground next to her. I got cold, and I didn't say so."],
      ["Did she say anything?", "She said, your grandfather liked to be quiet with people. I hadn't known that. I'd thought that he was just quiet."],
    ],
  },
  {
    open: ["I didn't walk. I sat on the floor and looked at the map.", "tired"],
    more: [["I had my boots on and everything. I couldn't get up. I kept telling myself that I was wasting the day."], ["Then I found a note in the margin, at the mile I'd have been walking. It's in his writing, very small. It only says, rested here.", "soft"]],
    ask: [
      ["So he stopped there, too.", "At exactly the same place. I took my boots off after that. I fell asleep right there on the map."],
      ["That isn't wasting it.", "No. I'd tell anybody else that. I'd tell you that. I don't know why I'm the last to hear it."],
    ],
  },
  {
    open: ["Marcus came walking. He complained for nine miles."],
    more: [["He'd brought the hourly forecast. He read it to me in the woods. And then he was right, and the creek came up over the path, and we had to sit on a rock for two hours."], ["He told me about his mother, on that rock. I've known him for ten years, and I'd never heard any of it.", "soft"]],
    ask: [
      ["What did you say?", "I gave him half my sandwich. It seemed better than anything I could think of."],
      ["Two hours on a rock with Marcus?", "He's very good company when he can't get to a computer. Please don't tell him. He'd bring a chart."],
    ],
  },
  {
    open: ["I got to the halfway post. I put my hand on it.", "warm"],
    more: [["There's a logbook there, in a metal box, and everybody signs. Nobody has ever thrown the old ones away. So I went back through them until I found him."], ["He'd spelled his own name wrong. He must have been so tired. I signed on the line for today, and I looked at his for a long time.", "soft"]],
    ask: [
      ["Forty years in a metal box.", "Forty-one. It's the best kept record I've ever seen, and there's no one in charge of it. People just close the lid."],
      ["What did you write?", "Only my name and the date. There's a column for remarks. I couldn't think of one that was big enough."],
    ],
  },
  {
    open: ["I got lost. I tried the next piece past the halfway post, in fog.", "tired"],
    more: [["The map was certain, and I was certain, and we were both standing in a field with a bull in it."], ["So I sat down. I stopped trying to work out where I was, and I waited until I could see one thing that I was sure of. It took twenty minutes, and I hated every one.", "soft"]],
    ask: [
      ["What was the one thing?", "A gate. It was thirty feet away the whole time."],
      ["That's what you'd tell us to do.", "Stop when you're unsure. I say it every week. I'd forgotten how it feels from the inside. It feels like losing."],
    ],
  },
  {
    open: ["I've nearly run out of trail. There are six miles left."],
    more: [["I could have done it. I got to the last hill at two in the afternoon, with plenty of light, and I turned around and went home."], ["I'm not ready for it to be finished. When it's finished, I'll have caught up with him, and there won't be any more of it to find out.", "soft"]],
    ask: [
      ["Save it for a good day.", "That's what I thought. A good day, with some people. I don't think I want to be by myself at the end of it."],
      ["What do you think is at the end?", "I don't know. There's something written in the last corner of the map, and I've been folding that part under so that I don't read it."],
    ],
  },
  {
    open: ["I finished it. I took everybody with me.", "warm"],
    more: [["There's a stone wall at the end, and a bench. You can see our steam from there. He must have sat and looked at it, the year I was born, and wondered what it was."], ["And I unfolded the last corner, finally. It says, go again.", "soft"]],
    ask: [
      ["Are you going to?", "I've bought a blank one. There's a trail that goes south from there, and nobody has drawn it properly."],
      ["How many red circles?", "A hundred and six. A hundred and six places where he's wrong now. And it still got me there. I'm going to say that to my class."],
    ],
  },
];

const ELENA: Weekend[] = [
  {
    open: ["The tooth fairy had to write back. Two pages. I was up until eleven."],
    more: [["My daughter had asked her what the teeth are for. And then she'd asked who checks on the fairy, if the fairy's out all night by herself.", "soft"], ["I had an answer for the teeth. I sat there with the pen for a long time on the other one.", "soft"]],
    ask: [
      ["What did you write?", "That there's somebody on the radio. She's fine with that. She drew him. He looks like Jordan."],
      ["Did you get any sleep?", "Some. On the couch, holding a very small envelope."],
    ],
  },
  {
    open: ["She put her face in the water. For one second.", "warm"],
    more: [["We've been going to that pool since she was three. She stands on the step, and she watches the other kids do it."], ["I'd stopped asking. I'd decided I wasn't going to ask. And she looked at me, and she just did it, and came up, and said, it's only water.", "soft"]],
    ask: [
      ["Because you'd stopped asking?", "I think so. I've been going over it all weekend. I've got a couple of people on shift I might need to stop asking."],
      ["What did you do?", "I said, yes, it is. And then I went to the locker room for a minute."],
    ],
  },
  {
    open: ["The school play was Saturday. She was a tree."],
    more: [["Trees don't have any lines. She had directions for the woodcutter, though, and she gave them. During the play. She did my arm.", "wry"], ["Then the wolf forgot his words, and she went over and stood beside him until he had them. She didn't tell him. I don't know where she got that.", "soft"]],
    ask: [
      ["I think I know where.", "I'd have told him. That's what I'm saying. I'd have whispered it to him, and I'd have thought I was helping."],
      ["You made it on time.", "Forty minutes early. I've been late to two of those, and I remember both of them, and she doesn't. She says I was there."],
    ],
  },
  {
    open: ["I slept through my alarm. That's never happened.", "tired"],
    more: [["Nine years. I woke up, and it was light, and I was out of bed and looking for my badge before I worked out that it was Sunday."], ["She'd gotten up by herself, and made herself a bowl of cereal, and sat outside my door so nobody would wake me. There wasn't anybody else in the house.", "soft"]],
    ask: [
      ["She stood a watch for you.", "...That's what she said. She said, I had the watch. I didn't know she knew that word."],
      ["You needed it.", "I know. I'm not good at finding that out before I fall over. I'm working on it."],
    ],
  },
  {
    open: ["She swam the width of the pool. All the way across.", "warm"],
    more: [["She stopped in the middle. She just stopped, and treaded water, and I was on my feet. My sister had me by the back of my coat."], ["She was looking around to see where she was. That's all it was. And then she did the other half. If I'd gone in, she'd never have found out that she could.", "soft"]],
    ask: [
      ["That's the hard part, isn't it?", "It's the whole job. Here, too. Everybody thinks it's knowing what to do."],
      ["How long did she stop for?", "Six seconds. My sister says two. I've thought about it, and I'm staying with six."],
    ],
  },
  {
    open: ["She read me a story. In the van, with her own flashlight.", "warm"],
    more: [["She'd written it. It's about a dragon who walks around at night and tries all the doors. I didn't have to ask."], ["At the end the dragon gets a day off, and nobody knows what to do, so they all go and sit with her. She watched my face for that whole page.", "soft"]],
    ask: [
      ["Did the dragon take it?", "She took Sunday. The whole thing. I kept hearing the phone, and it wasn't ringing."],
      ["What did you say to her?", "I said that it was a very good dragon. She said, it's you, Mom. In case I'd missed it."],
    ],
  },
  {
    open: ["We went camping. In the backyard."],
    more: [["It was going to be the state park. She'd made a plan, and a list. Then about nine o'clock we heard an owl, and she looked at me and said, I think we should move this inside."], ["I said, okay. She said, I'm not scared, I'm making a decision. And I thought, I'd hire you tomorrow.", "warm"]],
    ask: [
      ["That's a conservative decision.", "It is. I told her so. She wanted to know if people get in trouble for those. I said, not on my shift."],
      ["Are you going to try again?", "Next month. She's written to the owl to ask what its plans are. So now I've got to write back as an owl."],
    ],
  },
  {
    open: ["She's figured it out. The tooth fairy, and the owl. All of it."],
    more: [["She had the letters laid out on the kitchen table. Same pen, same tape. She'd circled my sevens. I sat down, and I thought, well, this is where it ends."], ["And she said, so it was you every time? You did that after work? And then she got in my lap, and she stayed there.", "soft"]],
    ask: [
      ["Those were good letters.", "She's kept them in a box, by date. I didn't know. I'd have been more careful with the owl."],
      ["Are you all right?", "I am. I thought I'd be losing something. She just wanted to know who to thank."],
    ],
  },
  {
    open: ["We walked the end of Priya's trail with her.", "warm"],
    more: [["My daughter held Mabel's hand the whole way and asked her about every rock. Mabel had an answer for all of them. I think two of them were true.", "wry"], ["On the way home she said, are those your friends? I said, they're my crew. And she said, that's what I asked you.", "soft"]],
    ask: [
      ["She's right.", "She usually is. I'd like to have known that at her age. I was past thirty before I'd have called anybody here a friend."],
      ["How are you finding the new job?", "I'm home by six. She's stopped asking which nights. I noticed that on Sunday, that she'd stopped asking."],
    ],
  },
];

const JORDAN: Weekend[] = [
  {
    open: ["So we had a league match. We're eleventh now. Out of twelve.", "warm"],
    more: [["The other team didn't show, because one of them was getting married, like, right then. So we had to bowl it anyway, against nobody, or it doesn't count."], ["Tommy came. He says he doesn't bowl. He's got his own shoes. They've got his name on them.", "wry"]],
    ask: [
      ["What did you bowl?", "One sixty-one. I've got it written down in two places. That's just, like, a thing I do."],
      ["Eleventh is better than twelfth.", "Right? That's what I said. We've been twelfth since I got here. I kind of didn't know what to do with my face."],
    ],
  },
  {
    open: ["I bought a plant, and I think I'm killing it."],
    more: [["It's just a green one. I named it Unit 2. I've been watering it every Sunday, because that's what the card said, every Sunday. And it kept drooping."], ["So I finally put my finger in the dirt, and it was, like, soup. I'd been following the schedule, and I never once checked the plant. I know. I heard it, too.", "wry"]],
    ask: [
      ["Is it going to make it?", "There's one new leaf. It's tiny. I moved it by the window, and I'm leaving it alone, which is so hard."],
      ["At least you checked.", "Yeah. Four weeks in. At my old place we'd have written up the plant."],
    ],
  },
  {
    open: ["Somebody from my old plant texted me."],
    more: [["Sam. We did rounds together for three years. It just says, hey, how are you. That's all of it. After two years."], ["I've written back, like, eleven times. I haven't sent any of them. They're all still in there.", "soft"]],
    ask: [
      ["What do you want to say?", "I don't know. That I'm okay. And also, where were you? I can't get both of those in the same message."],
      ["You don't have to answer.", "I know. That kind of helps, actually. Nobody's said that. Everybody's like, aw, that's nice."],
    ],
  },
  {
    open: ["I texted Sam back. I just wrote, I'm good, how are you."],
    more: [["I did it out by the reeds, on Sunday, really early. The heron was there. I figured he's seen me at my worst anyway."], ["Sam answered in about four seconds. Like they'd been sitting there holding the phone. They want to get coffee sometime. I said, maybe.", "soft"]],
    ask: [
      ["Maybe's fine.", "It's a real maybe, too. I've got a polite one, and this isn't it."],
      ["What are you worried about?", "That they'll be nice about it. If they were a jerk, I'd know what to do."],
    ],
  },
  {
    open: ["I made lasagna for nine people, and four showed up."],
    more: [["I don't know what I was thinking. Everybody'd just come off nights. I had nine plates out. I'd borrowed chairs from the lanes."], ["But the four who came stayed until two in the morning. It was so loud. It's never been loud in there before. I stood in the kitchen for a second and just listened to it.", "soft"]],
    ask: [
      ["That sounds like a good night.", "It was the best one I've had in that apartment. My neighbor knocked to complain, and I gave her a plate, and she stayed."],
      ["Is there any left?", "There's so much left. There's a piece with your name on it. I actually wrote your name on it."],
    ],
  },
  {
    open: ["I saw Sam. We got the coffee.", "soft"],
    more: [["We sat there for, like, half an hour talking about traffic. And then Sam put the cup down and said, I should have believed you. I knew you, and I should have said so."], ["I didn't know I'd been waiting to hear that. I'd have told you I was fine. I forgot I was holding a muffin.", "soft"]],
    ask: [
      ["How do you feel?", "Tired. Like after a really long round, when you finally sit down and your feet are still going."],
      ["Did you forgive them?", "Yeah. I did. And then on the drive home I realized I could've said no, and that would have been okay, too. That's the part that felt good."],
    ],
  },
  {
    open: ["I took Sam bowling. Sam's terrible.", "warm"],
    more: [["They threw one into somebody else's lane. I didn't know you could do that. The guy was really nice about it."], ["And we talked about the old plant, and for about an hour it was just a place we used to work. We were laughing about the vending machine. I noticed it while it was happening.", "soft"]],
    ask: [
      ["That's a good hour.", "Yeah. I used to hold my breath when somebody said the name of it. I didn't know I did that until I didn't."],
      ["Is Sam going to join?", "Already on the sheet. Tommy looked at the score and asked if it was a typo."],
    ],
  },
  {
    open: ["We won a match. Against people. People who were there.", "warm"],
    more: [["The wedding team, too. The same guys. We were behind the whole night, and then it was the last frame, and Elena was up. She'd never bowled before Saturday."], ["She asked me what I'd look at. I said, the arrows. She stood there so long that the lights came on. And then she knocked them all down.", "warm"]],
    ask: [
      ["What did she say?", "She said, huh. And then she ate a hot dog. She's so cool."],
      ["What did it feel like?", "I looked down the lane, and everybody I like was standing at one end of it. I didn't take a picture. I kind of wish I had."],
    ],
  },
  {
    open: ["Everybody came back to my place after the trail. Nine people.", "warm"],
    more: [["I'd only made lasagna for four, because of last time. So we had toast. I've got one toaster. It took about two hours."], ["Priya's mom asked me how long I'd lived here. And I said, this is home. I didn't plan to say it. It just came out, and then I had to go look at the toaster.", "soft"]],
    ask: [
      ["It is home.", "Yeah. I know. I just hadn't said it out loud. You know how it is with that."],
      ["Did you ever open that box?", "The one that says old job? Sunday. It was a mug and a sweater. I'd thought it was so much heavier than that."],
    ],
  },
];

const MABEL: Weekend[] = [
  {
    open: ["My husband's learning the piano, love. He's seventy-two."],
    more: [["It's one tune. He's got four notes of it, and he plays them over and over, very quietly, when he thinks I'm in the garden."], ["I asked him what comes next. He said, I'll tell you when I get there. He's never kept a thing from me in forty years, and he's enjoying it no end.", "warm"]],
    ask: [
      ["Do you recognize it?", "No. It's four notes. It's right on the edge of something. I lie there at night and I can nearly hear the fifth."],
      ["Why the piano?", "He won't say. I came home for forty years and talked about that plant, love. I think perhaps it's his turn."],
    ],
  },
  {
    open: ["I'm not allowed in my own front room."],
    more: [["He shuts the door, and I can hear him counting out loud. Then it stops, and there's a long quiet, and then he starts from the beginning again."], ["I know that quiet. That's somebody who's made a mistake and hasn't decided what to do about it. He always goes back, though. I listen for it.", "soft"]],
    ask: [
      ["Do you want to help him?", "More than anything. I stood outside that door with a cup of tea until it went cold. And then I drank it, and I went and weeded something."],
      ["He sounds stubborn.", "He was a mailman for thirty years. He doesn't know how to do a thing except all the way to the end of the street."],
    ],
  },
  {
    open: ["The cat doesn't care for the piano."],
    more: [["Every time he gets to the hard part, she gets up on the low end and walks along it. He thinks that she's doing it on purpose."], ["He says he's got a teacher who's fourteen and a critic who's eleven. He was laughing so hard he had to stop. I hadn't heard him laugh like that since he retired.", "warm"]],
    ask: [
      ["What did he do before?", "He carried the mail. He knew every dog in this town. He used to tell me about the dogs, and I'd tell him about the pumps."],
      ["What's the teacher like?", "Very serious. She told him that he plays as if somebody's going to take it away from him. I've thought about that all weekend."],
    ],
  },
  {
    open: ["I danced in my kitchen, love. Don't tell anybody.", "warm"],
    more: [["He'd got as far as the chorus, and he didn't know I was in the house. And my feet started. They knew it before I did."], ["I still couldn't tell you what it's called. I stood there with a dish towel on my shoulder, dancing with nobody, trying to remember.", "soft"]],
    ask: [
      ["What were your feet doing?", "A waltz. I haven't waltzed since I was thirty."],
      ["It'll come to you.", "I expect it will. It'll come when I'm pouring something, and I'll flood the counter."],
    ],
  },
  {
    open: ["I've remembered it. The tune.", "soft"],
    more: [["I was wiping down that table, there, and it walked straight in. It's what they were playing the night we met. At the fire hall. The band was dreadful."], ["I had to sit down. I haven't told him that I know. He's working so hard at it, love. I'm going to be so surprised.", "warm"]],
    ask: [
      ["Can you keep it a secret?", "I kept one for twenty years, once, and it was a bad one. I can manage a nice one for a month or two."],
      ["What was that night like?", "I'd come straight from my shift. I'd had a terrible day, and I still had my badge on. He read my name off it."],
    ],
  },
  {
    open: ["He played it all the way through. He thought I was at the store.", "soft"],
    more: [["I was sitting on the stairs with my coat on. He got to the end, and there was that quiet, and then he said, there you are. He was only talking to the piano."], ["So I went out by the back door, and I walked around the block, and I came in again at the front and dropped my keys.", "warm"]],
    ask: [
      ["You're good to him.", "He waited up for me for forty years, love. Every night shift. I can go around the block."],
      ["How was it?", "Terrible. He plays like a man carrying a tray of glasses. I'd have listened to it all day."],
    ],
  },
  {
    open: ["There's going to be a party that I don't know about."],
    more: [["He asked me who I'd have over, if we ever had people over. He said it was just out of interest. I said, oh, nobody. Just everybody."], ["He wrote it down with his back to me. I had to go and look out the window. He thinks he's being so careful.", "warm"]],
    ask: [
      ["When is it?", "A week from Saturday. Forty years. There's a caterer, and he's never catered for anything in his life, and I'm not to answer the phone."],
      ["Do you mind knowing?", "I like knowing, love. I've never liked surprises. But I like watching him plan one."],
    ],
  },
  {
    open: ["You'll have heard about Saturday, love. I'm going to tell you anyway.", "warm"],
    more: [["Thirty people in my front room in the dark. He put on that suit, and he sat down and played it. He got the hard part wrong, and he stopped."], ["It was so quiet. And he said, sorry, I'll take that from the top. And he did. In front of everyone he knows. I've worked with very few people who could do that.", "soft"]],
    ask: [
      ["Did you have a face ready?", "I'd practiced it in the car. I never used it. He got four notes in, and I'd forgotten that I had one."],
      ["Did you dance?", "He was playing, so I danced with Tommy. Tommy counted out loud. I didn't mind it. I'd got used to counting."],
    ],
  },
  {
    open: ["I've put my husband on the wall."],
    more: [["I know what it's for. It's for catches. But he stopped, love, and he said that he'd got it wrong, and he went back. If that isn't one, I don't know what I've been counting."], ["It's down by the window. It's a small one. It's the only one up there that isn't about the plant.", "soft"]],
    ask: [
      ["It belongs there.", "That's what I thought. And I thought, whoever has that chalk after me had better leave it be. That's a hint, love."],
      ["What does he think?", "He's been in twice to look at it. He says that he came for the coffee. He's never liked my coffee."],
    ],
  },
];

const HOLT: Weekend[] = [
  {
    open: ["My weekend was satisfactory. Thank you for asking."],
    more: [["My neighbor asked if I would look after her dog. I said I had no experience. She said that the dog had enough for both of us."], ["It sat facing the front door for six hours. I told it that she would be back at four. I had not realized how much I talk to people simply to reassure myself.", "soft"]],
    ask: [
      ["What's the dog's name?", "Biscuit. I did not choose it. I have become used to saying it."],
      ["Did you enjoy it?", "I read half a book, and something in the house was breathing. Yes. I believe I did."],
    ],
  },
  {
    open: ["The dog has been back. It ate one of my shoes."],
    more: [["I came into the room and asked what had happened. It looked at me, and then it looked at the shoe, and it did not move."], ["I have chaired review boards for eleven years. I have rarely been told the truth so quickly. I found I was not angry at all.", "soft"]],
    ask: [
      ["What did you do?", "I sat down on the floor and thanked it. I would prefer that you did not repeat that."],
      ["Which shoe?", "The left. I have moved the other one to a shelf. The shoe was on the floor, so I consider that we share the cause."],
    ],
  },
  {
    open: ["I went for a walk. It took two hours, and I did not arrive anywhere."],
    more: [["The dog stops at everything. For the first mile I pulled on the leash. I had nowhere to be, and I still pulled on the leash."], ["In the second mile I stopped pulling. I noticed that I had not looked at my phone. I noticed that there was a creek. I have driven over it for twenty years.", "soft"]],
    ask: [
      ["How did that feel?", "Uncomfortable. And then not. I would like to do it again before I form an opinion."],
      ["Will you go next weekend?", "It is on my calendar. I am told that defeats the purpose."],
    ],
  },
  {
    open: ["I cleared off my dining table. It took most of Sunday."],
    more: [["I eat at my desk, here and at home. The dog came over, and it sat down beside the table and waited, as though that were what one does."], ["There were eleven years of journals on it. I had forgotten that it was oak. I had forgotten that it seats six.", "soft"]],
    ask: [
      ["Who would you invite?", "I do not know. I made a list of who might come, and I found that I did not know how to ask. I ask people for things all day."],
      ["Eleven years?", "The oldest one was from the month I became director. I put the first one down, I suppose, and I never picked it up."],
    ],
  },
  {
    open: ["My neighbor is moving in with her son. He is allergic to dogs."],
    more: [["She asked me if I knew of anyone suitable. I said I would give it some thought. I wrote out a list of four names. All of them would do very well."], ["The dog lay down on top of the list. I did not move it. I have been thinking about that since Sunday.", "soft"]],
    ask: [
      ["Your name wasn't on it.", "No. I am here fourteen hours a day. It has already spent one lifetime watching a door."],
      ["You could work fewer hours.", "...Yes. I had treated that number as fixed. I would not have let an engineer do that."],
    ],
  },
  {
    open: ["I have signed for a dog.", "warm"],
    more: [["There was a form. It asked for hours at home per day. I wrote the true number, and I looked at it, and I crossed it out and wrote the number I intend."], ["I initialed the change. So I will be leaving at six from now on. I would be grateful if somebody would notice when I do not.", "soft"]],
    ask: [
      ["I'll notice.", "Thank you. I have asked Elena as well. I believe that makes two sets of eyes."],
      ["How's the dog?", "It slept in the hall the first night. On the second, it slept beside my bed. Neither of us has mentioned it."],
    ],
  },
  {
    open: ["The dog has met Elena's daughter. She had questions."],
    more: [["They were in the lot for ten minutes. She asked me if I was the boss of everybody. I said yes. She asked me if I was nice."], ["I said that I was working on it. She thought about it, and said that her mother says that, too. I have been turning it over ever since.", "soft"]],
    ask: [
      ["What did the dog think?", "It lay down on her feet. It does not do that for everyone. It does not do it for me."],
      ["Are you? Working on it?", "Yes. I practice on the dog. I ask how it is, and I wait for the answer."],
    ],
  },
  {
    open: ["I had people to dinner. There were three of them, at the table.", "warm"],
    more: [["One was Mabel. She has known me for thirty years, and she had never seen where I live. She went around and looked at everything, and then she sat down and said, well, Reggie."], ["Nobody spoke about the plant for two hours. I had written out some topics on a card. I found it in my pocket the next morning.", "soft"]],
    ask: [
      ["What was on the card?", "The weather. A question about boats, for Tommy. And at the bottom I had written, listen."],
      ["Well, Reggie, what?", "She did not finish it. She has a way of not finishing things. I believe that it was a compliment."],
    ],
  },
  {
    open: ["I slept until eight o'clock."],
    more: [["I have not done that since I was a junior engineer. I woke, and the house was quiet, and I lay there waiting to remember what was wrong. Nothing was wrong.", "soft"], ["The dog was asleep on the good chair. I made coffee, and I sat on the floor beside it, and I did not do anything else at all.", "warm"]],
    ask: [
      ["You sound happy.", "I would like to compare that against something. ...I do not have anything to compare it against. Yes. I believe I am."],
      ["How was the floor?", "Hard. I stayed there for an hour."],
    ],
  },
];

const COLT: Weekend[] = [
  {
    open: ["We lost nine nothing. Good game, though.", "warm"],
    more: [["I coach my niece's soccer team. Seven-year-olds. My sister asked me, and I said yes before she got to the part about knowing the rules."], ["The goalie spent the second half letting a ladybug walk up her arm. That's my niece. And I thought, well, somebody's paying attention to something.", "wry"]],
    ask: [
      ["Do they mind losing?", "They asked me who won, and I told them, and they said, can we have the oranges now? I've thought about that all weekend."],
      ["Do you know the rules yet?", "I'm up to throw-ins. A six-year-old explained offside to me. She was very patient about it."],
    ],
  },
  {
    open: ["Eight nothing this time."],
    more: [["But one of mine put her hand up in the middle of it, and told the ref that the ball went out off her. He hadn't seen it. Nobody'd seen it."], ["It cost us the corner, and they scored off it. She looked over at me to see if I was mad. I've had grown engineers look at me like that.", "soft"]],
    ask: [
      ["What did you do?", "I clapped. I clapped till my hands hurt. The other parents thought I'd lost track of the score."],
      ["What did the ref say?", "He said, thank you. Then he had to take his glasses off and clean them."],
    ],
  },
  {
    open: ["I didn't coach. I was running a fever, and my sister took my whistle away.", "wry"],
    more: [["I told her I was fine. She said, didn't you send four people home last week for being tired? And then she stood there and waited for me to hear it."], ["I was asleep by noon. They lost six nothing without me. That's our best yet. I'm trying not to read anything into that.", "warm"]],
    ask: [
      ["Good for her.", "She's never been scared of me a day in her life. I ought to have her come in on Mondays."],
      ["You sent people home, though.", "I did. It's a lot easier to give that order than to take it. I wrote that one down."],
    ],
  },
  {
    open: ["We scored.", "warm"],
    more: [["One goal. It went in off a kid's knee. She didn't even know it had, and then everybody ran at her, and she thought she was in trouble."], ["Seven to one. I kept the ball. It's in my office, on the good chair. If you're having a bad day, go in there and look at it.", "warm"]],
    ask: [
      ["Whose knee?", "The littlest one. She told me after that she'd been trying to get out of the way. I said, that's how I got this job."],
      ["What did you say to them?", "I tried to say something. I had to pretend to look for the cones."],
    ],
  },
  {
    open: ["I'd sat a kid down for a week. He came back Saturday."],
    more: [["He'd tripped a girl on purpose. He's a nice kid. I sat on the grass with him until he'd tell me why, and it was his dad. His dad had said, just win one."], ["So he came back Saturday, and he'd brought the oranges. He'd cut them himself. He walked over to that girl's team first, and gave them theirs.", "soft"]],
    ask: [
      ["Did you talk to the dad?", "For an hour. He cried. He said, I didn't think he'd take it like that. I said, I know. I've said, get the number up, to a whole plant. I know."],
      ["That's a good kid.", "He is. He did one bad thing for somebody he loves. I've had to fire people for less than that, and it bothers me every time."],
    ],
  },
  {
    open: ["Nothing nothing. We didn't lose. Nobody knew what to do."],
    more: [["They lined up to shake hands, and they had to ask me what you say. All they'd ever said was, good game, you won."], ["My niece saved four. She says it's the ladybug. She says you have to hold still or they leave, so she got good at holding still.", "soft"]],
    ask: [
      ["That's a good reason.", "It's the best thing anybody's told me about running a control room in ten years, and she's seven."],
      ["Were you proud?", "I counted the cones. Twice. I counted them back into the bag, one at a time."],
    ],
  },
  {
    open: ["I said no to something."],
    more: [["They asked me to run the whole league. And I said yes, on the phone, like I always do. Then I sat down with the calendar, and there wasn't any place to put it."], ["So I called him back, and I said, I can't do this well, so I shouldn't do it. I've never said that before. He wasn't even mad.", "soft"]],
    ask: [
      ["How did it feel?", "Awful. For about an hour. Then I went to bed at ten. I don't think I've been to bed at ten since high school."],
      ["Who's doing it instead?", "The mom who yells at me from the sideline. She's going to be terrific. I should've thought of her a year ago."],
    ],
  },
  {
    open: ["We won. One nothing.", "warm"],
    more: [["It was that kid. The one I sat down. He had the ball, right in front of the goal, wide open. And he looked up, and he passed it."], ["He passed it to the littlest one, and she put it in. On purpose, this time. ...Give me a second. I keep thinking I'm done with this.", "soft"]],
    ask: [
      ["Take your time.", "...Okay. Thanks. I've signed off on a billion dollars' worth of plant, and that's the best thing I've ever had anything to do with."],
      ["Did his dad see it?", "He was right there. He didn't yell. He just put his hand on top of his own head and left it there."],
    ],
  },
  {
    open: ["Last game of the year. We came in ninth. There are ten teams.", "warm"],
    more: [["They gave me a medal. They'd made it out of a jar lid, with a ribbon. It says, best at asking."], ["I've got a wall full of plaques, and I couldn't tell you what's on one of them. I slept with this thing on the nightstand.", "soft"]],
    ask: [
      ["Where is it now?", "Inside my shirt. I've got a meeting with corporate at ten, and I'm wearing it to that."],
      ["It's the right medal.", "I think so, too. ...How was yours? Your weekend. You never say. I ask you, and you ask me one back. I've noticed that."],
    ],
  },
];

/** Day weeks, parts 2 to 10 of the campaign. Nobody knows you well enough to be asked on your first morning. */
export const WEEKENDS: Record<Teller, Weekend[]> = { mabel: MABEL, holt: HOLT, colt: COLT, elena: ELENA, tommy: TOMMY, marcus: MARCUS, priya: PRIYA, jordan: JORDAN };

export function weekendOf(who: Teller, week: number): Weekend | null {
  return WEEKENDS[who][week - 2] ?? null;
}

/** Where it stops, from somebody who only knows you a little. */
export const THATS_ALL: Record<Teller, string> = {
  mabel: "Anyway. What can I get you?",
  holt: "That is all. Times and places, please.",
  colt: "Tell me about yours sometime. When you feel like it.",
  elena: "Anyway. Eat something before you walk the floor.",
  tommy: "Anyway. Four words, boss.",
  marcus: "That's more than I meant to say. Good morning.",
  priya: "I'll tell you the rest one day. Come for a walkdown.",
  jordan: "Anyway. Hey. Good to see you.",
};

export type OnNights = "elena" | "jordan" | "mabel";

/**
 * The first night of each night week, parts 1 to 10: one line each, from the three who are on site. The fifth is week
 * 10, the last week of the story, and they know it.
 */
export const NIGHT_WEEKENDS: Record<OnNights, string[]> = {
  elena: [
    "My daughter lost a tooth on Saturday. She's written to the fairy to ask what they do with them. I've got to come up with something by tomorrow.",
    "We went to the pool this weekend. She stood on the step for an hour. She won't put her face in. She says she's still watching.",
    "My sister was away, so I did bedtime every night. I'd forgotten how long it takes. I'd forgotten that it's my favorite part.",
    "I burned the pancakes on Sunday, and we ate them anyway. I had the radio on the table the whole time, and it didn't make a sound.",
    "It's your last week of nights. My daughter drew everybody at their desks. She gave you very big eyes. She says it's because you look at things.",
    "She's asked me for a flashlight. A real one. She wants to read in the van, like I do. I didn't know she'd ever been awake for that.",
    "My sister's met somebody. He came to lunch, and he washed up without being asked. I'm trying not to run a background check.",
    "I wrote her that letter from the owl, and I forgot to change my handwriting. She's very quiet about it. She's got all of them out in a row.",
    "There was a letter in my coat this evening. It's in crayon. It's from the tooth fairy. It says I've been very good, and to go to bed.",
    "Dale does this now, not me. He let me have the first one. Sit down, and I'll read it to you the way I'd want it read.",
  ],
  jordan: [
    "Hey. Good weekend? I bowled by myself for two hours on Friday. It's nice. You can hear the pins all the way down.",
    "I bought a plant this weekend. Just, like, a green one. I've never had one before. I named it Unit 2.",
    "Unit 2 has two new leaves. I leave the light on for it when I'm out here. I know it's a plant.",
    "I still haven't texted Sam back. I had it all typed out, and I got to the end, and I put the phone in a drawer.",
    "Last week of nights. I packed double, so half of this is yours. Please don't tell me that you ate already.",
    "I said yes to the coffee, with Sam. It's Saturday. I've told three people so I can't back out. You're the fourth.",
    "I slept, like, ten hours after I saw Sam. I usually have this dream about a log sheet. I didn't have it.",
    "Unit 2 needed a bigger pot. I had to get all the roots loose with my fingers. It took an hour. I kind of loved it.",
    "Somebody asked me how I stay awake out here. I said, I talk to whoever's on the desk. And then I thought, huh. That's you.",
    "We finished ninth. The season's over. Tommy came to the last one and he actually bowled. He's really good. He never said.",
  ],
  mabel: [
    "My husband's bought a piano, love. Forty years, and I never once heard him say he wanted one.",
    "He's got to five notes. He played them for me through the door, and then he asked me if I'd heard, and I said no.",
    "He's found himself a teacher. She's fourteen, and she makes him do his scales. He sets out a cookie for her on a plate.",
    "It's been quiet in there all weekend. He says he's resting his hands. I found I'd left the door open, to listen.",
    "Your last week of nights, love. I've left the big thermos out, and there's a cake. Eat the cake first. Nobody's looking.",
    "He's bought a suit. He told me it was for a funeral. I said, whose? And he had to go and look for something in the basement.",
    "It'll be forty years, soon. He thinks I've forgotten. I've been leaving the calendar open, so he can see that I haven't written anything down.",
    "I had my hair done, love. For no reason. If anybody asks you, there was no reason.",
    "He's started on a second tune. The door's shut again. I stood in the hall this morning with my hand flat on the wood.",
    "That second tune's a waltz, as well. I've been practicing the turn, behind the counter, when it's quiet.",
  ],
};

/**
 * What you can say to that, on the first night (the owner, 26 December 2026: "their conversations are not conversations
 * but one lines"). In the order above. AI-drafted by Claude, waiting to be read (docs/ai-content.md).
 */
export const NIGHT_ASKS: Record<"jordan" | "mabel", [[string, string], [string, string]][]> = {
  jordan: [
    [["Did you win?", "I came second. I don't know how. I was the only one there."], ["Want company next time?", "Yeah? Okay. Friday. I'll act like I haven't practiced."]],
    [["What kind is it?", "The tag just said, hard to kill. I took that kind of personally."], ["Does it have a log?", "It's got, like, an index card. Water, light, any concerns. No concerns so far."]],
    [["Is it growing toward the light?", "Toward the window, actually. So I moved the lamp. We're negotiating."], ["It's a good plant.", "Thanks. I'll tell it. I mean, I won't. ...I will."]],
    [["What did it say?", "It said, hey, sorry, I've been weird. And then there were four more paragraphs."], ["Send the first line.", "Just the first line? Huh. ...Okay. After shift. If I say it on the radio, you've got to make me."]],
    [["I ate already.", "No, you didn't. You had crackers. I can hear crackers over the radio."], ["What is it?", "Grilled cheese. It was hot at home. Now it's, like, a cheese sandwich with a history."]],
    [["What are you nervous about?", "That it'll be fine. And then I'll have been weird for two years over nothing."], ["I'll ask you about it.", "Good. Do. Don't let me say, it was fine, and walk off."]],
    [["What did you talk about?", "Parking. For like an hour. And then the other thing, for five minutes. That was about right."], ["I'm glad.", "Me, too. I woke up, and I didn't know what day it was. It was great."]],
    [["Is it happier?", "It sulked for two days. I looked it up, and that's normal. Now it's got a leaf the size of my hand."], ["An hour?", "You can't pull. You've got to sort of ask each one. I was late for bowling."]],
    [["You're why I stay awake, too.", "Really? Because sometimes I'm just describing a stairwell."], ["What have you got for tonight?", "There's a moth on the turbine deck, and in the lights it's got, like, a forty-foot shadow. I've got a whole report."]],
    [["Ninth out of what?", "Ten. But the tenth team moved away. So it's sort of a moral ninth."], ["What did he say when you saw?", "He said, lucky. Six strikes. He said lucky six times."]],
  ],
  mabel: [
    [["Can he play it?", "Not a note. He dusts it. He's very good at dusting it."], ["Where did you put it?", "In the hall. We go around it sideways. I've not said a word, love, and I'd like that noted."]],
    [["Why did you say no?", "So that he'd play them again."], ["Which five?", "He won't tell me. But I know what comes sixth, and he hasn't found it yet."]],
    [["Is she strict?", "She told him that he was rushing. Thirty years a mailman, love. Nobody's ever told him that."], ["Do you listen?", "I'm in the kitchen with the water running. It isn't running, mind you. But that's what I say."]],
    [["Maybe he's stuck.", "He is. I know just where. I could hum it to him, and I'd sooner bite my tongue."], ["You miss it.", "A week ago I was complaining about it to the butcher."]],
    [["What kind?", "Lemon. What do you take me for?"], ["You'll spoil us.", "Somebody should. It's nights."]],
    [["Has he got a secret?", "He's got a suit, a piano and a date. I ran a control room for twenty years, love. I can read a trend."], ["Did he find it?", "He came back up with a paint can. We're not painting. I said, oh, good."]],
    [["What are you going to do?", "Be surprised. I've been practicing in the mirror. I've got it down to one eyebrow."], ["Does he know that you know?", "He asked me what I was doing on the twelfth. I said, nothing. He had to go and sit down."]],
    [["It looks lovely.", "It's the same as it was, with more pins in. But thank you. You're the first one who's noticed."], ["No reason at all?", "None. And I've not been standing on one foot in the stockroom in my good shoes, either."]],
    [["How was the first one?", "He got to the end. He missed two, and he said so. I've never been so proud of a wrong note."], ["What's it like, through the door?", "Like somebody walking about upstairs with something on his mind."]],
    [["Show me.", "With a tray? ...There. Like that. You didn't see it."], ["Does he know?", "He asked me why the counter squeaks. I said that it was the floor."]],
  ],
};

/** What they send you up with, night by night. It was one line each, and you heard it four nights running. */
export const NIGHT_BYE: Record<"jordan" | "mabel", [string, string, string, string]> = {
  mabel: ["Off you go, then. I'll leave the light on.", "There's soup in the flask tonight. That's not a suggestion.", "Go on up. I've cut the sandwiches in triangles. It felt like that sort of a night.", "Last one. I'll see you at the other end of it, love."],
  jordan: ["Radio's charged. See you up there.", "I'm starting at the turbine and going backward. Keep me company.", "If I go quiet, say something. Anything. I like it when you do the weather.", "Last one. Okay. Let's not say that it's been quiet."],
};
