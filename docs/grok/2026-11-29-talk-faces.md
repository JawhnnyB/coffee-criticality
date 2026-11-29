# Brief for Grok: the talk faces (for the owner to start Sunday 29 November 2026, afternoon)

You are G. The owner wants new **talk faces**: the portrait beside the talk box when someone speaks. Claude built the system that shows and animates them. Claude's procedural art for the faces was not good enough, and the owner has put the art in your hands. Read `docs/CROSS-REVIEW.md` and `docs/GROK_HANDOFF.md` first. They still apply.

## 0. Scope, in one line

Replace the face **images** only. Do not touch the overhead walking sprites (the owner likes them), the rooms, or any code except where section 6 says so.

## 1. Branch

- Start from `origin/c/social`, not `main`. That branch has the face system (`src/game/AnimeFace.tsx`, the **Talk faces** setting, the sheet layout and the tests), and it isn't merged yet.
- Work on `g/talk-faces`.
- The frozen files stay frozen: `src/game/sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts`, `DelayGame.tsx`.

## 2. The style

The owner's latest ask: **"a version that looks like Gen 4"**. That means DS-era Pokémon trainer sprites (Diamond / Pearl / Platinum battle portraits). Use it as a *style* reference only. These are our own characters, so copy no Pokémon character, pose or outfit.

- 80×80 frames, transparent background.
- **At most 15 colours plus transparency in each frame.** The tests check this.
- Waist-up, a slight three-quarter turn, grown-up proportions. Not chibi: the head is about a third of the frame.
- Hand-placed pixel clusters, with no anti-aliasing, no gradients and no stray single pixels.
- A dark outline (near black, coloured on the inside edges), and hard cel shading in 2–3 tones per material, lit from the top left.
- Eyes small but expressive (lash row, dark iris, one highlight), a nose shadow, a short mouth. The expression lives in the brows, lids and mouth.
- Each person holds their prop, like a trainer card.

Use your skills:
- `game-asset-core` with `game-character-consistency`;
- `generate2dsprite` (magenta `#FF00FF` background, then its chroma scripts) when the imagine tools are listed;
- then clean by hand at 80×80.

**Ask the owner before doing all eight:** do Mabel and Holt first (all six moods, all three frames), show them, and get a yes.

## 3. The cast

Hex colours are the ones their overhead sprites already use (`tools/artkit/cast.py` `SPEC`), so the faces match the people walking around.

| id | Who | Look | Colours | Prop |
| --- | --- | --- | --- | --- |
| `mabel` | Dr. Mabel Quinn, seventies, 40 years on the floor, runs the café. Warm, sharp, misses nothing. | Silver hair in a bun with a red hairpin, laugh lines, reading glasses on a bead chain. | hair `#cfc8bc`, top (cardigan) `#c8643c`, cream blouse, café apron | the dented copper kettle |
| `holt` | Holt, mid-fifties, the site director. Stands up when you come in; quiet, steady, hard to read. | Sandy side part greying at the temples, deep-set green eyes. | hair `#c8a878`, jacket `#a8764a`, white shirt, maroon tie `#a82a3a` | the agenda on a clipboard |
| `colt` | Colt, the second plant's director. Holt's build. | Silver hair, a short grey beard. | hair `#c8c0b4`, sage zip-up `#6b8f71`, open collar | a white hard hat under his arm |
| `elena` | Elena, late thirties, shift supervisor, always first in, single mum. | Dark brown ponytail with a red scrunchie, amber eyes. | hair `#6a4030`, mustard jacket `#d8a63a` with a reflective band | the lineup card on a clipboard |
| `tommy` | Tommy Reyes, maintenance lead, 28 years in. Dry; doesn't smile before ten. | Yellow hard hat, stubble, dark hair at the sides. | hair `#3a2a22`, cream shirt `#efe2c4`, navy overall straps | a big wrench; a little brass padlock somewhere |
| `marcus` | Marcus Hale, mid-thirties, senior engineer. Prickly, hardest on himself. | Copper hair, a trimmed beard, green eyes. | hair `#9e4a2a`, rust sweater `#c4603a`, white collar | a tablet showing a trend line |
| `priya` | Dr. Priya Sharma, early forties, core physics. Scuffed boots, spotless desk, kind. | Black hair in a low bun with a side part, a bindi, a teal earring. | deep skin, green sweater `#5aa04a` | a rolled blue blueprint |
| `jordan` | Jordan Peck, late twenties, floor tech, bowling captain. | Messy dark hair with one stray tuft, a big grin. | hair `#4a3028`, orange bowling shirt `#d08c30` with a teal stripe, a lane-two pin | a takeaway coffee |

