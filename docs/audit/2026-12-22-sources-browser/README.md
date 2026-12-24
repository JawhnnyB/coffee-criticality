# Page numbers, readable words, and a browser inside the game (22 December 2026, Claude)

Owner's request: page numbers beside the numbers; every word readable, above all on the desktop; links that open inside the game in windows that can be adjusted.

## Page numbers

See [pages.md](pages.md).

## Readable words

- The body font was the main fault. Pixelify Sans draws B like G and draws 5 and 2 like S, so "2250 psia" read as "SSS0". Departure Mono replaces it everywhere (SIL OFL 1.1, bundled with its licence).
- `scripts/readable-audit.mjs` is new. It opens all 27 desktop apps, the title, setup, a room, a talk, a running night, the fuel shuffle and the live plant, and lists text under 13 px, under 4.5:1 contrast, or cut off.

| | 1440×900, three apps (Plant Monitor, Academy, Outage) | All apps and screens, 4 sizes |
|---|---:|---:|
| Before (`c/art-overhaul`) | 82 findings | not run |
| After | 0 | 0 |

- Found on the way: the F, 1 and 2 on the fuel-shuffle tiles were cream on cream, so they could not be read at all. The small lettering on the badge and morning-brief screens is real text now.
- **Not covered:** words inside the arcade cabinets' own pictures were looked at on their first screens only, and the painted room signs are pictures. Grok has the arcade job. No real phone has been used.

## Browser and windows

- Every desktop window can be pulled from its edges and corners, maximized, restored, and double-clicked on its title.
- The Browser app has an address bar, back, forward, home, text size, and its own pages: every source with its cited pages, and the NRC regulations with their main points.
- Links in the Academy, NRC Regulations and "How real is this?" open there. On a phone, or where there is no desktop, it opens as a sheet over the game. One labelled button leaves the game.
- Live web pages can't open new tabs, replace the game, or run as the game (tested with a hostile stand-in page).

**The limit:** many sites, probably including eCFR and nrc.gov, refuse to be shown inside anything else, and a page can't tell when that happens. The window then stays blank, so it always says what a blank page means and offers our notes. The claude.ai preview blocks every outside page. No real government site could be tested from here.

**The fix for the documents:** `node scripts/fetch-sources.mjs` packs nine public-domain NRC and DOE documents into the game, and the Browser then opens those copies. It needs a machine that can reach the sites. It was tested with a stand-in server only.

## Checks

`node --test scripts/*.test.mjs`: 627 pass. Type-check: 0 errors. Production build: OK. Browser walk with real clicks at 1440×900 and 390×844: 31 checks pass, 0 page errors.
