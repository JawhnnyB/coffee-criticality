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
    open: ["Fixed the gutter. Fell off the gutter. Fixed it again.", "wry"],
    more: [["Kid was holding the ladder. Kid let go of the ladder, because there was a dog."], ["It was a very good dog. I can't even be mad.", "warm"]],
    ask: [
      ["Did you get to pet the dog?", "From the ground, yeah. Best part of the weekend."],
      ["Are your knees all right?", "They were bad before the gutter. Now they've got company. Thanks for asking, boss."],
    ],
  },
  {
    open: ["Drove my kid over to say sorry to that other kid."],
    more: [["Turns out the fight was over whose parent had the more boring job. Mine won. They both agreed on it.", "wry"], ["Now they're building a go-kart together. In my garage. With my good wrenches.", "warm"]],
    ask: [
      ["Is your job boring?", "Most days. That's how I like it. Boring means everybody goes home."],
      ["Lock up the good wrenches.", "I hung a tag on them. Kid took the tag off. We had a talk."],
    ],
  },
  {
    open: ["The go-kart runs. It doesn't stop.", "wry"],
    more: [["They built an engine mount you could hang a truck off. Nobody had thought about brakes."], ["So I made them say it back to me. What stops it. Before what makes it go.", "warm"]],
    ask: [
      ["That's the four words, for a go-kart.", "That's what I said. Kid rolled their eyes so hard I heard it."],
      ["What did stop it?", "A hedge. The hedge is fine. I said sorry to the hedge."],
    ],
  },
  {
    open: ["Slept. Twelve hours. Woke up and slept again.", "tired"],
    more: [["Five weeks of concrete. I lay on the garage floor, because it was the only thing as flat as me."], ["Kid put a blanket on me, and a go-kart manual on the blanket. It's handwritten. Page one says BRAKES.", "warm"]],
    ask: [
      ["Frame that page.", "It's on the fridge. It's next to the school photo. It might be better than the school photo."],
      ["Take it easier this week.", "I'll sit down for one job in three. That's my best offer."],
    ],
  },
  {
    open: ["Danced at a wedding. Paying for it.", "wry"],
    more: [["My niece's. I did the slow ones, and then somebody played a fast one, and I forgot who I was."], ["Fifty years old, and I'm out there going, somebody hold my keys.", "warm"]],
    ask: [
      ["Did anybody film it?", "Jordan's seen it. Jordan's seen it four times. I don't know how he got it."],
      ["Worth it?", "Every step, boss. Ask me again on the stairs."],
    ],
  },
  {
    open: ["Go-kart race on Saturday. A proper one, with hay bales."],
    more: [["Kid came fourth. There were five. The fifth one's still in a hedge.", "wry"], ["But halfway round, the other kid's brakes went, and mine pulled over. In a race. Stopped, got out, and went back to help.", "soft"]],
    ask: [
      ["That's better than first.", "I had something in my eye. Both eyes. It was the dust."],
      ["Where'd the kid learn that?", "...Don't do that to me before ten, boss."],
    ],
  },
  {
    open: ["Looked at a boat. Didn't buy a boat."],
    more: [["They say you need something for after. So I stood on it. It rocked, and I listened to the pump the whole time.", "wry"], ["It had a bad bearing. I told the guy. He knocked off two hundred. I still didn't buy it."]],
    ask: [
      ["You'd miss the pumps.", "It's got one pump. One. What would I say to it all day?"],
      ["What do you want after?", "Mornings. I want to find out what they look like when nobody's waiting on me."],
    ],
  },
  {
    open: ["Had the apprentice over for dinner. Burned the chicken.", "wry"],
    more: [["He fixed my smoke alarm. Took it down, tested it, put it back up, and tested it again. I didn't say a word."], ["He did the try, boss. On a smoke alarm. In my kitchen.", "soft"]],
    ask: [
      ["He's ready.", "He's nearly ready. ...Don't tell him I paused before I said nearly."],
      ["What did you do?", "Passed him the good chicken. There was one good piece."],
    ],
  },
  {
    open: ["Went back and bought the boat.", "warm"],
    more: [["Kid talked me into it. We're going to do the bearing together. It'll take us a year if we go slow."], ["I'm going to go slow.", "soft"]],
    ask: [
      ["What's it called?", "Second Try. Kid picked it. I told them why that's a good name, and then I had to go and check on something."],
      ["Save me a seat.", "You bail, I'll steer. Deal."],
    ],
  },
];

