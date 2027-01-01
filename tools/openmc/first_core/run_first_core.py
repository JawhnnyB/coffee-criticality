#!/usr/bin/env python3
"""Run the real first core: the BEAVRS plant as MIT drew it, with its own layout, absorber rods, grids and nozzles.

    python3 run_first_core.py --check     finds OpenMC and its data, fetches MIT's model, runs every case with almost no neutrons
    python3 run_first_core.py             everything, in order; Ctrl-C any time, run it again to carry on
    python3 run_first_core.py rods_out    only the cases named

The plant's own start-up tests were measured, so these answers can be marked right or wrong. Results go to out/, one file a case,
and first_core_results.zip at the end. MIT's model: github.com/mit-crpg/BEAVRS, MIT licence, fixed at the commit below.
"""
import io
import json
import math
import os
import shutil
import sys
import tempfile
import time
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("CC_OUT", os.path.join(HERE, "out"))
MODEL = os.environ.get("CC_BEAVRS", os.path.join(HERE, "beavrs_model"))        # the folder that holds beavrs/
COMMIT = "1ccae04dc3830a5977f08ed7f5f7e1e51ded0d22"
SCALE = float(os.environ.get("CC_SCALE", 1))                                   # a smaller machine can run fewer neutrons a batch, and count fewer batches
COUNT = float(os.environ.get("CC_COUNT", 1))

# Water at 2,250 psia (15.513 MPa), g/cc, worked out with IAPWS-97. At 560 F that is the value MIT uses.
T0 = 566.483
RHO = {546.483: 0.77562, 566.483: 0.73986, 586.483: 0.69697}
UP, DOWN = 228, 0
BANKS = ("A", "B", "C", "D", "SA", "SB", "SC", "SD", "SE")
# name -> (banks that are in, temperature of everything, neutrons a batch, batches counted, batches thrown away first)
CASES = {
    "rods_out": ((), T0, 100000, 600, 300),                                    # the longest: the power map needs it, k doesn't
    "bank_d_in": (("D",), T0, 50000, 400, 150),
    "cool": ((), 546.483, 50000, 1000, 150),
    "warm": ((), 586.483, 50000, 1000, 150),
    "banks_cd_in": (("D", "C"), T0, 50000, 400, 150),
}


def need():
    try:
        import openmc
        import openmc.data
    except ImportError as e:
        sys.exit(f"This Python is missing something ({e}). Use the environment from your first runs, then try again.")
    xs = os.environ.get("OPENMC_CROSS_SECTIONS") or str(openmc.config.get("cross_sections") or "")
    if not xs or not os.path.exists(xs):
        sys.exit("OPENMC_CROSS_SECTIONS is not set. Point it at the cross_sections.xml used for the first runs.")
    openmc.config["cross_sections"] = xs
    if not os.path.isdir(os.path.join(MODEL, "beavrs")):
        print("fetching MIT's model of the plant (about 130 kB of Python)", flush=True)
        for f in ("LICENSE", *(f"models/openmc/beavrs/{n}.py" for n in ("__init__", "assemblies", "baffle", "builder", "constants", "core", "corebuilder", "materials", "pincells", "plots", "univzero"))):
            to = os.path.join(MODEL, f.replace("models/openmc/", ""))
            os.makedirs(os.path.dirname(to), exist_ok=True)
            with urllib.request.urlopen(f"https://raw.githubusercontent.com/mit-crpg/BEAVRS/{COMMIT}/{f}", timeout=60) as r, open(to, "wb") as w:
                shutil.copyfileobj(r, w)
    sys.path.insert(0, MODEL)
    import beavrs.materials
    have = {m for lib in openmc.data.DataLibrary.from_xml(xs).libraries for m in lib["materials"]}
    want = {n.name for m in beavrs.materials.openmc_materials(975).values() for n in m.nuclides} | {"c_H_in_H2O"}
    if want - have:
        sys.exit(f"That data has no {', '.join(sorted(want - have))}.")
    print(f"OpenMC {openmc.__version__}, {os.cpu_count()} threads\ndata: {xs}", flush=True)
    return openmc


def u235(openmc):
    """How readily U-235 splits, by energy, on few enough points for a tally: 400 a decade."""
    import numpy as np
    path = openmc.data.DataLibrary.from_xml(openmc.config["cross_sections"]).get_by_material("U235")["path"]
    n = openmc.data.IncidentNeutron.from_hdf5(path)
    T = min(n.temperatures, key=lambda t: abs(float(t.rstrip("K")) - T0))
    E = np.geomspace(1e-5, 1.9e7, 4912)
    return E, np.maximum(n[18].xs[T](E), 0.0)


