"""The BWR's power maps and k at five blade positions, from two long runs each. Writes reference/openmc/bwr_even_map.json.

  python tools/openmc/bwr_even.py <coffee-criticality-openmc folder>     (needs OpenMC's Python, to read statepoints)

Each position is run twice, with its own random numbers: the same cores as bwr/bwr_core_hot_aro and _blades_*, 500 counted batches of 200,000 neutrons each. A core this large
drifts from side to side during a run, so a raw map is lopsided even after a long warm-up. The loading is the same in all
eight eighths, so the two maps are averaged, and then the eight eighths are. What is left is how far the two runs still
differ after that: `agree_rms_pct` and `agree_max_pct` (one bundle), and `axial_agree_max` for the height profile, where the
average is 1. core3d.py, curves.py and import_results.py read the file.
"""
import json, os, sys
import numpy as np
import openmc

SRC = os.path.abspath(sys.argv[1]); sys.path.insert(0, SRC)
from gen import bwr
PAIR = ["7_blades/bwr_core_hot_blades_%03d/statepoint.900.h5", "8_blades_again/bwr_core_hot_blades_%03d/statepoint.900.h5"]
RUNS = {0: ["3_tilt/bwr_core_hot_aro/statepoint.600.h5", "6_settled/bwr_core_hot_aro/statepoint.900.h5"]}
RUNS.update({b: [p % b for p in PAIR] for b in (25, 50, 75, 100)})
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../reference/openmc/bwr_even_map.json")

_, core = bwr.core_layout(); core = set(core)
assert core == {(-1 - i, j) for i, j in core} == {(j, i) for i, j in core}, "the core is not the same in all eight eighths"


def read(path):
    with openmc.StatePoint(os.path.join(SRC, "followup/runs", path), autolink=False) as s:
        t, h = s.tallies[1], s.tallies[2]
        nx, ny, _ = (int(v) for v in t.filters[0].mesh.dimension)
        g = t.get_values(scores=["fission"]).reshape(ny, nx)
        a = h.get_values(scores=["fission"]).ravel()
        info = {"run": path.split("/statepoint")[0], "k": round(s.keff.n, 5), "sigma": round(s.keff.s, 5), "warm_up": int(s.n_inactive), "counted": int(s.n_batches - s.n_inactive), "neutrons": int(s.n_particles)}
    done = json.load(open(os.path.join(SRC, "followup/runs", os.path.dirname(path), "result.json")))
    info["seconds"] = done["seconds"]
    assert (g > 0).sum() == len(core)
    return g * len(core) / g.sum(), a / a.mean(), info


def fold(g):
    return sum(np.rot90(m, k) for m in (g, g.T) for k in range(4)) / 8


def state(blades, paths):
    maps, high, info = zip(*(read(p) for p in paths))
    one, two = (fold(m) for m in maps); even = (one + two) / 2; on = even > 0
    off = lambda a, b: 100 * np.abs(a - b)[on] / b[on]
    rms = lambda a, b: round(float(np.sqrt((off(a, b) ** 2).mean())), 2)
    ks, sig = [r["k"] for r in info], [r["sigma"] for r in info]
    # The error of the average: OpenMC's own, or half the gap between the two runs, whichever is larger.
    s = max(np.hypot(*sig) / 2, abs(ks[0] - ks[1]) / 2)
    return {"blades": blades, "k": round(sum(ks) / 2, 5), "s": round(float(s), 5), "gap_sigmas": round(abs(ks[0] - ks[1]) / float(np.hypot(*sig)), 2), "runs": info,
            "raw_rms_pct": [rms(m, fold(m)) for m in maps], "agree_rms_pct": rms(one, two), "agree_max_pct": round(float(off(one, two).max()), 2),
            "axial_agree_max": round(float(np.abs(high[0] - high[1]).max()), 4), "peak": round(float(even.max()), 3),
            "grid": [[round(float(v), 4) for v in row] for row in even], "axial": [round(float(v), 4) for v in sum(high) / 2]}


FINISHED = "2026-12-25"                                    # the day the last of them ended (followup/queue.log)
out = {"finished": FINISHED, "states": [state(b, p) for b, p in RUNS.items()]}
json.dump(out, open(OUT, "w"), separators=(",", ":"))
for q in out["states"]:
    print({k: v for k, v in q.items() if k not in ("grid", "axial", "runs")})
