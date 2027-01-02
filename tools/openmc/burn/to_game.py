#!/usr/bin/env python3
"""Turn the finished burn runs into the game's core solver data: src/game/reload/burnData.ts.

    python3 tools/openmc/burn/to_game.py folder_with_the_json_files [--tune]

Needs NumPy and SciPy. The folder is burn_results.zip, unpacked. Never edit burnData.ts by hand.

What the game needs is an answer for any layout a player makes, in a second, on a phone. OpenMC cannot do that, so the game has a
small two-group solver (src/game/reload/solver.ts). Everything it knows comes from here:

  tables       what one assembly does to fast and slow neutrons, by enrichment and burn-up: the six assembly runs
  corrections  how those numbers move with boron, with xenon and with the boron the fuel burned under before: fitted to the
               1,705 assembly records inside the four cores
  xenon        how much of it a given power holds: fitted to the same records
  edge         what the water and steel round the core do: averaged over every step of the four cores
  tune         three factors that a coarse solver needs (fast spread in the fuel, fast spread and slowing-down at the edge):
               fitted to core1 and core2_low ONLY. core2_outer and core2_middle are never shown to it, so they test it.

The solver here is the same as the game's, cell for cell. --tune fits the three factors again (about two minutes).
"""
import json
import os
import sys

import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl
from scipy.optimize import least_squares

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SRC = [a for a in sys.argv[1:] if not a.startswith("--")][0]
TUNE = [1.3289880, 2.1435452, 0.9154029]
ASSY, CELLS, WALL = 21.5, 4, 0.5                       # cm; cells across one assembly; a black wall outside (flux / current = 2)
TAU = 8.0                                              # MWd/kg: how long fuel remembers the boron it burned under
ENRICH = [1.6, 2.4, 3.1, 3.5, 4.5, 5.0]
CORES = ["core1", "core2_low", "core2_outer", "core2_middle"]
KEYS = [("D", 0), ("D", 1), ("Sa", 0), ("Sa", 1), ("S12", None), ("nSf", 0), ("nSf", 1), ("kSf", 0), ("kSf", 1)]
# Minor isotopes went in as a trace of boron-10 (README). It counts as boron in the tally and is not in the water. At a trace of
# 0.003 it makes this share of all absorption, fast and slow: read off the steps where the water held no boron at all.
TRACE = (0.00078, 0.00402)


# The burn chain credits a split atom with 193 to 202 MeV. A reactor also keeps the heat of the gammas given off when neutrons are captured:
# 6.9 MeV for each fission, counted in tools/openmc/friday (README). So the fuel did 3.5 % more than its label says, at every step.
HEAT = 1.035


def load(name):
    d = json.load(open(os.path.join(SRC, name + ".json")))
    if name.startswith("core") and d.get("method") != 2:
        sys.exit(f"{name} was burned the old way, with a power that swings. Use the results of 24 December 2026 or later.")
    for s in d["steps"]:
        s["burnup"], s["days"] = round(s["burnup"] * HEAT, 5), s["days"] * HEAT
    d["end"], d["endDays"] = d["end"] * HEAT, d["endDays"] * HEAT
    return d


def spots(g):
    a, b = map(int, g.split("-"))
    return 1 if a == 0 else 4 if b in (0, a) else 8


def relative(step, groups):
    return {g: p / spots(g) * 193 for g, p in zip(groups, step["power"])}


def pick(node, key):
    v = node[key[0]]
    return v if key[1] is None else v[key[1]]


def boron(node, g, trace):
    """Absorption by the boron in the water alone."""
    return node["SaB"][g] - TRACE[g] * trace / 0.003 * node["Sa"][g]


