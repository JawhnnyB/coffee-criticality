# Where the neutrons go

Counts what happens to every neutron in the game's four plants: how many leave through the edge, how many are caught and by what, how many split an atom, and the six factors that multiply to k. It feeds the neutron screen (`src/game/neutrons/`).

## Run it on the PC that made the first 60 OpenMC runs

```bash
python3 run_all.py --check     # finds OpenMC and its data, runs one small case
python3 run_all.py             # all 19 cases; Ctrl-C any time, run it again to carry on
```

It uses the OpenMC and nuclear data already set up there and downloads nothing. Sixteen of the cases were run before and took 66 minutes on that PC. This counts more things, so allow about two hours. Three are new: the PWR assembly with 3.5, 4.5 and 5.0 % fuel, the richer choices the builder offers. Every k is printed beside the k from the first run. A case that does not match is marked. The results land in `neutron_life_results.zip`.

Then, in the repo: unzip it into a folder and run `python3 tools/openmc/neutron_life/to_game.py that_folder`, then `node --test scripts/neutron-life.test.mjs`.

## What is counted, exactly

- **Region:** the fuelled part of the core only. Water, steel or graphite outside it is outside.
- **Fast and slow:** the line is 0.625 eV.
- **Leakage is net.** A neutron that goes out and comes back is not lost. Around some cores more slow neutrons come back than leave, so P slow can be above 1.
- **Six factors:** eps = all new neutrons / new neutrons from slow splits. p = neutrons that become slow / fast neutrons that stayed in. f = slow neutrons caught by fuel / slow neutrons caught. eta = new neutrons from slow splits / slow neutrons caught by fuel. P fast and P slow are the shares that did not leave. Multiplied together, with the small (n,2n) extra, they give k. OpenMC counts k separately, so the two check each other.
- **Errors** come from ten separate blocks of batches.
- **eps is not the 1.03 in older textbooks.** That one counts only U-238. This one counts every split by a neutron above 0.625 eV, U-235 included, which is DOE's definition.

## Files

| File | What it is |
|---|---|
| `decks/` | The 19 inputs, plain text from public data (sources in the first model set) |
| `convert.py` | Reads a deck into an OpenMC model |
| `factors.py` | Runs one case and counts |
| `run_all.py` | Runs all 19, checks each against its first run where there is one, zips the results |
| `to_game.py` | Writes `src/game/neutrons/life.ts` |
