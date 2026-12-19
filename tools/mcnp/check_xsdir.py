#!/usr/bin/env python3
"""Check that every nuclear data table these inputs ask for is in your MCNP xsdir, and that
its temperature is close to the temperature the material is meant to be at.

  python3 check_xsdir.py                      # uses $DATAPATH, or searches this computer
  python3 check_xsdir.py /path/to/xsdir

run.py does this check (and the fix) on its own; this script is for looking by hand.
If anything is missing, rebuild the inputs from your own xsdir; every table is then picked
from what you have, nearest in temperature:

  python3 make_inputs.py --xsdir /path/to/xsdir
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gen.common import Library   # noqa: E402

XSDIR_NAMES = ("xsdir", "xsdir_mcnp6.3", "xsdir_mcnp6.2", "xsdir_mcnp6.1")


def tables_in_inputs(inputs_dir=None):
    """{table name: set of input files}, and {material number per file: intended T}."""
    inputs_dir = inputs_dir or os.path.join(HERE, "inputs")
    used, temps = {}, {}
    for f in sorted(glob.glob(os.path.join(inputs_dir, "*", "*.i"))):
        text = open(f).read()
        mat_t = {}
        for ln in text.splitlines():
            m = re.match(r"^c m(\d+): .*, (\d+) K$", ln.strip())
            if m:
                mat_t[int(m.group(1))] = float(m.group(2))
        for card in re.split(r"\n(?!     )", text):
            t = card.replace("\n", " ").split()
            if not t:
                continue
            m = re.match(r"^m(t?)(\d+)$", t[0], re.I)
            if not m:
                continue
            num = int(m.group(2))
            for name in (t[1:] if m.group(1) else t[1::2]):
                used.setdefault(name, set()).add(os.path.basename(f))
                temps.setdefault(name, set()).add(mat_t.get(num))
    return used, temps


def scan(xsdir, inputs_dir=None):
    """Return (missing {name: files}, far {name: (table T, material T)}, number of inputs)."""
    lib = Library(xsdir)
    table_t = {}
    for lst in list(lib.zaids.values()) + list(lib.sab.values()):
        for t, name in lst:
            table_t[name] = t
    used, temps = tables_in_inputs(inputs_dir)
    missing = {n: fs for n, fs in used.items() if n not in table_t}
    far = {}
    for n in used:
        if n in table_t and table_t[n] is not None:
            for mt in temps[n]:
                if mt is not None and abs(table_t[n] - mt) > 100:
                    far[n] = (table_t[n], mt)
    nfiles = len(glob.glob(os.path.join(inputs_dir or os.path.join(HERE, "inputs"), "*", "*.i")))
    return missing, far, nfiles


def default_xsdir():
    dp = os.environ.get("DATAPATH")
    if dp:
        for name in XSDIR_NAMES:
            p = os.path.join(dp, name)
            if os.path.isfile(p):
                return p
    try:
        import run
        x = run.find_xsdir(None, quiet=True)
        if x:
            return x
    except Exception:
        pass
    return None


def main():
    xsdir = sys.argv[1] if len(sys.argv) > 1 else default_xsdir()
    if not xsdir:
        sys.exit("No xsdir found (not in $DATAPATH, not found by searching). Usage: check_xsdir.py /path/to/xsdir")
    missing, far, n = scan(xsdir)
    print(f"xsdir: {xsdir}")
    print(f"{n} inputs checked")
    if missing:
        print(f"\nMISSING from your xsdir ({len(missing)} tables):")
        for name in sorted(missing):
            print(f"  {name:16s} used in {len(missing[name])} inputs")
        print("\nFix: python3 make_inputs.py --xsdir " + xsdir + "   (run.py does this on its own)")
    else:
        print("All tables present.")
    if far:
        print(f"\nTable temperature differs from the material's by more than 100 K ({len(far)} tables):")
        for name, (tt, mt) in sorted(far.items()):
            print(f"  {name:16s} table {tt:7.1f} K, material {mt:7.1f} K")
        print("Usually fine: it is the nearest table your data has.")
    sys.exit(1 if missing else 0)


if __name__ == "__main__":
    main()
