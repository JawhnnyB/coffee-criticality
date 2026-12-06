# Everything merged into main, 6 December 2026 (Claude)

Main had not moved since 28 November. This merge brings in the two stacks that were waiting, and two stray doc-only branches.

- **The live plants** (`c/plant` → `c/bwr` → `c/msr` → `c/pebble`): the PWR, BWR, MSRE and HTR-10 boards in the Reactor Trainer. They came in as a fast-forward.
- **The art stack** (`g/art-revamp`, PR #31): it carries `c/room-proof`, `c/art-tidy`, `g/talk-faces` (PR #30) and `c/social`. That is:
  - the talk faces and the story plates;
  - the image tidy;
  - all nine rooms repainted, with room life and solids on the paint;
  - the rebaked intro tableaux, room cards and full-screen Looks.
- **The doc-only branches:**
  - `c/crew-outage-1118`: `docs/ROADMAP-VALUE.md`;
  - `c/site-fix-1118`: Grok's note `reviews/PR-29.md`.

The only conflict was `docs/decisions-pending.md`, where both stacks had appended sections. Both are kept, the live plants first. None of the frozen files (`sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts`, `DelayGame.tsx`) changed.

## Checks on the merged game

- **Tests:** 558/558 (`tests.txt`).
- **Typecheck:** clean on the game's main files (the board, the rooms, the render, the content and the live plants).
- **Real-input playthroughs:** the four live-plant audits, re-run unchanged against the merged build, at 1280×900 and 390×844:
  - PWR 22/22 at both sizes;
  - BWR 19/19 at both;
  - MSRE 21/21 at both;
  - HTR-10 28/28 at both.
- **Picture crawl:** `docs/audit/2026-11-30-art-tidy/crawl.mjs` ran across the menu, the intro, all nine rooms, 40 stills, a talk with each person, the Academy, the desk apps, the cabinets, the bench and the ending. It requested 156 pictures, with no missing files and no page errors (`crawl.json`).

## Still open

- PRs #30 and #31 point at side branches (`c/social`, `c/art-tidy`). Their work is now in main, so they can be closed.
- The older PRs #1, #20–#27 and #29 come from before the 14 November history reset, and can't be merged any more.
- The owner's decisions in `docs/decisions-pending.md` still stand:
  - the default talk faces;
  - the AI-drafted teaching text for the four live plants;
  - image generation for the crew scenes.