# ------------------------------------------------------------------------------------------------- one assembly, by burn-up
TABLE = {}
for e in ENRICH:
    s = load(f"assy_{round(e * 10)}")["steps"]
    n = [x["node"]["fuel"] for x in s]
    t = TABLE[e] = {k: np.array([pick(x, k) for x in n]) for k in KEYS}
    t["B"] = np.array([x["burnup"] for x in s], float)
    t["Xe"] = np.array([x["atoms"]["Xe135"][0] for x in s])
    for g in (0, 1):
        b = np.array([boron(x, g, y["asBoron"]) for x, y in zip(n, s)])
        t[("b", g)] = b / 600                          # per ppm
        t[("Sa", g)] = t[("Sa", g)] - b                # without the water's boron
    t["k"] = np.array([[x["k"], x["s"]] for x in s])


def table(e, B, k):
    return np.interp(B, TABLE[e]["B"], TABLE[e][k])


# ------------------------------------------------------------------------------- every assembly in every step of the four cores
RUN = {c: load(c) for c in CORES}
END = {}
ROWS = []
for c in CORES:
    d = RUN[c]
    if c == "core1":
        now = {g: [e, 0.0, 0.0] for g, e in d["fuel"].items()}
    else:
        now = {g: [3.5, 0.0, 0.0] if how == "fresh" else list(END["core1"][s]) for g, (how, s) in d["layout"].items()}
    st = d["steps"]
    for i, s in enumerate(st):
        p = relative(s, d["groups"])
        if i:
            db, was, ppm = s["burnup"] - st[i - 1]["burnup"], relative(st[i - 1], d["groups"]), st[i - 1]["ppm"]
            before = {g: list(v) for g, v in now.items()}
            for g, v in now.items():
                q = db * was[g]
                w = np.exp(-q / TAU)
                v[2] = v[2] * w + (ppm - 600) / 1000 * TAU * (1 - w)
                v[1] += q
        for j, g in enumerate(d["groups"]):
            ROWS.append(dict(core=c, i=i, g=g, e=now[g][0], B=now[g][1], h=now[g][2], ppm=s["ppm"], p=p[g], node=s["node"][g], trace=s["asBoron"], Xe=s["atoms"]["Xe135"][j]))
    f = (d["end"] - st[-2]["burnup"]) / (st[-1]["burnup"] - st[-2]["burnup"])
    END[c] = {g: [v[0], before[g][1] + f * (v[1] - before[g][1]), before[g][2] + f * (v[2] - before[g][2])] for g, v in now.items()}

col = {k: np.array([r[k] for r in ROWS]) for k in ("e", "B", "h", "ppm", "p", "Xe", "i")}
weight = np.sqrt([spots(r["g"]) for r in ROWS])


def fit(X, y, w=None):
    w = np.ones(len(y)) if w is None else w
    c = np.linalg.lstsq(X * w[:, None], y * w, rcond=None)[0]
    return c, float((y - X @ c).std())


# ------------------------------------------------------------------------------------------------------------- corrections
one = np.ones(len(ROWS))
tableXe = np.array([table(r["e"], r["B"], "Xe") for r in ROWS])
hasXe = tableXe > 1e-10
xe = np.where(hasXe, col["Xe"] / np.maximum(tableXe, 1e-12) - 1, 0.0)
CORR, LEFT = {}, {}
for k in KEYS:
    a = np.array([pick(r["node"], k) - (boron(r["node"], k[1], r["trace"]) if k[0] == "Sa" else 0) for r in ROWS])
    t = np.array([table(r["e"], r["B"], k) for r in ROWS])
    CORR[k], LEFT[k] = fit(np.c_[one, (col["ppm"] - 600) / 1000, xe, col["h"]], a / t - 1, weight)
BOR = {}
for g in (0, 1):
    use = col["ppm"] > 50
    a = np.array([boron(r["node"], g, r["trace"]) / max(r["ppm"], 1) for r in ROWS])
    t = np.array([table(r["e"], r["B"], ("b", g)) for r in ROWS])
    BOR[g], LEFT[("b", g)] = fit(np.c_[one, (col["ppm"] - 600) / 1000][use], (a / t - 1)[use])
use = (col["i"] > 0) & hasXe
ratio, p = col["Xe"][use] / tableXe[use], col["p"][use]
XENON = float(min(np.arange(0.2, 6, 0.05), key=lambda a: ((ratio - p * (1 + a) / (1 + a * p)) ** 2).sum()))
XE_LEFT = float((ratio - p * (1 + XENON) / (1 + XENON * p)).std())