def model(openmc, banks, temp, n, counted, first, quick=False):
    import beavrs.constants as c
    from beavrs.builder import BEAVRS
    openmc.reset_auto_ids()
    c.operating_temperature = temp
    b = BEAVRS(boron_ppm=975, rcca_z={k: DOWN if k in banks else UP for k in BANKS})
    if temp != T0:                                          # everything as warm as the water, the water as thin as steam tables say
        f = RHO[temp] / RHO[T0]
        for name in ("Borated Water", "Water SPN"):
            m = b.mats[name]
            m.set_density(m.density_units, m.density * f)
    m = b.build_openmc_model()
    m.plots = openmc.Plots()
    s = m.settings
    s.particles = 400 if quick else max(1000, int(n * SCALE))
    s.batches, s.inactive = (8, 3) if quick else (int(counted * COUNT) + first, first)
    s.output = {"tallies": False, "summary": False}
    s.seed = 1 + sum(map(ord, "first core" + "".join(banks)))
    e = 7.5 * c.latticePitch
    box = openmc.stats.Box((-e, -e, c.fuel_ActiveFuel_bot), (e, e, c.fuel_ActiveFuel_top))
    try:
        s.source = openmc.IndependentSource(space=box, constraints={"fissionable": True})
    except TypeError:                                       # 0.14
        s.source = openmc.IndependentSource(space=openmc.stats.Box(box.lower_left, box.upper_right, only_fissionable=True))
    s.entropy_mesh = openmc.RegularMesh()
    s.entropy_mesh.dimension, s.entropy_mesh.lower_left, s.entropy_mesh.upper_right = (15, 15, 12), box.lower_left, box.upper_right
    power = openmc.RegularMesh()                            # one square an assembly, 24 levels
    power.dimension, power.lower_left, power.upper_right = (15, 15, 24), box.lower_left, box.upper_right
    t1 = openmc.Tally(name="power")
    t1.filters, t1.scores = [openmc.MeshFilter(power)], ["fission"]
    tube = openmc.RectilinearMesh()                         # the middle pin of each assembly, where the plant's detectors run
    edge = [round((i - 7) * c.latticePitch + d * c.pinPitch / 2, 6) for i in range(15) for d in (-1, 1)]
    tube.x_grid, tube.y_grid, tube.z_grid = edge, edge, [c.fuel_ActiveFuel_bot, c.fuel_ActiveFuel_top]
    # A detector is a speck of U-235. Nothing in the tube holds any, and asking OpenMC for a nuclide that isn't there reads a stale number, so
    # count the neutrons themselves, each weighted by how readily U-235 splits at its energy.
    t2 = openmc.Tally(name="detector")
    t2.filters, t2.scores = [openmc.MeshFilter(tube), openmc.EnergyFunctionFilter(*u235(openmc))], ["flux"]
    m.tallies = openmc.Tallies([t1, t2])
    return m


def run(openmc, name, quick=False):
    import numpy as np
    banks, temp, n, counted, first = CASES[name]
    m, t = model(openmc, banks, temp, n, counted, first, quick), time.time()
    with tempfile.TemporaryDirectory() as d:
        with openmc.StatePoint(m.run(cwd=d, output=quick)) as sp:
            k, e = sp.keff, [float(x) for x in sp.entropy][m.settings.inactive:]
            q = max(1, len(e) // 4)
            p = sp.get_tally(name="power")
            v, s = (a.reshape(24, 15, 15)[:, ::-1, :] for a in (p.mean.ravel(), p.std_dev.ravel()))
            g = sp.get_tally(name="detector")
            dv, ds = (a.reshape(29, 29)[::2, ::2][::-1] for a in (g.mean.ravel(), g.std_dev.ravel()))
            mean = v.sum() / 193
            r = dict(case=name, banks_in=list(banks), kelvin=temp, ppm=975, k=k.nominal_value, sigma=k.std_dev,
                     neutrons=m.settings.particles * (m.settings.batches - m.settings.inactive), seconds=round(time.time() - t),
                     openmc=openmc.__version__, quick=quick, detector_method=2, entropy=[round(sum(e[:q]) / q, 3), round(sum(e[-q:]) / q, 3)],
                     k_batches=[round(float(x), 5) for x in sp.k_generation],
                     power=np.round(v.sum(0) / mean, 4).tolist(), power_sigma=np.round(np.sqrt((s ** 2).sum(0)) / mean, 4).tolist(),
                     height=np.round(v.sum((1, 2)) / (v.sum() / 24), 4).tolist(),
                     cells=np.round(v / (v.sum() / 193 / 24), 3).tolist(),
                     detector=np.round(dv / dv.max(), 4).tolist(), detector_sigma=np.round(ds / dv.max(), 4).tolist())
    if not math.isfinite(r["k"]):
        sys.exit(f"{name} gave no answer. Send me the last lines above.")
    return r


def main():
    openmc = need()
    want = [a for a in sys.argv[1:] if not a.startswith("--")] or list(CASES)
    if "--check" in sys.argv:
        for name in want:
            r = run(openmc, name, quick=True)
            print(f"  {name:12s} ok, {r['seconds']} s (k {r['k']:.2f} means nothing with so few neutrons)", flush=True)
        print("\nAll of it works. Now run it without --check.")
        return
    os.makedirs(OUT, exist_ok=True)
    for i, name in enumerate(want, 1):
        path = os.path.join(OUT, name + ".json")
        if os.path.exists(path):
            print(f"{i}/{len(want)} {name}: already done", flush=True)
            continue
        try:
            r = run(openmc, name)
        except KeyboardInterrupt:
            sys.exit("\nStopped. Run it again to carry on from here.")
        with open(path, "w") as f:
            json.dump(r, f)
        print(f"{i}/{len(want)} {name:12s} k {r['k']:.5f} ± {r['sigma']:.5f}, {r['neutrons'] / 1e6:.0f} million neutrons, {r['seconds'] / 60:.0f} min", flush=True)
    with io.BytesIO() as buf:
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
            for name in sorted(os.listdir(OUT)):
                if name.endswith(".json"):
                    z.write(os.path.join(OUT, name), name)
        open(os.path.join(HERE, "first_core_results.zip"), "wb").write(buf.getvalue())
    print("\nDone: first_core_results.zip")


if __name__ == "__main__":
    main()
