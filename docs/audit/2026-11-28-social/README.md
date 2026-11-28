# The crew's places: gift memories, close-scene places, homes (28 November 2026)

The owner asked: "Build everything you just suggested and in the order you suggested with every character you suggested. Use Mabel's coffee shop as the initial baseline to build the locations of each spot."

What was built, in that order:

1. **Gift memories (6).** When you give a toy, the line that names a memory fades into a painting of it. Three lines play over the painting, then the scene fades back to the room. Each painting is graded to sepia. The toy is put down during the memory and held up again after it. There is one for each of Mabel, Jordan, Elena, Tommy, Marcus and Priya.
2. **Close-scene places (7).** Each person's tier 3 scene now happens somewhere that means something:
   - Mabel: the café at closing, at the chalk wall.
   - Holt: the board room at dusk.
   - Elena: the pipe gallery before the lineup.
   - Tommy: the shop after shift.
   - Marcus: the board room the morning after.
   - Priya: her desk at night.
   - Jordan: the lanes after close.

   The hello happens in the room you're in. The scene is set in its place from its first line.
3. **Homes (6).** Once you're close and they have your gift, they ask you round. The invitation is said at work, then the evening plays at their place. Holt has no home visit, because he takes no gifts.

All 19 paintings are made by `tools/roomkit/social_scenes.py`, using `tools/roomkit/scenekit.py`. That kit is built out of the café painter (`cafe_candy.py`), so it uses the same:
- canvas and outline;
- palette;
- light from the top-left;
- cafe stamps: armchairs, monstera, floor lamp, pendants, bistro table;
- painted light in flat steps (a shade multiplied over the room and lamp pools screened on top).

## Evidence

`social.mjs` plays every person with real clicks on the talk box and its choice buttons. It reads what's on screen from the page: the backdrop's `data-backdrop`, its caption, and the held toy.

The hooks are used only for labelled setup:
- a fresh profile with all six toys already bought;
- boot to day 1;
- for the close scenes: day 5, trust as if earned (`setTrust`, new), and the tier 1 and 2 scenes marked heard;
- the flags Marcus's and Priya's close scenes wait for;
- `startTalk` to open each conversation, standing in for walking up and pressing E.

Results:
- `social-1280.txt`: **90/90 PASS** at 1280×720 for all seven people. All 19 paintings appeared in game, each loaded at 320×180 and on screen.
- `social-390.txt`: **16/16 PASS** on a 390×844 phone for Mabel's three. On a phone held upright, the painting sits whole at the top and the talk box sits under it. The caption moves into the talk box's header.
- `*-1280.png`, `*-390.png`: a screenshot of each painting as it first appears in game, taken after the fade.
- `highlights.png`: all 19 in-game screenshots on one sheet. In order:
  - row 1: memories (Mabel, Jordan, Elena);
  - row 2: memories (Tommy, Marcus, Priya);
  - rows 3–5: places, then homes.

Also checked:
- **Unit tests:** `scripts/social-places.test.mjs` (8 tests). They cover:
  - every painting exists at 320×180;
  - backdrop lookup;
  - where each memory goes in its gift scene;
  - every close scene is set in its place;
  - home visits wait for tier 3 and the gift, play once, and never for Holt;
  - the hints;
  - the art repaints the same, pixel for pixel.

  `scripts/floor-talk.test.mjs` now expects the gift scene to be three lines longer.
- **Full suite:** 464/464.
- **Typecheck:** clean.

Run it:

    node docs/audit/2026-11-28-social/social.mjs 1280x720
    node docs/audit/2026-11-28-social/social.mjs 390x844 mabel

Every new line of dialogue is AI-drafted and waits for the owner. See `docs/decisions-pending.md`, under "The crew's places".

## The scrapbook (added the same day)

`scrapbook.mjs` plays the scrapbook with real input:
- Esc, then the Scrapbook button.
- **Fresh profile:** 0 of 20 pages. All 20 are locked, and each says how to earn it.
- **Tommy's three earned by playing:** the memory shows NEW PAGE. The book then reads 3 of 20, Tommy is 3/3 COMPLETE, and his evening opens to read back what was said. Esc steps back from the page to the book.
- **The finale:** the other sixteen pages are put in as labelled setup, then Mabel brings everyone to the café. The book reads 20 of 20.

Results:
- `scrapbook-1280.txt`: 18/18 PASS.
- `scrapbook-390.txt`: 18/18 PASS.

Screenshots:
- `scrapbook-locked-*.png`
- `scrapbook-tommy-*.png`
- `scrapbook-page-*.png`
- `crew-together-*.png`
- `scrapbook-full-*.png`

Unit tests: `scripts/album.test.mjs` (5 tests). The full suite is 469/469.
