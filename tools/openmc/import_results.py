#!/usr/bin/env python3
"""Bring a finished OpenMC run of the Coffee & Criticality model set into the game.

    python3 tools/openmc/import_results.py [path/to/coffee-criticality-openmc]

Copies the raw results to reference/openmc/ (kept, not served), and writes
src/game/academy/openmcResults.ts: the handful of numbers, spectra and power maps the game
shows, each with its 1-sigma error. Standard library only. Rerun after any new OpenMC run;
never edit the .ts by hand.
"""
import csv
import json
import math
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "coffee-criticality-openmc"))
REF = os.path.join(ROOT, "reference", "openmc")
OUT = os.path.join(ROOT, "src", "game", "academy", "openmcResults.ts")


def r(x, n=5):
    return None if x is None else float(f"{x:.{n}g}")


def val(d, n=4):
    if isinstance(d, dict):
        return {"v": r(d["value"], n), "s": r(d["sigma"], 2)}
    return {"v": r(d, n), "s": None}


g = json.load(open(os.path.join(SRC, "results", "game_data.json")))
D, C, MS = g["derived"], g["cases"], g["maps_and_spectra"]
with open(os.path.join(SRC, "results", "summary.csv")) as f:
    summary = {row["deck"]: row for row in csv.DictReader(f)}
with open(os.path.join(SRC, "runs", "run.log")) as f:
    log = f.read().splitlines()
done = [ln for ln in log if " Done in " in ln and "60 ok" in ln]
if not done:
    sys.exit("No finished full run in runs/run.log (want 'Done in ...: 60 ok').")
run_date = done[-1][:10]
hours = round(sum(float(row["seconds"]) for row in summary.values()) / 3600, 1)


def case(deck):
    c = C[deck]
    return {"v": r(c["keff"], 6), "s": r(c["sigma"], 2)}


def kin(deck):
    k = D["kinetics"][deck]
    return {"betaEff": {"v": r(k["beta_eff"], 3), "s": r(k["beta_eff_sigma"], 2)},
            "genTimeUs": {"v": r(k["gen_time"] * 1e6, 4), "s": r(k["gen_time_sigma"] * 1e6, 2)}}


def spectrum(deck):
    """Fuel-region flux per unit lethargy, peak = 1; [upper energy (eV), value]. Zero bins dropped."""
    return [[r(e * 1e6, 4), r(v, 4)] for e, v, _ in MS[deck]["spectrum_f4"] if v > 0]


def radial(deck, name):
    m = MS[deck][name]
    nx, ny = len(m["x"]) - 1, len(m["y"]) - 1
    grid = [[0.0] * nx for _ in range(ny)]
    for x, y, _, p, _ in m["cells"]:
        i = min(nx - 1, max(0, int((x - m["x"][0]) / (m["x"][1] - m["x"][0]))))
        j = min(ny - 1, max(0, int((y - m["y"][0]) / (m["y"][1] - m["y"][0]))))
        grid[j][i] = round(p, 3)
    return {"pitchCm": r(m["x"][1] - m["x"][0], 4), "grid": grid}


def axial(deck, name):
    m = MS[deck][name]
    return {"zCm": [r(z, 4) for z in m["z"]], "power": [round(c[3], 3) for c in sorted(m["cells"], key=lambda c: c[2])]}