# -------------------------------------------------------------------------------------------------------------------- edge
EDGE = {}
for c in CORES:
    for s in RUN[c]["steps"]:
        for g, n in s["node"].items():
            if n["nSf"][1] == 0:
                per = [n["SaB"][0] / s["ppm"], n["SaB"][1] / s["ppm"]] if s["ppm"] > 50 else [np.nan, np.nan]
                EDGE.setdefault(g, []).append([*n["D"], n["Sa"][0] - n["SaB"][0], n["Sa"][1] - n["SaB"][1], n["S12"], *per])
EDGE = {g: np.nanmean(np.array(v), 0) for g, v in EDGE.items() if len(v) > 20}


# ----------------------------------------------------------------------------------------- the solver (the game's, in Python)
def constants(state, ppm, power, xenon, tune):
    out = {}
    for g, (e, B, h) in state.items():
        q = power.get(g, 1.0)
        x = ((q * (1 + XENON) / (1 + XENON * q) if xenon else 0.0) - 1) if table(e, B, "Xe") > 1e-10 else 0.0
        v = np.array([1, (ppm - 600) / 1000, x, h])
        f = {k: table(e, B, k) * (1 + CORR[k] @ v) for k in KEYS}
        b = [table(e, B, ("b", i)) * ppm * (1 + BOR[i] @ v[:2]) for i in (0, 1)]
        out[g] = [f[("D", 0)] * tune[0], f[("D", 1)], f[("Sa", 0)] + b[0], f[("Sa", 1)] + b[1], f[("S12", None)], f[("nSf", 0)], f[("nSf", 1)], f[("kSf", 0)], f[("kSf", 1)]]
    for g, v in EDGE.items():
        out[g] = [v[0] * tune[1], v[1], v[2] + v[5] * ppm, v[3] + v[6] * ppm, v[4] * tune[2], 0, 0, 0, 0]
    return out


