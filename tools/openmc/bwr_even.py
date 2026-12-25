"""The BWR's power map with all blades out, evened out. Writes reference/openmc/bwr_even_map.json.

  python tools/openmc/bwr_even.py <coffee-criticality-openmc folder>     (needs OpenMC's Python, to read statepoints)

Two long runs of the same core as bwr/bwr_core_hot_aro: 500 counted batches of 200,000 neutrons each. A core this large
drifts from side to side during a run, so a raw map is lopsided even after a long warm-up. The loading is the same in all
eight eighths, so the two maps are averaged, and then the eight eighths are. What is left is how far the two runs still
differ after that: `agree_rms_pct`. core3d.py and import_results.py read the file.
"""
import json, os, sys
import numpy as np
import openmc

SRC = os.path.abspath(sys.argv[1]); sys.path.insert(0, SRC)
from gen import bwr
RUNS = ["3_tilt/bwr_core_hot_aro/statepoint.600.h5", "6_settled/bwr_core_hot_aro/statepoint.900.h5"]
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
    assert (g > 0).sum() == len(core)
    return g * len(core) / g.sum(), a / a.mean(), info


def fold(g):
    return sum(np.rot90(m, k) for m in (g, g.T) for k in range(4)) / 8


maps, high, info = zip(*(read(p) for p in RUNS))
raw = sum(maps) / 2; even = fold(raw); on = even > 0
rms = lambda a, b: round(float(100 * np.sqrt((((a - b)[on] / b[on]) ** 2).mean())), 2)
out = {"runs": info, "raw_rms_pct": [rms(m, fold(m)) for m in maps], "agree_rms_pct": rms(fold(maps[0]), fold(maps[1])),
       "peak": round(float(even.max()), 3), "grid": [[round(float(v), 4) for v in row] for row in even], "axial": [round(float(v), 4) for v in sum(high) / 2]}
json.dump(out, open(OUT, "w"), separators=(",", ":"))
print({k: v for k, v in out.items() if k not in ("grid", "axial")})
