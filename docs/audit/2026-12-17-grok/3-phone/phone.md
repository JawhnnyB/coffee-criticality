# Phone screens (17 December 2026)

Two sizes, with touch: 390×844 and 375×667. Coarse pointer, so the walk shows the stick. 82 screens, one shot each, in `shots/`. Boxes are in `report.json`. Page errors: none. No game file was changed.

The page never grew a horizontal scrollbar (`scrollWidth` stayed the viewport). A few elements still draw past the right edge; those are called out under looks wrong.

"Covered" in the raw report often means the mute button sitting on its own bar, whose text is "SOUND ON". That is not a cover. A cover below is a different line whose box actually meets the mute.

The three valve calls stay on screen at both sizes. That is the card C already fixed. What fails now is the line above them, and other screens.

## 1. Can't continue

None. Every primary that sits below the fold is inside a panel with `overflow-y-auto`, so a scroll reaches it. Those are hard to use, not a dead end.

The week-ending card was not on screen. After "Walk the lot at dusk" the shot is the dusk walk (`D5` on the taskbar, "DUSK · LOT" under the mute). `close-shift` is not up until the player moves. The ending montage itself was not audited. See hard to use.

## 2. Hard to use

### Builder, steps 1–6 — both sizes

Steps are `src/game/ReactorBuilder.tsx` (`STEPS` at line 15, scroller at line 62, nav at line 187).

| Step | 390×844 | 375×667 |
|---|---|---|
| 0 Unit 1 | Continue is on the first screen. Mute covers the kicker (looks wrong). | Same. |
| 1 Plant type | Back and Continue at y=881, h=47. Viewport is 844. | Same buttons at y=881. The Pebble and MSR cards start at y=593, h=197, so they run off a 667-tall screen. |
| 2–6 | Back and Continue still at y=881. The desk's symbol keys (D, ∇²φ, Σ_a, …) are h=39 and fill the first screen, so the 8-button sample never even reaches Continue. | Same keys, h=39, higher on the screen (y≈383). Continue still at y=881. |

The bar at line 187 is `sticky bottom-0` inside the left column. Sticky does not pull a control up into the viewport. It only pins once you have scrolled that control to the edge. On a phone the column is taller than the screen, so Continue starts below the fold exactly as it did before the sticky bar.

Proposed fix: pin Continue to the real scrollport (`fixed`, or a footer outside the tall column), and keep the symbol keys at least 44 px tall.

Shots: `shots/390x844/builder-1.png`, `shots/375x667/builder-1.png`, and `builder-2.png` through `builder-6.png` at both sizes.

### End of a day, and the week review — 375×667 only

`src/game/GameApp.tsx` lines 2276 (the scroller) and 2318–2352 (Academy, then `eod-next`).

At 375×667, Academy is y=674 h=44 and the primary is y=726 h=44. The viewport is 667, so both start below the fold. The primary reads "Clock out · next morning" on the day sheet and "Walk the lot at dusk" on the week sheet.

At 390×844 both buttons are on the first screen. Those two shots are fine apart from the mute sitting on its own bar.

Proposed fix: a sticky footer for the primary so a 667-tall phone does not have to discover the scroller.

Shots: `shots/375x667/end-of-day.png`, `shots/375x667/week-review.png`. The 390 pair is `shots/390x844/end-of-day.png` and `week-review.png`.

### Esc sheet (the map) — both sizes

`src/game/GameApp.tsx` line 3318 (`pause-stage`) and the room hits at line 3512 (`font-mono text-[9px]`, measured h=21).

Cafe, Lot, Hall, Control, Eng, Break, Core, Arcade, Maint are all about 21 px tall. Resume is further down the sheet (`onResume` button at line 3438) and was not in the first screen's button sample.

Proposed fix: room hits at least 44 px, and keep Resume on the first screen.

Shots: `shots/390x844/esc-map.png`, `shots/375x667/esc-map.png`.

### Floor of the parlor — both sizes

`src/game/Arcade.tsx` line 113, the Back button (`btn-ghost mt-4`).

Back is at y=990 on 390×844 and y=962 on 375×667. The cabinet list is long; Back is under it. The panel scrolls, so it is reachable, but the first screen does not show a way out.

The caption tiles on that screen are 9 px (`Arcade.tsx` line 105, `text-[9px]`). That is looks wrong as well.

Proposed fix: sticky Back, and captions at least 12 px.