const MARCUS: Weekend[] = [
  {
    open: ["I lost at chess to a nine-year-old. Twice.", "wry"],
    more: [["It's a club. Saturdays, above the library. I assumed she was somebody's daughter. She was the second seed."], ["She says I rush when I'm winning. She's nine. She isn't wrong.", "soft"]],
    ask: [
      ["Rematch?", "Next Saturday. I'll have studied. She'll have been at a birthday party. It won't matter."],
      ["What did you do?", "Shook her hand. She shook mine back, very seriously. It was the best part of my week."],
    ],
  },
  {
    open: ["I tried to cook. The recipe said, season to taste. To what taste? Whose?", "wry"],
    more: [["So I weighed the salt. It came out exactly as bad as the recipe said it would."], ["Priya tried it. She asked if it was a calibration standard.", "wry"]],
    ask: [
      ["What were you making?", "Soup. It's supposed to be hard to get soup wrong. I've found the way."],
      ["Bring me some.", "No. I like you. Next time."],
    ],
  },
  {
    open: ["I practised my answers in the mirror. The mirror wasn't impressed.", "wry"],
    more: [["What's your biggest weakness. I had a list. I'd put it in order. I'd made a chart."], ["Then I binned the chart and went for a walk. I think that might have been the answer.", "soft"]],
    ask: [
      ["Tell them about the walk.", "That's either brave or terrible. I can't tell which, and that's also on the list."],
      ["You'll be fine.", "People keep saying that as though they've checked."],
    ],
  },
  {
    open: ["I celebrated. Quietly. By myself. With a very good cheese.", "wry"],
    more: [["I rang my mother. She thinks I'm an accountant. She's told the whole street I'm the head accountant.", "warm"], ["And the nine-year-old sent a card. It says, well done, don't rush.", "soft"]],
    ask: [
      ["Frame the card.", "It's already up. It's the first thing that's ever been allowed to hang next to slide nine."],
      ["Does it feel different?", "I keep waiting for somebody to ask for it back."],
    ],
  },
  {
    open: ["I rang my mother. She asked me what I do. Again.", "wry"],
    more: [["I said I make sure the numbers are right. She said, so you're an accountant."], ["I've got two degrees, and I've decided I'm fine with it. An accountant, for heat.", "warm"]],
    ask: [
      ["That's a good line.", "It's hers. She said it after I'd explained for twenty minutes. I've written it down."],
      ["Does she know you're good at it?", "She said she never doubted it. Then she asked if I was eating. So. Both, I think."],
    ],
  },
  {
    open: ["The nine-year-old's coaching me now. It's a formal arrangement.", "wry"],
    more: [["She makes me say my move out loud before I touch the piece. I said, that's what I tell people about numbers."], ["She said, then why don't you do it.", "soft"]],
    ask: [
      ["Ouch.", "I know. I pay her in candy. She negotiated."],
      ["Is it working?", "I drew. Against a retired postman. I've never been so proud of half a point."],
    ],
  },
  {
    open: ["I cooked for six. On purpose."],
    more: [["My parents, my sister, Priya, and a man my sister's seeing who sells windows. It was the soup.", "wry"], ["I didn't weigh anything. It was good. I don't know why it was good, and I've left it alone.", "warm"]],
    ask: [
      ["Left it alone? You?", "I lay awake for an hour. Then I left it alone."],
      ["What did Priya say?", "Nothing. She had seconds. I've known her for years. That's a standing ovation."],
    ],
  },
  {
    open: ["I won.", "warm"],
    more: [["The club tournament. My section. It's a small section. There were four of us, and one went home with a cold.", "wry"], ["But in the last game I saw a winning move, and I stopped. I sat on my hands and looked again. There was a better one.", "soft"]],
    ask: [
      ["Did your coach see?", "She was standing right behind me. She said, finally."],
      ["Where's the trophy?", "On my desk. Under some papers. You can see it from the door if you stand on the left."],
    ],
  },
  {
    open: ["I'm teaching the beginners now. Saturdays. There are eight of them, and they all rush.", "wry"],
    more: [["One of them lost his queen and wanted to hide under the table. So I told him about slide nine."], ["All of it. Out loud, to a room full of eight-year-olds. And do you know what he said? He said, is that all?", "soft"]],
    ask: [
      ["Is it?", "...I think it might be. I really think it might be."],
      ["What did you tell him?", "I said, yes. Now put the queen back, and let's look at what happened."],
    ],
  },
];

