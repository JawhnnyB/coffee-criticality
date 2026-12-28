#!/usr/bin/env python3
"""Turn the results into what the game reads: python3 to_game.py safety_results.zip [--by "who ran it"]   (or a folder of .json files)"""
import json
import math
import os
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, "..", "..", "..", "src", "game", "safety", "neutronRuns.ts")
PIN = 1.15   # the hottest pin against the average of its assembly: too few neutrons land in one pin here to count it, so a usual value


def load(path):
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            rows = [json.loads(z.read(n)) for n in z.namelist() if n.endswith(".json")]
    else:
        rows = [json.load(open(os.path.join(path, n))) for n in sorted(os.listdir(path)) if n.endswith(".json")]
    if any(r["quick"] for r in rows):
        sys.exit("These came from --check. Run it for real first.")
    return {r["case"]: r for r in rows}


def rho(r):
    return (1 - 1 / r["k"]) * 1e5, r["sigma"] / r["k"] ** 2 * 1e5


def step(a, b):
    """pcm from a to b, and its error"""
    (x, sx), (y, sy) = rho(a), rho(b)
    return round(y - x), round(math.hypot(sx, sy))


def weight(m):
    v = [x for row in m for x in row if x > 0]
    f = lambda k: sum(x ** k for x in v) / len(v)  # noqa: E731
    return f(3) / f(2) / f(1)


def main():
    R = load(sys.argv[1])
    by = sys.argv[sys.argv.index("--by") + 1] if "--by" in sys.argv else "the owner's PC"
    out = {"made": {"by": by, "code": "OpenMC " + R["all_in"]["openmc"], "neutrons": sum(r["neutrons"] for r in R.values()), "cases": len(R)}}
    out["rack"] = {k[5:]: [round(r["k"], 5), round(r["sigma"], 5)] for k, r in R.items() if k.startswith("rack_")}
    out["rodsIn"] = step(R["all_in"], R["all_out"])
    out["stuck"] = {k[6:]: step(R["all_in"], r) for k, r in R.items() if k.startswith("stuck_")}
    out["eject"] = {k[6:]: {"pcm": step(R["late_in"], r), "hot": round(r["power"]["assembly"] * PIN, 3), "weight": round(weight(r["power"]["map"]), 3)}
                    for k, r in R.items() if k.startswith("eject_")}
    if all(f"glass_{t}_{b}" in R for t in (565, 583) for b in (600, 1200)):
        out["glass"] = {str(b): {"k": round(R[f"glass_565_{b}"]["k"], 5), "pcmK": [round(x / 18, 2) for x in step(R[f"glass_565_{b}"], R[f"glass_583_{b}"])]} for b in (600, 1200)}
    text = json.dumps(out, indent=1)
    with open(GAME, "w") as f:
        f.write("/* Made by tools/openmc/safety/to_game.py. Don't edit by hand. pcm values are [value, one sigma]. */\n"
                "type Pair = readonly [number, number];\n"
                "export const RUNS: {\n  made: { by: string; code: string; neutrons: number; cases: number };\n  rack: Record<string, Pair>;\n  rodsIn: Pair;\n"
                "  stuck: Record<string, Pair>;\n  eject: Record<string, { pcm: Pair; hot: number; weight: number }>;\n"
                "  glass?: Record<string, { k: number; pcmK: Pair }>;\n} = " + text + " as unknown as never;\n")
    print(text)


if __name__ == "__main__":
    main()
