/**
 * Colt's versions of what Holt says about each last night (aftermath/pairWords.ts and ownWords.ts), and the lines about
 * him that need more than his name changed. Drafts for the owner (docs/decisions-pending.md).
 */
const BRIEFS: [string, string][] = [
  ["Holt: You called valve 14 before it got in. The doorway is roped off this morning. See Tommy.", "Colt: You called valve 14 at the door, and it stayed there. Tommy could use a hand with the rope."],
  ["Holt: A mouse tripped a feed pump on nights. It lives in the break room, behind the couch. See Tommy.", "Colt: A mouse got in a breaker and tripped a feed pump. Nobody's fault. Tommy's in the café. See him."],
  ["Holt: You called the feed pump early. They found a mouse in the breaker box. It is alive. Thank you.", "Colt: You called that pump fast, and you saved a mouse. Two good deeds. Tommy could use small hands."],
  ["Holt: You saw the smoke before the fire. Tommy is swapping fans this morning. Thank you.", "Colt: You saw the smoke before the fire. I've thanked you to everybody but you. Thank you."],
  ["Holt: Elena was here two days, because nobody could get in to relieve her. See her. Quietly.", "Colt: Elena stood two days, because the road was shut. I carried her bag to Mabel's. Go easy."],
  ["Holt: You had the load moved before the oak fell. The road was shut, and Elena is resting. Thank you.", "Colt: The lights never blinked. That was you. Elena waited out the road. Take her a coffee from me."],
  ["Holt: You saw the water before it backed up. They are checking one corner this morning. Thank you.", "Colt: One wet corner. It could've been the whole room. Thank you. Mabel's got a cup out for you."],
  ["Holt: A contractor's bag went in on nights. The hall is shut until every tool is out. See Jordan.", "Colt: There's a wrench in our pool. Nobody's hurt, and nobody's in trouble. Go help Jordan count."],
  ["Holt: You saw a loose bag at the pool before it went in. They are counting tools now. Thank you.", "Colt: You caught that bag right at the edge. I've seen the picture. I had to sit down. Thank you."],
  ["Holt: You called the radiation door before Jordan reached it. They are reading his badge anyway.", "Colt: You kept Jordan off that door. They'll read his badge to be safe. Go keep him company."],
  ["Holt: The reactor came off on nights, and Priya did the restart. She has not slept much. See her.", "Colt: We came down, and Priya brought us back up. She's asleep at Mabel's. Wake her gently."],
  ["Holt: You called it early, and the next barrier was never needed. The hall is shut this morning.", "Colt: You called it, and it stopped right there. One last walk through, and Elena'd like the company."],
  ["Holt: You called the arc before the line faulted. They are washing off the salt now. Thank you.", "Colt: You called that arc in time, and it's only a wash. Marcus found the cause. Go see what it was."],
  ["Holt: You called the pool early. One air sample, and Engineering opens. See Marcus.", "Colt: You called the pool early. One air sample to go. Marcus wants a second pair of eyes on it."],
  ["Holt: The intake blocked on nights, and he cleared it by hand in the rain. He is at Mabel's.", "Colt: Jordan raked that intake by hand, in the rain. He's at Mabel's. I've sent soup. Take him more."],
  ["Holt: You called the leaves early. Jordan raked the last of them himself. He is at Mabel's, sneezing.", "Colt: You called the leaves early. Jordan went out anyway. He's got a cold, and he's at Mabel's."],
  ["Holt: You called it while it was small. Priya is measuring the hall this morning. She wants company.", "Colt: You caught it small, and that's the whole trick. Priya's measuring. Go hold the clipboard."],
  ["Holt: The roof sheet blew into the fuel pool, and the rain came in behind it. Mabel is at the counter.", "Colt: Our roof sheeting blew into the fuel pool, and then it rained indoors. Mabel could use you."],
  ["Holt: You saw a sheet in the pool, and it led them to the roof. The parlor floor is wet. Thank you.", "Colt: You saw a sheet in the pool, and it led us to a hole in the roof. Mabel could use a hand."],
  ["Holt: Pool water ran under Engineering on nights. The fuel stayed covered. Priya is at the rope.", "Colt: Pool water got under Engineering. The fuel was fine all along. Priya's there. Mind your step."],
  ["Holt: You saw the level fall before the board did. There is a cupful under Engineering. Thank you.", "Colt: You beat the board to it. There's one cupful to check, and Priya wants somebody who isn't her."],
  ["Holt: You called the dead bus early, and the third try held. I am at Mabel's. Come and see me.", "Colt: You called that dead bus fast. I'm at Mabel's. Come listen to a diesel with me."],
  ["Holt: The number was yours, and so was the call. I have seen few people do both. See Priya.", "Colt: Your number, and your call. I can't tell you how rare that is. Priya's got a pen for you."],
  ["Holt: The air lines filled up, and every rover was busy, so I went. I am at Mabel's with a bucket.", "Colt: Every rover was busy, so I got to go. I'm at Mabel's with my feet in a bucket. Come see me."],
  ["Holt: You called the air line early. I went to look, in the wrong shoes. I am at Mabel's.", "Colt: You called the air line early. I went to help, and I got in the way. I'm at Mabel's, in socks."],
];
for (const [name, low] of [["Pump 1A", "pump 1A"], ["The recirculation pump", "the recirculation pump"], ["The helium blower", "the helium blower"], ["The freeze valve fan", "the freeze valve fan"]]) {
  BRIEFS.push(
    [`Holt: ${name} failed on nights. The makers have the break room. Tommy took it hard.`, `Colt: We lost ${low} on nights. Nobody's hurt. Tommy's taking it hard. Go see him.`],
    [`Holt: You had ${low} stopped in time. Its makers want the break room this morning.`, `Colt: You stopped ${low} in time. Tommy hugged me. He's looking for you.`],
  );
}