const PRIYA: Weekend[] = [
  {
    open: ["I walked eleven miles. The map said eight.", "warm"],
    more: [["I'm doing the whole ridge trail, a stretch at a time. It's my grandfather's map. He walked it the year I was born."], ["The trail's moved since. I've started marking where. In red, obviously.", "wry"]],
    ask: [
      ["Of course in red.", "I can't help it. My flatmate calls it marking the forest's homework."],
      ["How far is it in all?", "The map says ninety miles. So, about a hundred and ten."],
    ],
  },
  {
    open: ["It rained the whole way, and I loved it.", "warm"],
    more: [["There's a bridge on the map that isn't there. I stood where it should have been for quite a while."], ["Then a farmer showed me the stepping stones. He crosses there every day. He'd no idea it was ever a bridge."]],
    ask: [
      ["So which one's wrong, the map or the farmer?", "Neither. That's what I like about it. One's old, and one's wet."],
      ["Did you fall in?", "Only up to one knee. I'm counting it as data."],
    ],
  },
  {
    open: ["My mother came walking with me. In sandals.", "wry"],
    more: [["I'd sent her a kit list, with weights. She brought a bag of samosas and a folding chair."], ["She did the whole stretch and wasn't even tired. I got a blister. I walk for a living, nearly, and I got a blister.", "wry"]],
    ask: [
      ["What was the chair for?", "The top of the hill. She sat down in it and looked at the valley for an hour. I'd planned ten minutes."],
      ["Samosas sound like good planning.", "They were. I've revised the kit list."],
    ],
  },
  {
    open: ["I didn't walk. I sat on the floor and looked at the map.", "tired"],
    more: [["I was too tired after the last few weeks. I kept thinking I was wasting the weekend."], ["Then I found a note in the margin, in my grandfather's writing. It just says, rested here.", "soft"]],
    ask: [
      ["So he rested, too.", "Right at the spot where I'd run out. I cried a bit. In my own house this time. Not a stairwell."],
      ["That isn't wasting it.", "No. I'm beginning to see that."],
    ],
  },
  {
    open: ["Marcus came walking. He complained for nine miles.", "wry"],
    more: [["He'd brought a spreadsheet of the weather. He read it to me. Out loud. In the woods."], ["And then he was right, and the creek came up over the path, and we sat on a rock for two hours and ate his terrible soup.", "warm"]],
    ask: [
      ["How was the soup?", "Better. Don't you dare tell him. He'll start measuring it again."],
      ["Two hours on a rock with Marcus?", "He's very funny when he can't get to his laptop. Don't tell him that, either."],
    ],
  },
  {
    open: ["I got to the halfway post. I patted it.", "warm"],
    more: [["There's a book in a tin there, and everybody signs it. I went back and back until I found my grandfather."], ["He'd spelled it wrong. His own name. He must have been so tired. I signed underneath, and I checked my spelling twice.", "soft"]],
    ask: [
      ["Two sets of eyes.", "I said that out loud. On my own. To a post."],
      ["That's lovely, Priya.", "It is, isn't it? I've been carrying it around since Saturday."],
    ],
  },
  {
    open: ["I got lost. Properly. In fog."],
    more: [["The map was certain, and I was certain, and we were both in a field with a bull.", "wry"], ["So I stopped. I sat down and waited till I could see something real. It took twenty minutes, and I hated all of it.", "soft"]],
    ask: [
      ["What was the first real thing?", "A gate. I've never been so pleased to see a gate."],
      ["And the bull?", "Asleep. He'd been more sensible than me the whole time."],
    ],
  },
  {
    open: ["I've nearly run out of trail. I walked slowly on purpose."],
    more: [["There's six miles left. I could have done it on Sunday. I turned round at the last hill and went home."], ["I don't want it to be finished yet. Is that silly?", "soft"]],
    ask: [
      ["No. Save it for a good day.", "That's what I thought. A good day, with somebody there."],
      ["There's always another trail.", "There's one that goes south from the end of this one. I looked it up on the bus. Don't tell my boots."],
    ],
  },
  {
    open: ["I finished it. I took everybody with me.", "warm"],
    more: [["My mother in her sandals, with the chair. Marcus with his soup. Elena's daughter found four salamanders.", "warm"], ["At the end there's a wall and a bench, and that's all. I opened the map, and in the corner he'd written, go again.", "soft"]],
    ask: [
      ["Are you going to?", "I've bought a blank one. I'm drawing it myself this time."],
      ["How many red circles in the end?", "A hundred and six. I gave a copy to the trail people. They've offered me a job. I said I've got a plant."],
    ],
  },
];

