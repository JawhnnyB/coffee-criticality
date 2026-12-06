# Talk faces with feeling (28 November 2026)

The owner likes the overhead sprites as they are. What was missing was emotion in the talk box: the faces never changed. They asked for the anime direction so the faces would animate and the game would feel more alive.

## What changed

The crew now have mood faces: Mabel, Holt, Colt, Elena, Tommy, Marcus, Priya and Jordan.
- **Art.** Each person has a 64×64 bust in their sprite colours (`tools/artkit/cast.py` SPEC), painted by `tools/artkit/anime_faces.py`. The style is anime: big eyes, a dark-topped iris with two highlights, heavy lashes, a shine on the hair, and blush.
- **One face per mood.** There is a face for each mood the dialogue already tags lines with:

| Mood | Eyes | Brows | Mouth | Extra |
| --- | --- | --- | --- | --- |
| even | open | neutral | small smile | — |
| warm | happy ^ ^ | raised | open laugh | /// blush |
| soft | half-lidded | worried | small smile | blush |
| wry | one eye half shut | one brow up | smirk | — |
| sharp | narrowed | crossed | frown | — |
| tired | droopy, with bags | — | flat | — |

  `all-moods.png` shows every person in every mood, in that column order.
- **In the talk box** (`src/game/AnimeFace.tsx`):
  - the face follows each line's mood;
  - the mouth flaps while the line types out, and the face blinks every few seconds;
  - each change of mood pops in: warm bounces, sharp shakes, wry tilts and tired sags;
  - an anime mark appears beside the face: sparkles (warm), a heart (soft), a vein (sharp) or a sweat drop (tired);
  - reduced motion keeps the right face and drops all the movement.
- **Everywhere else** the same faces are shown at rest: the crew list and the scrapbook.
- **You** keep the A-series face, because your look is customisable (hair, hoodie, glasses).

## Evidence

`faces.mjs` opens conversations with seven people (`startTalk` is the only hook, standing in for walking up and pressing E) and clicks through them. It reads the face's `data-mood`, `data-frame` and `data-emote` from the page.

`faces-1280.txt`: **17/17 PASS.**
- **With motion, over 150 lines:**
  - all six moods appeared;
  - the mouth moved while lines typed;
  - each mood showed its mark (or none);
  - the face's mood matched the line's on every line.
- **With reduced motion, over 97 lines:** the face held still, still showed the right mood on every line, and there were no page errors.

Screenshots:
- `talk-<mood>-1280.png`: the talk box in each mood.
- `crew-list-1280.png` and `scrapbook-faces-1280.png`: the faces at rest.

Unit tests: `scripts/anime-faces.test.mjs` (4 tests). They check:
- the sheet sizes;
- that the rows match `content.ts` `Mood`, in the painter's order;
- that the emotes exist;
- that the faces repaint the same, pixel for pixel.

## The DS trainer-card set (added the same evening)

The owner asked for a version that looks like Gen 4 Pokémon. `tools/artkit/gen4_faces.py` paints the same crew, in the same layout, the way DS-era trainer sprites are made:
- 80×80 frames;
- at most 15 colours plus transparency in each frame (the DS 16-colour limit, checked by the tests);
- waist-up, with grown-up proportions and smaller eyes;
- hard three-tone cel shading and a near-black outline;
- a trainer-card pose with each person's prop.

They're our cast in our colours. Nothing is copied from any game.

**How to see them.** On the pause page, the **Talk faces** button switches between the two sets. The choice is saved with the other settings (`cc.settings`), and anime stays the default. In the talk box the DS faces show at 2× (160px), on a pale panel with a blue-grey edge. Everything else works the same: the face follows each line's mood, the mouth flaps and blinks, the marks appear, and reduced motion keeps it still.

`ds-all-moods.png` shows every person in every mood. `ds-talk-<mood>-1280.png` shows the talk box in each mood.

`ds.mjs` (`ds-1280.txt`, **12/12 PASS**) plays it with real input:
- Esc, then the Talk faces button, which switches to DS;
- conversations clicked through: all six moods seen as DS faces at 160px;
- the switch back returns the talk box to the anime face;
- no page errors.
