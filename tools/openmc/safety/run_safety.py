#!/usr/bin/env python3
"""Run the neutron half of the safety analysis. Use the PC and the Python environment that made the first OpenMC runs.

    python3 run_safety.py --check      finds OpenMC and its data, then runs every case with almost no neutrons
    python3 run_safety.py              everything, in order; Ctrl-C any time, run it again to carry on
    python3 run_safety.py rack stuck   only the cases whose names start with these

Results go to out/, one small file a case, and safety_results.zip at the end.
"""
import json
import os
import shutil
import sys
import tempfile
import time
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("CC_OUT", os.path.join(HERE, "out"))
SCALE = float(os.environ.get("CC_SCALE", 1))                # a smaller machine can run fewer neutrons a batch, and count fewer batches
COUNT = float(os.environ.get("CC_COUNT", 1))


def need():
    try:
        import openmc
        import openmc.data
    except ImportError as e:
        sys.exit(f"This Python is missing something ({e}). Use the environment from your first runs, then try again.")
    xs = os.environ.get("OPENMC_CROSS_SECTIONS") or str(openmc.config.get("cross_sections") or "")
    if not xs or not os.path.exists(xs):
        sys.exit("OPENMC_CROSS_SECTIONS is not set. Point it at the cross_sections.xml used for the first runs.")
    have = {m for lib in openmc.data.DataLibrary.from_xml(xs).libraries for m in lib["materials"]}
    gone = {"U235", "U238", "c_H_in_H2O", "Ag107", "In115", "Cd113", "B10", "Al27", "Zr90", "Fe56"} - have
    if gone:
        sys.exit(f"That data has no {', '.join(sorted(gone))}, so it isn't the set the first runs used.")
    print(f"OpenMC {openmc.__version__}, {os.cpu_count()} threads\ndata: {xs}", flush=True)
    return openmc


def run(openmc, name, make, n, counted, first, quick=False):
    import cases
    import math
    m, t = make(), time.time()
    s = m.settings
    s.particles = 400 if quick else max(1000, int(n * SCALE))
    s.batches, s.inactive = (8, 3) if quick else (int(counted * COUNT) + first, first)
    s.output = {"tallies": False}
    s.seed = 1 + sum(map(ord, name))
    if "power" in {x.name for x in m.tallies} or "rack" not in name:
        s.entropy_mesh = openmc.RegularMesh()
        s.entropy_mesh.dimension, s.entropy_mesh.lower_left, s.entropy_mesh.upper_right = (15, 15), (-161.25, -161.25), (161.25, 161.25)
    with tempfile.TemporaryDirectory() as d:
        with openmc.StatePoint(m.run(cwd=d, output=quick)) as sp:
            k = sp.keff
            r = dict(case=name, k=k.nominal_value, sigma=k.std_dev, neutrons=s.particles * (s.batches - s.inactive), seconds=round(time.time() - t),
                     openmc=openmc.__version__, quick=quick)
            if "rack" not in name:
                e = [float(x) for x in sp.entropy]           # it should be flat once counting starts
                half = len(e) // 2
                r["entropy"] = [round(sum(e[s.inactive:half + s.inactive // 2]) / max(1, len(e[s.inactive:half + s.inactive // 2])), 3), round(sum(e[-half // 2:]) / len(e[-half // 2:]), 3)]
            if len(m.tallies):
                r["power"] = cases.power_of(sp)
    if not math.isfinite(r["k"]):
        sys.exit(f"{name} gave no answer. Send me the last lines above.")
    return r


def main():
    openmc = need()
    sys.path.insert(0, HERE)
    import cases
    want = [a for a in sys.argv[1:] if not a.startswith("--")]
    todo = {k: v for k, v in cases.everything().items() if not want or any(k.startswith(w) for w in want)}
    if "--check" in sys.argv:
        for name, (make, *size) in todo.items():
            r = run(openmc, name, make, *size, quick=True)
            print(f"  {name:24s} ok, {r['seconds']} s (k {r['k']:.2f} means nothing with so few neutrons)", flush=True)
        print("\nAll of it works. Now run it without --check.")
        return
    os.makedirs(OUT, exist_ok=True)
    for i, (name, (make, *size)) in enumerate(todo.items(), 1):
        path = os.path.join(OUT, name + ".json")
        if os.path.exists(path):
            continue
        try:
            r = run(openmc, name, make, *size)
        except KeyboardInterrupt:
            sys.exit("\nStopped. Run it again to carry on from here.")
        with open(path + ".part", "w") as f:
            json.dump(r, f)
        os.replace(path + ".part", path)
        print(f"{i:3d} of {len(todo)}  {name:24s} k {r['k']:.5f} ± {r['sigma']:.5f}   {r['seconds']} s", flush=True)
    if not want:
        zp = os.path.join(HERE, "safety_results.zip")
        with zipfile.ZipFile(zp + ".part", "w", zipfile.ZIP_DEFLATED) as z:
            for f in sorted(os.listdir(OUT)):
                if f.endswith(".json"):
                    z.write(os.path.join(OUT, f), f)
        shutil.move(zp + ".part", zp)
        print(f"\nDone. Send me {zp}")


if __name__ == "__main__":
    main()