const ELENA: Weekend[] = [
  {
    open: ["The tooth fairy wrote back. Two pages. I was up till eleven.", "wry"],
    more: [["My daughter had asked what the teeth are for. The fairy said they build castles. She looked at me like a safety inspector.", "wry"], ["So now there's a drawing of a tooth castle on my fridge, with the exits marked.", "warm"]],
    ask: [
      ["How many exits?", "Three. I've taught her something, at least."],
      ["Did you sleep at all?", "A bit. On the sofa, holding a very small envelope."],
    ],
  },
  {
    open: ["She put her face in the water. One second. I timed it.", "warm"],
    more: [["She came up and said, I looked, and it's only water. Then she wouldn't get out for two hours."], ["I've been saying that to trainees for nine years. It sounds better from somebody in armbands.", "wry"]],
    ask: [
      ["What did you do for two hours?", "Stood in the shallow end and got cold. I wouldn't have been anywhere else."],
      ["She's braver than me.", "She's braver than me, too. She just announces it first."],
    ],
  },
  {
    open: ["There was a school play. My daughter was a tree."],
    more: [["The tree had no lines. The tree had some notes for the other children, and gave them during the play.", "wry"], ["I laughed so hard that I had to go and stand in the corridor.", "warm"]],
    ask: [
      ["A supervisor tree.", "That's exactly what my sister said."],
      ["Did you get there on time?", "I was early. I'm always early. I got the seat next to somebody's grandmother, and we shared a tissue."],
    ],
  },
  {
    open: ["I slept through my alarm. First time in nine years.", "tired"],
    more: [["My daughter got herself up. She'd made me breakfast. It was cereal and a whole lemon.", "wry"], ["And there was a note by my head. It said, Mama is resting, two sets of eyes.", "soft"]],
    ask: [
      ["She's been listening.", "All this time. I thought she was only drawing."],
      ["How was the lemon?", "I ate it. Every bite. She was watching."],
    ],
  },
  {
    open: ["She swam. One whole width. I've told everybody, so now it's you.", "warm"],
    more: [["She stopped in the middle and trod water, and I very nearly went in with my shoes on."], ["My sister had hold of my coat. She said, wait. So I waited. And she did the other half.", "soft"]],
    ask: [
      ["Waiting's the hard part.", "It's the whole job, isn't it? Here as well."],
      ["Did you cry?", "I was splashed. That's my official position."],
    ],
  },
  {
    open: ["She read me a bedtime story. In the van. With her own flashlight.", "warm"],
    more: [["It was about a dragon who checks all the doors at night. I didn't have to ask who it was.", "wry"], ["At the end, the dragon gets a day off. She looked at me very hard when she read that part.", "soft"]],
    ask: [
      ["Did the dragon take it?", "She took Sunday. The whole of it. Nothing caught fire."],
      ["What was the dragon called?", "Shift Dragon. It has a clipboard."],
    ],
  },
  {
    open: ["We went camping. In the garden.", "wry"],
    more: [["It was supposed to be the woods. She had a plan, a map and a bucket. At nine o'clock she heard an owl, and we relocated."], ["She said it was a precaution. She's right. It was a very orderly retreat.", "warm"]],
    ask: [
      ["Good decision, made early.", "I told her that. She asked if it goes on her record."],
      ["Was the owl all right?", "The owl has sent a letter. So I was up till eleven again."],
    ],
  },
  {
    open: ["She's worked it out. The fairy, the owl, all of it.", "wry"],
    more: [["She had evidence. She'd laid it out on the kitchen table. Same pen. Same tape."], ["I thought she'd be sad. She said, so it was you every time? And then she sat on me.", "soft"]],
    ask: [
      ["That's a good audit.", "The best one I've ever failed."],
      ["So no more letters?", "She's asked me to keep going. She says she'll act surprised."],
    ],
  },
  {
    open: ["We walked the end of Priya's trail with her.", "warm"],
    more: [["My daughter held Mabel's hand the whole way and asked her about every stone. Mabel had an answer for all of them. I think two were true.", "wry"], ["On the way home she said, are those your friends? I said, they're my crew. She said, that's what I asked.", "soft"]],
    ask: [
      ["She's right.", "She usually is. It's a bit much, honestly."],
      ["Am I in that crew?", "She's made a list. You're on it. You're under the salamander."],
    ],
  },
];

