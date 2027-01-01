#!/usr/bin/env python3
"""Write src/game/academy/openmcChecked.ts: our OpenMC runs beside what real reactors measured, for the Results app.

    python3 tools/openmc/checked.py

Reads reference/openmc/: measured.json (the real machines, each with its page), summary.csv and derived.json (our first 60 runs),
the first load's days (burnData.ts, made from burn_results.zip), and first_core.json (the real first core, if it has been run: tools/openmc/first_core).
Never edit the .ts by hand. scripts/openmc-checked.test.mjs checks it.
"""
import csv
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF = os.path.join(ROOT, "reference", "openmc")
load = lambda n: json.load(open(os.path.join(REF, n)))                      # noqa: E731
K = {r["deck"]: (float(r["keff"]), float(r["sigma"])) for r in csv.DictReader(open(os.path.join(REF, "summary.csv")))}
D, M = load("derived.json"), load("measured.json")
rho = lambda k: (k - 1) / k * 1e5                                           # noqa: E731  pcm
err = lambda k, s: s / k / k * 1e5                                          # noqa: E731
F = 1.8                                                                     # a degree C is this many degrees F


def cross(x0, a, x1, b):
    """Where k crosses 1 on the straight line (in reactivity) between two cases, and one sigma of it."""
    at = lambda p, q: x0 + (x1 - x0) * p / (p - q)                          # noqa: E731
    p, q = rho(a[0]), rho(b[0])
    return at(p, q), math.hypot(at(p + err(*a), q) - at(p, q), at(p, q + err(*b)) - at(p, q))


def row(ours, plant, key, times=1.0, layout=None, d=1):
    r = M[plant][key]
    v = lambda x: None if x is None else {"v": round(x[0], d), "s": None if x[1] is None else round(x[1], d)}    # noqa: E731
    return dict(ours=v(ours), layout=v(layout), real={"v": round(r["v"] * times, 2), "s": round(r["s"] * times, 1) if r.get("s") else None}, cite={"ref": r["ref"], "page": r["page"]})


pair = lambda q: (q["value"], q["sigma"])                                    # noqa: E731
P = D["pwr"]
boron = cross(975, K["pwr/pwr_core_hzp_aro"], 1500, K["pwr/pwr_core_hzp_b1500"])
height = cross(80, K["pebble/pebble_core_h080"], 100, K["pebble/pebble_core_h100"])
hot = (P["doppler_pcm_per_K"]["value"] + P["moderator_temp_coeff_pcm_per_K"]["value"], math.hypot(P["doppler_pcm_per_K"]["sigma"], P["moderator_temp_coeff_pcm_per_K"]["sigma"]))
burn = open(os.path.join(ROOT, "src", "game", "reload", "burnData.ts")).read()
days = float(re.search(r'"core1":\{"days":([\d.]+)', burn).group(1))

first, where = {}, os.path.join(REF, "first_core.json")
if os.path.exists(where):
    R = {r["case"]: r for r in load("first_core.json")["cases"]}
    a = R["rods_out"]
    ka = (a["k"], a["sigma"])
    worth = M["pwr"]["bank_d_pcm"]["v"] / (M["pwr"]["boron_ppm"]["v"] - 902)    # the plant's own boron worth: bank D in, 73 ppm less
    first["k"] = {"v": round(ka[0], 5), "s": round(ka[1], 5)}
    first["boron"] = (975 + rho(ka[0]) / worth, err(*ka) / worth)
    diff = lambda p, q: (rho(p["k"]) - rho(q["k"]), math.hypot(err(p["k"], p["sigma"]), err(q["k"], q["sigma"])))    # noqa: E731
    if "bank_d_in" in R:
        first["bankD"] = diff(a, R["bank_d_in"])
    if "cool" in R and "warm" in R:
        x, dt = diff(R["warm"], R["cool"]), R["warm"]["kelvin"] - R["cool"]["kelvin"]
        first["hot"] = (x[0] / dt, x[1] / dt)
    first["neutrons"] = sum(q["neutrons"] for q in R.values())
    first["rods"] = 1268                                                    # counted from the plant's layout (src/game/outage/beavrs.ts)
