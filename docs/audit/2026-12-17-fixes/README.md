# Fixes after Grok's review of `c/day1-fixes` (17 December 2026)

Grok's review (`docs/audit/2026-12-14-grok-review/review.md`) passed eight of the ten fixes and found two failures. C checked both against Grok's screenshots; both were real. C also fixed a third problem that Grok's note led to. All three are on `c/day1-fixes`, after Grok's review commit.

| Problem | Fix | Proof |
|---|---|---|
| **Marks hung beside the head.** The dark tag sat up and to the right of the head (`x + 8`), over the wall. | `drawEmote` (`src/game/pixel.ts`) centres the tag over the head, one row above it. | `mark-mabel-dots.png`, `mark-jordan-bang.png` |
| **The valve card ran off a phone.** At 390×844, Fetch Elena and Leave it were below the screen, so a tap on Leave it missed (branches.mjs: 23 PASS, 5 FAIL on Grok's machine). | On a phone the face goes small beside the title, the text steps down one size, and the card may use the screen's height. Desktop is unchanged. | `card.mjs`: all three calls are on screen with no scrolling at 390×844, 375×667, 360×740, 414×896 and 1280×720 (`card-*.png`). `branches.txt`: 28 PASS, 0 FAIL. |
| **A dash drew as "?"** ("MAINTENANCE WING ? HANG THE LOCKOUT RIGHT"). The 3×5 pixel font has no dash, so any character it lacks drew as "?". | `fontSafe` (`src/game/pxFont.ts`) turns dashes, curly quotes, the middle dot, the ellipsis and a few others into characters the fonts have, for drawing and measuring. | `brief-1280-d2.png`; unit test: every character of every day card and every beat card is in the fonts |
| **Holt's two-row line on the day card overlapped the line under it,** and day 3's and day 4's long list items ran off the card. Grok saw the line mid-typing and flagged it as cut off. | Holt's line starts two rows higher, and what is painted under it starts at row 158. Long items wrap inside the panel. On a phone, where the 12 px floor needs three rows, Holt's line sits on its own paper under the picture. | `briefs.mjs` for days 1–5 at 1280, 1920 and 390: the line ends at row 149 or 153, clear of 158. `brief-1280-d1..d4.png`, `brief-390-d3.png` |

## Re-run on this branch

| Check | Result |
|---|---|
| Unit tests | 594 pass (one new) |
| Typecheck | unchanged from `main` |
| `day1.mjs` | 44 PASS (`day1.txt`) |
| `branches.mjs` | 28 PASS (`branches.txt`) |
| `fixes.mjs` | 15 PASS (`fixes.txt`) |
| `fit.mjs` | 3 PASS (`fit.txt`) |

`playthrough.mjs` clicks the card's buttons by test id, so the card change doesn't touch it. Grok re-runs it in the review.

## For the owner

Day 1's card still says "You have seen their faces. Stand where they work." That was written for the old opening, where you met everyone before walking. Now you meet them as you walk into their rooms. The words are yours to change; a suggestion is in `docs/decisions-pending.md`.

**Update, 17 December:** the owner chose new words, and they are in: "Meet them where they work. See the shoes you have to fill." Screenshots: `brief-day1-line-1280.png`, `brief-day1-line-390.png`.
