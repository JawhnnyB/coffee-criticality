# Ending, one night, three sits (18 December 2026)

No game file was changed. No words were changed. The shots and the samples are in this folder. `heap-chart.png` is used heap, once a minute, for the night and the three sits together.

## The ending

Labelled `beginEnding`, then real arrow keys until `17:10 · Close the week`, then that button. Three sizes. The phone sizes were touched, the way the phone pass was. Page errors: none. The page never grew a scrollbar.

The card that came up is the short one. Eyebrow `Dusk · 17:10 · Lot · Lake north`. Title `The week didn't hold`. Body: only Mabel and Jordan came down, and neither is looking at you. Then `Teaching model, not a license.` Then `Rotate to nights`, `New week`, `Main menu`.

There is no verdict plate on it. A fresh boot does not stamp a campaign week, so `weekOf` is 0 and `VerdictBlock` does not mount (`GameApp.tsx` around the `weekOf(s.flags) >= 1` check on the ending paper). A week that simply holds has no plate anyway: `verdictCard` for that verdict returns an empty title (`campaign.ts`, the default arm). The plate is only for a stand-down, a transfer, Colt's regroup, or the finale. This pass did not play one of those.

The card fits the screen at 1280×720, 390×844 and 375×667. The scroller's scroll height equals the viewport, so the "bottom" shot is the same card. Nothing is below the fold. No button on the card is under 44 px (they use `paper-btn`). Nothing covers them. No text on the card measured under 12 px. The source classes are `text-[10px]` and `text-[11px]`, and `.art-on` lifts those to `--text-small` (14 px here, 12 px under 719 px wide), which is why they did not fail the check.

### Close the week is 39 px tall

`src/game/GameApp.tsx`, the `close-shift` button (class `paper px-4 py-2`, no `min-height`).

| Size | Box | Where |
|---|---|---|
| 1280×720 | 175×39 | top 599 |
| 390×844 | 175×39 | top 691 |
| 375×667 | 175×39 | top 514 |

It is on screen at all three, and the touch stick did not cover it. A thumb still misses a 39 px control.

Proposed fix: give it the same `min-height: 44px` as `paper-btn`. Do not change the words.

The dusk walk still shows the 10 px monitor line (`MONITOR · SWING`, `ALL NORMAL · 100%`, `MORE` / `LESS`) and the 26 px taskbar. Those are the chrome the phone pass already wrote down. Not new.

Shots: `1280x720-dusk.png`, `1280x720-walked.png`, `1280x720-card.png`, `1280x720-card-bottom.png`, and the same four at `390x844` and `375x667`. Boxes are in `ending.json`.

## The night

Walked in from the opener (`Walk in through the café`), real keys: café east door, across the lot, through the hall, north into Control. The watch opened. Eight cameras. Two alarms were reported and cleared: feedwater flow as the machine, and gamma on the main steam line as radiation. The watch ran to `06:00 turnover`. Grade C. No page errors.

Save key present before the reload and after it, and the bytes matched (`night-save.json`).

Samples in `night.csv`, once a minute from the desk. Nodes stayed 125–128. Frames over 50 ms: 38 of about 24,600 while the watch was up (0.2%).

Used heap did not stay under 20%. First desk sample 24.4 MB, last sample 40.5 MB (+66%). The high sample was 47.4 MB. Two collections brought it back to 27.3 MB (+12% on the desk start) and 28.7 MB (+18%), then it climbed again. It is not a straight leak, and it is not under 20% at the end. Chart: `heap-chart.png`.

Shots: `night-opener.png`, `night-shift.png`, `night-end.png`.

The camera keys on that desk are `minHeight: 36` and `fontSize: 10` (`NightWatch.tsx`, the `nw-cam-*` buttons). The annunciator captions above the readings are also 10 px. Proposed fix: keys at least 44 px, those captions at least 12 px. Do not change the words. This pass did not remeasure them on the phone sizes; the night was at 1280×720.

## Three sits, twenty minutes each

Sampled once a minute, twenty-one rows (minute 0 through minute 20). Heap via the runtime heap used-size, not `performance.memory`. Frames over 50 ms from a `requestAnimationFrame` counter. DOM nodes from the element count.

| Sit | Where | Heap, first to last | Nodes | Frames over 50 ms | Save |
|---|---|---|---|---|---|
| Standing | in play, not walking | 20.8 MB to 24.4 MB (+17%). Low 19.8, high 30.6 before a collection | 95 the whole time | 177 of 70,351 (0.3%) | The reload check was not written. The twenty-one samples were. |
| Cabinet | Fish, in the parlor | 21.9 MB to 19.3 MB (−12%) | 43 the whole time | 2,396 of 41,945 (5.7%) | A save was already there, the sit did not rewrite it, and the key was still there after reload |
| Desktop | the café desk | 23.6 MB to 20.7 MB (−12%) | 278 the whole time | 481 of 65,667 (0.7%) | No save key before the sit and none after. The boot wipes the key, and sitting on the desk did not write one. Nothing was lost, because nothing was there |

No page errors on any of the three.

The cabinet is the one that hitches. Heap and nodes are flat, so it is not a leak. About one frame in eighteen took longer than 50 ms while Fish was running and nobody touched it. Proposed fix: that is for C, in the fish loop, not a word change.

Standing and the desk meet the 20% bar on first sample to last sample. The standing high of 30.6 MB was uncollected garbage; the next samples were back near 23–24 MB. The desk and the cabinet ended lower than they started.

CSVs: `idle-play.csv`, `idle-cabinet.csv`, `idle-desk.csv`. Saves: `idle-cabinet-save.json`, `idle-desk-save.json`. Shots: `idle-play-start.png`, `idle-cabinet-start.png`, `idle-cabinet-end.png`, `idle-desk-start.png`, `idle-desk-end.png`. There is no end shot for the standing sit; the session ended after the last sample and before that picture.

## Verdict

- Ending card: fits, no overflow, no cover, no text under 12 px, card buttons at least 44 px. `Close the week` is 39 px. No plate on this card, and that is how a held week is written.
- Night: played through to 06:00, grade C, no page errors, save kept and unchanged. Used heap at the end is over 20% (24.4 MB to 40.5 MB). Nodes flat. Frames fine.
- Sits: no page errors. Cabinet and desk heap fell. Standing rose 17% and was collected back down from a 30.6 MB peak. Cabinet frames hitch (5.7% over 50 ms). The desk never had a save to lose. The standing reload was not recorded.