const JORDAN: Weekend[] = [
  {
    open: ["We had a league match. We came eleventh. There are twelve teams.", "warm"],
    more: [["The twelfth team didn't show up, because they had a wedding. So, technically, we beat a wedding.", "wry"], ["I bowled a one-ninety, and I dropped a ball on a man's sandwich. He was really nice about it."]],
    ask: [
      ["Was the sandwich okay?", "It was flat. He ate it. He said it was the best seat in the house."],
      ["Eleventh's a start.", "That's what I said. Tommy said it's also a finish."],
    ],
  },
  {
    open: ["My plant's drooping. Like, the green one. Unit 2."],
    more: [["I looked it up. It says, check the soil before you do anything. Put your finger in it and actually look."], ["I'd been watering off the schedule. I never checked the plant. I know. I heard it, too.", "wry"]],
    ask: [
      ["You signed off the watering blind.", "I know. I know. I said sorry to it, out loud. It was very forgiving."],
      ["Is it going to make it?", "There's a new leaf. It's tiny. I've taken, like, thirty pictures."],
    ],
  },
  {
    open: ["Somebody from my old plant texted me."],
    more: [["Sam. We used to do rounds together. Just, hey, how are you. After two years.", "soft"], ["I've written back eleven times. I haven't sent any of them.", "soft"]],
    ask: [
      ["What do you want to say?", "That I'm okay. And, like, why now? Mostly I want to say both of those at once."],
      ["You don't have to answer.", "I know. That helps, actually. Nobody's said that."],
    ],
  },
  {
    open: ["I texted Sam back. I just wrote, I'm good, how are you."],
    more: [["It took me weeks to write that. And then Sam answered, like, instantly. Like they'd been sitting there.", "soft"], ["They want to get a coffee, somewhere halfway. I said maybe."]],
    ask: [
      ["Maybe's fine.", "It's a real maybe, too. It isn't one of my polite ones."],
      ["What are you scared of?", "That they'll be nice about it. I've got no idea what I'd do with nice."],
    ],
  },
  {
    open: ["I made lasagna for nine people, and four came.", "wry"],
    more: [["So we've all had lasagna for three days. Marcus weighed his. He says the slices were within two percent."], ["It was really loud in my place. It's never been loud in there before.", "soft"]],
    ask: [
      ["Good loud?", "The best loud. My neighbor knocked to complain, and then she stayed."],
      ["Any left?", "There's one piece with your name on it. I actually wrote your name on it."],
    ],
  },
  {
    open: ["I saw Sam.", "soft"],
    more: [["We sat there for ages not saying it. Then Sam said, I should have believed you. Just like that. With a muffin in their hand.", "soft"], ["I didn't know I'd been waiting for it. I sort of forgot how to drink coffee.", "soft"]],
    ask: [
      ["How do you feel?", "Tired. Like after a really long round. Good tired."],
      ["Did you forgive them?", "Yeah. I did. And then I noticed I could've said no, and that would've been okay, too."],
    ],
  },
  {
    open: ["I'm teaching Sam to bowl. Sam's awful. It's incredible.", "warm"],
    more: [["They got a gutter ball on somebody else's lane. I didn't know you could do that.", "wry"], ["We talked about the old place, and it was just a place. For, like, an hour, the worst thing about it was the vending machine.", "soft"]],
    ask: [
      ["That's a good hour.", "Yeah. I noticed it while it was happening. I never do that."],
      ["Sign Sam up.", "I already did. Tommy's keeping score in pencil, because he doesn't believe it, either."],
    ],
  },
  {
    open: ["We won a match. An actual match.", "warm"],
    more: [["Against the wedding team. They turned up this time. They were really good, and we were better for about nine minutes, and it was the right nine.", "warm"], ["I looked back up the lane, and everybody I like was standing at one end of it.", "soft"]],
    ask: [
      ["Who got the last pin?", "Elena. She'd never bowled before. She read the instructions on the ball."],
      ["Write that one down.", "I did. With the time. And I read it back before I signed it."],
    ],
  },
  {
    open: ["I cooked for everybody again, and nine people came.", "warm"],
    more: [["Nine. I'd made it for four this time, because I'd learned my lesson. So we had toast.", "wry"], ["Somebody asked how long I'd lived there. And I said, this is home. I didn't plan it. It just came out.", "soft"]],
    ask: [
      ["It is, though.", "Yeah. I know. I'm just telling you the exact time it happened. Saturday. Eight-fifteen."],
      ["Toast for nine?", "In one toaster. We took turns. It took two hours. Nobody left."],
    ],
  },
];

