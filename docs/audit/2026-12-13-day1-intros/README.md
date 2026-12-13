# Day 1, met room by room (13 December 2026)

Owner direction: each day-1 introduction plays as the way into the room that person works in, and the introductions set up the Valve 14 choice. The lines and the choices made are in `docs/decisions-pending.md` ("Day 1, met room by room").

## The new day 1

1. Builder, then one silent card: the core, on paper (`1-cold-open.png`). Two lines of the player's own narration.
2. Day card, then the café. Mabel's beat is the way in (`2-mabel-beat.png`), then her talk carries on in the room with her question (`3-mabel-question.png`). She mentions the night operator skipped his coffee.
3. The lot: Elena (`4-elena-beat.png`). Handovers are where things slip; she'll be thirty seconds from the door.
4. The plant door: the empty hook (`5-door-beat.png`). Narration only.
5. Control: Holt (`9-holt-beat.png`, `10-holt-question.png`). A time, a place, what you saw; then "Board A is yours this morning."
6. Board A: the call card names the people (`11-valve-card.png`): write it up for Holt, fetch Elena, or leave it. Each ends in a short scene: Elena (`12-peer-scene.png`), Holt (`14-report-scene.png`), or the tidy paper and Jordan noticing you went quiet (`15-hide-scene.png`).
7. Any time on day 1 (or day 2): Marcus in engineering (`6-marcus-beat.png`), Tommy in maintenance, Priya in the reactor hall (`8-priya-beat.png`), Jordan in the break room (`13-jordan-beat.png`).

## Results

| Script | What it plays | Result |
|---|---|---|
| `day1.mjs` → `result.txt` | A new game through every room: cold open, all eight beats, the wait line at the sticker before Holt, P at the board opening the card, the peer ending | 44 PASS, 0 FAIL |
| `branches.mjs` → `branches.txt` | Two more new games: Esc skipping beats, the report ending (R), the hide ending (a click on Leave it), and the beat, card and scene at 390×844 | 28 PASS, 0 FAIL |
| `colt.mjs` → `colt.txt` | Colt's plant: Holt's beat, talk, card and report ending speak as Colt (`colt-beat.png`) | 6 PASS, 0 FAIL |
| `../2026-12-12-feel/feel.mjs` | Yesterday's feel checks, steps 4 to 8 moved onto the new opening | 18 PASS, 0 FAIL |

Run each from this folder against a served build: `node day1.mjs http://127.0.0.1:8093/`.

Real input: every line, choice and door is a key press or a click. Read-only hooks report the room, mode, position, beat, lines and flags. The one setup hook is `warp` inside the room the player is already in, to stand by a door or Board A where the walker can't plan around pipes; each use is printed in the results. It never changes room, so every room is entered by walking through its door. `colt.mjs` also uses `bootPlay` and `setFlag` (plant:colt, and Holt's beat due again), labelled at the top of the script.

Unit tests: `scripts/room-intro.test.mjs` (when a beat is due, who waits where, the valve wait and call, title widths at both plants), `scripts/first-meeting-lines.test.mjs` (now lints every room beat too), `scripts/colt-voice.test.mjs` (collects the room beats and the valve call), `scripts/day-coach.test.mjs`.

## How it works

`content.ts` `ROOM_INTROS` holds each beat, its room, the days it can play, where the person waits until met, and the talk that carries on. `roomIntro.ts` decides when one is due (walking into the room, person present, not met, not a returning week). GameApp runs the beat over the room with the world held still, then opens the person's talk (`openTalk`, so trust, goals and flags are as before) with the carried-on lines. `week.ts` takes the day-1 waiting places through a side channel, as it does for the night walk. On day 1, P at the board opens the call card; the call still goes through `sim.ts` `resolveIncident`, and GameApp shows the ending scene in place of its toast. `sim.ts` and the other frozen files are not edited.