More in `docs/characters.md`. The current placeholder art is in `public/art/ui/faces-gen4/` (and the anime set in `public/art/ui/faces/`); look at both. The owner said both fell short. `docs/audit/2026-11-28-faces/` has screenshots of the talk box.

## 4. Moods and frames: one sheet per person

Each line of dialogue has a mood (`src/game/content.ts` `Mood`). The face must show it.

| Row | Mood | Eyes | Brows | Mouth (idle frame) |
| --- | --- | --- | --- | --- |
| 0 | `even` | open | level | small closed smile |
| 1 | `warm` | happy closed arcs (^ ^) | raised | open laugh, a little blush |
| 2 | `soft` | half-lidded | inner ends up (concern) | small smile, blush |
| 3 | `wry` | one eye half shut | one brow up | smirk |
| 4 | `sharp` | narrowed | angled down to the centre | frown |
| 5 | `tired` | droopy, faint bags | sloping down | flat |

| Column | Frame |
| --- | --- |
| 0 | `idle`: the mouth as above |
| 1 | `talk`: the mouth open (a laugh for warm, an "o" or one-sided for the others) |
| 2 | `blink`: eyes shut (for warm, the same as idle) |

**The body, hair, prop and framing must be pixel-identical across all 18 frames.** The frames flip several times a second while someone talks, so anything else jitters. Paint one neutral master per person, then change only the eyes, brows, mouth and blush.

## 5. Files: exactly these, nothing else to wire

- `public/art/ui/faces-gen4/<id>.png`, one for each of the 8 ids above.
- Each is RGBA, **240×480**: 3 columns × 6 rows of 80×80, in the column and row order of section 4, with a transparent background.
- `AnimeFace.tsx` reads them as they are. In the talk box they show at 2× (160px), and the crew list and scrapbook show the `even` idle frame at 1×.

## 6. The only code to touch

- **Tests.** `tools/artkit/gen4_faces.py` painted the placeholders, and `scripts/anime-faces.test.mjs` checks the PNGs repaint pixel for pixel. Once your art replaces them:
  - remove that repaint check for the gen4 set;
  - keep the size (240×480) and ≤15-colours-per-frame checks;
  - either delete `gen4_faces.py` or put a note at its head that the PNGs are now the source.
- **The default.** If the owner says the DS faces should be the default, change `faceStyle()` in `src/game/frameRate.ts` so `ds` is the default. The **Talk faces** button on the pause page keeps the other set available.

## 7. Check it before you say it's done

1. `npm test`. Everything passes. On 28 Nov it was 474 tests.
2. Play it with real input:
   - Esc, then **Talk faces** on the pause page to switch to DS;
   - talk to the crew and click through;
   - every mood shows, the mouth moves while text types, the face blinks, nothing jitters between frames.

   `docs/audit/2026-11-28-faces/ds.mjs` does exactly this. Point it at your preview URL instead of `127.0.0.1:8093`.
3. Screenshots of the talk box at 1100×720 and 390×844 in at least warm, sharp and tired. Save them, with the script output, in `docs/audit/2026-11-29-talk-faces/`.

## 8. Record it

- **Steam AI disclosure.** AI-generated art counts toward it. Add an entry to `docs/decisions-pending.md` saying which images were generated and how they were cleaned.
- **PR.** Open it from `g/talk-faces` into `c/social`, with the template filled in. C reviews it.

## Done means

- Eight sheets in the right layout.
- Each person recognisable as their overhead sprite.
- The six moods readable at a glance.
- No frame jitter.
- 15 colours or fewer per frame.
- Tests green.
- An audit folder with screenshots.
- The owner has said yes to Mabel and Holt before the rest.
EOF
git add docs/grok/2026-11-29-talk-faces.md && git commit -q -m "Grok brief: the talk faces art, handed over from Claude

The owner put the face art on hold for Grok (Sunday afternoon). The brief sets
the scope (images only), branch (g/talk-faces from c/social), the Gen 4 / DS
trainer-card style, the cast with their sprite colours and props, the 6-mood x
3-frame sheet contract, the tests to adjust, the real-input check and the AI
disclosure record.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Ce2Jk4nEefyAaAitW7e5GU" && git push -q origin c/social 2>&1 | tail -1; git log --oneline -1