const MABEL: Weekend[] = [
  {
    open: ["My husband's learning the piano, love. He's seventy-two, and he's got hands like shovels.", "wry"],
    more: [["One tune. Four notes of it. All weekend. I know those four notes better than I know my own name.", "wry"], ["I said, what comes after that? He said, I'll tell you when I get there.", "warm"]],
    ask: [
      ["What's the tune?", "He won't say. He says I'll know it when I hear it. I've heard it, love. It's four notes."],
      ["That's rather sweet.", "It is. I went and stood in the garden so he wouldn't see me thinking so."],
    ],
  },
  {
    open: ["I've been told to stay out of my own front room.", "wry"],
    more: [["He shuts the door, and I can hear him counting. He counts out loud, and then he says a word I didn't know he knew."], ["I'm not going to ask. He'll tell me when it's ready.", "soft"]],
    ask: [
      ["Not even a little?", "I stood by that door with a cup of tea for twenty minutes. That isn't asking."],
      ["That's fair.", "It's only fair. It's also killing me."],
    ],
  },
  {
    open: ["The cat's taken against the piano.", "wry"],
    more: [["Every time he gets to the hard part, she walks across the low end. He thinks she's doing it on purpose."], ["I think she's doing it on purpose. I've known that cat a long time.", "wry"]],
    ask: [
      ["Whose side are you on?", "The cat's, till he gets past the sixth note. Then we'll see."],
      ["Maybe she's helping.", "That's what the teacher said. The teacher's very kind. The teacher's fourteen."],
    ],
  },
  {
    open: ["I danced in my kitchen, love. Don't tell anybody.", "warm"],
    more: [["He'd got as far as the chorus. He didn't know I could hear. And my feet knew it before I did.", "soft"], ["I still couldn't tell you what it's called. It's right there. It's been right there all weekend."]],
    ask: [
      ["Hum it for me.", "Dum, dum, da dee. No? No. It'll come to me when I'm pouring something."],
      ["What were your feet doing?", "A waltz. These feet. I was as surprised as you."],
    ],
  },
  {
    open: ["I've remembered it. The tune.", "warm"],
    more: [["I was wiping that table there, and it walked in. It's what they were playing the night we met. The band was dreadful.", "soft"], ["I haven't told him. He's working so hard at it. I'm going to be so surprised.", "wry"]],
    ask: [
      ["Can you act surprised?", "I ran a control room for twenty years, love. I can act like anything."],
      ["What was the dance?", "A works dance. I'd come straight off shift, with my badge still on. He read my name off it."],
    ],
  },
  {
    open: ["He played it. Start to finish. He thought I was out.", "soft"],
    more: [["I was on the stairs in my coat. He got to the end, and he said, well, there you are. To nobody.", "soft"], ["So I went out again, and I came back in louder.", "warm"]],
    ask: [
      ["You're good to him.", "He's been good to me for forty years. I can manage a flight of stairs."],
      ["Was it any good?", "It was terrible. It was the best thing I've ever heard."],
    ],
  },
  {
    open: ["We had a rehearsal for a party I don't know about.", "wry"],
    more: [["He asked me who I'd want there, if there was ever a thing. Just out of interest. I said, oh, nobody. Just everybody."], ["He wrote it down with his back to me. He thinks his back's a wall.", "warm"]],
    ask: [
      ["Am I on the list?", "You're near the top, love. After the cat."],
      ["When's the thing?", "There's no thing. It's on the Saturday after next."],
    ],
  },
  {
    open: ["You were there, love. I'm going to tell you about it anyway.", "warm"],
    more: [["He put on that suit and sat down and played it in front of everybody. He got the hard part wrong, and he went back and did it again.", "soft"], ["He said, sorry, I'll take that from the top. In front of the whole room. I've never been so proud of a wrong note.", "soft"]],
    ask: [
      ["Were you surprised?", "I'd a whole face ready. I never used it. I just cried, love."],
      ["Did you dance?", "He was playing, so I danced with Tommy. Mind you, so did his knees."],
    ],
  },
  {
    open: ["I've put my husband on the wall.", "warm"],
    more: [["I know it's for catches. But he stopped, and he said, I'll take that from the top. That's a catch, love. That's all one ever is.", "soft"], ["There's a little mark by the window. It's the only one up there that isn't about the plant.", "soft"]],
    ask: [
      ["It belongs up there.", "That's what I thought. And it's my wall. For a bit longer, anyway."],
      ["What does he think?", "He's been in twice to look at it. He says he came for the coffee."],
    ],
  },
];

