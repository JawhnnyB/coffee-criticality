# Night Watch, second version (23 December 2026)

Branch `c/night-watch-2`, from `c/week-one`. Asked for by the owner on 23 December: better calls, more kinds of problem, a fair coffee rule, camera pictures that work mechanically, and the review's twelve bugs fixed.

## What changed

- **Look at the board or the cameras, never both.** Compare with normal, or send Jordan (fifteen minutes, never wrong).
- **Five calls that name what is at risk:** reactivity control, heat removal, radiation barrier, electrical power, foreign material. The right camera with the wrong call is not a strike.
- **Problems:** PWR 27, BWR 24, pebble 23, salt 23, plus two that follow from the day week. Every one has its own picture.
- **The climb:** 2, 3, 4 and 5 problems on nights 1 to 4, one camera each. On night 4 the grid slips at 03:20 and takes a feed pump at 03:46 unless it is called first.
- **Coffee:** no limit on cups. A cup gives 60%, the next pot takes 75 minutes, cameras cost 1.6% a minute, and one energy drink unlocks at 04:00.
- **Grades:** a miss is 20, a false report 8, and an A needs one catch on the first call before the board knows.
- **An hour of the night is a real minute** (it was 75 seconds).

## The twelve bugs, and the test for each

| # | Was | Test |
| --- | --- | --- |
| 1 | Escape froze a story night, closed a Daily Night; no pause on a phone | `night-desk.test.mjs`, and played |
| 2 | Two problems on one camera: a right call could be a false report | `nightwatch.test.mjs` "bug 2" |
| 3 | 5 read as S on the board | Numbers use Departure Mono, seen in 01-board.jpg |
| 4 | The leave question opened off screen while the clock ran | `night-desk.test.mjs`; it is on the pause card |
| 5 | The turnover pictured a missed problem before it showed | "bug 5" |
| 6 | "You looked 0 times" could be false | "bug 6" |
| 7 | Elena's lines contradicted the night | "bug 7" |
| 8 | A reported gull was praised as left alone; four oddities had no name | "bug 8" |
| 9 | Radio lines out of order | "bug 9" |
| 10 | A retry dealt the same night; three plants shared one | "bug 10" |
| 11 | Changing camera while coffee brewed did nothing you could see | `night-desk.test.mjs` |
| 12 | "Found by the day shift" in the middle of the night | "bug 12" |

A tripped feed pump now runs the plant back, so power falls with feedwater.

## How it was checked

- 10,800 dealt nights: no two problems on one camera, no impossible deal, at least 14 minutes from an alarm to its deadline at the standard pace.
- Scripted players on each plant. One who spots about half of what is on screen passes night 1 about nine times in ten and night 4 about three in ten. These are scripts, not people.
- Played with real clicks in Chrome at 1280 × 720, 1600 × 1000 and 390 × 844: night 1 through, night 4 on all four plants, a trip, three false reports, Escape, and the Daily Night.

## Left for later

Outage nights and endings. Their pictures are on Grok's branches; the five repaired ones are in `reference/night-cameras/repairs/`.
