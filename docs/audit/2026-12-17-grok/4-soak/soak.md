# Soak, ten weeks (17 December 2026)

`scripts/value-week.mjs` now plays the week at 1280×720 and writes here. Ten runs, one after another.

What the script does, on top of the November desk path (still available as `VALUE_LEGACY=1`):

- When `getRoomIntro()` is set, Escape, then read the talk. At a question, wait 600 ms and press Digit1. Every run did this once, on Mabel, in the cafe.
- Day 1 opens the valve card with the labelled `openIncident` hook, then clicks `call-report`, `call-peer`, or `call-hide`. The call rotates. Report, peer, hide, report, …
- Each afternoon is the labelled `forceEod` hook. It sets the clock to 16:30. Then the real end-of-day button is clicked.
- Runs 3, 6 and 9 save at the start of day 3, reload, and press Continue.
- A finished week leaves a save, so each run clears storage before the next new shift. Otherwise run 2 would have been a return, and the cafe introduction would not have played.

The runner process was killed after run 6 (the machine dropped it). Runs 7–10 were the same script, appended, in a second browser. Both stretches are in the table. The heap does not carry from run 6 into run 7.

## Table

| Run | Call | Reload | Finished | Page errors | Continue | JS heap, day 1 start → day 5 end | Growth | Frames over 50 ms |
|---|---|---|---|---|---|---|---|---|
| 1 | report | no | yes | 0 | — | 20.73 → 21.08 MB | +1.7% | 0 in 11 s |
| 2 | peer | no | yes | 0 | — | 20.81 → 21.05 MB | +1.1% | 0 in 11 s |
| 3 | hide | yes | yes | 0 | day 3, same flags | 20.83 → 19.18 MB | −7.9% | 0 in 10 s |
| 4 | report | no | yes | 0 | — | 20.70 → 21.12 MB | +2.0% | 0 in 11 s |
| 5 | peer | no | yes | 0 | — | 20.84 → 21.14 MB | +1.4% | 0 in 11 s |
| 6 | hide | yes | yes | 0 | day 3, same flags | 20.84 → 19.18 MB | −8.0% | 0 in 10 s |
| 7 | report | no | yes | 0 | — | 20.71 → 21.12 MB | +2.0% | 0 in 11 s |
| 8 | peer | no | yes | 0 | — | 20.74 → 21.10 MB | +1.8% | 0 in 11 s |
| 9 | hide | yes | yes | 0 | day 3, same flags | 20.75 → 19.20 MB | −7.5% | 0 in 10 s |
| 10 | report | no | yes | 0 | — | 20.74 → 21.08 MB | +1.6% | 0 in 11 s |

The frame window is the short walk between the day card and `forceEod`, about two seconds a day, eleven seconds across the week. Nothing in that window was slower than 50 ms. This is not a measure of the night shift. Nights were not part of this shortened soak.

Continue, runs 3, 6 and 9: saved on day 3's card (`brief`), came back on day 3 in `play`. The menu's Continue forces play, so the card itself does not return. The day and the flags did. No flag was lost and none was gained. Raw rows are in `runs.json`.

Renderer RSS, start of the first run in a browser to the end of the last:

| Browser | Runs | RSS | Growth |
|---|---|---|---|
| First | 1–6 | 210 → 227 MB | +8.0% |
| Second | 7–10 | 211 → 229 MB | +8.7% |

## Heap

![JS heap over the ten runs](heap.png)

Each run starts near 20.7 MB because the page reloads. The drops on runs 3, 6 and 9 are the mid-week reload, which throws the day-5 sample out after a fresh document. They are not a leak running backwards.

## Verdict

Pass.

- JS heap growth inside a run stayed under 20%. The worst run was +2.0% (run 4 and run 7). Across the runs that share a browser, the day-5 figure does not climb.
- Renderer RSS grew about 8% inside each browser, under 20%.
- No lost save. Three Continues, three same-day same-flag restores.
- No page errors.

Nothing in this run goes to C as a failure. One observation, not a failed row: Continue from the day card lands in play, not back on the card (`src/game/GameApp.tsx` around the menu Continue handler, which sets the mode to play). The save itself held.