const HOLT: Weekend[] = [
  {
    open: ["My weekend was satisfactory. Thank you for asking."],
    more: [["My neighbor asked me to mind her dog. I said I had no experience. She said the dog had enough for both of us.", "wry"], ["It sat by the door for six hours. I told it she would be back at four. It did not find that reassuring."]],
    ask: [
      ["What's the dog called?", "Biscuit. I did not choose it."],
      ["Did you like having it there?", "It is quiet, and it looks at you when you speak. I have had worse meetings."],
    ],
  },
  {
    open: ["The dog has been back."],
    more: [["It ate one of my shoes. I asked it what had happened. It looked directly at me, and then at the shoe.", "wry"], ["I have sat on review boards with less candor.", "wry"]],
    ask: [
      ["Did you forgive it?", "There was nothing to forgive. It reported itself within the minute."],
      ["Which shoe?", "The left. I have moved the right one to a shelf. That is called a corrective action."],
    ],
  },
  {
    open: ["I went for a walk. I am told people do this."],
    more: [["The dog does not walk in a line. It stops at everything. I was late for nothing, and I still felt late."], ["At the second mile, I noticed I had not looked at my phone.", "soft"]],
    ask: [
      ["How did that feel?", "Like leaving a door unlocked. And then, after a while, like a door."],
      ["Same walk next weekend?", "It is in the diary. The dog does not know that."],
    ],
  },
  {
    open: ["I burned a dinner for one, and the dog declined it.", "wry"],
    more: [["I eat at my desk. The dog expected a table, so I cleared one. There were eleven years of journals on it."], ["It is a good table. I had forgotten that I owned it.", "soft"]],
    ask: [
      ["Who would you have round?", "I have not thought about it. ...That is not accurate. I have thought about it."],
      ["Eleven years?", "I counted the journals twice."],
    ],
  },
  {
    open: ["My neighbor is moving in with her son. He is allergic."],
    more: [["To dogs. She asked me whether I knew anyone suitable. I said that I would think about it."], ["I drew up a list. I was not on it. The dog sat on the list.", "soft"]],
    ask: [
      ["I think it was voting.", "That was my reading also."],
      ["You should take it.", "I am away for fourteen hours a day. It deserves better than a man who is not there. I am still thinking."],
    ],
  },
  {
    open: ["I have signed for a dog.", "warm"],
    more: [["There was a form. It asked for hours at home. I wrote the true number, and then I looked at it for some time."], ["I am leaving at six this week. You may hear people remark on it.", "wry"]],
    ask: [
      ["They'll be glad.", "That is what Mabel said. With less tact."],
      ["What did the form do?", "It told me what I would not have told myself. It is a good form."],
    ],
  },
  {
    open: ["The dog has met Elena's daughter. I was not consulted."],
    more: [["They were in the lot for ten minutes. She asked me if I was the boss of everyone. I said yes. She asked if I was nice.", "wry"], ["I told her I was working on it. She said that was a good answer. I have not had a review like it.", "soft"]],
    ask: [
      ["She's a tough reviewer.", "She has asked for a follow-up in a month."],
      ["Are you? Working on it?", "Yes. I have a dog to practise on. It is very patient."],
    ],
  },
  {
    open: ["I had people to dinner.", "warm"],
    more: [["Three. At the table. One of them was Mabel, and she brought her own chair, in case mine were not up to it.", "wry"], ["Nobody discussed the plant for two hours. I had a card with topics on it. I did not need the card.", "soft"]],
    ask: [
      ["What was on the card?", "Weather. Weather, again. And a question about boats, for Tommy."],
      ["Did you cook?", "I bought it, and I said so. Nobody had asked. I felt better for it."],
    ],
  },
  {
    open: ["I slept until eight."],
    more: [["I have not slept until eight since I was a junior here. I woke up, and the house was quiet, and nothing was wrong.", "soft"], ["The dog was asleep on the good chair. I let it be. I sat on the floor.", "warm"]],
    ask: [
      ["How was the floor?", "Excellent. I recommend it."],
      ["You sound happy.", "I would like to check that against something first. ...Yes. I believe that is what it is."],
    ],
  },
];

