# Art revamp: the rest of the game up to the café and the story plates (brief for Grok, 30 November 2026)

From C, for the owner to send. This is the revamp C started and didn't finish:
- **Done by C:** Mabel's café painted as the showpiece room. The note at the time read: "The café is the target look; tell me which room is next."
- **Done by Grok:** the talk faces and the story plates.

What's left is everything else that is still the old room kit, or a pixelized AI painting.

**Base:** `c/art-tidy`. **Work on:** `g/art-revamp`. **PR into:** `c/art-tidy`.

## Paste this to Grok

> Read `docs/grok/2026-11-30-art-revamp.md` on `c/art-tidy` and do it in order. Branch `g/art-revamp` from `c/art-tidy` and open the PR into `c/art-tidy`. The owner allows Imagine for the pictures this brief lists. Record that in `docs/OPEN-QUESTIONS.md`, and add each picture set to the Steam AI disclosure in `docs/decisions-pending.md`. Do step 1 (Control) first, push it, and stop for the owner's look before steps 2–5.

## Where things stand

- **Keep as they are:**
  - **The talk faces** (DS Gen 4 set, PR #30) read now. The owner is choosing the default; it isn't part of this brief.
  - **The story plates:** the five ending cards and `crew-together`. They are the look the rest should match: outlined, warm, the cast's colours, 320×180.
  - **Mabel's café** (`tools/roomkit/cafe_candy.py`, `public/art/rooms/cafe/candy*.png`) is the room standard. That means:
    - painted on the room's own collision;
    - a 1 px `#3b2318` outline around objects;
    - flat colour in steps;
    - light from the window;
    - a light map and a shade map over the room (`ROOM_LIGHT` in `src/game/cafeLife.ts`).
  - **The overhead walkers.** The owner likes them as they are. Don't touch any `*_walk4.png` or the other sprite sheets.
- **`c/art-tidy` stored away every picture the game doesn't use** (`reference/unused-public/README.md`). Everything left in `public/` is either shown by the game or read by a tool. So:
  - **Replace pictures in place:** same file name, same pixel size. Then the game picks them up with no code change, except the room atlas lists in step 1.
  - Don't bring anything back from `reference/unused-public/`. It's there as reference only.
- The rules are `tools/artkit/STYLE-STANDARD.md`, sections 2 and 3: native pixels, integer scale, the outline, flat 3-tone shading, and no dithering, gradients, glow or blur.

## The work, in order

### 1. Control room to the café's standard (then stop for the owner)

Control first: it's where the shift is spent, and its still (`control_plate.png`) has a garbled face.

- Write `tools/roomkit/control_candy.py` on the pattern of `cafe_candy.py`. Same room, same collision: every solid in `ROOMS.control` (`src/game/content.ts`) stays exactly where it is. The board (Board A), the console, the chair, the cabinet, the valve and its pipe, the doors and the interact spots don't move.
- **The shell is 352×256.** Write `public/art/rooms/control/candy.png` (the shell at 0,0 and the stamps packed to its right) and `candy.json`. If you paint light, also write `candy-shade.png`, `candy-lamps.png` and `candy-window.png`.
- **Point the game at it:**
  - `ROOM_ATLAS.control` in `src/game/roomAtlas.ts` takes its `src` and stamps from `candy.json`, as the café's does.
  - If there are light maps, add a `ROOM_LIGHT.control` entry. The room has no window to the sky: its light is the board, the lamps and the ceiling panels.
- **Imagine, if it helps:**
  1. Use image-to-image, with the current shell render as the layout reference (`python3 tools/roomkit/render_rooms.py`, or a screenshot at ×1).
  2. Key the result, scale it to native size and snap it to `PAL` (`src/game/palette.ts`) plus the room's own ramps.
  3. Clean it by hand at native pixels.

  The layout is the collision's, not the model's.
- **Check:**
  - **Walk test.** Walk the whole room with real input at 1100×720 and 390×844. Nothing should be drawn where you can walk, and nothing you see as solid should be walkable. Every interact prompt should appear on the thing it names.
  - **Screenshots.** Before and after, at both sizes, in `docs/audit/2026-11-30-art-revamp/control/`.
  - **Blind read.** Show the after shot with no label. Someone should name the room and find Board A.

### 2. The other rooms, one commit each

Same method and checks as step 1. Shell sizes are from each room's `atlas.json`.

| Room | Shell | Keep exactly |
|---|---|---|
| corridor | 384×256 | the hall runner drawn in code (`drawHallRunner`); a door at every exit |
| engineering | 352×256 | Priya's bench and drawings |
| breakroom | 288×224 | the three stamps |
| parlor | 384×256 | all twelve cabinets as stamps, each keeping its `kind` (`cab_catch` … `cab_floor`): the arcade opens by kind |
| maintenance | 352×256 | the LOTOTO cabinet (`cab_lototo`) and the valve run |
| reactor | 352×256 | leave the vessel and the main pipes empty: `render.ts` draws them in code (`HALL_REDRAWN`: `core`, `pipe_run`, `pipe_corner`, `pipe_v`) for the site's own reactor type, with the Cherenkov blue |
| gate | 1536×640 | the season tint goes over the lot (`render.ts`), so paint it in neutral daylight |

### 3. Re-bake what is made from the rooms

- **The intro tableaux:** `public/art/intro/scene-*.png`, nine pictures (`scene-control-colt` included), 320×180. Use `tools/artkit/scenes.py`, so the walkers stay the game's own.
- **The room stills:** `public/art/gen/stills/<room>_plate.png` and `cafe_plate.png`, 80×48. Keep 80×48, because the room cards use them too. They should read as the room at a glance, with no garbled faces.
- **The room cards:** `public/art/gen/stills/glimpse_<room>.png`, 48×32, from the new stills.

### 4. The social scenes, in the story plates' style

- The pictures:
  - six flashbacks: `public/art/scenes/flash-*.png`;
  - six evening visits: `home-*.png`;
  - seven close scenes in a meaningful place: `place-*.png`.

  All are 320×180. Redraw them as you did `crew-together`, from the face masters and the cast's colours. Each keeps the place and the moment its title and lines in `src/game/socialPlaces.ts` describe ("Supper at Mabel's", "Tommy's garage" …).
- Then re-make each one's locked silhouette in `public/art/scenes/locked/` with `tools/roomkit/social_scenes.py`'s locked pass, as you did for `crew-together`.

### 5. The stills that are still pixelized AI paintings

Redraw these at 320×180 in the plates' style. Keep the content their captions in `STILLS` (`src/game/content.ts`) describe:
- `plate_lake.png`: "Lake Master / The stack is still breathing" (also the north window);
- `plate_culture.png`: "Just Culture", and the mural "Catch > heroics": two people, one clipboard, the catch shared;
- `plate_alara.png`: time, distance, shielding;
- `plate_dt.png`: hot leg out, cold leg home;
- `plate_export.png`: a teaching letter to a code;
- `plate_shuffle.png`: burned fuel toward the rim, fresh scattered inside.

One picture is missing altogether. **Mabel's board** (`STILLS.scores`, "Chalk and high scores. The parlor remembers.") borrows a 48×32 café thumbnail. Draw `plate_scores.png` (320×180, her chalk scoreboard in the parlor), and point `STILLS.scores` at it in `content.ts`.

## Leave alone

- The walkers and every sprite sheet.
- The talk faces: the owner is picking.
- **Every computed drawing:**
  - the Academy diagrams;
  - the plant cutaways and loop schematics;
  - the bench schematic;
  - the reactor hall's vessel and pipes.

  These are drawn by code so the physics stays right.
- The flat teaching cards (`plate_period`, `plate_delayed`, `plate_six`, `plate_xenon`, `plate_doppler` and the other 160×90 cards). They are diagrams, not paintings.
- The Night Watch camera pictures (`public/nightwatch/`). They are photoreal on purpose, and a separate decision.
- The frozen files: `src/game/sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts`, `DelayGame.tsx`.

## Contract for every picture

- **Same file name and pixel size,** PNG, alpha 0 or 255 only. The only exceptions are the new `candy*` room files and `plate_scores.png`.
- **Palette:** `PAL` plus each room's own ramps. Outline `#3b2318`; no pure black or pure white (use `#fff8e4`).
- **No baked text** except signage that reads at native size. No brands or logos, and no real people.
- **Clean:** no stray single pixels and no noise. (`control_win.png` was a downscale that read as noise; it's in `reference/unused-public/` now.)

## Before each push

- The full test suite is green.
- **Real-input check.** Walk any changed room, or open any changed still (`openStillId` is fine as labelled setup). Check at 1100×720 and 390×844, with no console errors and no missing files.
- **Evidence** in `docs/audit/2026-11-30-art-revamp/`:
  - before and after per room;
  - one contact sheet of every new picture;
  - the blind reads.
- **The Steam AI disclosure** in `docs/decisions-pending.md` has one line per picture set: what the model drew, and what was cleaned by hand.
