# The week's list, step by step (brief for Grok, 6 December 2026)

From C, for the owner to send.

- **Base:** `main`, at or after the commit that added this file. That commit also added the tools this brief uses.
- **Work on:** `g/week-1207`, a new branch from `main`.
- **PR:** open one PR from `g/week-1207` into `main` when Part A is pushed. Push Parts B to D to the same branch.
- **Order:** A, B, C, D, top to bottom. Do not skip ahead.
- **Stops:** stop after the first batch of Part B, and at the end of Part D. Push, say you've stopped, and wait. Don't stop anywhere else unless a step tells you to.

Every step below says four things:
- what to change;
- how to change it;
- how to check it;
- what "done" looks like.

Do every check. Paste each check's output into the evidence folder. Never mark a step done from memory, and never say a check passed without its output in the repo.

The "before" pictures and reports for everything in this list are in `docs/audit/2026-12-06-week-brief/`. Open them before you start.

---

## 0. Rules for every step

1. **Frozen files.** These five files may be read, never edited:
   - `src/game/sim.ts`
   - `src/game/shuffleModel.ts`
   - `src/game/schematicMath.ts`
   - `src/game/save.ts`
   - `src/game/DelayGame.tsx`

   Progress goes in save flags, never in `save.ts`.
2. **Words stay as written.** Don't change any of these:
   - the captions in `src/game/content.ts` (`STILLS`);
   - the alt texts and captions in `src/game/socialPlaces.ts` (`BACKDROPS`);
   - dialogue;
   - teaching text.

   Changing a `?v=` tag on a picture path in `content.ts` is allowed. If a picture can't match its words, stop that step and say which picture and why. Don't change the words to fit the picture.
3. **No lettering from a model.** An image model misspells. Proof: `plate_culture.png` reads like "CATCH HOT HEARIES". Paint every sign, tag, board and screen blank. Then stamp the words in the game's 3×5 pixel font with code:
   - `WORDS` in `tools/roomkit/social_scenes.py` for the crew scenes;
   - `STAMP` in `tools/artkit/pixelize.py` for the plates (A3 adds it).

   Tally marks and squiggles that stand for handwriting are fine. Letters and digits are not.
4. **AI disclosure.** Every picture an image model touched gets an entry in `docs/decisions-pending.md`. Write it in the same form as the "Story plates (30 November 2026, Grok)" entry. Say:
   - which pictures (with their paths);
   - which model;
   - what you gave it as input (which face masters);
   - what was done afterwards: the snap, words stamped, any hand fixes.

   One entry per batch is enough. If a step used no model, its commit message says "no model".
5. **Evidence.** Everything goes under `docs/audit/2026-12-07-grok-week/<step>/`: contact sheets, check outputs, screenshots and test output. Commit it with the step.
6. **Before every commit,** run:

   ```
   python3 tools/artkit/pixdiff.py --fix
   ```

   It compares every changed PNG with `HEAD`, pixel by pixel.
   - Every line it prints as `pixels` must be a file this step meant to change. If it isn't, find out why before you commit.
   - It restores the `bytes only` files. Our bake tools rewrite files whose picture didn't change.
7. **Before every push,** run both of these, and paste both outputs into the step's folder:
   - `npm test`, or `node --test 'scripts/**/*.test.mjs'`. All tests must pass. There are 558 on `main` today, so the count must not fall.
   - `npx tsc --noEmit`, when the push changes any `.ts` or `.tsx` file. It must show no new errors compared with `main`.
8. **The game server.** Start the game the way you normally do. Every script below takes its address: `desk_shots.mjs` as its second argument, the social audit as `CC_URL=`. Write it as `$GAME` below (for example `http://127.0.0.1:8080/`).
9. **Test hooks are for labelled setup only.** For example, "boot to day 5" or "open the desk". Anything the step is checking is done with real clicks and keys. The scripts below already work that way.

### The tools (all on `main`)

| Tool | What it does |
|---|---|
| `python3 tools/roomkit/social_scenes.py --from PAINTING.png ID` | Snaps a painting into crew scene `ID`. It crops to 16:9 from the centre and box-samples to 320×180. Then it snaps every pixel to the scene palette: the face masters' colours, `PAL`, `#3b2318` and `#fff8e4`, at most 64 colours. A `flash-*` scene is graded to the sepia ramp instead. Then it stamps `WORDS[ID]` and writes `public/art/scenes/ID.png` and `public/art/scenes/locked/ID.png`. It keeps the painting under `reference/painted/scenes/`. `ID` must already be in `PAINTED`. |
| `python3 tools/roomkit/social_scenes.py --check` | Repaints the code-drawn scenes and compares them pixel by pixel. For painted scenes, it checks size, palette, colour count and the locked mosaic. `scripts/social-places.test.mjs` runs it. |
| `python3 tools/artkit/contact_sheet.py OUT.png FILES...` | One labelled sheet: file name, size and colour count under each picture. Options:<br>• `--scale N`<br>• `--cols N`<br>• `--guides` outlines what the talk screen covers on a 320×180 scene<br>• `--masters a,b` adds those face masters<br>• `--before DIR` puts the old version on the left |
| `python3 tools/artkit/pixelize.py NAME.png` | Redraws one painted plate from `reference/painted/NAME.png` onto the 160×90 grid and `PAL`, shipped ×2. `--check` fails if a plate is off `PAL`. |
| `python3 tools/artkit/pixdiff.py [--fix]` | Shows which changed PNGs really changed (rule 6). |
| `node tools/artkit/desk_shots.mjs OUTDIR $GAME` | Takes Parlor OS shots: the desk, the Start menu and every window at 1280×720, and the home screen and every app on a 390×844 phone. It writes `contrast.txt`, which lists every piece of text under WCAG AA. Text over a picture, and SVG text, are not scored: look at those in the shots. Refuelling Outage opens only during an outage, so the script reports it as locked. |
| `node docs/audit/2026-11-28-social/social.mjs 1280x720` | Plays all seven people with real clicks. It screenshots every crew scene as the talk screen shows it, and checks that each scene comes up on the right line. Run it from inside your evidence folder, because the shots go to the current folder. Set `CC_URL=$GAME`. It takes about 5 minutes. |