const COLT: Weekend[] = [
  {
    open: ["We lost nine nothing. Best day of the month.", "warm"],
    more: [["I coach my niece's soccer team. The little ones. I don't know the rules, and neither do they, so nobody's embarrassed.", "wry"], ["The goalie spent the second half with a ladybug. I've seen worse attention in a control room.", "warm"]],
    ask: [
      ["Do they mind losing?", "They asked who won, and I told them. They said, can we have the oranges now?"],
      ["You don't know the rules?", "I read them Friday night. There's one about offside. I'm waiting for somebody to say it to me out loud."],
    ],
  },
  {
    open: ["Eight nothing. We're getting better at it.", "wry"],
    more: [["One of mine told the ref the ball went off her. He hadn't seen it. She just put her hand up."], ["It cost us a goal. I bought her an ice cream the size of her head.", "warm"]],
    ask: [
      ["Then everybody will do it.", "That's the plan. I've budgeted for a lot of ice cream."],
      ["What did the ref say?", "He wrote it in his little book. He said he'd never had to write that before."],
    ],
  },
  {
    open: ["I didn't coach. I had a fever, and my sister took my whistle away.", "wry"],
    more: [["I said I was fine. She said, you tell a whole plant to go home when they're sick. And then she just waited."], ["So I went home. I was asleep by noon.", "soft"]],
    ask: [
      ["Good for her.", "She'd have made a terrific shift supervisor."],
      ["Practice what you preach?", "I'm good at the preaching. The other half wants work."],
    ],
  },
  {
    open: ["We scored.", "warm"],
    more: [["One goal. It went in off a knee. The whole team ran the wrong way to celebrate, and the parents ran after them.", "warm"], ["Seven to one. I've kept the ball. It's in my office. Go and look at it if you're having a bad day."]],
    ask: [
      ["Whose knee?", "The goalie's. I've no idea what she was doing up there. Neither has she."],
      ["Did the ladybug see it?", "I'd like to think so."],
    ],
  },
  {
    open: ["I had to sit a kid down for a week. Hated it."],
    more: [["He tripped somebody on purpose. Nice kid, too. I sat on the grass with him for half an hour till he'd tell me why.", "soft"], ["His dad had said, just win one. So then I rang the dad. That was a longer half hour."]],
    ask: [
      ["That was the right order.", "Kid first, then the reason. It took me about twenty years to get that the right way round."],
      ["How's the kid?", "Back on Saturday. He's bringing the oranges. His idea."],
    ],
  },
  {
    open: ["Zero, zero. Nobody knew what to do.", "wry"],
    more: [["We'd never not lost before. They lined up to shake hands, and they forgot which side they were on.", "warm"], ["The goalie saved four. She says the ladybug taught her to hold still.", "soft"]],
    ask: [
      ["Are you proud?", "I had to go and count the cones. Twice."],
      ["Next week, then.", "Don't. I'm a superstitious man, and I've only got the one shirt."],
    ],
  },
  {
    open: ["I said no to something. Write down the date.", "wry"],
    more: [["They wanted me to run the whole league. I'd said yes before he'd finished asking. Then I went home and looked at the week."], ["So I rang back and said, I can't. I've got a plant and eleven kids. He said, that's a relief, I've got a list.", "soft"]],
    ask: [
      ["That was hard for you.", "I ate half a cake after. It was a celebration. It was also a bit of a wake."],
      ["Who's doing it instead?", "The mother who shouts at me. She'll be brilliant."],
    ],
  },
  {
    open: ["We won. One nothing. I've lost my voice, so this is all you're getting.", "warm"],
    more: [["It was the kid I sat down. He could have shot. He passed it.", "soft"], ["He passed it, and somebody smaller put it in. I'm not going to talk about it any more, or I'll be no use till lunch.", "soft"]],
    ask: [
      ["Take five minutes.", "...Thanks. Yeah. Stand there a second, and look like we're talking about valves."],
      ["What did the goalie do?", "Handstand. In goal. While it was happening."],
    ],
  },
  {
    open: ["Last match. We came ninth. There are ten teams.", "warm"],
    more: [["They gave me a medal. They'd made it out of a jar lid. It says BEST AT ASKING.", "warm"], ["I've had plaques. I couldn't tell you where a single one of them is.", "soft"]],
    ask: [
      ["Where's the medal?", "Under my shirt. I'm wearing it. Don't tell the regulator."],
      ["It's the right medal.", "I think so, too. Now, how was yours? You never say. I notice."],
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
    "My daughter lost a tooth on Saturday. She's written to ask what the fairy does with them. I'm to report back.",
    "We went to the pool this weekend. She won't put her face in. She says the water isn't ready.",
    "My sister's away, so I've had bedtime every night. I can do all the voices now. The bear sounds a bit like Tommy.",
    "I burned the pancakes, and we ate them anyway. She gave me a six. She says there's room to grow.",
    "It's your last week of nights. My daughter's drawn everybody at their desks. You've got very big eyes. She says it's because you look at things.",
    "She's asked me for a flashlight. A proper one. She wants to read in the van, like me.",
    "My sister's met somebody. He came to lunch and washed up without being asked. I'm keeping an open mind, and a list.",
    "I wrote her that letter from the owl, and I forgot to change my handwriting. She's investigating.",
    "I've got a letter in my coat from a fairy. It's in crayon. It says I've been very good, and I should go to bed.",
    "We did nothing this weekend. I'd put it on the board in the kitchen. NOTHING, in green. We both ticked it.",
  ],
  jordan: [
    "Good weekend? I bowled by myself for two hours, and I talked the whole time. Don't tell the lanes.",
    "I went to the market and bought a plant. Like, a green one. It's called Unit 2.",
    "Unit 2's got two new leaves. I leave the light on for it. I know it's a plant.",
    "I still haven't texted Sam back. I told Unit 2 about it. Unit 2 thinks I should wait.",
    "Last week of nights. I brought you half of everything I packed. Don't tell me you ate already.",
    "I said yes to the coffee, with Sam. Saturday. I've told three people so I can't back out. You're the fourth.",
    "I slept, like, ten hours after that coffee with Sam. I didn't dream about the log once.",
    "Unit 2 needs a bigger pot. I said, don't we all.",
    "The new rover asked me how I stay awake. I said, you find something to look forward to. Then I had to think about what I'd said.",
    "We came ninth on Saturday. Ninth. Tommy did a little dance, and then he pretended he'd dropped something.",
  ],
  mabel: [
    "My husband's bought a piano, love. A piano. Neither of us plays.",
    "He got to five notes this weekend. We had the neighbors in to celebrate.",
    "He's hired a piano teacher, love. She's fourteen. She makes him do his scales.",
    "It was quiet all weekend. He says he's resting his hands. I found I'd left the door open to listen.",
    "Last week of nights, love. I've left the big thermos out. And a cake. And a note about the cake.",
    "He's bought a suit. He says it was on sale. It wasn't on sale, love. I know that shop.",
    "Forty years, soon. I know what he's planning, and he knows I know. We're both being very careful.",
    "I've had my hair done, love. For no reason. If anybody asks, for no reason at all.",
    "He's started on a second tune. He won't tell me what it is. Here we go again, love.",
    "That second tune of his is a waltz as well, love. My feet told me.",
  ],
};

/** Any other night, and what follows the weekend on the first one. */
export const NIGHT_BYE: Record<"jordan" | "mabel", string> = {
  mabel: "Off you go, then. I'll leave the light on.",
  jordan: "Radio's charged. See you up there.",
};
