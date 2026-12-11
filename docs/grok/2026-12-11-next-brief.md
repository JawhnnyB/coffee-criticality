# Next work for Grok (brief, 11 December 2026)

From C, for the owner to send.

- **Base:** `main`. **Branch:** keep `g/week-1207` for Part 1. Start `g/facts-1212` from `main` for Parts 2 to 4.
- **Rules:** section 0 of `docs/grok/2026-12-06-week-brief.md` still holds:
  - frozen files;
  - words stay as written;
  - no model lettering;
  - AI disclosure;
  - evidence in the repo;
  - `pixdiff` before commits;
  - tests before pushes;
  - test hooks for labelled setup only.
- **No stops between parts.** Push after each part. C reviews as you go.

---

## C's review of the week list (commits 69423ca to 71417eb)

**Accepted:**
- **B1 fixes:** Tommy's cake with its candle is back, and Marcus's chart sits inside the middle box.
- **C2:** the map passes the model (Fq 1.479, rim share 0.375), drawn from the game's own fuel tiles.
- **The rest checks out too.** C ran these on the branch: 558 of 558 tests pass, `desk_shots` shows every window at `0 under AA` with `page errors: 0`, and the scene check prints ok.

**Not done, or not right:**

| Part | What's wrong | Your note said |
|---|---|---|
| B2, B3 | The 13 places and homes are still the code painter's top-down scenes. The image tool failed ("input/output error on every copy"), and you logged it honestly as a known gap. **Painting them is still the biggest visual gain left in the list.** | Known gap, yes |
| crew-together | Still the old painting, now snapped to the palette. **The people are still wrong:** Holt in Tommy's hard hat, Priya with the wrong skin and hair, Marcus not ginger, Jordan in a red jersey. | Off LEGACY |
| C1 | The ΔT needle points down-left into the cream face, **outside the green band**. The plate is also much plainer than `plate_export`; the brief said to flag that. | "a needle inside that band" |
| D | Some icons are good: the gear, fish, flag, rods, pebbles and pins. But three pairs look alike: Results and CATCH (orange bar charts), Reactor Design and LOAD (gold grids), Plant Monitor and CORE CAM (small screens). **The radiation symbol has a stem, so it reads as a mushroom shape, not the three-blade trefoil.** Not the image anyone wants on a nuclear game's desktop. There is no `D/` evidence folder and no notes. | No notes |
| Sweep | Not run. | Not mentioned |

**The pattern to fix:** your notes still sometimes say what you meant to draw, not what is in the PNG (the ΔT needle). The crop rule applies to C and D too: crop the needle, crop each icon.

---

## Part 1 — finish the week list (branch `g/week-1207`)

1. **The image tool.** Make one test generation. Copy its output into the working tree (`work/test.png`) the moment it returns, before anything else touches it.
   - If that fails again, skip B2, B3 and crew-together. Write the exact error text and the tool call into `B/notes.md`, so the owner can raise it with Grok support.
   - If it works, do steps 2 to 4.
2. **Paint B2 and B3** (13 scenes) exactly as Part B of the week brief says, with the crop rule. Use the kept memories as style references (Addendum 4).
3. **Repaint `crew-together`** with all eight people from the B0 table and you, each checked against their master with crops.
4. **C1:** paint it per C1's description if the tool works. Either way, the needle sits inside the green band; crop it to show that.
5. **D:**
   - redraw the trefoil: three 60° blades around a centre disc, with no stem (the standard symbol, magenta on yellow);
   - make the three look-alike pairs differ in outline and main colour. CATCH and LOAD should show their own game, not a chart or a grid;
   - save `D/icons.png` (all 26 at ×4) and `D/notes.md` with a crop per icon;
   - run `desk_shots`.
6. **The finishing sweep** from Addendum 4: phone, scrapbook, windows, broken pictures.

---

## Part 2 — the fact-check pass (branch `g/facts-1212`), roadmap step 61

This is how to "study" usefully: read the public manuals *against the game*. Reading alone leaves nothing behind. Every new session starts fresh, and the next task won't remember what was read. A checked table with page references stays in the repo.

**The goal:** check every reactor claim the game makes against public sources. Write down what's right, what's approximate and what's wrong, with a citation for each. **Don't change any game text.** Teaching text is the owner's to approve. Propose the fixes in the table instead.

### The reading list (all public, free, fine to keep in the Grok Project)