if first and a.get("detector_method") == 2 and a["neutrons"] >= 3e7:         # a map takes far more neutrons to settle than k does
    real = M["pwr"]["detector_map"]["by_group"]
    name = lambda r, c: f"{max(abs(r - 7), abs(c - 7))}-{min(abs(r - 7), abs(c - 7))}"                                # noqa: E731
    both = {}
    for r in range(15):
        for c in range(15):
            if a["power"][r][c] > 0:
                both.setdefault(name(r, c), []).append((a["power"][r][c], a["detector"][r][c]))
    mean = lambda x: sum(x) / len(x)                                         # noqa: E731
    n = {g: len(v) for g, v in both.items()}
    det = {g: mean([q[1] for q in both[g]]) for g in real}
    norm = lambda m: {g: v / (sum(m[h] * n[h] for h in real) / sum(n[h] for h in real)) for g, v in m.items()}          # noqa: E731  average 1 over the squares measured
    det, got = norm(det), norm({g: real[g] for g in real})
    miss = {g: det[g] / got[g] - 1 for g in real}
    first["map"] = {g: [round(mean([q[0] for q in both[g]]), 3), round(det[g], 3) if g in real else None, round(got[g], 3) if g in real else None] for g in sorted(both)}
    first["rms"] = round(100 * math.sqrt(sum(n[g] * miss[g] ** 2 for g in real) / sum(n[g] for g in real)), 1)
    first["worst"] = round(100 * max(abs(v) for v in miss.values()), 1)
    first["height"] = a["height"]

out = {
    "pwr": {"rows": {
        "boron": row(boron, "pwr", "boron_ppm", layout=first.get("boron"), d=0),
        "bankD": row(pair(P["bankD_integral_worth_pcm"]["1.0"]), "pwr", "bank_d_pcm", layout=first.get("bankD"), d=0),
        "hotter": row(hot, "pwr", "isothermal_pcm_per_F", F, layout=first.get("hot"), d=1),
        "days": row((days, None), "pwr", "first_cycle_days", d=0),
    }, "first": {k: first[k] for k in ("k", "neutrons", "rods", "map", "rms", "worst", "height") if k in first} if first else None},
    "msr": {"rows": {
        "rods": row(pair(D["msr"]["rods_integral_worth_pcm"]["1.0"]), "msr", "three_rods_pcm", d=0),
        "salt": row(pair(D["msr"]["salt_temp_coeff_pcm_per_K"]), "msr", "fuel_salt_1e5_per_F", F, d=1),
        "hotter": row(pair(D["msr"]["isothermal_temp_coeff_pcm_per_K"]), "msr", "isothermal_1e5_per_F", F, d=1),
    }},
    "pebble": {"rows": {"height": row(height, "pebble", "critical_height_cm", d=1)}},
    "bwr": {"rows": {}},
}
# What the rods take away, in pcm, with one sigma: the curves the Results app draws.
worths = {"pwr": P["bankD_integral_worth_pcm"], "msr": D["msr"]["rods_integral_worth_pcm"]}
even = load("bwr_even_map.json")["states"]
w = {p: [[0, 0, 0]] + [[round(float(x) * 100), round(q["value"]), round(q["sigma"])] for x, q in t.items()] for p, t in worths.items()}
w["bwr"] = [[q["blades"], round(rho(even[0]["k"]) - rho(q["k"])), round(math.hypot(err(even[0]["k"], even[0]["s"]), err(q["k"], q["s"]))) if q["blades"] else 0] for q in even]
w["pebble"] = [[0, 0, 0]] + [[round(float(x) * 100), round(q["value"]), round(q["sigma"])] for x, q in D["pebble"]["rods_worth_h175_pcm"].items()]

text = ["// Generated by tools/openmc/checked.py from reference/openmc/. Do not edit by hand.",
        'import type { Cite } from "./refs";', "",
        "export type Num = { v: number; s: number | null };",
        "/** ours: the teaching core. layout: the same code given the real plant's own core. real: what the plant measured. */",
        "export type Check = { ours: Num; layout: Num | null; real: Num; cite: Cite };",
        "/** map: by symmetry group, the power, our detector signal and the plant's. It comes with a long enough run. */",
        "export type FirstCore = { k: Num; neutrons: number; rods: number; map?: Record<string, [number, number | null, number | null]>; rms?: number; worst?: number; height?: number[] };", "",
        "export const CHECKED: Record<\"pwr\" | \"bwr\" | \"msr\" | \"pebble\", { rows: Record<string, Check>; first?: FirstCore | null }> = " + json.dumps(out) + ";", "",
        "/** What the rods take away: [percent in, pcm, one sigma]. */",
        "export const WORTH: Record<\"pwr\" | \"bwr\" | \"msr\" | \"pebble\", [number, number, number][]> = " + json.dumps(w) + ";", ""]
open(os.path.join(ROOT, "src", "game", "academy", "openmcChecked.ts"), "w").write("\n".join(text))
for p, q in out.items():
    for n_, r in q["rows"].items():
        print(p, n_, "ours", r["ours"], "layout", r["layout"], "real", r["real"])
print({k: first[k] for k in ("k", "rms", "worst") if k in first})
print(w)
