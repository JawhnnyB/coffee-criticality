#!/usr/bin/env python3
"""Collect the results of run_all.sh into tables the game and the Academy can use.

  python3 extract.py                 # reads runs/
  python3 extract.py --runs runs_quick

Writes:
  results/summary.csv     one row per input: k-eff, sigma, reactivity, kinetics if present
  results/derived.json    coefficients and curves worked out from the series
  results/game_data.json  derived values plus normalised power maps, axial shapes and spectra

Standard library only. Reads outp (k-eff, kinetics), mctal (spectra) and meshtal (power
maps). Metadata comes from the "c META" lines at the top of each input.
"""
import argparse
import csv
import glob
import json
import math
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
NUM = r"[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?"


def read_meta(path):
    meta = {}
    for ln in open(path, errors="replace"):
        m = re.match(r"^c META (\w+)=(.*)$", ln.strip())
        if m:
            v = m.group(2)
            try:
                v = float(v) if re.fullmatch(NUM, v) else v
            except ValueError:
                pass
            meta[m.group(1)] = v
    return meta


def parse_outp(path):
    out = {}
    text = open(path, errors="replace").read()
    m = re.search(r"final estimated combined collision/absorption/track-length keff =\s*(" + NUM +
                  r")\s+with an estimated standard deviation of\s*(" + NUM + ")", text)
    if m:
        out["keff"], out["sigma"] = float(m.group(1)), float(m.group(2))
    for key, pat in (("beta_eff", r"beta-eff\s+(" + NUM + r")\s+(" + NUM + ")"),
                     ("gen_time", r"gen[.\s-]*time\s+(" + NUM + r")\s+(" + NUM + ")"),
                     ("rossi_alpha", r"rossi-alpha\s+(" + NUM + r")\s+(" + NUM + ")")):
        mm = re.search(pat, text, re.I)
        if mm:
            out[key], out[key + "_sigma"] = float(mm.group(1)), float(mm.group(2))
    mm = re.search(r"(?:computer time|ctm)\s*=\s*(" + NUM + r")\s*minutes", text, re.I)
    if mm:
        out["minutes"] = float(mm.group(1))
    if "warning" in text.lower():
        out["warnings"] = len(re.findall(r"\bwarning\.", text, re.I))
    if re.search(r"fatal error", text, re.I):
        out["fatal"] = True
    return out


def parse_mctal(path):
    """Return {tally number: {"bins": energy upper edges, "vals": [(value, rel), ...]}}."""
    toks = open(path, errors="replace").read().split("\n")
    tallies, i = {}, 0
    while i < len(toks):
        ln = toks[i].split()
        if ln and ln[0] == "tally":
            num = int(ln[1])
            dims, ebins, i = {}, [], i + 1
            while i < len(toks):
                t = toks[i].split()
                if not t:
                    i += 1
                    continue
                key = t[0].lower()
                if key == "vals":
                    break
                if re.fullmatch(r"[fdusmcet][tc]?", key) and len(t) >= 2 and t[1].lstrip("-").isdigit():
                    n = int(t[1])
                    dims[key[0]] = n if n > 0 else 1
                    if key[0] == "e" and n > 0:
                        i += 1
                        nedge = n - (1 if key == "et" else 0)
                        while len(ebins) < nedge and i < len(toks):
                            ebins += [float(x) for x in toks[i].split()]
                            i += 1
                        continue
                    if key[0] == "f" and n > 0:
                        i += 1
                        # cell list on following lines (skip until next key)
                        while i < len(toks) and not re.match(r"^[a-z]", toks[i].strip().lower()):
                            i += 1
                        continue
                i += 1
            nvals = 1
            for k in "fdusmcet":
                nvals *= dims.get(k, 1)
            vals, i = [], i + 1
            while len(vals) < 2 * nvals and i < len(toks):
                vals += [float(x) for x in toks[i].split() if re.fullmatch(NUM, x)]
                i += 1
            pairs = [(vals[k], vals[k + 1]) for k in range(0, len(vals) - 1, 2)]
            tallies[num] = {"bins": ebins, "vals": pairs}
            continue
        i += 1
    return tallies