---

## 1. Setup

1. `git fetch`, then `git checkout -b g/week-1207 origin/main`.
2. Run the tests (rule 7). Save the output as `docs/audit/2026-12-07-grok-week/setup/tests-before.txt`. If anything fails on a clean `main`, stop and say so.
3. Start the game server. Confirm the page loads with no console errors.
4. Open every file in `docs/audit/2026-12-06-week-brief/`. Read its `README.md`. This is what "before" looks like.
5. Copy the current crew scenes somewhere outside the repo, for before/after sheets: `mkdir -p /tmp/scenes-before && cp public/art/scenes/*.png /tmp/scenes-before/`.

**Done when:** `tests-before.txt` is committed, and you have the before scenes copied.

---

## Part A — quick fixes (no image model)

### A1. The break room's Look cuts off the CORE sign

**What's wrong.** `public/art/gen/stills/look_breakroom.png` crops the top of the CORE sign. See `look-breakroom-before.png`: top right.

**How.**
1. Open `tools/artkit/scenes.py` and find `_look_origin()`. Every room but the lot uses `y0 = (H - LOOK_H) // 5`. For the break room, that starts below the sign's top.
2. Add a branch for `rid == 'breakroom'` that keeps the sign: use `y0 = 0`, or the largest `y0` that still shows the whole sign and its frame. Don't change any other room.
3. Bake the stills into a temporary folder: `STILLS_OUT=/tmp/stills python3 tools/artkit/scenes.py --stills`. Copy only `look_breakroom.png` into `public/art/gen/stills/`.
4. In `src/game/content.ts`, change `look_breakroom.png?v=look2` to `?v=look3`.

**Check.**
- Run `python3 tools/artkit/contact_sheet.py docs/audit/2026-12-07-grok-week/A1/look.png --scale 3 --cols 1 --before /tmp/before-look public/art/gen/stills/look_breakroom.png`. First copy the old one: `mkdir -p /tmp/before-look && git show HEAD:public/art/gen/stills/look_breakroom.png > /tmp/before-look/look_breakroom.png`.
- `pixdiff` shows `pixels` for `look_breakroom.png` only.

**Done when:**
- The whole CORE sign, its frame included, is inside the Look.
- No object is newly cut off at the bottom edge. If one is, say so in the notes.
- Only that file changed.

### A2. Parlor OS: text you can't read

**What's wrong.** Run `desk_shots.mjs` on `main` and it reports text under WCAG AA in six windows (`contrast.txt` in the before folder). The worst:

- **Reactor Design has invisible text.** These are cream `#f3e6d0` on the cream window:
  - the sentence after VERDICT (for example "Creeping down. k is 0.978…");
  - "Download OpenMC .py";
  - "Rebuild with the builder".

  See `design-window-verdict-invisible.png`. The kickers (`#b5a48c`) and "teaching proxy" (`#8a7864`) are also too pale on cream.

  The cause: these pieces use the dark-panel tokens inside a cream window. The tokens are `text-fg`, `.btn-ghost` and `.teach-kicker`, from `src/game/NuclearDesk.tsx` and the window that holds it.
- **Academy:** the subtle grey `#8a7864` on `#2e2821` is 3.45:1. It's used on the intro line, the lesson number buttons and other small text: 27 items in all.
- **Reactor Control:**
  - the gauge labels: Power, ρ, T-hot, T-cold, ΔT, and "Q = ṁ × cp × ΔT" (`#8a7864` on `#2a221b`);
  - "PWR" and "Hold the band" (leaf `#6b8f71`).
- **Plant Monitor:** the 9px hour labels, gold `#e8c450` on copperD `#8a4820`, are 4.11:1.
- **Radiation and NRC Regulations:** the copper `#c4783a` links on cream are 2.8:1.
- **Mabel's board** (`ScoresBoard` in `src/game/GameApp.tsx`; not a window, so not in the scan): "Teaching only. Holt reads the board." is `#6a4a32` on `#1a1410`, about 2.3:1.

**Colours that pass** (contrast ratio; AA needs 4.5 for normal text):

| text colour | on cream `#f3e6d0` | on dark `#2a221b` | on Academy `#2e2821` | on ink `#16110d` |
|---|---|---|---|---|
| ink `#16110d` | 15.2 | — | — | — |
| woodDark `#3a2818` | 11.4 | — | — | — |
| wood `#6a4a32` | 6.5 | — | — | — |
| goldD `#785018` | 5.8 | — | — | — |
| leafD `#3d5c44` | 6.1 | — | — | — |
| copperD `#8a4820` | 5.6 | — | — | — |
| cream `#f3e6d0` | ✗ | 12.7 | 11.8 | 15.2 |
| muted `#b5a48c` | ✗ 1.97 | 6.4 | 6.0 | 7.7 |
| leafL `#8cb094` | ✗ | 6.5 | 6.1 | 7.8 |
| gold `#c9a227` | ✗ | 6.5 | 6.0 | 7.8 |
| copperL `#e8a860` | ✗ | 7.6 | 7.1 | 9.1 |
| subtle `#8a7864` | ✗ 3.44 | ✗ 3.69 | ✗ 3.43 | ✗ 4.42 |
| leaf `#6b8f71` | ✗ 2.94 | ✗ 4.31 | ✗ 4.02 | 5.2 |
| copper `#c4783a` | ✗ 2.8 | 4.54 | ✗ 4.23 | 5.4 |