| Source | Check against it |
|---|---|
| NRC Technical Training Center manuals: Reactor Concepts (R-100), Power Plant Engineering, Basic Health Physics, Digital I&C, and NUREG-1855 on PRA uncertainty (<https://www.nrc.gov/reading-rm/training.html>) | Plant systems, PWR and BWR basics, dose, I&C, risk |
| NRC GE BWR/4 Technology Manual (R-304B), already cited in `docs/facts.md` | The BWR room and the live BWR |
| DOE Fundamentals Handbooks: 1019 Nuclear Physics and Reactor Theory, 1012 Thermodynamics, Heat Transfer and Fluid Flow, 1013 Instrumentation and Control, 1015 Chemistry, 1017 Material Science (<https://www.osti.gov/biblio/6550337> for 1019; the others on OSTI and the DOE standards site) | The Academy's physics, thermal-hydraulics and I&C lines |
| INL *Reactor Fundamentals Handbook*, INL/EXT-19-53301 (2019): LWR core physics, plant systems, materials degradation, safety analysis, I&C (<https://inldigitallibrary.inl.gov/sites/sti/sti/Sort_13579.pdf>) | A second source for the LWR lines |
| 10 CFR 20 (dose limits), 10 CFR 50.46 (ECCS criteria), 10 CFR 50 Appendix A (general design criteria), NUREG-0800 chapters 4 and 15 | Any line about limits, safety systems or accidents |
| The sources already listed in `docs/facts.md`: BEAVRS, the ORNL MSRE reports, the IAEA HTR-10 documents | The four live plants |
| Textbooks the owner actually owns: Lamarsh and Baratta, Duderstadt and Hamilton, Todreas and Kazimi | Cite them by chapter and section only. Copy no text into the repo, and never use pirated copies. |

### Steps

1. **Inventory.** Search the game for reactor claims: numbers with units (°C, °F, MPa, psia, pcm, % Δk/k, rem, Sv, MW, GWd), and nuclear terms (critical, xenon, boron, DNB, scram, Cherenkov, coolant, rod worth). Look in:
   - `src/game/academy/` (curriculum, physics, refs);
   - `src/game/content.ts` (STILLS captions);
   - `src/game/nuclearLab.ts`;
   - the live plant files;
   - the crew dialogue.

   Write `docs/audit/2026-12-12-facts/inventory.csv`: file, line, the claim quoted exactly, and its topic.
2. **Check each claim.** In `docs/audit/2026-12-12-facts/fact-check.md`, write one row per claim: claim · verdict · source and page or section · proposed fix. The verdict is one of: **right**, **approximate and labelled**, **approximate and not labelled**, **wrong** or **can't verify**.
   - "Can't verify" is a fine answer. A guess is not.
   - Open the source page for every row. Never cite from memory or from a search snippet.
3. **Sort the report:** wrong first, then not labelled, then can't verify, then the rest.
4. **Add the new sources** to the Sources list in `docs/facts.md`.
5. **Done when:**
   - every inventory row has a verdict and a source (or "can't verify");
   - the report opens with a count of each verdict;
   - no game file has changed.

---

## Part 3 — the AI-content inventory, roadmap step 66

Write `docs/ai-content.md` from `docs/decisions-pending.md` and the git log. One table, newest first:
- the asset (file path or text location);
- what it is;
- the tool (Grok Imagine, Claude, Grok);
- the date;
- whether the owner has approved it.

Cover every generated or AI-touched image (plates, scenes, Night Watch photos, masters) and every AI-drafted line set: dialogue, teaching text, scenario lines. The Steam AI disclosure will be written from this file later. Steam stays paused; this is groundwork only.

**Done when:** every disclosure entry in `decisions-pending.md` maps to rows in the table, and the table names the files.

---

## Part 4 — cabinet proof, roadmap step 58 (if usage remains)

For each of the 12 parlor cabinets: reach level 3 with **real input** (keys and clicks; hooks only to open the cabinet). Screenshot level 3, and save a short note of how it was reached and any bug found on the way. Put it all in `docs/audit/2026-12-12-cabinets/`.
- A cabinet you can't get to level 3 is a finding: write down where it got stuck.
- Don't fix game code in this part. List the bugs for C.

---

## One rule for the owner's Grok Project

Upload only public material or books you own. **No Navy training material** goes into Grok or any AI tool.
