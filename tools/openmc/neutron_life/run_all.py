#!/usr/bin/env python3
"""Count where every neutron goes, for all four plants. Run this on the PC that made the first 60 OpenMC runs.

    python3 run_all.py --check     finds OpenMC and its data, runs one small case (a minute or two)
    python3 run_all.py             everything; Ctrl-C any time, run it again to carry on

It uses the OpenMC and the cross sections already set up there. Nothing is downloaded. Each k is compared with the k from
the first 60 runs, and a case that does not agree is marked, not hidden. Three cases are new (3.5, 4.5 and 5.0 % PWR fuel). At the end it writes neutron_life_results.zip.
"""
import json, math, os, subprocess, sys, time, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
# deck: (particles per batch, inactive, blocks, batches per block, k and sigma of the first run)
CASES = {
    "pwr/pwr_assy_e31_hzp": (20000, 40, 10, 15, 1.21754, 0.00057),
    "pwr/pwr_assy_e24_hzp": (20000, 40, 10, 15, 1.13694, 0.00053),
    "pwr/pwr_assy_e16_hzp": (20000, 40, 10, 15, 0.99239, 0.00053),
    # The richer fuels the builder offers. They were not in the first 60, so there is no first k to compare with.
    "pwr/pwr_assy_e35_hzp": (20000, 40, 10, 15, None, None),
    "pwr/pwr_assy_e45_hzp": (20000, 40, 10, 15, None, None),
    "pwr/pwr_assy_e50_hzp": (20000, 40, 10, 15, None, None),
    "bwr/bwr_assy_hot_v00": (20000, 40, 10, 15, 1.15599, 0.00047),
    "bwr/bwr_assy_hot_v40": (20000, 40, 10, 15, 1.13835, 0.00050),
    "bwr/bwr_assy_hot_v70": (20000, 40, 10, 15, 1.10831, 0.00048),
    "msr/msr_cell_uf4_200": (20000, 30, 10, 10, 1.46482, 0.00065),
    "pebble/pebble_cell_half_fuel": (20000, 30, 10, 10, 1.77157, 0.00049),
    "pwr/pwr_core_hzp_aro": (50000, 60, 10, 20, 1.07005, 0.00028),
    "pwr/pwr_core_hzp_b1500": (50000, 60, 10, 20, 0.99785, 0.00027),
    "pwr/pwr_core_hfp_aro": (50000, 60, 10, 20, 1.06259, 0.00030),
    "bwr/bwr_core_hot_aro": (50000, 60, 10, 20, 1.13242, 0.00028),
    "bwr/bwr_core_hot_blades_075": (50000, 60, 10, 20, 1.01480, 0.00028),
    "msr/msr_core_base": (40000, 50, 10, 20, 1.00010, 0.00038),
    "pebble/pebble_core_h100": (40000, 50, 10, 20, 1.01436, 0.00035),
    "pebble/pebble_core_h175": (40000, 50, 10, 20, 1.21217, 0.00034),
}


def check():
    try:
        import openmc
    except ImportError:
        sys.exit("This Python has no OpenMC. Activate the environment you used for the first runs, then try again.")
    xs = os.environ.get("OPENMC_CROSS_SECTIONS") or str(openmc.config.get("cross_sections") or "")
    if not xs or not os.path.exists(xs):
        sys.exit("OPENMC_CROSS_SECTIONS is not set. Point it at the cross_sections.xml used for the first runs.")
    os.environ["OPENMC_CROSS_SECTIONS"] = xs
    print(f"OpenMC {openmc.__version__}, data {xs}, {os.cpu_count()} threads")


def one(deck, spec):
    name = deck.split("/")[1]
    js = os.path.join(OUT, name + ".json")
    if os.path.exists(js) and json.load(open(js)).get("histories", [0])[0] >= spec[0]:
        return json.load(open(js)), True
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + ".log"), "w") as log:
        r = subprocess.run([sys.executable, "-W", "ignore", os.path.join(HERE, "factors.py"), deck, *map(str, spec[:4])], stdout=log, stderr=subprocess.STDOUT)
    if r.returncode or not os.path.exists(js):
        return None, False
    return json.load(open(js)), False


def main():
    check()
    if "--check" in sys.argv:
        j, _ = one("pwr/pwr_assy_e31_hzp", (4000, 10, 4, 5, 0, 0))
        print("The small test ran." if j else "The small test failed. Send me out/pwr_assy_e31_hzp.log.")
        if j:
            os.remove(os.path.join(OUT, "pwr_assy_e31_hzp.json"))   # it was only a test
        return
    t0, bad = time.time(), []
    for i, (deck, spec) in enumerate(CASES.items(), 1):
        t = time.time()
        j, had = one(deck, spec)
        if not j:
            bad.append(deck)
            print(f"{i:2d}/{len(CASES)}  {deck:32s} FAILED, see out/{deck.split('/')[1]}.log", flush=True)
            continue
        k, s = j["k"]
        took = "already done" if had else f"{time.time() - t:.0f} s"
        if spec[4] is None:
            print(f"{i:2d}/{len(CASES)}  {deck:32s} k {k:.5f} +/- {s:.5f}   new case, nothing to compare   {took}", flush=True)
            continue
        gap = (k - spec[4]) / math.hypot(s, spec[5])
        ok = abs(k - spec[4]) < 0.003
        if not ok:
            bad.append(deck)
        print(f"{i:2d}/{len(CASES)}  {deck:32s} k {k:.5f} +/- {s:.5f}   first run {spec[4]:.5f}   {gap:+.1f} sigma   "
              f"{'same model' if ok else 'DOES NOT MATCH'}   {took}", flush=True)
    z = os.path.join(HERE, "neutron_life_results.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
        for n in sorted(os.listdir(OUT)):
            if n.endswith((".json", ".log")):
                f.write(os.path.join(OUT, n), n)
    print(f"\n{len(CASES) - len(bad)} of {len(CASES)} good, {(time.time() - t0) / 60:.0f} min. Send me {z}")
    if bad:
        print("Look at:", ", ".join(bad))


main()
