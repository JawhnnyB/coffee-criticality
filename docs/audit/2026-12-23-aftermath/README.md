# Days and nights answer each other (23 December 2026)

Branch `c/aftermath`, from `c/night-watch-2`. The owner asked whether the grade is clear, whether it is clear how days affect nights and nights affect days, and for the two to change each other's dialogue, daily tasks and places: "Just make it only the worst accidents that spill over. Not every single barrier break."

## What was true before

- **Grade:** never explained on screen. Every miss cost 20, so a loose tool bag cost the same as radioactive water on the floor.
- **Days to nights:** worked (four links in `carryover.ts`), but only said "It came from your days", after the night was over.
- **Nights to days:** almost nothing. Monday's brief said "Unit 1 held all weekend" even after a reactor trip, and standing a night again erased whatever had happened.

## What it is now

| Accident (missed, and ran its whole course) | Problems | What closes | Who needs to hear it |
| --- | --- | --- | --- |
| A barrier failed at the reactor | RCP seal, recirculation pump seal, drywell floor, water in the helium, freeze valve losing air, freeze valve fan | Reactor hall | Elena |
| Transformer fire | Main transformer fire | Mabel's parlor | Tommy |
| Radioactive water on the floor | Radwaste leak, valve 14 left from Monday | Engineering | Tommy |
| Radiation door left open | Locked high radiation door | Nobody's room: Jordan is off | Jordan |

- One at a time. A worse one takes the place of a lesser one. Being caught, or relieved while it is still open, is not an accident.
- **The rest of that rotation:** that camera is roped off, nothing else goes wrong there, and Jordan takes 25 minutes instead of 15. If Jordan is off, he is off for the next night only.
- **The next week:** Holt's brief, the day's list, a new first job, the next step, a rope across the door, the map, where people stand, one line from each of the crew, two small events a day, the log, and Tuesday's brief.
- **The choice:** the person at the rope asks when it began. The true answer is built from that night (the start time, and whether that camera was ever opened). Say it and the place opens the next morning. Shrug and it is Thursday, but they ask again each day.
- **Good nights:** an accident you called in time is thanked for by the person whose week you saved. A rotation with nothing missed gets its own Monday.
- **Before each night:** "What comes with you tonight" lists what the week put on it, by day.
- **After each night:** the sum behind the grade, and "What the day crew walks into".
- **Grade:** small miss 10, serious 20, accident 30, false report 8. A 95, B 85, C 70, D 60. C passes. A trip or a relief is still an F.

Kept in the machine profile, per plant, and felt only in the week after. It is off in replays, the Daily Night and Endless. Week 1's Monday is untouched, because no nights come before it.

## How it was checked

- `scripts/aftermath.test.mjs`, 17 tests. Among them: every other room can still be walked to while one is shut, everything is open again by Thursday, nobody stands inside a roped room, no job sends you behind the rope, and the card before a night says exactly what `carryover.ts` does.
- Whole rotations by script, 500 for each plant. A player who spots about half of what is on screen has an accident in 43 to 62% of rotations. A practised one has one in about 1%. These are scripts, not people.
- Played with real keys in Chrome at 1280 x 720 and 390 x 844: all four accidents from Monday to Tuesday, a shrug at Colt's plant, and one unbroken run from a missed door on night 1, through night 2 without Jordan, to the next Monday.
- `sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts` and `DelayGame.tsx` are untouched.
