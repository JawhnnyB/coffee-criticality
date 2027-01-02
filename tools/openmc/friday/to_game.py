#!/usr/bin/env python3
"""Turn the finished runs into what the two Friday desks read: src/game/refuel/fridayRuns.ts.

    python3 tools/openmc/friday/to_game.py folder_with_the_json_files        (out/, or friday_results.zip unpacked)

Needs NumPy and SciPy. Never edit fridayRuns.ts by hand. OpenMC can't answer for every bundle a player draws, so the desk has short sums,
fitted here to the fresh bundles:

  k       of a layer, from its average enrichment, its steam, and how many gadolinia rods it has
  pins    where the power sits: the map of an all-4.8 % layer, then each rod's own enrichment, and the shade gadolinia casts on its neighbours
  burn    what a layer loses as it burns, and how much gadolinia is left (the difference between the bundle with and without it)
  pebble  k of one pebble by burnup, and the two numbers that give the shape of the four whole cores

Two layers drawn by chance (fresh_drawn_*) are never used in a fit, so they test it. scripts/refuel.test.mjs does, from
scripts/fixtures/friday-runs.json, written here too. Burnups are multiplied by 1.035 (README).
"""
import json
import os
import sys

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bundle  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = sys.argv[1]
HEAT = 1.035
VOID = {"v00": 0.0, "v40": 0.4, "v70": 0.7}
E = {"C": 2.0, "L": 3.4, "H": 4.8, "G": 3.8}
WATER = {35, 36, 45, 46, 53, 54, 63, 64}
PART = {25, 26, 47, 52, 73, 74, 3, 6, 30, 60, 93, 96, 39, 69}
GAD = (22, 27, 72, 77, 42, 24, 75, 57)
NEW = (11, 18, 81, 88, 22, 27, 72, 77)
# which rod stands where, for every fresh case: (top layer?, all one kind, gadolinia places, the corner rod)
LAYOUT = {"allL": (0, "L", (), "L"), "allH": (0, "H", (), "H"), "gad0": (0, 0, (), "L"), "gad1": (0, 0, (22,), "L"), "gad4": (0, 0, (22, 27, 72, 77), "L"),
          "low": (0, 0, GAD, "L"), "gad14": (0, 0, (*GAD, 11, 18, 81, 88, 44, 55), "L"), "top": (1, 0, (), "L"), "topH": (1, "H", (), "H"),
          "corner": (0, 0, (), "C"), "new_low": (0, 0, (*NEW, 44, 55), "C"), "new_top": (1, 0, NEW, "C"), "drawn_low": (0, bundle.DRAWN["drawn_low"]), "drawn_top": (1, bundle.DRAWN["drawn_top"])}
TESTS = ("drawn_low", "drawn_top")


def load(name):
    p = os.path.join(SRC, name + ".json")
    return json.load(open(p)) if os.path.exists(p) else None


def rods(name):
    if len(LAYOUT[name]) == 2:
        return list(LAYOUT[name][1])
    top, only, gad, corner = LAYOUT[name]
    out = []
    for i in range(100):
        r, c = divmod(i, 10)
        rim = (r in (0, 9)) + (c in (0, 9))
        out.append("." if i in WATER or (top and i in PART) else only or ("G" if i in gad else corner if rim == 2 else "L" if rim else "H"))
    return out


CASE = {}
for n in LAYOUT:
    d = {v: load(f"fresh_{n}_{v}") for v in VOID}
    d = {v: x for v, x in d.items() if x}
    if not d:
        sys.exit(f"fresh_{n} is missing")
    pins = np.zeros(100)
    for x in d.values():
        for p, v in x["pins"].items():
            r, c = map(int, p.split("-"))
            pins[r * 10 + c] += v / len(d)
    CASE[n] = dict(top=LAYOUT[n][0], rods=rods(n), k={v: x["k"] for v, x in d.items()}, pins=pins)
    assert all((a == ".") == (b == 0) for a, b in zip(CASE[n]["rods"], pins)), n