Also: cream on copperD is 5.6 (use it for the Monitor's hour labels).

**How.**
1. Run `node tools/artkit/desk_shots.mjs docs/audit/2026-12-07-grok-week/A2/before $GAME`. Its `contrast.txt` should match the one in the before folder. Keep this file: you need its text counts for the done check.
2. **Reactor Design.** Pick one of these two ways and say which in the commit:
   - **(i)** Give the cream window body a class that re-maps the CSS variables for that subtree to cream-safe colours from the table (`--color-fg`, `--color-muted`, `--color-subtle`, `--color-good`, `--color-accent`). Give the dark cards and the dark code block inside it a class that maps them back.
   - **(ii)** Change the colour class on each piece.

   Either way, **don't change the global tokens in `src/styles.css`.** The rest of the game uses them on dark panels, where they pass.
3. **Academy, Reactor Control:**
   - subtle `#8a7864` → muted `#b5a48c`;
   - leaf `#6b8f71` → leafL `#8cb094`.

   Change it where those windows use it, not globally.
4. **Plant Monitor:** the hour labels go cream on the copperD band.
5. **Radiation, NRC:** links go copperD `#8a4820` on cream. Keep the underline.
6. **Mabel's board:** that line goes muted `#b5a48c`.
7. Don't make text smaller, hide it, or remove it to pass. Don't change any words.
8. Run `node tools/artkit/desk_shots.mjs docs/audit/2026-12-07-grok-week/A2/after $GAME`.

**Check.**
- Compare `A2/before/contrast.txt` with `A2/after/contrast.txt`, line by line.
- Open `A2/after/win-design-1280.png`, `app-design-390.png`, `win-academy-1280.png` and `win-control-1280.png`, and look at them.
- Mabel's board: open it with real keys. Walk to MABEL.BOARD in the parlor and press E. Screenshot it into `A2/after/scores-board.png`.

**Done when:**
- Every window line in `A2/after/contrast.txt` says `0 under AA`, at 1280 and at 390.
- Every window's text-item count is the same as in `before`, or higher.
- `page errors: 0`.
- The Design shot shows the verdict sentence and both buttons, and the dark cards inside it still pass.
- The board's last line is readable in the screenshot.
- `tsc` and the tests pass.

### A3. The clipboard in `plate_culture.png` is misspelled

**What's wrong.** The painted source (`reference/painted/plate_culture.png`) reads CATCH NOT HEROICS. The shipped plate is redrawn on a 160×90 grid, and at that size the letters break. Now it reads like "CATCH HOT HEARIES". This plate is also the "Catch > heroics" mural (`mural_catch`). See `plates-before.png` and `plates-painted-sources.png`.

**How.**
1. Look first: `python3 tools/artkit/contact_sheet.py /tmp/culture.png --scale 4 --cols 1 public/art/gen/stills/plate_culture.png`. Find the paper's area on the 160×90 grid. A ×4 sheet of the 320×180 plate shows each grid pixel as 8×8.
2. In `tools/artkit/pixelize.py`, add a `STAMP` table: `{"plate_culture.png": [...]}`. Apply it inside `convert()`, after `quantize(...)` and before the ×2 `resize`, so it lands on the 160×90 grid. For `plate_culture.png`:
   - fill the lettered part of the paper with the paper's own colour (read it from the plate; it is on `PAL`);
   - stamp two lines, `CATCH NOT` and `HEROICS`, centred on the paper, in the 3×5 font. Import `GLYPH` from `tools/roomkit/scenekit.py`; add `tools/roomkit` to `sys.path`, don't copy the table. A letter is 3×5 and steps 4, so `CATCH NOT` is 35 wide.
   - use the brown of the plate's own chevrons;
   - keep the chevrons if they still fit.

   If the words don't fit on the paper at scale 1, don't shorten them. Stop and say so.
3. Run `python3 tools/artkit/pixelize.py plate_culture.png`, then `python3 tools/artkit/pixelize.py --check`.
4. In `content.ts`, change `plate_culture.png?v=beauty` to `?v=catch` on both lines (`culture` and `mural_catch`).

**Check.**
- Save a ×6 crop of the paper as `A3/paper-x6.png`, next to the same crop from `main`.
- `pixdiff`: only `plate_culture.png` has pixels changed.

**Done when:**
- Both words are spelled right, crisp, and inside the paper.
- `--check` passes.
- Nothing else changed.

**Push Part A. Open the PR.** Its body lists A1 to A3 with their evidence paths. Then carry on with Part B.

---

## Part B — the crew scenes

**Gate.** The image model may be used here only if the owner's message that sent you this brief says *"Imagine is approved for the crew scenes."* If it doesn't, skip Part B and go to Part C.

**Why.** Look at `scenes-before.png`. The 19 crew scenes are drawn by code from the room view: small chibi people seen from above. The scrapbook's last page, `crew-together`, is a painted plate with real faces. That's the look the owner liked.

But `crew-together` mixes people up. Compare it with the masters in `crew-together-vs-masters.png`:
- Holt wears Tommy's yellow hard hat, and nobody wears Tommy's overalls.
- The green-jumper woman has light skin and loose brown hair. Priya has brown skin, black hair in a bun, and earrings.
- Marcus's hair and beard are brown, not ginger.
- Jordan is in a red jersey with a white cross. His master wears a mustard polo with a teal stripe.

So: paint all 19 in that look, and repaint `crew-together`, with every person matching their master.

### B0. The rules for every scene

1. **What it shows.** Exactly what the scene's alt text says (the table below). Add nothing that contradicts it. Only the people in the table's People column may appear.
2. **Who's in it.** Each person matches their master in `tools/artkit/masters/` in face, skin, hair and clothes. Give the model those masters as reference images.

   | Person | Hair | Skin | Clothes | Carries |
   |---|---|---|---|---|
   | Mabel | grey, curly, up; glasses | fair | red cardigan, apron | copper kettle |
   | Holt | sandy-grey, swept back | fair | brown suit, white shirt, dark tie | clipboard |
   | Colt | grey hair, grey beard | fair | sage-green work jacket | white hard hat under his arm |
   | Elena | long, dark brown | olive | mustard coverall with a reflective stripe | clipboard |
   | Tommy | under a yellow hard hat | tan | navy bib overalls over a cream shirt, sleeves rolled | wrench |
   | Marcus | ginger hair, ginger beard | fair | rust sweater over a collared shirt | tablet |
   | Priya | black, in a bun; green earring | brown | green jumper | blue rolled drawings |
   | Jordan | dark, curly | tan | mustard polo with a teal stripe | coffee cup |
   | you | — | — | the dark hoodie from `public/art/plates/plate-finale-colt.png` | — |

   Notes on the table:
   - **You:** seen from behind or in profile, never a clear face. The player is everyone.
   - **Off-duty and young versions:** the hard hats, clipboards and props are their work selves. At home and in memories, keep the face, hair and skin, and change only what the scene needs. Young Mabel has dark hair (it went grey later). Marcus "in his first year as senior" has a shorter beard. Tommy at his kitchen table has no hard hat.
   - **Children** (Tommy's flashback): shown simply, from the side or behind.
3. **Where things go.** The talk screen covers parts of the picture. Run `contact_sheet.py --guides` on every scene. In scene pixels:
   - Faces, and the thing the scene is about, sit inside x 16–304 and y 16–104.
   - Nothing important sits under the talk box: x 76–244, y 107–163.
   - Nothing important in the top-left badges (x 4–68, y 4–20) or under SOUND ON (x 295–316, y 4–16).
   - The bottom 8 rows sit under the taskbar.
   - A 16:10 screen crops outside x 16 and x 304.
4. **The angle.** Eye level, waist-up or wider, like `crew-together` and the ending plates in `public/art/plates/`. Not the top-down room view.
5. **Plant spaces are real.** Anyone in a plant space (pipe gallery, pipe space, shop floor) wears a hard hat and safety glasses. A pipe space has insulated pipes, valve handwheels and floor drains, not cartoon pipes.
6. **Words.** No letters or digits painted by the model (rule 3). These are the only words, and the tool stamps them:

   | Scene | Words to stamp |
   |---|---|
   | place-mabel | `SAID OUT LOUD` heading the chalk wall |
   | crew-together | `SAID OUT LOUD` on the chalk wall behind them, if the heading is in shot |
   | place-marcus | `FW FLOW -1.3 PCT SINCE MAY` on the whiteboard (two lines if needed) |
   | place-priya | `1.38` on one printout, `1.36` on the other |
   | place-elena | `14` on the red valve's tag, `41` on the yellow valve's tag |
   | home-jordan | `OLD JOB` on the box |
   | flash-marcus, home-marcus | `9` in the corner of slide nine (its chart is drawn, not written) |

   Everything else stays blank, including the nameplates in place-holt. Six plates show a few dark marks, not letters. The last is plain, because the alt text says it's blank.

   Format: `WORDS['place-mabel'] = [(x, y, 'SAID OUT LOUD', '#fff8e4', 2)]`. That is the top-left of the first letter in scene pixels, a colour on the scene palette (`SEPIA` for a memory) and a scale. A letter is 3×5 times the scale. Put a 1px dark backing under light letters if they don't read.
7. **The palette.** The tool snaps every pixel. If a face goes muddy after the snap, fix it by hand at ×1 with colours already in the picture, then run `--check` again. Don't widen the palette.

### The scenes

| ID | What it must show (alt text) | People |
|---|---|---|
| flash-mabel | The old analog control room at night. A young Mabel stands at the console; a dented kettle steams on its hot plate. | young Mabel |
| flash-jordan | A locker room at two in the morning. One locker stands open and empty; a grocery bag sits on the bench. | none (or Jordan from behind) |
| flash-elena | A camper van in a dark car park before dawn. A flashlight glows in the cab; the child seat in the back is empty. | none, or Elena as a dim shape behind the flashlight |
| flash-tommy | A kitchen table with a small cake and torn comics paper. Tommy sits at it; a child stands beside him. | Tommy, a child |
| flash-marcus | A meeting room. Slide nine is on the screen. Holt sits at the table; Marcus stands by the screen. | Holt, younger Marcus |
| flash-priya | A dim pipe space. Priya shines a flashlight at a valve hidden behind a pipe, painted over. | Priya (hard hat, glasses) |
| place-mabel | The café at night. Mabel holds out a stick of chalk in front of a wall of tally marks headed SAID OUT LOUD. | Mabel |
| place-holt | A walnut board room at dusk, the plant's dome in the window. Seven places at the table; the last nameplate is blank. | none, or Holt standing at the window |
| place-elena | A pipe gallery. Valve 14 has a red handwheel, valve 41 a yellow one; 41's drain line runs to the sump. | none |
| place-tommy | The maintenance shop after hours. A lockout board full of locks with one empty peg; a new lock with a blank tag on the bench. | none |
| place-marcus | The board room in daylight. The whiteboard says FW FLOW -1.3 PCT SINCE MAY. | none, or Marcus at the board |
| place-priya | An engineering desk at night: two monitors with core maps, a desk lamp, printouts reading 1.38 and 1.36. | none, or Priya from the side |
| place-jordan | A bowling alley after closing. Only lane two is lit, freshly oiled. | none |
| home-mabel | A cottage kitchen at night. Mabel and you at the table with a teapot; an empty armchair by the window with a folded paper. | Mabel, you |
| home-jordan | A small flat with a brick wall and fairy lights. A crew photo on the wall; a taped box in the corner marked OLD JOB. | Jordan |
| home-elena | A family kitchen. A week's schedule on the wall, a half-packed lunchbox, a toy camper van on the table. | Elena |
| home-tommy | A garage workshop under one bare bulb. A child's bike upside down on the bench; keys on a hook by the door. | Tommy |
| home-marcus | A very tidy flat. A heat balance on the whiteboard, slide nine framed on the wall, a chess game mid-way. | Marcus |
| home-priya | A flat full of books. A plant drawing pinned up with red circles; big muddy boots by the door. | Priya |
| crew-together | The café after closing, the whole crew around two tables pushed together under the string lights, the chalk wall behind them. | Mabel, Holt, Elena, Tommy, Marcus, Priya, Jordan, you |

Notes:
- Where the table says "none, or …", either is fine. Pick one and say which.
- The crew photo in home-jordan is a small framed picture of the crew. Faces at that size are a few pixels; that's fine.
- A heat balance is boxes and arrows (core → steam generator → turbine → condenser) with no words. The "red circles" on Priya's plant drawing are circles, not words.

### How to make one scene (every scene, the same way)

1. **Paint.** Have the model paint the scene at 16:9 (1280×720 or larger) from the table row and B0. Give it the masters of the people in it. Ask for blank signs. Save the raw picture outside `public/`, for example `work/place-mabel.png`. It goes into `reference/painted/scenes/` in step 4.
2. **Mark it painted.** Add the ID to `PAINTED` in `tools/roomkit/social_scenes.py`.
3. **Snap it without words first:** `python3 tools/roomkit/social_scenes.py --from work/place-mabel.png place-mabel`.
4. **Find where the words go.** Run `python3 tools/artkit/contact_sheet.py /tmp/s.png --scale 4 --cols 1 --guides public/art/scenes/place-mabel.png` and read off the sign's coordinates. Add the scene's `WORDS` entry and run step 3 again. It rewrites the scene and keeps the painting in `reference/painted/scenes/`.
5. **Hand fixes,** if any (B0 rule 7). Then run `python3 tools/roomkit/social_scenes.py --check`. It must print `ok`.
6. **Sheet:**

   ```
   python3 tools/artkit/contact_sheet.py docs/audit/2026-12-07-grok-week/B/place-mabel.png --scale 3 --guides --before /tmp/scenes-before --masters mabel public/art/scenes/place-mabel.png
   ```
7. **Notes.** Add one block to `docs/audit/2026-12-07-grok-week/B/notes.md`, a line for each B0 rule. For example: `people: Mabel. Grey hair up yes, glasses yes, red cardigan yes. Faces inside y 16–104: yes (face at y 40–62).` Write "no" where it's no, and fix it before moving on. A "yes" must be something you can point at in the sheet.

### Batches

- **B1: the six memories** (`flash-*`). Then:
  - run the tests;
  - run the social audit (`cd docs/audit/2026-12-07-grok-week/B && CC_URL=$GAME node ../../2026-11-28-social/social.mjs 1280x720 > social-1280.txt`); it must be all PASS;
  - make one sheet of all six (`B/batch1.png`, `--guides`);
  - add the disclosure entry;
  - push.

  **Then stop.** The owner and C look at batch 1 before you paint the rest. That's the cheapest place to catch a wrong look.
- **B2: the seven places** (`place-*`). Same checks; push.
- **B3: the six homes, then `crew-together`.** Repaint `crew-together` last, with all eight people from B0's table and you. Take it out of `LEGACY` in `social_scenes.py` so `--check` holds it to the palette. It is also on the scrapbook's last page and in `Paintings.tsx`; nothing there needs changing. Same checks; push.

**Done when, for all of B:**
- 20 painted scenes, each with its block in `notes.md`;
- `--check` prints ok;
- the social audit is all PASS at 1280×720, and at 390×844 for Mabel (`390x844 mabel`);
- the tests pass;
- `pixdiff` shows only `public/art/scenes/` files changed, plus `reference/painted/scenes/` added;
- one disclosure entry per batch.

---

## Part C — two plates that teach the wrong thing

### C1. `plate_dt.png`: "ΔT with your hands"

The caption is "Hot leg out. Cold leg home. Hold twenty-eight to thirty-six." The picture is the lake view with a cooling tower venting an **orange** plume. At a nuclear plant, that reads as a fire. It shows nothing about ΔT.

**Draw instead:** an operator's hands at the control board. In front of them are two vertical indicators, T-hot with a red band and T-cold with a blue band, and between them a ΔT meter whose needle sits inside a green band. That's the band to hold. This is how an operator actually holds ΔT: from the board, like the T-hot, T-cold and ΔT readouts in the game's Reactor Control window. Use the warm painted look of `plate_export` and `plate_culture`. No sky and no plume. No digits or letters: the bands and needles carry it (rule 3).

**How.**
1. Paint it at exactly 16:9. `pixelize.py` box-samples to 160×90 without cropping, so another shape gets squashed. Use the model only if Part B's gate line was given. Otherwise draw it by code in `tools/artkit/` at 160×90 on `PAL`. Stop before shipping it if it doesn't hold up next to `plate_export`, and say so.
2. Save it as `reference/painted/plate_dt.png`; the old one stays in git history. Then run `python3 tools/artkit/pixelize.py plate_dt.png`, `python3 tools/artkit/pixelize.py --check` and `pixdiff`.
3. In `content.ts`, change `plate_dt.png?v=beauty` to `?v=dt2`.

**Done when:**
- A ×3 sheet (`C1/dt.png`, with the old one beside it) shows the board, both indicators and the banded ΔT meter.
- No orange plume.
- `--check` passes, and only `plate_dt.png` changed.
- If a model was used, a disclosure entry.

### C2. `plate_shuffle.png`: "Fuel as a map"

The caption is "Burned toward the rim, fresh scattered inside. Flat power leaks; peaked power burns. Fq is a personality." The picture is a grid of identical knobs. It isn't fuel.

**Draw instead, by code (no model):** the fuel shuffle game's own 6×6 map, showing a loading that passes:
- twice-burned fuel on the rim;
- fresh fuel scattered inside;
- each cell drawn the way the game draws it: its fuel tile (`public/art/gen/ui/fuel_F.png`, `fuel_1.png`, `fuel_2.png`) on its flux colour.

**How.**
1. Write `tools/artkit/shuffle_plate.mjs`. Bundle `src/game/shuffleModel.ts` with esbuild, the way `tools/artkit/room_proof.mjs` bundles `content.ts`; read it, don't edit it. Use this map. C checked every quarter-symmetric 12/12/12 loading against the model, and this is the best fit for the caption:
   - all 12 twice-burned assemblies sit on the rim;
   - no fresh fuel sits on the rim;
   - the fresh fuel forms a ring inside, around once-burned fuel in the centre;
   - it has eighth-core symmetry, as real cores are loaded.

   ```
   2 1 2 2 1 2
   1 F F F F 1
   2 F 1 1 F 2
   2 F 1 1 F 2
   1 F F F F 1
   2 1 2 2 1 2
   ```

   The script must confirm it with `fluxOf(map, 4.5)` (4.5 % is `DEFAULT_PLANT.enrich`) and `passes(flux, 3)`. It should print Fq 1.479 and rim share 0.375. Write the map, Fq and rim share to `C2/map.json`.
2. Draw the plate from that JSON (Python is fine) at 160×90 on `PAL`, written ×2 to `public/art/gen/stills/plate_shuffle.png`:
   - the grid centred on the cream panel of the shuffle window, with its dark border;
   - each cell the game's tile on the game's `heat()` colour (`src/game/FuelShuffle.tsx`), snapped to `PAL`;
   - the cell marks `F`, `1`, `2` in the 3×5 font are allowed (the game shows them); no other words.
3. Take `plate_shuffle.png` out of `PLATES` in `pixelize.py`, so it can't overwrite the new plate. Leave `reference/painted/plate_shuffle.png` where it is: it's reference.
4. In `content.ts`, change `plate_shuffle.png?v=beauty` to `?v=map`.

**Done when:**
- `C2/map.json` holds the map with Fq 1.479 and rim share 0.375, as the script printed them.
- A ×3 sheet shows the burned rim and the ring of fresh fuel inside.
- `pixelize.py --check` still passes on the plates left in `PLATES`.
- Only `plate_shuffle.png` changed among the pictures.

Push Part C.

---

## Part D — Parlor OS icons

**What's wrong.** The 26 app icons are one-colour 16×16 marks in `src/game/icons/glyphs.tsx` (`AppGlyph`). Several are hard to tell apart. The Settings icon is three bars. See `home-390.png` and `start-1280.png`.

**Goal:** each icon is a small coloured pixel picture you can name at a glance.

**How.**
1. **Allow colour.** Keep each glyph a 16-row list of 16-character strings, drawn at 32×32 (the `svg` stays `viewBox="0 0 16 16"`, so nothing else moves).
   - `.` is empty; every other character is a colour from a key at the top of the file, built from `PAL` (for example `c: PAL.cream`).
   - Render one `rect` per run of the same colour in a row, not one per pixel.
   - Keep `fallback`.
2. **Draw each icon:**
   - at most 4 colours plus a dark edge;
   - light from the top left;
   - filled shapes that read on the ink tile `AppIcon` draws behind them (`#16110d`). An outline-only shape disappears there.
3. **Subjects:**

   | App | Icon |
   |---|---|
   | settings | a gear (steel, cream highlight) |
   | music | a cassette tape |
   | design | a fuel assembly seen from the top: a square grid of rods |
   | control | a rod-control lever beside a red trip button |
   | outage | a crane hook lifting a fuel assembly |
   | monitor | a screen with a trend line |
   | nightwatch | a camera on a bracket under a crescent moon |
   | academy | an open book |
   | news | a folded newspaper |
   | radiation | the trefoil, magenta on yellow: wine `#704060` on goldL `#e8c450`, the US colours (10 CFR 20.1901). Three 60° blades and a centre disc, with the proper gaps. |
   | nrc | a document with a round seal |
   | results | a bar chart |
   | coremap | a small core map: dark rim, bright cells scattered inside (the same idea as C2) |
   | cam | a video camera with a red dot |
   | the cabinets: catch, fish, plot, horde, delay, golf, rods, pebble, bowl, phys, load | the subject on that cabinet's marquee in the parlor (`tools/roomkit/parlor_candy.py`) and on its game's first screen. Open each cabinet once and look. The parlor and the desk must agree. |
   | lototo | a red padlock with a tag (lockout/tagout) |
4. Make a sheet of all 26 at 32×32, ×4, on the ink tile: `D/icons.png`. Write a small script for it, or render the start menu and crop.

**Check.**
- Run `node tools/artkit/desk_shots.mjs docs/audit/2026-12-07-grok-week/D/after $GAME`. Look at `desk-1280.png`, `start-1280.png` and `home-390.png`.
- In `D/notes.md`, list any two icons that share an outline or a main colour, and redraw one of them.

**Done when:**
- 26 icons, each a different subject, none alike.
- `desk_shots` shows `page errors: 0`, and its contrast lines are still `0 under AA` from A2.
- `tsc` and the tests pass.

Push Part D. **Stop.** Post the summary below.

---

## When you stop: what to post

For each part, write:
- **What changed:** a list of files.
- **Evidence:** the paths under `docs/audit/2026-12-07-grok-week/`.
- **Checks:** the test count, and the `tsc`, `--check`, social audit and `contrast.txt` result lines, copied from the files and not retyped.
- **Model use:** which pictures, and the disclosure entry.
- **Not done or not right:** say so plainly. A known gap we can plan around. One we find later costs a round trip.

---

## Not in this list (for the owner)

- **The plumes in `plate_lake` and `plate_alara`.** The plume comes from a tall stack beside the cooling towers, and the plant has brick buildings. That reads like a coal plant. At a nuclear plant, the visible plume is water vapour from the cooling towers; the vent stack shows nothing. The lake caption says "The stack is still breathing." The owner decides whether to keep both pictures as they are, or to move the plume to the towers (keeping the caption).
- **Three decisions:** the talk-face default; approving the AI-drafted teaching text; and whether Imagine is approved for the crew scenes (Part B's gate).
- **Closing the old PRs:** #1, #20–#27, #29, #30 and #31.

---

## Addendum, 6 December, after PR #32: how to finish A3

Grok stopped at A3, as the brief said to: `CATCH NOT` is 35 pixels wide at the letter step, and the paper's lettered band is 33. C checked this and agrees.

**The fix: three lines, not two.** The words stay the same; only the line breaks change. C tried this on a scratch copy, and it reads cleanly at game size.

1. In `STAMP`, on the 160×90 grid:
   - fill x 64–92, y 53–85 with the paper colour `#e8a860`. That clears the old letters and both chevrons; the sign is now plain paper with words.
   - stamp `CATCH` at y 60, `NOT` at y 66 and `HEROICS` at y 72, each centred on x 78, in the chevron brown `#8a4820`.
2. The fill leaves a few dark pixels at the paper's left edge (x 59–63, y 70–84). They are left over from the old lower chevron. Paint those paper colour by hand, and don't touch the hand holding the board.
3. Then do A3's other steps as written:
   - run `pixelize.py plate_culture.png` and `--check`;
   - change the two `?v=` tags;
   - save the ×6 crop beside `main`'s;
   - run `pixdiff`.

A note for Part B: in the 3×5 font, `N` and `M` differ by one pixel. Where a scene's words include either letter (place-marcus: `SINCE MAY`), check the stamp at ×1 and stamp at scale 2 if there is room.

---

## Addendum 2, 6 December, after batch B1: what to redo

C reviewed the six memories against the masters, the alt texts and the talk screen. Two are right. Four need another go.

**First, merge `main` into `g/week-1207`.** It carries a fix to `social_scenes.py`: painted memories are now graded with **no vignette**. Without dither, the old oval falloff snapped into hard rings on a painting. It is plainest on Jordan's floor and around Mabel's console. That was C's tool, not your work. Then run `--from` again for **all six**, the two you keep included, so all six get the new grade.

| Scene | Verdict | What to do |
|---|---|---|
| flash-mabel | **Keep** | Young Mabel, the analog boards and the kettle on its hot plate are all right. Re-snap only. |
| flash-marcus | **Keep** | Holt and the younger Marcus match their masters. Re-snap only. Optional: slide nine is three empty boxes. Hand-draw a small chart in the middle box (two axes and a falling line, in a dark sepia step) so it reads as a slide. |
| flash-tommy | **Redo** | **The man is Colt, not Tommy.** He has grey hair, a grey beard and a sage-green jacket, which is Colt's master. Tommy (see his master) has short dark-brown hair, is clean-shaven, has tan skin and a square jaw, and is in his thirties. At home he wears the cream shirt with rolled sleeves, and no hard hat. Also missing: the **torn comics paper** from the alt text. Paint a torn sheet of comic-strip paper beside the cake: coloured panels, blank speech balloons, no letters. |
| flash-priya | **Redo** | The alt text's point is a valve **hidden behind a pipe, painted over**. Here the handwheel is in plain view and has its own colour. Put a pipe in front of the valve so only part of its handwheel shows past the pipe's edge, painted over in the same colour as the pipe. The flashlight beam is what finds it. Priya, the hard hat, the glasses and the floor drain are right; keep them. |
| flash-elena | **Redo** | A cargo van on pure black. The alt text asks for a **camper van** in a **dark car park before dawn**. Paint it in the same pixel-painted style as Mabel's: <br>• a camper van (side windows with curtains, a roof rack or pop-top); <br>• a car park (painted bay lines on the tarmac, one lamp post); <br>• the first grey-blue light low in the sky; <br>• a toddler's car seat (high sides, harness) visibly empty in the back window; <br>• Elena as a dim shape behind the flashlight, as now. |
| flash-jordan | **Redo** | The content is right, but the picture is a flat vector render, not the painted pixel style of the others, and nothing says two in the morning. Repaint it in the style of Mabel's and Marcus's: <br>• harsh overhead fluorescent light, one tube out; <br>• one locker open and empty; <br>• the grocery bag on the bench. <br>Keep the composition: the bag and the open locker sit above the talk box now. Your "not right" note was wrong: in the shipped picture and your own 1280 shot, the bag is at about y 40–68. |

**A gap in the B0 table, C's mistake:** Tommy's row gave his hard hat but not his hair. His row should read: short dark-brown hair, clean-shaven, tan skin, square jaw; cream shirt, sleeves rolled; navy bib overalls; yellow hard hat at work.

**A change to the notes, for every scene from here on:** for each person, copy their B0 row, then mark each item yes or no against the painting. Tommy's note read "Grey hair, grey beard, sage jacket". That describes the painting, and it is Colt's row, not Tommy's. Copying the row first catches that. Measure positions from the shipped PNG, not from an earlier version.

When the four redos and the two re-snaps are done, run the batch checks again (tests, `--check`, the social audit, `batch1.png` with `--guides`), update the disclosure entry, push, and stop again.

---

## Addendum 3, 6 December, after "B1 again" (ccdc901)

Good: the merge, the re-snaps and the disclosure entry. Every person's note now copies their row first, which is what caught Tommy. Tommy now matches his master, and Elena's scene is right in every part. Mabel's stays as kept.

The problem: **four notes say things the pictures don't show.** C opened each one at ×4:

| Scene | The note says | The picture shows | What to do |
|---|---|---|---|
| flash-priya | "the small arc that shows is the same colour as the pipe" | No handwheel at all. The beam lands on a plain pipe. The valve was removed, not hidden. | Put the valve back, half-hidden. Draw it by hand on the snapped PNG at ×1, on the sepia ramp: the top third of a handwheel (an arc, two spokes and a hub, about 10–14 px wide) showing above the near pipe, inside the beam, in the pipe's own colour, with two or three short paint drips over it. Keep the rest of the picture. |
| flash-jordan | "one tube dark" | Both tubes lit. The brush-stroke texture also snaps to mottled noise, unlike Mabel's and Marcus's. | Paint it again in pixel-art style. Give the model `reference/painted/scenes/flash-mabel.jpg` and `flash-marcus.jpg` as **style references**, along with the scene text, so the style matches. Keep the composition you have (the bag and the open locker high, the bench across). Make one tube dark. |
| flash-marcus | "the middle box has a hand-drawn chart" | A right triangle above the boxes, beside the 9, outside the middle box. | Remove the triangle. Inside the middle box, draw an L of two axes and a falling line of 4–5 points, 1 px, in `#1c120c`. |
| flash-tommy | "the torn paper is a comic" | An unbroken comic book that Tommy is reading. The alt text says *torn comics paper*: a present wrapped in the comics pages and torn open. The bottom 45 % of the painting is also one flat colour: the scrapbook and the phone show it whole, and it looks unfinished. | Edit this painting (image to image): replace the comic book in his hands with torn comics-page wrapping paper (coloured panels, blank balloons) beside the cake, and his hands on the table. Paint the table top and the floor down to the bottom edge instead of the flat band. Keep Tommy and the child as they are. |

**Two new rules for every scene from here on:**

1. **Show it with a crop.** Every claim in a note about something in the picture (a valve, a tube, a word, a chart, an object from the alt text) gets a ×4 crop of the shipped PNG, saved as `B/crops/<scene>-<thing>.png` and named in the note. If you can't crop it, it isn't there: mark it "no".
2. **Don't pad.** If a subject sits too low for the talk box, ask for a wider shot, or extend the room (table, floor, wall) to the frame's edge. Never leave a flat band of one colour.

Then run the batch checks, push and stop, as before.

---

## Addendum 4, 11 December: batch B1 accepted; run the rest to the finish

**B1 is accepted.** Mabel, Jordan, Elena and Priya are done. The crop rule worked: Jordan's dark tube and Priya's half-hidden valve both show in your crops. Two small fixes, both by hand on the shipped PNGs:

- **flash-tommy: the cake is gone.** The torn comic paper now sits on the plate where the cake was (your own `crops/flash-tommy-paper.png` shows it). Put a small cake back on the plate, and move the torn paper beside the plate.
- **flash-marcus: the chart is still outside the middle box.** It sits in the gap between the middle box and the right one, at about x 219–229. The middle box's inside is about x 186–215, y 58–77. Move the chart inside it with 2 px to spare. If it doesn't fit, delete it; slide nine reads without it.

### The new way of working: no stops between parts

Grok has pushed nothing since 7 December. Each "stop and wait" cost days, so that ends here. Work through every remaining part in this order, **without stopping**:

**B1 fixes → B2 (7 places) → B3 (6 homes + crew-together) → C1 → C2 → D.**

- **Push after each part.** C reviews each push while you carry on. If C finds a problem, it will be added as a new addendum. Read the brief's end on `origin/main` before each part starts.
- **Review your own work, in place of C's round trip.** After snapping each scene, open it at ×4 and crop every must-show item from its alt text and every person's B0 row. If a must-show item is missing or wrong, redo the scene. Do this at most **twice**. After that, log it under "Known gaps" in `B/notes.md` and move on. Don't stop.
- **Stop only for these:**
  1. the end of Part D;
  2. a test you can't make pass within 30 minutes (push the work, say which test);
  3. anything that would need a frozen file or a change to words.
- **Use the waits.** C2 and D need no image model. While an image is generating, or between scenes, work on C2's map script and D's icons. Keep each part in its own commit.
- **Ask the model for two or three paintings per scene,** with the kept memories as style references: `reference/painted/scenes/flash-mabel.jpg`, `flash-marcus.jpg` and `flash-jordan.jpg`. Pick the best against the scene's checklist. Several candidates cost less than a redo.
- **If you can run tasks in parallel,** split by files, not by steps:
  - one task on the crew scenes (`public/art/scenes/`, `social_scenes.py`);
  - one on the plates (`pixelize.py`, `public/art/gen/stills/`, `tools/artkit/shuffle_plate.mjs`);
  - one on the icons (`src/game/icons/glyphs.tsx`).

  Only the main task edits `content.ts` (`?v=` tags) and `docs/decisions-pending.md`, so nothing conflicts.

### When D is done: a finishing sweep

Do this with any usage left, and push it as its own commit:

1. **Phone check.** Run the social audit at `390x844` for all seven people, not only Mabel: `CC_URL=$GAME node ../../2026-11-28-social/social.mjs 390x844 <person>`. List any scene whose main subject is too small to make out on the phone.
2. **Scrapbook check.** Open the scrapbook with real clicks after a labelled save-flag setup that earns every page. Screenshot each page and each locked mosaic.
3. **Window check.** Run `desk_shots.mjs` once more. Every window line must still say `0 under AA`, with `page errors: 0`.
4. **Broken pictures.** Run `CC_URL=$GAME node docs/audit/2026-11-30-art-tidy/crawl.mjs crawl.json` from your evidence folder and confirm no picture fails to load.

Then post the "When you stop" summary once, for all parts, with a "Known gaps" list.
