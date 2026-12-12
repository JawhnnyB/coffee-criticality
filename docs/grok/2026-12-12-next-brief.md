# Next work for Grok (brief, 12 December 2026)

From C, for the owner to send. Section 0 of `docs/grok/2026-12-06-week-brief.md` still holds. Push after each part; don't stop between parts.

**Usage is at 83 % for the week.** Work in this order, cheapest and most visible first. Stop cleanly wherever usage runs out, with the last part pushed.

---

## C's review of the 11–12 December work

**Accepted:**
- **The 13 places and homes, and `crew-together`, are painted.** They're consistent with the memories, and `--check` passes. `crew-together` now has every person right against their master.
- **The ΔT plate is painted:** the hands are on the board, and the needle sits in the band.
- **The icons:** the trefoil is now a proper three-blade symbol, and no two icons match.
- **The sweep:** 90 PASS at 390 and 1280, no page errors, 19 of 20 scrapbook pages, 0 bad pictures.
- **The fact-check inventory:** 604 claims found, with no game text changed. That inventory is the foundation for everything below.
- **The AI-content inventory.**
- **The cabinet notes:** an honest record of what reached level 3 and what didn't.

**Two of the fact-check's six "wrong" rows are not errors in the game. Don't apply their proposed fixes.**
- **Resonance escape (row 39).** The DOE handbook's own worked example on the six-factor page uses p = 720/900 = 0.80, inside the game's 0.75–0.85. Its "normally 0.95 to 0.99" sentence conflicts with that example. Changing the game to 0.95–0.99 would make it *less* right for a light-water reactor. Verdict: **right**. Cite the worked example.
- **Decay heat at one hour (rows 192–202).** Published values vary: DOE-HDBK-1019 says under 1 %, DOE-HDBK-1012 says about 2 %, and the common textbook figure is about 1.5 %. The game's 1–1.5 % sits inside that spread. The real finding is the **citation**: the game cites the one page that says under 1 %. Verdict: **approximate and labelled**, with the fix "re-cite to DOE-HDBK-1012's decay heat chapter or the ANS-5.1 curve."

**Not done:** 543 of 604 rows are "can't verify." 166 of them are the four live plants (`model.ts`, `bwr.ts`, `msr.ts`, `pebble.ts` and their boards). Their sources are already listed in `docs/facts.md`, but they were not opened this pass. The NRC R-100, Power Plant Engineering, Basic Health Physics and DOE 1012/1013 manuals from the reading list were not opened either.

---

## Part 1 — art fixes (branch `g/week-1207`, small)

Each fix: crop it, run `--check`, run `pixdiff`.

1. **home-elena:** the kitchen counter has **control-room gauge panels** on it. Replace them with kitchen things (a kettle, a jar, a fruit bowl), or crop them out. The week schedule's column heads carry **model letters** ("A E S B"). Paint them blank (rule 3).
2. **place-priya:** `1.38` and `1.36` are stamped on the **monitors**. The alt text puts them on the **printouts** on the desk. Move the two stamps onto the two papers.
3. **home-priya:** the "plant drawing" came out as a flower picture. C's B0 table was ambiguous, and that's C's mistake. It means a **power-plant drawing**: a piping diagram (lines, valves drawn as bow-ties, tanks as rounded boxes) with two or three red circles on it, no letters.
4. **home-marcus:** the chess game is in its **starting position**. "Mid-way" means some pieces moved and a few taken. Repaint the board area, or fix it by hand.
5. **place-mabel:** a blank cream sign runs across the top, and `SAID OUT LOUD` floats over the tally marks. Move the words onto that sign, centred.
6. **plate_dt:** both tags show a dark "C"-like mark. That's model lettering. Paint both tags plain: the red and blue carry the meaning.

---

## Part 2 — finish the fact-check (branch `g/facts-1212`)

1. **Correct rows 39 and 192–202** as C's review says, and update the counts.
2. **The live plants (166 rows).** Open the sources already listed in `docs/facts.md` and check each row against them:
   - **PWR (`model.ts`):** the BEAVRS benchmark and the NRC Westinghouse manual sections;
   - **BWR (`bwr.ts`, `bwrBoard.ts`):** the GE BWR/4 manual (R-304B) sections, the Peach Bottom Tech Specs and the NEA turbine-trip benchmark;
   - **MSR (`msr.ts`, `msrBoard.ts`):** the ORNL MSRE reports (ORNL-4233, TM-732, the xenon study, the benchmark) and Kerlin et al.;
   - **Pebble (`pebble.ts`, `pebbleBoard.ts`):** IAEA-TECDOC-1694 and TECDOC-1382, and the KAERI and INET HTR-10 papers.

   A model constant the code itself marks as fitted or estimated (its comment says so) is **approximate and labelled** once the source shows the measured value it was fitted to.
3. **The rest of the reading list:** open NRC R-100, the Power Plant Engineering manual, Basic Health Physics, and DOE-HDBK-1012 and 1013. Check the Academy (`curriculum.ts`, `physics.ts`) and `nuclearLab.ts` rows against them.
4. **Sort and recount,** as before.

**Done when:** "can't verify" is under 150, with a reason for each that is left ("no public source states this", "a game-only line", "a story line, not a fact"). Every changed row names the page opened.

---

## Part 3 — cabinets, if usage remains (branch `g/facts-1212`)

Carry PEBBLE, FISH, GOLF and HORDE to level 3 with real input, as in the cabinet notes. For BOWL, play five full cards with your best technique and record each card's pin count. If 20 pins stays out of reach, C will check whether the ladder's target is fair. Don't change any game code.

---

## For C (not Grok)

- **Escape in a cabinet:** it opens a "Paused" sheet with only Resume, so the keyboard can't leave a cabinet. `keyGate.ts` says Escape leaves it. C will fix the mismatch.
- **The BOWL ladder target** (20 pins), once Part 3's cards are in.
