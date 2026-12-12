# How the game feels: a day-1 playthrough, 12 December

I played a new game from the title screen through Holt and valve 14. I used real mouse and keyboard input at
1280×720, then looked at phone size (390). I noted every point where I had to stop and work out what the game
wanted, or where the game did something other than what it said. The fixes are on c/feel. feel.mjs checks each
one with real input (result.txt: 18 PASS, 0 page errors). None of the frozen files were touched.

## What it felt like

The good parts are very good: the painted title, the café, Mabel's talk box, and the lot. Walking speed is
right, and the camera glide is smooth. The trouble was all in small frictions, and most of it came in the first
ten minutes, when a new player decides whether to stay:

- **The way in was hidden.** After setup the desktop gives no next step. Start shift sat inside the Start menu.
- **The builder's Continue was below the fold.** At 1280×720 it was off screen on five of the seven steps.
- **The intro put the wrong name on the player's lines.** "DR. PRIYA SHARMA: Then show me…" appeared over the
  player's own face, in all 37 intro lines. Speaker names also typed out letter by letter, with voice blips,
  before the line itself started.
- **E sent you to the wrong thing.** The coach says "E talks to Holt", but standing next to Holt at the board
  gave "E - Board A". sim.ts always lets an object beat a person.
- **Names didn't match.** The task said "Sit with Mabel" but the prompt said "E - Meet Quinn". Elena showed as
  Voss, Tommy as Reyes, and so on.
- **The prompt was far from the action.** It sat as a chip at the bottom centre of the screen, far from the
  person or thing it meant.
- **Talk choices needed the mouse.** Everything else in the walking game is WASD, E and Space. At a choice, Space
  did nothing and focus sat on the page, so a keyboard player had to reach for the mouse.
- **A lamp blocked the corridor.** It stood on the red runner, right where you walk in from the lot. You walked
  into it and stopped dead at x 59. The vending machine on the way to the break room did the same.
- **The task card covered the player.** At every west door the player was drawn under the card.
- **A talk could be lost.** The game saved once a minute, so closing the tab right after a talk lost the talk
  and its choice.
- **Continue on the title looked live with no save.** It had full colour and did nothing when pressed.
- **Pausing restarted cabinets.** That was fixed earlier today, in c/bowl-fair.

## What changed

| Fix | Where |
|---|---|
| A "Start shift ▸" button on the taskbar until the shift starts | Desktop.tsx |
| The builder's Back/Continue row sticks to the bottom of the view | ReactorBuilder.tsx |
| The player's intro lines say "YOU:". Names appear at once and are silent; only the speech types | IntroScreens.tsx, ChatterLine.tsx (`lead`) |
| A small E keycap is drawn over the person's head or the thing E will use | render.ts (`drawUseKey`) |
| The prompt uses the names the story uses: Meet Mabel, Greet Elena, Meet Holt | nearLabel.ts (`nearPrompt`) |
| A person in reach takes E from an object when the player faces them; the prompt matches | nearLabel.ts (`npcOverObject`), GameApp.tsx |
| Choices show 1–3; number keys pick, Enter/Space/E pick the focused one, W/S move | ChoiceList.tsx, choiceKeys.ts |
| Mashing Space finishes the question, then stops at the answers. A confirm key only picks after 0.45 s without another press | ChoiceList.tsx |
| The lamp and vending machine moved just south of the runner. Their hit boxes are now their feet, not the whole picture | roomAtlas.ts, content.ts, corridor_candy.py, candy.json |
| The task card fades to 28% while the player is under it | GameApp.tsx (`fadeHudOverPlayer`), render.ts (`playerOnScreen`) |
| The game saves when a talk ends and on each room change, as well as once a minute | GameApp.tsx |
| Disabled buttons look disabled | styles.css |

Tests: scripts/feel-helpers.test.mjs (9) covers the choice keys, the names and the facing rule.

## For the owner to decide (not changed)

1. **The day-1 valve choice lands as a toast.** One press of P near the board resolves the day's moral beat:
   "You pull Elena in. Two sets of eyes." Elena never appears, and the clock jumps nine minutes. That logic is in
   sim.ts, which is frozen. A small card or a short scene here would make the choice feel like it counted.
2. **There are 45 screens before you can walk:** a badge, 7 builder steps and 37 intro lines. A "skip to the
   café" option on replays would help. So would moving one or two intro beats out into the first walk.
3. **The setup screen shows a build note:** "Region: Pending verification. No region is chosen in this build…"
   I suggest hiding the row until there is a region.
4. **Priya's builder line uses tool jargon:** "Depletion poisons k∞ and stamps OpenMC stubs." That is the
   tooling talking, not Priya. Changing it is a dialogue edit, so it needs your approval.
5. **The default design signs a falling core.** The verdict reads "Creeping down. k is 0.978, so the crowd
   shrinks." A player who accepts "this site" on every step gets a failing verdict on their first unit.
6. **Several hit boxes cover the whole sprite** (control-room cabinets, the reactor-hall props). None are on a
   main path now, but the same feet-only treatment would make every room feel less sticky.
