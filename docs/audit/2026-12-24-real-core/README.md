# The real core, one limit, and wrong calls that stand (24 December 2026, Claude, `c/real-core`)

The last open items of the expert review of 23 December.

## What was missing from `main`

When this started, the real 193-assembly shuffle, the flux map and the neutron counts (`c/burn-data`), and the fix for week 1's Friday. Another chat joined the same work the same evening (`docs/audit/2026-12-24-join/`). This branch is built on that join and keeps its side wherever both did the same thing.

## Priya's limit

| Rule tried | What happened, by script |
|---|---|
| Flatter than the lazy core (the old rule) | A 2.86 could be signed when the lazy core was 3.04 |
| 1.65 at every outage, her old hints | 6 of 16 outages signable |
| 1.75, her old hints | 13 of 16 |
| **1.75, hints that run the best four trades first** | **30 of 32.** The two that weren't began with three random trades, and sat at 1.91 and 1.96. Reduced power (91 and 88 %) lets those through |

Each script plays all four outages in a row, on whatever the last one left, after none to three random trades. A hint takes about 5 s on this machine at 1280 × 720.

Reduced power: one percent for each percent over, NUREG-1431 LCO 3.2.1, Required Action A.1 (nrc.gov, ML14009A094). Under 75 % she won't sign.

## Wrong calls by day

Every day of every part (38 of them, all but the first Monday and the day that is your own) is run by a test at all four reactors: the wrong "they all match" stands, dusk says so, the next morning lists it, owning up fixes it, and nobody says you knew.

What a week is worth to the floor, Monday to Thursday, from week 3 on: telling everyone 0.95 to 1.10, missing one a week 0.90 to 1.00, leaving one a week 0.85 to 0.90, leaving all four 0.70 to 0.50.

## Played with real keys and taps

- Outage 1 at 1280 × 720: one hint, 344 days, 1.72, signed. At 390 × 844: over the limit, signed at 90 %, and the next Monday says so.
- Outage 2 at 390 × 844, on hints alone: from the core signed at outage 1 (three hints, 356 days, 1.74), and from a save that never signed one. The second stalls at 1.76, so it can only be signed at 99 %.
- That play found a bug in this branch before it shipped: the desk started over on every frame from the second outage on, and wiped her hints. A test holds it now.
- Week 1, Monday to the start of the night week, twice: clean at 1280 × 720, and at 390 × 844 with Wednesday missed and owned up to on Thursday.
- A missed Monday in week 5 at both sizes and at the molten salt plant, and a missed Wednesday in week 7.
- No errors in any of them.

The week, the day and the walk to the desk were set by hand for everything but week 1.

## Not covered

Outages 3 and 4 played by hand, a missed call at the boiling water and pebble bed plants past the evening, a real phone, and a person who hasn't seen it.

## Pictures

`cavity-three.jpg`: the normal cavity, its water 8 ft down, and a stud wrench on the fuel. Outside the pool all three are the same picture. Made by `tools/artkit/night_cavity.py`. No outage night uses them yet.
