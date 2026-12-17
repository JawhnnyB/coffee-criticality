# C's review of `g/week-1217` (17 December 2026)

Grok did all six parts of `docs/grok/2026-12-17-next-brief.md`, and C merged them into `main` at `5d2a9ed`.

**Checks after the merge:**
- tests;
- typecheck;
- the owner's day-1 card line is on `main`.

Counts are in `checks.txt`.

## What was right

- **Part 0:** a careful re-review, judged from the game.
- **Part 1:** findings are specific, with the file, the line and a screenshot.
- **Part 2:** found that the intro camera only pans up and down (`introPaint.ts` reads only the second focus number, and ignores `zoom`).
- **Part 5:** stopped at the broken full bake instead of forcing it, and said why.
- **Across all parts:**
  - words were not changed;
  - only `focus` numbers were changed in `content.ts`;
  - no hit boxes changed;
  - no image model was used.

## What went wrong

1. **The merge missed a commit.**
   - Grok merged `c/day1-fixes` at `c8c0f03`. C had pushed `3b1219a` (the owner's day-1 card line) about 17 minutes earlier.
   - Grok's copy was from before that push. The review didn't check that the branch tip was still the commit it reviewed.
   - C merged `3b1219a` here.
   - New rule: fetch again right before a merge, and if the tip moved, review the new commits first.
2. **Tommy's IN SERVICE card floats.** See `wing-before-after-x5.png`.
   - It hangs in the air above the hand wheel, not on the valve.
   - It is wider than the pump.
   - Its left edge sits under the player's head, so the head cuts into the card and the "I" is half hidden.
   - The old tag hung on the stem. The card should too.
   - Given back to Grok.
3. **Elena's child seat reads as a sticker.** See `door-lot-bench-before-after-x3.png`.
   - The seat is painted on the van's side panel, so it looks like a decal, not a seat inside the van.
   - It needs a rear window to be seen through.
   - Minor. Given back to Grok.
4. **Week 2's cold open is C's mistake, not a game bug.**
   - C's brief said the cold open plays in week 2.
   - The game skips it on purpose for a returning crew (`GameApp.tsx`, the `RETURNING_FLAG` effect: "they've met you").
   - Grok logged it as friction 3 because the brief said otherwise.
   - Whether week 2 should open with the cold open is a question for the owner.

The door, the bench, the break room and the Board A plate read well.

## Findings that go to C (code), not Grok

From `1-stranger/stranger.md` and `3-phone/phone.md`.

**Needs no new words:**
- the phone builder's Continue below the fold;
- the end-of-day button below the fold at 375×667;
- the Esc map's 21 px room buttons;
- the mute covering headers;
- 9–10 px labels;
- Horde's canvas past the screen edge;
- the dose sticker losing to Tommy and only working from one tile;
- Holt sharing Board A's spot;
- Mabel's cup line never playing after an honest week (the gate, not the line).

**Needs the owner's OK on wording:**
- Friday's next step and the "Fuel shuffle desk" chip on a flux-map day;
- Holt's afternoon on day 4;
- the builder verdict "Creeping down. k is 0.978 … OpenMC stubs" (open since 12 December).
