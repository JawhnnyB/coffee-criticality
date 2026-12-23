#!/usr/bin/env python3
"""Both runs, one after the other: where the neutrons go, then burn-shuffle-burn.

    python3 run_today.py --check   checks the PC, fetches any missing isotopes, runs a tiny test of each
    python3 run_today.py           everything; Ctrl-C any time, run it again to carry on

Each part keeps its own results, so a stop loses at most the step it was on.
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
extra = sys.argv[1:]
bad = []
for title, script in (("1. Where the neutrons go", "neutron_life/run_all.py"), ("2. Burn, shuffle, burn", "burn/run_burn.py")):
    print(f"\n=== {title}", flush=True)
    try:
        if subprocess.run([sys.executable, os.path.join(HERE, script), *extra]).returncode:
            bad.append(title)
    except KeyboardInterrupt:
        sys.exit("\nStopped. Run it again to carry on.")
print("\nNeeds a look: " + ", ".join(bad) if bad else "\nAll good." + ("" if extra else " Send me neutron_life/neutron_life_results.zip and burn/burn_results.zip"))