P, B, M, PB = D["pwr"], D["bwr"], D["msr"], D["pebble"]
data = {
    "run": {"date": run_date, "cases": len(summary), "hours": hours, "code": "OpenMC 0.14.0",
            "library": "ENDF/B-VIII.0", "threads": 16},
    "pwr": {
        "pinKinf": case("pwr/pwr_pin_e31_hzp"), "assemblyKinf31": case("pwr/pwr_assy_e31_hzp"),
        "coreKeff": case("pwr/pwr_core_hzp_aro"),
        "boronWorthPcmPerPpm": val(P["boron_worth_pcm_per_ppm"]), "criticalBoronPpm": val(P["critical_boron_ppm_hzp"], 4),
        "allRodsInPcm": val(P["all_rods_in_worth_pcm"]), "dopplerPcmPerK": val(P["doppler_pcm_per_K"], 3),
        "mtcPcmPerK": val(P["moderator_temp_coeff_pcm_per_K"], 3), "kinetics": kin("pwr/pwr_core_hzp_aro"),
    },
    "bwr": {
        "assemblyKinfHot40": case("bwr/bwr_assy_hot_v40"), "coreKeff": case("bwr/bwr_core_hot_aro"),
        "voidCoeff0to40PcmPerPct": val(B["void_coeff_0_40_pcm_per_pct"], 3),
        "voidCoeff40to70PcmPerPct": val(B["void_coeff_40_70_pcm_per_pct"], 3),
        "coldMinusHotPcm": val(B["cold_minus_hot_pcm"]),
        "shutdownMarginPctDkK": val(B["shutdown_margin_strongest_rod_out_pct_dk_k"], 3),
        "kinetics": kin("bwr/bwr_core_hot_aro"),
    },
    "msr": {
        "cellKinf": case("msr/msr_cell_uf4_200"),
        "coreKeff": case("msr/msr_core_base"), "saltCoeffPcmPerK": val(M["salt_temp_coeff_pcm_per_K"], 3),
        "graphiteCoeffPcmPerK": val(M["graphite_temp_coeff_pcm_per_K"], 3),
        "criticalUf4MolPct": val(M["critical_uf4_mol_frac"] * 100, 3), "kinetics": kin("msr/msr_core_base"),
    },
    "pebble": {
        "cellKinf": case("pebble/pebble_cell_half_fuel"), "coreKeff175": case("pebble/pebble_core_h175"),
        "criticalHeightCm": val(PB["critical_bed_height_cm"], 3),
        "kByHeightCm": [[int(h), r(k, 5)] for h, k in PB["k_by_height"].items()],
        "rodsWorthPcm": val(PB["rods_worth_h175_pcm"]["1.0"]), "kinetics": kin("pebble/pebble_core_h175"),
    },
    "spectra": {"pwr": spectrum("pwr/pwr_pin_e31_hzp"), "bwr": spectrum("bwr/bwr_assy_hot_v40"),
                "msr": spectrum("msr/msr_cell_uf4_200"), "pebble": spectrum("pebble/pebble_cell_half_fuel")},
    "radialPower": {"pwr": radial("pwr/pwr_core_hzp_aro", "mesh_f4"), "bwr": radial("bwr/bwr_core_hot_aro", "mesh_f4"),
                    "msr": radial("msr/msr_core_base", "mesh_f14"), "pebble": radial("pebble/pebble_core_h175", "mesh_f14")},
    "axialPower": {"pwr": axial("pwr/pwr_core_hzp_aro", "mesh_f14"), "bwr": axial("bwr/bwr_core_hot_aro", "mesh_f14"),
                   "msr": axial("msr/msr_core_base", "mesh_f24"), "pebble": axial("pebble/pebble_core_h175", "mesh_f24")},
}

# The BWR's map and k come from two longer runs of the same core, evened out by bwr_even.py: the first run's map was lopsided.
longer = json.load(open(os.path.join(REF, "bwr_even_map.json")))
even = longer["states"][0]
runs = [q for s in longer["states"] for q in s["runs"]]
data["run"]["longer"] = {"date": longer["finished"], "runs": len(runs), "hours": round(sum(q["seconds"] for q in runs) / 3600, 1)}
data["bwr"]["coreKeff"] = {"v": even["k"], "s": even["s"]}
# Two more numbers are worked out from that k: cold minus hot, and the delayed share (extract.py's formulas).
k, s = even["k"], even["s"]
cold, prompt = ({q: float(summary[d][q]) for q in ("keff", "sigma")} for d in ("bwr/bwr_core_cold_aro", "bwr/bwr_core_hot_aro_prompt"))
data["bwr"]["coldMinusHotPcm"] = {"v": r(1e5 * (1 / k - 1 / cold["keff"]), 4), "s": r(1e5 * math.hypot(s / k**2, cold["sigma"] / cold["keff"] ** 2), 2)}
data["bwr"]["kinetics"]["betaEff"] = {"v": r((k - prompt["keff"]) / k, 3), "s": r(math.hypot(s * prompt["keff"] / k**2, prompt["sigma"] / k), 2)}
data["radialPower"]["bwr"]["grid"] = [[round(v, 3) for v in row] for row in even["grid"]]
data["axialPower"]["bwr"]["power"] = [round(v, 3) for v in even["axial"]]

os.makedirs(REF, exist_ok=True)
for name in ("summary.csv", "derived.json", "game_data.json"):
    shutil.copy2(os.path.join(SRC, "results", name), os.path.join(REF, name))
shutil.copy2(os.path.join(SRC, "runs", "run.log"), os.path.join(REF, "run.log"))
for name in ("checks.json", "compare.py"):
    p = os.path.join(SRC, "report", name)
    if os.path.exists(p):
        shutil.copy2(p, os.path.join(REF, name))

with open(OUT, "w") as f:
    f.write("/**\n * The game's own OpenMC results: 60 cases of the four teaching plants (PWR, BWR, MSR, pebble bed).\n"
            " * Generated by tools/openmc/import_results.py from reference/openmc/. Do not edit by hand; rerun the script.\n"
            " * Every value is {v, s}: the result and its 1σ statistical error (s is null where none applies).\n"
            " * Spectra: fuel-region flux per unit lethargy, peak 1, [upper energy in eV, value].\n"
            " * Power maps: fission rate normalised to mean 1 over fuelled cells; 0 is no fuel.\n"
            " * The BWR's map and core k (and its cold-minus-hot and betaEff, worked out from k) are the evened average of two longer runs (reference/openmc/bwr_even_map.json).\n"
            " * Teaching models from public benchmark data, not design or licensing calculations.\n */\n")
    f.write("export type OmcValue = { v: number; s: number | null };\n\n")
    f.write("export const OPENMC = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + " as const;\n")
print(f"wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) // 1024} KB) and reference/openmc/ from {SRC}")