FIT = [n for n in CASE if n not in TESTS]


def facts(c):
    e = [E[p] for p in c["rods"] if p != "."]
    return len(e), float(np.mean(e))


# the power map of a layer of nothing but 4.8 % rods, evened out over the places that match
fold = {0: lambda r, c: min((r, c), (c, r), (9 - c, 9 - r), (9 - r, 9 - c)), 1: lambda r, c: min((r, c), (9 - r, 9 - c))}
MAP = {}
for top, n in ((0, "allH"), (1, "topH")):
    p = CASE[n]["pins"]
    same = {}
    for i in range(100):
        same.setdefault(fold[top](*divmod(i, 10)), []).append(p[i])
    MAP[top] = np.array([np.mean(same[fold[top](*divmod(i, 10))]) for i in range(100)])

D2 = np.array([[(a // 10 - b // 10) ** 2 + (a % 10 - b % 10) ** 2 for b in range(100)] for a in range(100)])

# ---------------------------------------------------------------------------------------------------------------- k of a layer
def layer_k(x, c, a):
    n, e = facts(c)
    k = (x[0] + x[1] * np.log(e / 4.8)) * (1 - x[2] * a - x[3] * a * a) * (1 + c["top"] * x[4] * (1 + x[5] * a))
    gad = np.array([p == "G" for p in c["rods"]])       # a rod where the neutrons are is worth more, and rods two places apart shade each other
    bright = sum(MAP[c["top"]][i] ** x[8] * np.exp(-x[9] * ((D2[i] > 2) & (D2[i] < 6) & gad).sum()) for i in np.flatnonzero(gad))
    return k - x[6] * (1 - x[7] * a) * bright * 92 / n


kfit = least_squares(lambda x: [layer_k(x, CASE[n], VOID[v]) - k for n in FIT for v, k in CASE[n]["k"].items()], [1.44, .19, .037, .045, .018, .8, .026, .1, 1, .1], x_scale=[1, .1, .1, .1, .01, 1, .01, .1, 1, .1]).x
miss = {n: round(max(abs(layer_k(kfit, CASE[n], VOID[v]) - k) for v, k in CASE[n]["k"].items()), 4) for n in CASE}
print("k, worst miss:", miss)

# ------------------------------------------------------------------------------------------------------------------- pin power


def pin_power(x, c):
    on = np.array([p != "." for p in c["rods"]])
    e, gad = np.array([E.get(p, 0) for p in c["rods"]]), np.array([p == "G" for p in c["rods"]])
    f = np.zeros(100)
    f[on] = MAP[c["top"]][on] ** (1 - x[6] * (4.8 - e[on].mean())) * (e[on] / 4.8) ** x[0]
    f *= np.exp(-sum(x[i] * ((D2 == d) & gad).sum(1) for i, d in ((2, 1), (3, 2), (4, 4), (5, 5))))
    f[gad] *= x[1]
    spare = np.where(on, 4.8 - e, 0)                     # a weak rod eats fewer neutrons, and its neighbours get them
    f *= np.exp(x[7] * (((D2 == 1) + .5 * (D2 == 2)) * spare).sum(1))
    return f / f[on].mean()


pfit = least_squares(lambda x: np.concatenate([pin_power(x, CASE[n]) - CASE[n]["pins"] for n in FIT]), [.7, .4, .09, .05, .05, .03, .08, .02]).x
for n, c in CASE.items():
    p, on = pin_power(pfit, c), c["pins"] > 0
    print(f"pins {n:8s} hottest {p.max():.3f}, OpenMC {c['pins'].max():.3f}; typical miss {np.sqrt(((p - c['pins'])[on] ** 2).mean()):.3f}{'   not in the fit' if n in TESTS else ''}")

# ------------------------------------------------------------------------------------------------------------------------ burning
AT = [0, .5, 2, 4, 6, 8, 10, 12.5, 15, 20]
plain = {v: load(f"low_{v}_nogad") for v in VOID}
gad = {v: load(f"low_{v}") for v in VOID}
on = lambda d: np.interp(AT, d["burnup"], d["k"])   # noqa: E731
loss = np.mean([on(d)[0] - on(d) for d in plain.values()], 0)
worth = np.mean([on(plain[v]) - on(gad[v]) for v in VOID], 0)
left = np.minimum.accumulate(np.clip(worth / worth[0], 0, 1))

# ------------------------------------------------------------------------------------------------------------------------- pebbles
p = load("peb_burn")
PB, PK = np.array(p["burnup"]) * HEAT, np.array(p["k"])


def zones(n, top):
    return np.array([np.mean([np.interp((j + (i + (s + .5) / 10) / 10) / n * top, PB, PK) for j in range(n) for s in range(10)]) for i in range(10)])


def axial(k, m2, albedo):
    c = m2 / 110 ** 2
    a = np.diag(np.full(10, 1 + 2 * c)) - c * np.eye(10, k=1) - c * np.eye(10, k=-1)
    a[0, 0] -= c * albedo
    a[9, 9] -= c * albedo
    w, v = np.linalg.eig(np.linalg.solve(a, np.diag(k)))
    i = w.real.argmax()
    q = np.abs(v[:, i].real) * k
    return q / q.mean()


CORES = [(d["passes"], d["burnup"] * HEAT, d["k"], np.array(d["axial"]).reshape(10, 2).mean(1)) for d in map(load, ("core_15x90", "core_6x90", "core_15x80", "core_15x100"))]
ZONES = [zones(n, b) for n, b, *_ in CORES]
shape = least_squares(lambda x: np.concatenate([axial(z, *x) - c[3] for z, c in zip(ZONES, CORES)]), [800, 0], bounds=([100, -1], [9000, .99])).x
keep = [c[2] / z.mean() for z, c in zip(ZONES, CORES)]
print("pebble cores: share of neutrons kept", np.round(keep, 4), " peaks", [(c[0], round(axial(z, *shape).max(), 2), round(c[3].max(), 2)) for z, c in zip(ZONES, CORES)])

# ---------------------------------------------------------------------------------------------------------------------- write it
r = lambda v, n=4: [round(float(x), n) for x in v]   # noqa: E731
body = dict(k=dict(zip(("at48", "perLnE", "steam", "steam2", "topGain", "topSteam", "gad", "gadSteam", "gadPlace", "gadShade"), r(kfit, 5))),
            pins=dict(low=r(MAP[0], 3), top=r(MAP[1], 3), power=round(pfit[0], 4), own=round(pfit[1], 4), shade=r(pfit[2:6]), flat=round(pfit[6], 4), spare=round(pfit[7], 5)),
            burn=dict(at=r(np.array(AT) * HEAT, 3), loss=r(loss), gadLeft=r(left, 3)),
            pebble=dict(at=r(PB, 3), k=r(PK), m2=round(shape[0]), albedo=round(shape[1], 3), kept=round(float(np.mean(keep)), 4)))
dst = os.path.join(ROOT, "src", "game", "refuel", "fridayRuns.ts")
open(dst, "w").write("/** Generated by tools/openmc/friday/to_game.py from finished OpenMC runs (that file says what each number is). Do not edit by hand. */\n"
                     "export const FRIDAY = " + json.dumps(body, separators=(",", ":")) + ";\n")
fix = dict(bundles={n: dict(top=c["top"], rods="".join(c["rods"]), k=c["k"], pins=r(c["pins"], 3), fitted=n in FIT) for n, c in CASE.items()},
           cores=[dict(passes=c[0], burnup=round(c[1], 3), k=c[2], axial=r(c[3], 3)) for c in CORES])
open(os.path.join(ROOT, "scripts", "fixtures", "friday-runs.json"), "w").write(json.dumps(fix, separators=(",", ":")) + "\n")
print(json.dumps({k: v for k, v in body.items() if k != "pins"}, indent=1))
