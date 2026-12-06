# Before pictures for the week's list (6 December 2026)

These pictures were taken on `main` at 36647ba, for `docs/grok/2026-12-06-week-brief.md`. They are what each step starts from.

## The pictures

| File | What it shows | Brief step |
|---|---|---|
| `look-breakroom-before.png` | The break room's Look. The CORE sign is cut off at the top right. | A1 |
| `contrast.txt` | The Parlor OS text check: every window at 1280×720 and on a 390×844 phone. It lists each piece of text under WCAG AA. | A2 |
| `design-window-verdict-invisible.png` | The Reactor Design window scrolled down. The sentence after VERDICT is cream on cream, so it can't be seen. | A2 |
| `win-design-1280.png`, `app-design-390.png`, `win-academy-1280.png`, `app-academy-390.png`, `win-control-1280.png`, `win-monitor-1280.png` | The windows that fail the check. | A2 |
| `desk-1280.png`, `start-1280.png`, `home-390.png` | The desk, the Start menu and the phone home screen, with today's one-colour icons. | A2, D |
| `plates-before.png` | The six painted plates as shipped: lake, alara, dt, culture, shuffle and export. | A3, C1, C2 |
| `plates-painted-sources.png` | The same six, as painted, before the 160×90 redraw. | A3, C1, C2 |
| `scenes-before.png` | All 20 crew scenes, outlined with what the talk screen covers. | B |
| `crew-together-vs-masters.png` | The café evening next to the eight face masters. | B3 |
| `snap-demo.png` | The new `--from` snap on two stand-in paintings. A place scene, with stamped words, snaps to 63 colours. A memory, graded to sepia, snaps to 14. | B |

The plates and Looks are 320×180, or 160×90 shown at ×2. The scenes are 320×180.

## How they were made

**Contact sheets.** `tools/artkit/contact_sheet.py`. The scenes sheet uses `--guides`. The masters sheet uses `--masters`.

**The window shots and `contrast.txt`.** `node tools/artkit/desk_shots.mjs OUTDIR http://127.0.0.1:8093/`.
- Setup uses labelled hooks: boot, finish the build, step into the parlor, and open the desk.
- Every window is then opened with real clicks: the Start menu on a 1280×720 screen, and the home screen on a 390×844 phone.
- `page errors: 0`.

**The snap demo.** `social_scenes.py`'s `--from` path, run into a scratch folder. The stand-ins are `reference/painted/plate_culture.png` and `plate_lake.png`. Both passed the painted-scene check: palette, colour count and locked mosaic.

## Checks on this branch

- **Scenes.** `python3 tools/roomkit/social_scenes.py --check` printed `ok 19`. It still repaints every code-drawn scene exactly. Its new painted-scene check passes on `crew-together`'s locked mosaic.
- **Social audit.** `node docs/audit/2026-11-28-social/social.mjs 1280x720` gave 90 PASS and 0 FAIL, with no page errors. It now takes `CC_URL`.
- **Plate redraw.** `pixelize.py plate_dt.png` rewrote only that plate's bytes, and its pixels were unchanged. `pixdiff.py --fix` caught the bytes-only rewrite and restored it.
- **Tests.** `node --test scripts/*.test.mjs` gave 558 tests, 558 pass.

## A check of the brief's fuel map

`fuel-maps.mjs` checked all 1680 quarter-symmetric 12/12/12 loadings against `shuffleModel.ts`. Its output is `fuel-maps.txt`. 240 of them pass at 4.5 %. The map in C2 has every twice-burned assembly on the rim and no fresh fuel on the rim, and it has eighth-core symmetry. It gives Fq 1.479 and rim share 0.375.