/** A title he'd never write that way. */
export const SPILL_TITLES: Record<string, string> = { "I have been standing in water.": "I stood in a ditch all night." };

export const COLT_LINES_SPILLS: Record<string, string> = {
  ...SPILL_TITLES,
  ...Object.fromEntries(BRIEFS),
  "One. It started on one. Write that down. And write down that it used to take three.": "One. Listen to that. Write it down. And write down that it used to be three. I won't tidy it this time.",
  "All day. Yes. One good start is only one good start. The lights can wait.": "All day. Good call. I'd have clapped after the first one and gone home. The lights can wait.",
  "The air dryer quit. It is nobody's mistake. It was checked last month, and last month it was fine. Every rover was already on a valve, and there was one left.":
    "The air dryer quit. Nobody's fault. It was checked last month, and it was fine last month. Every rover was on a valve, and there was one left over.",
  "I stood in cold water and held a drain open for two hours. I had not held a tool in eleven years. How long had the valve been closing before I got there?":
    "So I held a drain open for two hours, up to my ankles. I haven't had that much fun in years. How long had the valve been closing before I got there?",
  "Then I was in time. Thank you. I would like to be told that sort of thing more often. I will be at my desk tomorrow, in boots.":
    "Then I made it. I made it. You've no idea how long I've been sitting here wondering. I'll be back on the floor tomorrow, in boots.",
  "There was no one left to send. That is why I am asking. They will check every valve, then. Wednesday.":
    "There wasn't anybody left to send, and I'd have gone anyway. It's all right. They'll check every valve. Wednesday.",
  "I have been going over it. If I was late, I should know. Did you see when it started?": "I keep going over it. If I was late, tell me. I'd rather know. Did you see when it started?",
  "I have bought boots. They checked every valve on the site. Every one of them was fine.": "New boots. They checked every valve we've got, and they were all fine. So was I, it turns out.",
  "You called it while the valve was still moving. The rover had it fixed before I found my coat. I went anyway. I wanted to see it.":
    "You called it while the valve was still moving. The rover had it fixed before I got my coat on. I ran out there anyway, and stood in a puddle, and clapped.",
};

/** Lines about him that only need his name changed. */
export const SPILL_NAME_SWAPS: string[] = [
  "Every rover is already on a valve. Holt drains the last air line by hand, and stands in cold water till six.",
  "The air comes back before anything shuts. Holt goes out to look at it, in his good shoes.",
  "Holt is at Mabel's with his feet in a bucket of warm water.",
  "Holt is back at his desk. He is wearing boots.",
  "Tell Holt what you saw",
  "Tell Holt whose number it was",
  "See Holt back on the floor",
  "Holt is at Mabel's this morning, drying his good shoes.",
  "Check on Holt",
  "Hear the diesel start with Holt",
  "Holt left the diesel's second try out of the log. You saw it, and it was left at that.",
  "The diesel took two tries to start. Holt's log just says it started.",
  "The second try went back in Holt's log. The diesel has a new fuel pump.",
  "Holt wanted a second opinion. You two weren't speaking, so he didn't ask.",
];
