#!/usr/bin/env python3
"""Write every MCNP input in this set.

  python3 make_inputs.py                       # ENDF/B-VII.1 table names (MCNP6.1/6.2/6.3 default data)
  python3 make_inputs.py --xsdir $DATAPATH/xsdir   # pick tables from YOUR xsdir, nearest temperature
  python3 make_inputs.py --only pwr,msr        # some reactors only

Standard library only (Python 3.8+).
"""
import argparse
import csv
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from gen.common import Library          # noqa: E402
from gen import pwr, bwr, msr, pebble   # noqa: E402

BUILDERS = {"pwr": pwr.build, "bwr": bwr.build, "msr": msr.build, "pebble": pebble.build}

# Base cores also get adjoint-weighted kinetics (beta-eff, generation time): MCNP6.1+ KOPTS.
KINETICS = {"pwr/pwr_core_hzp_aro", "bwr/bwr_core_hot_aro", "msr/msr_core_base", "pebble/pebble_core_h175"}


def priority(deck):
    """Run order: the cheap infinite-lattice cases first, then the base cores, then the series."""
    scale = deck.meta.get("scale")
    rank = {"pin": 0, "cell": 0, "assembly": 1}.get(scale, 3)
    if scale == "core" and deck.name in KINETICS:
        rank = 2
    return (rank, list(BUILDERS).index(deck.meta["reactor"]), deck.name)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--xsdir", help="path to your MCNP xsdir; tables are chosen from it")
    ap.add_argument("--out", default=os.path.join(HERE, "inputs"))
    ap.add_argument("--only", default="pwr,bwr,msr,pebble")
    a = ap.parse_args()
    lib = Library(a.xsdir)
    rows, decks = [], []
    for key in a.only.split(","):
        for deck in BUILDERS[key](lib):
            if deck.name in KINETICS:
                deck.d("kopts blocksize=10 kinetics=yes precursor=yes")
                deck.meta["kinetics"] = "yes"
            decks.append(deck)
            path = deck.write(a.out)
            rows.append(dict(deck=deck.name, file=os.path.relpath(path, HERE), title=deck.title,
                             **{k: v for k, v in deck.meta.items()}))
            print(f"wrote {os.path.relpath(path, HERE)}")
    keys = []
    for r in rows:
        for k in r:
            if k not in keys:
                keys.append(k)
    with open(os.path.join(a.out, "manifest.csv"), "w", newline="") as f:  # noqa: SIM115
        w = csv.DictWriter(f, fieldnames=keys, lineterminator="\n")
        w.writeheader()
        for r in rows:
            w.writerow(r)
    with open(os.path.join(HERE, "run_order.txt"), "w") as f:
        f.write("# Run order for run_all.sh: infinite lattices, then base cores, then the series.\n")
        f.write("# Comment a line out with # to skip it.\n")
        for deck in sorted(decks, key=priority):
            f.write(deck.name + "\n")
    with open(os.path.join(a.out, "tables_used.txt"), "w") as f:
        f.write("\n".join(sorted(lib.used)) + "\n")
    with open(os.path.join(a.out, "substitutions.txt"), "w") as f:
        f.write(f"xsdir: {a.xsdir or 'none (ENDF/B-VII.1 names)'}\n")
        f.write("\n".join(sorted(lib.substitutions)) + ("\n" if lib.substitutions else "none\n"))
    if lib.substitutions:
        print(f"{len(lib.substitutions)} nuclide substitutions (see inputs/substitutions.txt):")
        for line in sorted(lib.substitutions):
            print("  " + line)
    print(f"{len(rows)} inputs; {len(lib.used)} nuclear data tables listed in inputs/tables_used.txt")


if __name__ == "__main__":
    try:
        main()
    except KeyError as e:
        sys.exit(f"Cannot build the inputs from this xsdir: {e.args[0]}\n"
                 "That xsdir is missing a whole element or S(a,b) family, so it is probably not a "
                 "complete MCNP data library. Check that it is the xsdir that came with MCNP.")
