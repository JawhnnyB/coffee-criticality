# Playing the game as a new player (22 December 2026, Claude)

Asked for by the owner: "it feels disconnected and really doesn't flow well." No game code changed. The design that came out of this is a separate document waiting for the owner's approval; it becomes `docs/GAME-FLOW.md` once approved.

Build: `c/fill-out` 3ccf909, 1280x720. Day 1 was played from title to clock-out, and into Day 2 as far as Maintenance, with real keys and clicks. The later days' key moments were opened with the labelled test hooks (`bootPlay`, `setDay`, `warp`) as setup only. Nights and weeks 2 to 10 were read in code, not played.

| Finding | Where it shows |
| --- | --- |
| The task list names the problem from the first minute | `03-play-starts.png`: "Handle valve 14 (R / P / H)" |
| One choice always pays best: peer +12 culture +12 trust, report +10 +8, hide -8 -6 | `sim.ts` `resolveIncident` |
| Every Day 1 task ticked at 07:26; Skip to the afternoon, 14:00; closed 14:12 | `run.mjs` log |
| Day 1 reaches 5/5 without meeting Tommy, Marcus or Jordan (Priya counts as met through the builder) | `run.mjs` log |
| 467 words in 30 lines of talk before the first choice, after seven builder screens | `count.mjs` |
| Design on the desktop, then Start shift: the builder runs a second time | `day1.mjs` ("builder a second time") |
| Tommy's lockout opens under "Mabel's parlor CRT" | seen on the Day 2 attempt; `MaintGame.tsx` uses the cabinet `Bezel` |
| Friday's brief, list and next step say Reactor hall; the desk is in Engineering | `03-d5-reactor-hall.png`, `04-d5-eng-desk.png`; `content.ts` interact `shuffle` |
| The ending card gives nights, next week and the menu as equal choices | `GameApp.tsx`, `rotate-nights`, `new-shift-ending` |
| Weeks 2 to 10 reuse the same four problems | `campaign.ts` `dayVariant` never changes `incident` |

The scripts are kept as run. They need the harness and Playwright paths of the workspace they ran in.