Shots: `shots/390x844/cab-floor.png`, `shots/375x667/cab-floor.png`.

### The ending card was not reached — both sizes

The shot named `ending` is the dusk walk, not `paper-ending` (`GameApp.tsx` line 2359). "DUSK · LOT" sits under the mute (see looks wrong). You can continue by walking until close-shift. This audit did not.

Shots: `shots/390x844/ending.png`, `shots/375x667/ending.png`.

### Short, but on screen

Not blockers. Still under 44 px, so a thumb misses them.

| Control | Size | Where | Both viewports |
|---|---|---|---|
| Walk in on the day card | h=22, on screen (y=500 at 390, y=411 at 375). Empty accessible name; the label is the hit box. | `src/game/IntroScreens.tsx` line 458, `brief-walk` | Yes |
| Badge swatches | 10 buttons, about 13×13, on screen | hoodie / hair chips | Yes |
| Academy topic numbers | h=31, y=202, fourteen of them in the sample | `src/game/academy/AcademyStage.tsx` line 150, `academy-topic-*` | Yes |
| Taskbar | Start, D1/D5, CAM, 100%, EDU, MUS, play. h=26. Bar itself is 34 px (`TASKBAR_H` in `src/game/deskWindows.ts` line 10, tabs in `src/game/ShiftBar.tsx` line 106). | Walk, talk, valve, valve-end, and the dusk shot | Yes |

The walk stick is a 128 px circle (`.h-32.w-32`) and the E / P / R / H keys are `h-12` (48 px) in `TouchPad` (`GameApp.tsx` line 3877). Those pass. They do cover the lower playfield, which is what a thumb control is for. On the room beats the stick is still mounted underneath the card (y=636 at 390, y=459 at 375). The card is what you read; the stick is not the way through a beat.

Talk choices use `paper-btn` (`src/game/ChoiceList.tsx` line 60). The taskbar filled the 8-button sample, so their height was not measured. On `shots/375x667/talk.png` Holt's three choices are on screen.

## 3. Looks wrong

### Valve card at 375×667 — SOUND ON covers the kicker

Mute is `data-testid=mute`, class `cc-sound`, at x=281 y=12, 82×46 (`src/styles.css` line 427; the button is `src/game/GameApp.tsx` line 3237).

The kicker is line 3001: `{time} · {room} · Just Culture`, class `font-mono text-[10px]`. The mute covers the end of it. The shot reads "Just C".

The three calls (`call-report`, `call-peer`, `call-hide`, lines 3018–3040) stay on screen. At 390×844 the mute does not reach that kicker.

Proposed fix: move `cc-sound` off the card header on short viewports, and set that kicker to at least 12 px.

Shot: `shots/375x667/valve.png`. The 390 shot is `shots/390x844/valve.png` (kicker clear).

### Builder kickers and desk bits under the same mute — both sizes

`TeachMeta` is `src/game/TeachFrame.tsx` line 10, class `teach-meta` (`src/styles.css` line 782).

At both sizes the mute covers the right end of "UNIT 1 · PRIYA · N/7 · teaching only" (the meta sits at y=48, the mute is y=12 h=46). On later steps it also covers bits of the desk that scroll up under the bar: "1,300 MWe", "Core ΔT", "Primary flow", the k ladder, "Buckling + shuffle".

Proposed fix: the same one as the valve kicker. Give the builder a top inset taller than the mute, or move the mute.

Shots: `builder-0.png` through `builder-6.png` at both sizes.

### Dusk line under the mute — both sizes

On the shot named ending, "DUSK · LOT" is a full-width strip at y=8 and the mute covers the right side of it. Same mute.

### Text under 12 px that is still readable as chrome, not as the point of the screen

| Screen | Both sizes | What | Where |
|---|---|---|---|
| Every room beat, walk (open and closed), dusk shot | 10 px | "MONITOR · DAY" (or "MONITOR · SWING"), "ALL NORMAL · 100%", "MORE" / "LESS". On the closed task card also "TODAY", "0/4", "HONEST", "NEXT STEP". The spoken line itself was not under 12 px. | World HUD behind the beat |
| Each cabinet | 10 px | "MABEL'S PARLOR", "CRT · TEACHING ONLY", and "LEVEL 1" where a level is showing | Cabinet chrome |
| Floor cabinet | 9 px | The job captions under each cabinet. 12 of them at 390, 8 in the sample at 375 (the rest are below). | `Arcade.tsx` line 105 |