N = int(8.5 * CELLS)
AT = [(i + CELLS // 2) // CELLS for i in range(N)]     # which assembly each cell belongs to; the middle one is cut in half


def solve(X):
    pad = "8-7" if "8-7" in X else "8-6"
    m = np.array([[X.get(f"{max(a, b)}-{min(a, b)}", X[pad]) for b in AT] for a in AT]).transpose(2, 0, 1)
    h, n2 = ASSY / CELLS, N * N
    at = np.arange(n2).reshape(N, N)

    def matrix(D, lose):
        rows, cols, vals, diag = [], [], [], lose.copy()
        for a, b in ((np.s_[:-1, :], np.s_[1:, :]), (np.s_[:, :-1], np.s_[:, 1:])):
            c = 2 * D[a] * D[b] / (D[a] + D[b]) / h / h
            rows += [at[a].ravel(), at[b].ravel()]
            cols += [at[b].ravel(), at[a].ravel()]
            vals += [-c.ravel()] * 2
            diag[a] += c
            diag[b] += c
        for e in (np.s_[-1, :], np.s_[:, -1]):
            diag[e] += 1 / (1 / WALL + h / 2 / D[e]) / h
        return sl.splu(sp.csc_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(n2, n2)) + sp.diags(diag.ravel()).tocsc())

    M1, M2 = matrix(m[0], m[2] + m[4]), matrix(m[1], m[3])
    s12, f1, f2 = m[4].ravel(), m[5].ravel(), m[6].ravel()
    src, k = f1 + f2, 1.0
    src = src / src.sum()
    for _ in range(600):
        p1 = M1.solve(src)
        p2 = M2.solve(s12 * p1)
        new = f1 * p1 + f2 * p2
        kn = new.sum()
        new /= kn
        done = abs(kn - k) < 1e-7 and np.abs(new - src).max() < 1e-8
        k, src = kn, new
        if done:
            break
    P = (m[7].ravel() * p1 + m[8].ravel() * p2).reshape(N, N)
    A = np.array(AT)
    out = {g: P[np.ix_(A == int(g.split("-")[0]), A == int(g.split("-")[1]))].mean() for g in X if X[g][8] > 0}
    t = sum(out[g] * spots(g) for g in out)
    return k, {g: v * 193 / t for g, v in out.items()}


def misses(tune, cores):
    r = []
    for c in cores:
        for i, s in enumerate(RUN[c]["steps"]):
            ref = relative(s, RUN[c]["groups"])
            st = {x["g"]: [x["e"], x["B"], x["h"]] for x in ROWS if x["core"] == c and x["i"] == i}
            k, o = solve(constants(st, s["ppm"], ref, i > 0, tune))
            r.append((1 / s["k"] - 1 / k) * 1e5 / 150)
            r += [(o[g] - ref[g]) / 0.08 * np.sqrt(spots(g) / 8) for g in ref]
    return np.array(r)


if "--tune" in sys.argv:
    TUNE = [round(float(x), 7) for x in least_squares(misses, TUNE, args=(("core1", "core2_low"),), diff_step=0.02).x]
    print("tuned on core1 and core2_low:", TUNE)

# --------------------------------------------------------------------------------------------------------------- write it
r5 = lambda v, n=5: [float(f"%.{n}g" % x) for x in v]
order = [k for k in KEYS] + [("b", 0), ("b", 1), "Xe"]
name = lambda k: k if isinstance(k, str) else k[0] + ("" if k[1] is None else str(k[1] + 1))
tables = {str(e): {"B": TABLE[e]["B"].tolist(), "k": [r5(x) for x in TABLE[e]["k"]], **{name(k): r5(TABLE[e][k]) for k in order}} for e in ENRICH}
runs = {}
for c in CORES:
    d = RUN[c]
    runs[c] = dict(
        days=round(d["endDays"], 1), end=round(d["end"], 3),
        layout={g: ([d["fuel"][g], None] if c == "core1" else [3.5, None] if how == "fresh" else [d["fuel"][g], s]) for g, (how, s) in (d.get("layout") or {g: ("fresh", None) for g in d["groups"]}).items()},
        steps=[dict(burnup=s["burnup"], days=round(s["days"], 1), boron=round(s["ppmCritical"]), hottest=round(s["hottest"], 3), power=r5([relative(s, d["groups"])[g] for g in d["groups"]], 4),
                    who={k: round(v, 4) for k, v in s["who"].items()}) for s in d["steps"]])
who = {str(e): [[s["burnup"], *[round(s["who"][x], 4) for x in ("U235", "U238", "Pu239", "Pu240", "Pu241")]] for s in load(f"assy_{round(e * 10)}")["steps"]] for e in ENRICH}
body = dict(
    groups=RUN["core1"]["groups"], perDay=round(RUN["core1"]["end"] / RUN["core1"]["endDays"], 7), library=RUN["core1"]["library"],
    tables=tables, corrections={name(k): r5(CORR[k]) for k in KEYS} | {"b1": r5(BOR[0]), "b2": r5(BOR[1])},
    xenon=round(XENON, 3), memory=TAU, edge={g: r5(v) for g, v in EDGE.items()}, tune=TUNE,
    after={g: [v[0], round(v[1], 3), round(v[2], 3)] for g, v in END["core1"].items()}, runs=runs, who=who)
ts = ("/** Generated by tools/openmc/burn/to_game.py from the finished OpenMC burn runs. Do not edit by hand. */\n"
      'import type { BurnData } from "./solver";\n\nexport const BURN: BurnData = ' + json.dumps(body, separators=(",", ":")) + ";\n")
dst = os.path.join(ROOT, "src", "game", "reload", "burnData.ts")
os.makedirs(os.path.dirname(dst), exist_ok=True)
open(dst, "w").write(ts)
print("wrote", os.path.relpath(dst, ROOT), len(ts) // 1024, "KB")
print("left over after the corrections:", {name(k): round(v, 4) for k, v in LEFT.items()}, "xenon", round(XE_LEFT, 3))
