# Ten weeks, four nights, and a hard night in the middle (23 December 2026)

Branch `c/swing-weeks`. The owner: "I am fine with 10 weeks just to add extra headspace. It allows people to continue playing the game. Also every week should be 4 nights, with the 2nd or 3rd night being the hardest of the week. The jelly fish problem should leave."

## The ten weeks (`src/game/calendar.ts`, `campaign.ts`)

| Weeks | Days, then nights | Let it go by day, and the last night has | Friday |
| --- | --- | --- | --- |
| 1 and 2 | Learn the floor | Valve 14 letting go (Tommy) | Flux map |
| 3 and 4 | First outage | A transformer fire (Tommy) | **Reload** |
| 5 and 6 | Restarted, and tired | The waste tank running over (Mabel) | Flux map |
| 7 and 8 | Second outage, Marcus's board | The fuel pool overheating (Marcus) | **Reload** |
| 9 and 10 | Third outage, and the ending | Your own wrong number | **Reload** |

- The story ends once, at dawn after the last night of week 10. Mabel's laptop opens there. The button under it is "Week 11 · Day shift", and the same save, core and crew go on.
- Weeks 11 to 20 have the other five mistakes (Jordan, Priya, Tommy, Holt, Elena), everybody's weekends and one more outage. After week 20, week 1 comes round again.
- If week 10 falls apart, the story ends at the first week after it that holds.
- Pebble beds and salt plants have no outages, as before.

## The nights (`src/game/nightwatch/model.ts`)

Problems each night, and which is hardest:

| Night week | Night 1 | Night 2 | Night 3 | Night 4 |
| --- | --- | --- | --- | --- |
| Week 2 | 2 | 3 | **4** | 3 |
| Weeks 4, 8, 12, 16, 20 | 2 | **5** | 3 | 3 |
| Weeks 6, 10, 14, 18 | 2 | 3 | **5** | 3 |

The switchyard problem that takes a feed pump with it is on the hardest night now. The last night has the week's accident and two others, with 62 minutes for each where it had 50. The accident starts at 04:15 and always ends before six, on relaxed pace too.

How often scripted players pass each night the first time (all four reactors, all ten night weeks, 19,200 nights dealt with nothing wrong):

| Player | Hard third night | Hard second night |
| --- | --- | --- |
| New | 91, 68, **31**, 54% | 91, **31**, 69, 56% |
| Middling | 100, 96, **88**, 92% | 100, **90**, 95, 92% |
| Practised | 100, 100, **98**, 99% | 100, **99**, 100, 100% |

In the first night week alone a new player passes 91, 72, **45** and 60%, so about six or seven tries for the four nights. The last night was 27% before this. These are scripts, not people.

## Gone

The jellyfish problem, its words and its picture. The intake camera has the leaves. Each reactor has 22 problems or more.

## Fixed on the way

- The ending said Holt walks the reactor hall with you on mornings when that hall had just been roped off.
- In a PWR the wrong number was the boron in the core. At the end of a cycle there is almost none, so it is the boron for the restart now.

## How it was checked

- 712 of 712 tests; typecheck clean; production build works.
- Played in Chrome, no page errors: Friday of week 9 through the last night to Monday of week 11 (PWR on a desktop, twice, and a salt plant on a phone); Friday of week 7 to Monday of week 9 at Colt's plant (BWR, phone); the hard second night of week 4, the hard third night of week 6, and the night after a hard one (phone).
- In those runs the days before each Friday, and some of the nights, were marked done and not played. Nobody has played ten weeks in a row.