def parse_meshtal(path):
    """Column-format meshtal. Returns {tally: {"x": edges, "y": edges, "z": edges,
    "cells": [(x, y, z, value, rel), ...]}}."""
    lines = open(path, errors="replace").read().split("\n")
    out, cur, cols = {}, None, None
    for ln in lines:
        m = re.match(r"^\s*Mesh Tally Number\s+(\d+)", ln)
        if m:
            cur = out.setdefault(int(m.group(1)), {"x": [], "y": [], "z": [], "cells": []})
            cols = None
            continue
        if cur is None:
            continue
        m = re.match(r"^\s*([XYZ]) direction:\s*(.*)$", ln)
        if m:
            cur[m.group(1).lower()] = [float(v) for v in m.group(2).split()]
            continue
        if "Result" in ln and "Rel" in ln:
            h = ln.replace("Rel Error", "RelError").replace("Rslt * Vol", "RsltVol").split()
            cols = {name.lower(): k for k, name in enumerate(h)}
            continue
        if cols:
            t = ln.split()
            if len(t) == len(cols) and all(re.fullmatch(NUM, v) for v in t):
                v = [float(x) for x in t]
                cur["cells"].append((v[cols["x"]], v[cols["y"]], v[cols["z"]], v[cols["result"]],
                                     v[cols["relerror"]]))
    return out


def rho_pcm(k):
    return (k - 1.0) / k * 1e5


def rho_sigma_pcm(k, s):
    return s / (k * k) * 1e5


def norm_map(cells):
    """Normalise a fission-rate map to mean 1 over the bins that have fission."""
    vals = [c[3] for c in cells if c[3] > 0]
    if not vals:
        return []
    mean = sum(vals) / len(vals)
    return [[round(c[0], 3), round(c[1], 3), round(c[2], 3), round(c[3] / mean, 5), round(c[4], 5)]
            for c in cells]


def lethargy_spectrum(t):
    """Flux per unit lethargy, normalised to a maximum of 1."""
    bins, vals = t["bins"], t["vals"]
    if len(vals) > len(bins):
        vals = vals[:len(bins)]
    out, lo = [], 1e-11 if bins and bins[0] > 1e-11 else None
    prev = lo
    for e, (v, r) in zip(bins, vals):
        if prev and e > prev:
            out.append([e, v / math.log(e / prev), r])
        prev = e
    peak = max((o[1] for o in out), default=0) or 1.0
    return [[o[0], round(o[1] / peak, 6), round(o[2], 5)] for o in out]


