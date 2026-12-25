#!/usr/bin/env python3
"""Burn the fuel, shuffle it, burn it again. Run this on the PC that made the first OpenMC runs.

    python3 run_burn.py --check    finds OpenMC and its data, fetches any isotopes that are missing, burns a tiny test
    python3 run_burn.py            everything, in order; Ctrl-C any time, run it again to carry on
    python3 run_burn.py --rods     the second set: burnable absorber rods, and a third core (add --check to test it first)

Burnt fuel holds about 200 isotopes the first runs never needed. If your nuclear data lacks some, --check downloads them
(public ENDF/B-VIII.0 files, from the OpenMC data project on GitHub) into data/ beside this script. Your own files are not touched.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
DATA = os.path.join(HERE, "data")
URL = "https://raw.githubusercontent.com/openmc-data-storage/ENDF-B-VIII.0-NNDC/main/h5_files/neutron/{}.h5"
CASES = ["core1", "core2_low", "assy_35", "assy_31", "assy_24", "assy_16", "assy_45", "core2_outer", "core2_middle", "assy_50"]
RODS = "--rods" in sys.argv
if RODS:                                                   # the first two are already on the PC from last time, and then they are skipped
    CASES = ["core1", "core2_low", "assy_35_rods", "core2_low_rods", "core2_holes_rods", "core3_low"]


def fetch(names):
    os.makedirs(os.path.join(DATA, "neutron"), exist_ok=True)
    done, t0, size = 0, time.time(), 0
    for n in names:
        path = os.path.join(DATA, "neutron", n + ".h5")
        if not os.path.exists(path):
            for attempt in range(3):
                try:
                    with urllib.request.urlopen(URL.format(n), timeout=120) as r, open(path + ".part", "wb") as f:
                        shutil.copyfileobj(r, f)
                    break
                except OSError as e:
                    if attempt == 2:
                        sys.exit(f"Could not download {n}: {e}\nRun --check again to carry on from here.")
                    time.sleep(3)
            with open(path + ".part", "rb") as f:
                if f.read(8) != b"\x89HDF\r\n\x1a\n":
                    sys.exit(f"The download of {n} is not a data file. Send me this line.")
            os.replace(path + ".part", path)
        size += os.path.getsize(path)
        done += 1
        print(f"\r  {done} of {len(names)} isotopes, {size / 1e6:.0f} MB, {time.time() - t0:.0f} s", end="", flush=True)
    print()


def check():
    try:
        import openmc
        import openmc.data
        import scipy
    except ImportError as e:
        sys.exit(f"This Python is missing something ({e}). Use the environment from your first runs, then try again.")
    xs = os.environ.get("CC_OWN_DATA") or os.environ.get("OPENMC_CROSS_SECTIONS") or str(openmc.config.get("cross_sections") or "")
    if not xs or not os.path.exists(xs):
        sys.exit("OPENMC_CROSS_SECTIONS is not set. Point it at the cross_sections.xml used for the first runs.")
    xs = os.path.abspath(xs)
    print(f"OpenMC {openmc.__version__}, SciPy {scipy.__version__}, {os.cpu_count()} threads\ndata: {xs}")
    own = openmc.data.DataLibrary.from_xml(xs)
    have = {m for lib in own.libraries for m in lib["materials"]}
    need = open(os.path.join(HERE, "isotopes.txt")).read().split()
    gone = [n for n in need if n not in have]
    if {"U235", "U238"} & set(gone) or "c_H_in_H2O" not in have:
        sys.exit("That data has no uranium or no water in it, so it isn't the set the first runs used.")
    if gone:
        print(f"{len(gone)} of the {len(need)} isotopes in burnt fuel are missing. Getting them (public files, up to about 2.5 GB in all):")
        fetch(gone)
        for n in gone:
            own.register_file(os.path.join(DATA, "neutron", n + ".h5"))
    else:
        print(f"all {len(need)} isotopes of burnt fuel are there")
    os.makedirs(DATA, exist_ok=True)
    mine = os.path.join(DATA, "cross_sections.xml")
    for lib in own.libraries:                              # absolute paths, so the merged list works from any folder
        lib["path"] = os.path.abspath(os.path.join(os.path.dirname(xs), str(lib["path"])))
    own.export_to_xml(mine)
    os.environ["CC_OWN_DATA"], os.environ["OPENMC_CROSS_SECTIONS"] = xs, mine
    tol = float(os.environ.get("CC_TEMP_TOLERANCE", 60))
    for n in ("U238", "Pu239", "Xe135"):
        T = [float(t.rstrip("K")) for t in openmc.data.IncidentNeutron.from_hdf5(own.get_by_material(n)["path"]).temperatures]
        if min(abs(t - 900) for t in T) > tol:
            sys.exit(f"The {n} data has no temperature near 900 K (it has {T}). The fuel runs hot, so this would give wrong answers. Send me this line.")


def burn(case, env=None):
    log = os.path.join((env or os.environ).get("CC_OUT", OUT), case + ".log")
    os.makedirs(os.path.dirname(log), exist_ok=True)
    with open(log, "a") as f:
        p = subprocess.Popen([sys.executable, "-u", "-W", "ignore", os.path.join(HERE, "burn.py"), case], stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True, env=env or os.environ)
        try:
            for line in p.stdout:
                f.write(line)
                if line.startswith(case):
                    print("  " + line.rstrip(), flush=True)
            return p.wait()
        except KeyboardInterrupt:
            p.terminate()
            p.wait()
            print("\nStopped. Run it again to carry on from the last finished step.")
            sys.exit(1)


def done(case):
    p = os.path.join(OUT, case + ".json")
    if not os.path.exists(p):
        return False
    j = json.load(open(p))
    return j.get("done") and j.get("method") == 2          # results of the first version are burnt again


def main():
    check()
    if "--check" in sys.argv:
        print("burning a tiny test (its numbers mean nothing):")
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(os.environ, CC_QUICK="1", CC_OUT=tmp)
            t = time.time()
            for c in ("assy_35", "core1", "core2_low") + (("assy_35_rods", "core2_low_rods", "core3_low") if RODS else ()):
                if burn(c, env):
                    shutil.copy(os.path.join(tmp, c + ".log"), os.path.join(HERE, "check_failed.log"))
                    sys.exit("The test failed. Send me check_failed.log.")
        print(f"Everything works ({time.time() - t:.0f} s). Start the real thing with: python3 run_burn.py{' --rods' if RODS else ''}")
        return
    t0, bad = time.time(), []
    for i, c in enumerate(CASES, 1):
        if done(c):
            print(f"{i}/{len(CASES)} {c}: already done")
            continue
        first = {"core2": "core1", "core3": "core2_low"}.get(c.split("_")[0])
        if first and not done(first):
            print(f"{i}/{len(CASES)} {c}: skipped, it needs {first} first")
            bad.append(c)
            continue
        print(f"{i}/{len(CASES)} {c}  ({(time.time() - t0) / 3600:.1f} h so far)", flush=True)
        if burn(c):
            bad.append(c)
            print(f"  {c} stopped early, see out/{c}.log. Going on with the rest.")
    z = os.path.join(HERE, "rods_results.zip" if RODS else "burn_results.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
        for root, _, files in os.walk(OUT):
            for n in files:
                if n.endswith((".json", ".log")) or n == "end.npz":
                    p = os.path.join(root, n)
                    f.write(p, os.path.relpath(p, OUT))
    print(f"\n{len(CASES) - len(bad)} of {len(CASES)} finished, {(time.time() - t0) / 3600:.1f} h. Send me {z}" + (f"\nLook at: {', '.join(bad)}" if bad else ""))


if __name__ == "__main__":
    main()
