#!/usr/bin/env python3
"""Leakage and buckling worked out from the first 60 OpenMC runs, with nothing new run.

    python3 docs/audit/2026-12-22-builder-physics/derive_from_first_runs.py

Reads reference/openmc/game_data.json, and the enrichment of each PWR position from src/game/core3dData.json.
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
g = json.load(open(os.path.join(ROOT, "reference/openmc/game_data.json")))
core = json.load(open(os.path.join(ROOT, "src/game/core3dData.json")))["pwr"]
C, MS = g["cases"], g["maps_and_spectra"]
k = lambda d: (C[d]["keff"], C[d]["sigma"])

# --- PWR: k of each fuel type with no edge, weighted by where the core makes its power, against k of the whole core
kin = {1.6: k("pwr/pwr_assy_e16_hzp"), 2.4: k("pwr/pwr_assy_e24_hzp"), 3.1: k("pwr/pwr_assy_e31_hzp")}
tag = {(round(x, 1), round(y, 1)): t for (x, y), t in zip(core["xy"], core["tag"])}
P = {}
for x, y, _, p, _ in MS["pwr/pwr_core_hzp_aro"]["mesh_f4"]["cells"]:
    q = min(tag, key=lambda c: math.hypot(c[0] - x, c[1] - y))
    if p > 0 and math.hypot(q[0] - x, q[1] - y) < 11:
        P[q] = P.get(q, 0) + p
made = sum(P.values())
lost = sum(p / kin[tag[q]][0] for q, p in P.items())
kmix = made / lost
s = math.sqrt(sum((sum(p for q, p in P.items() if tag[q] == e) / v ** 2 * sd) ** 2 for e, (v, sd) in kin.items())) * made / lost ** 2
kc, sc = k("pwr/pwr_core_hzp_aro")
print(f"PWR: {len(P)} assemblies, k with no edge {kmix:.5f}, k of the core {kc:.5f}: "
      f"{100 * (1 - kc / kmix):.2f} % leave, +/- {100 * math.hypot(s / kmix, sc / kc):.2f}")

# --- BWR: the same, by steam zone (0, 40, 70 % void from the bottom)
cells = sorted(MS["bwr/bwr_core_hot_aro"]["mesh_f14"]["cells"], key=lambda c: c[2])
kv = [k(f"bwr/bwr_assy_hot_v{v}")[0] for v in ("00", "40", "70")]
pz = [c[3] for c in cells]
zone = [min(2, int(c[2] // (365.76 / 3))) for c in cells]
kmix = sum(pz) / sum(p / kv[z] for p, z in zip(pz, zone))
kb = k("bwr/bwr_core_hot_aro")[0]
print(f"BWR: k with no edge {kmix:.4f}, k of the core {kb:.4f}: about {100 * (1 - kb / kmix):.1f} % leave; "
      f"power by third, bottom up: {[round(sum(p for p, z in zip(pz, zone) if z == i) / sum(pz), 2) for i in range(3)]}")

# --- the axial hill and its best cosine, middle of the core only
for deck, H in (("pwr/pwr_core_hzp_aro", 365.76), ("msr/msr_core_base", 162.56)):
    m = MS[deck]["mesh_f24" if deck.startswith("msr") else "mesh_f14"]
    pts = [(c[2], c[3]) for c in m["cells"] if 0.12 * H < c[2] < 0.88 * H]
    best = (1e99,)
    for i in range(200, 5000):
        B = i * 1e-5
        cc = ss = cs = yc = ys = 0.0
        for z, y in pts:
            c, d = math.cos(B * z), math.sin(B * z)
            cc += c * c; ss += d * d; cs += c * d; yc += y * c; ys += y * d
        det = cc * ss - cs * cs
        a, b = (yc * ss - ys * cs) / det, (ys * cc - yc * cs) / det
        q = sum((a * math.cos(B * z) + b * math.sin(B * z) - y) ** 2 for z, y in pts)
        if q < best[0]:
            best = (q, B, math.hypot(a, b), math.atan2(b, a) / B)
    q, B, A, z0 = best
    print(f"{deck}: B_z = {B:.5f} /cm, zero to zero {math.pi / B:.0f} cm for {H:.0f} cm of fuel, peak at {z0:.0f} cm, fits to {100 * math.sqrt(q / len(pts)) / A:.2f} %")