def linfit(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    return b, my - b * mx


def crossing(xs, ks):
    """x where k = 1, by linear interpolation in reactivity between the bracketing points."""
    pts = sorted(zip(xs, ks))
    for (x0, k0), (x1, k1) in zip(pts, pts[1:]):
        r0, r1 = rho_pcm(k0), rho_pcm(k1)
        if r0 == r1:
            continue
        if (r0 <= 0 <= r1) or (r1 <= 0 <= r0):
            return x0 + (0 - r0) * (x1 - x0) / (r1 - r0)
    return None


def derive(rows):
    by = {r["deck"]: r for r in rows if "keff" in r}

    def k(name):
        return by[name]["keff"] if name in by else None

    def rho(name):
        return rho_pcm(by[name]["keff"]) if name in by else None

    def diff(a, b, scale=1.0):
        if a in by and b in by:
            v = (rho(a) - rho(b)) / scale
            s = math.hypot(rho_sigma_pcm(by[a]["keff"], by[a]["sigma"]),
                           rho_sigma_pcm(by[b]["keff"], by[b]["sigma"])) / abs(scale)
            return {"value": round(v, 2), "sigma": round(s, 2)}
        return None

    D = {}
    # k-ladder: infinite pin/cell -> infinite assembly -> finite core
    D["k_ladder"] = {
        "pwr": {"pin_kinf": k("pwr/pwr_pin_e31_hzp"), "assembly_kinf_3.1": k("pwr/pwr_assy_e31_hzp"),
                "core_keff": k("pwr/pwr_core_hzp_aro")},
        "bwr": {"assembly_kinf_hot_40void": k("bwr/bwr_assy_hot_v40"), "core_keff_hot": k("bwr/bwr_core_hot_aro")},
        "msr": {"cell_kinf": k("msr/msr_cell_uf4_200"), "core_keff": k("msr/msr_core_base")},
        "pebble": {"cell_kinf_half_fuel": k("pebble/pebble_cell_half_fuel"),
                   "core_keff_h175": k("pebble/pebble_core_h175")},
    }
    # PWR
    pw = {}
    bx = [(0, "pwr/pwr_core_hzp_b0000"), (500, "pwr/pwr_core_hzp_b0500"), (975, "pwr/pwr_core_hzp_aro"),
          (1500, "pwr/pwr_core_hzp_b1500")]
    have = [(x, n) for x, n in bx if n in by]
    if len(have) >= 2:
        slope, _ = linfit([x for x, _ in have], [rho(n) for _, n in have])
        pw["boron_worth_pcm_per_ppm"] = round(slope, 3)
        pw["critical_boron_ppm_hzp"] = crossing([x for x, _ in have], [k(n) for _, n in have])
    pw["bankD_integral_worth_pcm"] = {str(f): diff("pwr/pwr_core_hzp_aro", f"pwr/pwr_core_hzp_bankD_{int(f*100):03d}")
                                      for f in (0.25, 0.5, 0.75, 1.0)}
    pw["all_rods_in_worth_pcm"] = diff("pwr/pwr_core_hzp_aro", "pwr/pwr_core_hzp_ari")
    pw["doppler_pcm_per_K"] = diff("pwr/pwr_core_hzp_tf900", "pwr/pwr_core_hzp_aro", 900 - 565)
    pw["moderator_temp_coeff_pcm_per_K"] = diff("pwr/pwr_core_hzp_tm583", "pwr/pwr_core_hzp_aro", 583 - 565)
    pw["power_defect_pcm"] = diff("pwr/pwr_core_hfp_aro", "pwr/pwr_core_hzp_aro")
    pw["rodded_assembly_worth_pcm"] = diff("pwr/pwr_assy_e31_hzp", "pwr/pwr_assy_e31_rodded_hzp")
    pw["assembly_kinf_by_enrichment"] = {e: k(f"pwr/pwr_assy_e{e}_hzp") for e in ("16", "24", "31")}
    D["pwr"] = pw
    # BWR
    bw = {}
    bw["void_coeff_0_40_pcm_per_pct"] = diff("bwr/bwr_assy_hot_v40", "bwr/bwr_assy_hot_v00", 40)
    bw["void_coeff_40_70_pcm_per_pct"] = diff("bwr/bwr_assy_hot_v70", "bwr/bwr_assy_hot_v40", 30)
    bw["blade_worth_assembly_hot_pcm"] = diff("bwr/bwr_assy_hot_v40", "bwr/bwr_assy_hot_v40_blade")
    bw["blade_worth_assembly_cold_pcm"] = diff("bwr/bwr_assy_cold", "bwr/bwr_assy_cold_blade")
    bw["blades_integral_worth_pcm"] = {str(f): diff("bwr/bwr_core_hot_aro", f"bwr/bwr_core_hot_blades_{int(f*100):03d}")
                                       for f in (0.25, 0.5, 0.75, 1.0)}
    bw["one_central_blade_worth_pcm"] = diff("bwr/bwr_core_hot_aro", "bwr/bwr_core_hot_one_blade")
    bw["cold_minus_hot_pcm"] = diff("bwr/bwr_core_cold_aro", "bwr/bwr_core_hot_aro")
    if "bwr/bwr_core_cold_ari_one_out" in by:
        kk = k("bwr/bwr_core_cold_ari_one_out")
        bw["shutdown_margin_strongest_rod_out_pct_dk_k"] = round((1 - kk) / kk * 100, 3)
    D["bwr"] = bw
    # MSR
    ms = {}
    ms["rods_integral_worth_pcm"] = {str(f): diff("msr/msr_core_base", f"msr/msr_core_rods_{int(f*100):03d}")
                                     for f in (0.25, 0.5, 0.75, 1.0)}
    ms["salt_temp_coeff_pcm_per_K"] = diff("msr/msr_core_tsalt1200", "msr/msr_core_base", 1200 - 911)
    ms["graphite_temp_coeff_pcm_per_K"] = diff("msr/msr_core_tgraph1200", "msr/msr_core_base", 1200 - 911)
    ms["isothermal_temp_coeff_pcm_per_K"] = diff("msr/msr_core_tboth1200", "msr/msr_core_base", 1200 - 911)
    lx = [(0.015, "msr/msr_core_uf4_150"), (0.020, "msr/msr_core_base"), (0.025, "msr/msr_core_uf4_250"),
          (0.030, "msr/msr_core_uf4_300")]
    have = [(x, n) for x, n in lx if n in by]
    if len(have) >= 2:
        ms["critical_uf4_mol_frac"] = crossing([x for x, _ in have], [k(n) for _, n in have])
    D["msr"] = ms
    # Pebble
    pb = {}
    hx = [(h, f"pebble/pebble_core_h{h:03d}") for h in (100, 125, 150, 175, 195)]
    have = [(x, n) for x, n in hx if n in by]
    if len(have) >= 2:
        pb["critical_bed_height_cm"] = crossing([x for x, _ in have], [k(n) for _, n in have])
        pb["k_by_height"] = {str(x): k(n) for x, n in have}
    pb["rods_worth_h175_pcm"] = {"0.5": diff("pebble/pebble_core_h175", "pebble/pebble_core_h175_rods_050"),
                                 "1.0": diff("pebble/pebble_core_h175", "pebble/pebble_core_h175_rods_100")}
    pb["fuel_fraction_effect_pcm"] = diff("pebble/pebble_cell_all_fuel", "pebble/pebble_cell_half_fuel")
    D["pebble"] = pb
    # kinetics
    D["kinetics"] = {r["deck"]: {k2: r[k2] for k2 in ("beta_eff", "beta_eff_sigma", "gen_time", "gen_time_sigma",
                                                     "rossi_alpha") if k2 in r}
                     for r in rows if "beta_eff" in r}
    return D


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--runs", default=os.path.join(HERE, "runs"))
    ap.add_argument("--out", default=os.path.join(HERE, "results"))
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    rows, extra = [], {}
    for inp in sorted(glob.glob(os.path.join(HERE, "inputs", "*", "*.i"))):
        rel = os.path.relpath(inp, os.path.join(HERE, "inputs"))[:-2]
        row = {"deck": rel}
        row.update(read_meta(inp))
        rdir = os.path.join(a.runs, rel)
        if os.path.exists(os.path.join(rdir, "outp")):
            row.update(parse_outp(os.path.join(rdir, "outp")))
        if "keff" in row:
            row["rho_pcm"] = round(rho_pcm(row["keff"]), 1)
            row["rho_sigma_pcm"] = round(rho_sigma_pcm(row["keff"], row["sigma"]), 1)
        ex = {}
        if os.path.exists(os.path.join(rdir, "mctal")):
            try:
                for num, t in parse_mctal(os.path.join(rdir, "mctal")).items():
                    if t["bins"]:
                        ex[f"spectrum_f{num}"] = lethargy_spectrum(t)
            except Exception as e:      # keep going; report it
                ex["mctal_error"] = str(e)
        if os.path.exists(os.path.join(rdir, "meshtal")):
            try:
                for num, t in parse_meshtal(os.path.join(rdir, "meshtal")).items():
                    ex[f"mesh_f{num}"] = {"x": t["x"], "y": t["y"], "z": t["z"], "cells": norm_map(t["cells"])}
            except Exception as e:
                ex["meshtal_error"] = str(e)
        if ex:
            extra[rel] = ex
        rows.append(row)
    keys = []
    for r in rows:
        for kk in r:
            if kk not in keys:
                keys.append(kk)
    with open(os.path.join(a.out, "summary.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)
    D = derive(rows)
    with open(os.path.join(a.out, "derived.json"), "w") as f:
        json.dump(D, f, indent=1)
    game = {"source": "Coffee & Criticality MCNP set (teaching models, public benchmark data)",
            "derived": D, "cases": {r["deck"]: {kk: r.get(kk) for kk in ("keff", "sigma", "rho_pcm", "series",
                                                                         "param", "reactor", "scale")}
                                    for r in rows if "keff" in r},
            "maps_and_spectra": extra}
    with open(os.path.join(a.out, "game_data.json"), "w") as f:
        json.dump(game, f)
    done = sum(1 for r in rows if "keff" in r)
    print(f"{done} of {len(rows)} inputs have results. Wrote {a.out}/summary.csv, derived.json, game_data.json")
    for r in rows:
        if r.get("fatal"):
            print(f"  FATAL error in {r['deck']}: see its outp")


if __name__ == "__main__":
    main()
