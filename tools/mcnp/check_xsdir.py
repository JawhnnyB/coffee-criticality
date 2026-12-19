#!/usr/bin/env python3
"""Check that every nuclear data table these inputs ask for is in your MCNP xsdir, and that
its temperature is close to the temperature the material is meant to be at.

  python3 check_xsdir.py                      # uses $DATAPATH/xsdir
  python3 check_xsdir.py /path/to/xsdir

If anything is missing, regenerate the inputs from your own xsdir; every table is then
picked from what you have, nearest in temperature:

  python3 make_inputs.py --xsdir /path/to/xsdir
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gen.common import Library, K_B   # noqa: E402


def find_xsdir(arg):
    if arg:
        return arg
    dp = os.environ.get("DATAPATH")
    if dp:
        for name in ("xsdir", "xsdir_mcnp6.3", "xsdir_mcnp6.2", "xsdir_mcnp6.1"):
            p = os.path.join(dp, name)
            if os.path.exists(p):
                return p
    sys.exit("No xsdir given and none found in $DATAPATH. Usage: check_xsdir.py /path/to/xsdir")


def main():
    xsdir = find_xsdir(sys.argv[1] if len(sys.argv) > 1 else None)
    lib = Library(xsdir)
    table_t = {}
    for base, lst in lib.zaids.items():
        for t, name in lst:
            table_t[name] = t
    for fam, lst in lib.sab.items():
        for t, name in lst:
            table_t[name] = t
    missing, warm = {}, {}
    files = sorted(glob.glob(os.path.join(HERE, "inputs", "*", "*.i")))
    for f in files:
        mat_t = {}
        for ln in open(f):
            m = re.match(r"^c m(\d+): .*, (\d+) K$", ln.strip())
            if m:
                mat_t[int(m.group(1))] = float(m.group(2))
        cur = None
        text = open(f).read()
        for card in re.split(r"\n(?!     )", text):
            card = card.replace("\n", " ")
            t = card.split()
            if not t:
                continue
            m = re.match(r"^m(t?)(\d+)$", t[0], re.I)
            if not m:
                continue
            num = int(m.group(2))
            names = t[1:] if m.group(1) else t[1::2]
            for name in names:
                if name not in table_t:
                    missing.setdefault(name, set()).add(os.path.basename(f))
                elif table_t[name] is not None and num in mat_t and abs(table_t[name] - mat_t[num]) > 100:
                    warm.setdefault(name, (table_t[name], mat_t[num], set()))[2].add(os.path.basename(f))
    print(f"xsdir: {xsdir}")
    print(f"{len(files)} inputs checked")
    if missing:
        print(f"\nMISSING from your xsdir ({len(missing)} tables):")
        for n in sorted(missing):
            print(f"  {n:16s} used in {len(missing[n])} inputs")
        print("\nFix: python3 make_inputs.py --xsdir " + xsdir)
    else:
        print("All tables present.")
    if warm:
        print(f"\nTemperature differs from the material's by more than 100 K ({len(warm)} tables):")
        for n, (tt, mt, fs) in sorted(warm.items()):
            print(f"  {n:16s} table {tt:7.1f} K, material {mt:7.1f} K, {len(fs)} inputs")
        print("This is usually fine (nearest table available). make_inputs.py --xsdir picks the nearest.")
    sys.exit(1 if missing else 0)


if __name__ == "__main__":
    main()