Proposed fix: those labels to at least 12 px. Do not rewrite the words.

### Horde playfield is clipped — both sizes

`src/game/Horde.tsx` line 516, class `cab-play` (`src/styles.css` line 1052, `width: 100%`).

The canvas box measured x=32, w=384, so the right edge is at 416. That is past 390 and past 375. The page did not grow a scrollbar, so the right of the lot is clipped rather than scrolled.

Proposed fix: cap the bezel at the viewport so the canvas scales inside it. Do not change the hit boxes of the room; this is the cabinet canvas.

Shots: `shots/390x844/cab-horde.png`, `shots/375x667/cab-horde.png`.

## Every screen

"Fine" means no overflow, no cover of another line, no control under 44 px, and nothing you need sitting below the fold. Shared chrome (the 10 px monitor line, the 26 px taskbar, the mute on its own bar) is still true on the walking screens; the table points at the section instead of repeating it.

| Screen | 390×844 | 375×667 | Shot |
|---|---|---|---|
| Title | Fine | Fine | `title.png` |
| Desktop and its start bar | Fine | Fine | `desktop.png` |
| Builder step 0 | Kicker under the mute | Kicker under the mute | `builder-0.png` |
| Builder step 1 | Continue below the fold; kicker under the mute | Continue below the fold; plant cards cut; kicker under the mute | `builder-1.png` |
| Builder steps 2–6 | Continue below the fold; symbol keys h=39; desk bits under the mute | Same | `builder-2.png` … `builder-6.png` |
| Badge | Swatches ~13 px, on screen | Same | `badge.png` |
| Cold open | Fine | Fine | `cold-open.png` |
| Day card | Walk-in hit h=22, on screen. No cover. | Same | `day-card.png` |
| Beat, Mabel | HUD 10 px. Speech not flagged. Stick under the card. | Same | `beat-mabel.png` |
| Beat, Elena | Same as Mabel | Same | `beat-elena.png` |
| Beat, the door | Same | Same | `beat-door.png` |
| Beat, Holt | Same | Same | `beat-holt.png` |
| Beat, Marcus | Same | Same | `beat-marcus.png` |
| Beat, Jordan | Same | Same | `beat-jordan.png` |
| Beat, Priya | Same | Same | `beat-priya.png` |
| Beat, Tommy | Same | Same | `beat-tommy.png` |
| Walk, task card open | Taskbar h=26; HUD 10 px; stick 128 px | Same | `walk-open.png` |
| Walk, task card closed | Same, plus the card's own 10 px labels | Same | `walk-closed.png` |
| Talk, with choices | Taskbar h=26. Choices on screen (375 checked by eye). | Same | `talk.png` |
| Valve card | Calls on screen. Kicker clear of the mute. Taskbar h=26. | Calls on screen. Mute covers "Just Culture". | `valve.png` |
| Valve ending scene | Taskbar and HUD only | Same | `valve-end.png` |
| Academy | Topic numbers h=31, on screen | Same | `academy.png` |
| Cabinet, catch | 10 px chrome | Same | `cab-catch.png` |
| Cabinet, golf | 10 px chrome | Same | `cab-golf.png` |
| Cabinet, bowl | 10 px chrome | Same | `cab-bowl.png` |
| Cabinet, fish | 10 px chrome | Same | `cab-fish.png` |
| Cabinet, rods | 10 px chrome | Same | `cab-rods.png` |
| Cabinet, pebble | 10 px chrome | Same | `cab-pebble.png` |
| Cabinet, phys | 10 px chrome | Same | `cab-phys.png` |
| Cabinet, load | 10 px chrome | Same | `cab-load.png` |
| Cabinet, delay | 10 px chrome | Same | `cab-delay.png` |
| Cabinet, horde | 10 px chrome, and the canvas is clipped on the right | Same, clipped further | `cab-horde.png` |
| Cabinet floor (the list) | Back below the fold; captions 9 px | Same | `cab-floor.png` |
| Esc sheet | Room hits h=21; Resume below the first screen | Same | `esc-map.png` |
| End of a day | Fine (primary on screen) | Academy and Clock out below the fold | `end-of-day.png` |
| Week review | Fine (primary on screen) | Academy and Walk the lot below the fold | `week-review.png` |
| Ending | Not the ending card. Dusk walk; mute covers "DUSK · LOT" | Same | `ending.png` |
