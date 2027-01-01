#!/usr/bin/env python3
"""Put a finished run of the real first core in the repo, then rewrite the game's file.

    python3 to_repo.py                          reads out/ beside this script
    python3 to_repo.py first_core_results.zip   or the zip a run leaves
"""
import json
import os
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
src = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("CC_OUT", os.path.join(HERE, "out"))
if src.endswith(".zip"):
    z = zipfile.ZipFile(src)
    cases = [json.loads(z.read(n)) for n in z.namelist() if n.endswith(".json")]
else:
    cases = [json.load(open(os.path.join(src, n))) for n in os.listdir(src) if n.endswith(".json")]
order = ["rods_out", "bank_d_in", "cool", "warm", "banks_cd_in"]
cases = sorted((c for c in cases if not c.get("quick")), key=lambda c: order.index(c["case"]))
if not cases or cases[0]["case"] != "rods_out":
    sys.exit("There's no finished rods_out case in there yet.")
for c in cases:
    drift = abs(c["entropy"][1] - c["entropy"][0])
    print(f"{c['case']:12s} k {c['k']:.5f} ± {c['sigma']:.5f}  {c['neutrons'] / 1e6:.1f} M neutrons, entropy {c['entropy'][0]} to {c['entropy'][1]}{'  <- still settling' if drift > 0.05 else ''}")
    if c["case"] != "rods_out":                             # only the rods-out maps are used
        for k in ("cells", "power", "power_sigma", "detector", "detector_sigma"):
            c.pop(k, None)
about = "The real first core of the BEAVRS plant, in MIT's own OpenMC model (github.com/mit-crpg/BEAVRS), run by tools/openmc/first_core. 975 ppm of boron, no power."
with open(os.path.join(ROOT, "reference", "openmc", "first_core.json"), "w") as f:
    json.dump({"about": about, "cases": cases}, f, separators=(",", ":"))
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "openmc", "checked.py")], check=True)
