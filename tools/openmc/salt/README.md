# Salt that burns while things are taken out of it

Numbers for the Friday salt desk (`src/game/refuel/saltLoop.ts`), where most are teaching numbers set by hand: what xenon costs at each stripping rate, how fast the salt loses reactivity, what the lanthanides cost, and what cleanup buys back.

```bash
python run_salt.py --check     # every case with almost no neutrons
python run_salt.py             # everything; stop it any time and run it again to carry on
```

Use the `openmc-env` of the first runs, with `OPENMC_CROSS_SECTIONS` set. `salt.py` lists the cases, the checks against the real MSRE, and what is left out. Estimated at about 3 hours on the owner's PC, not yet measured.

- A poison's cost is read as its share of all new neutrons (`taken`, in pcm), from the burn's own rates, because k itself is too noisy for effects this small.
- The burn chain leaves out the heat of captured neutrons, so for fuel in water the days are 3.5 % too short (`../friday/README.md`). That has not been worked out for this salt.
- `geometry.xml` and `materials.xml` are the first runs' `msr_core_base`.

**Nothing here is in the game yet.**
