"""Expected vs OpenMC: writes report/runtime.json, report/cases.json and report/checks.json.

Each file is {rows, meta}. "Expected" bands are the ones written in README.md ("What to expect")
before the full runs, plus a published value where one exists; the quick runs (5,000 x 40) are
the per-case preview estimates; run.py's quick-run time estimate is the runtime estimate.
Run from the OpenMC set's folder after extract.py: python3 report/compare.py
"""
import csv
import json
import os
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "report")
CODE = open(os.path.abspath(__file__)).read()
QUICK = 5000 * 40


def rows_of(path):
    with open(path) as f:
        return {r["deck"]: r for r in csv.DictReader(f)}


def histories(deck):
    r = ET.parse(os.path.join(HERE, "inputs", deck, "settings.xml")).getroot()
    return int(r.find("particles").text) * int(r.find("batches").text)


full = rows_of(os.path.join(HERE, "results", "summary.csv"))
quick = rows_of(os.path.join(HERE, "results_quick", "summary.csv"))
D = json.load(open(os.path.join(HERE, "results", "derived.json")))

# per case: quick estimate vs full result
cases = []
for deck, f in sorted(full.items()):
    q = quick.get(deck, {})
    est = float(q["seconds"]) * histories(deck) / QUICK if q.get("seconds") else None
    kf, sf = float(f["keff"]), float(f["sigma"])
    kq = float(q["keff"]) if q.get("keff") else None
    sq = float(q["sigma"]) if q.get("sigma") else None
    cases.append({
        "case": deck.split("/")[1], "plant": f["reactor"].upper() if f["reactor"] in ("pwr", "bwr", "msr") else "Pebble",
        "scale": f["scale"], "k_quick": round(kq, 5) if kq else None, "sigma_quick": round(sq, 5) if sq else None,
        "k_full": round(kf, 5), "sigma_full": round(sf, 5),
        "diff_pcm": round((kf - kq) * 1e5) if kq else None,
        "diff_sigma_pcm": round(((sf ** 2 + sq ** 2) ** 0.5) * 1e5) if sq else None,
        "seconds_estimated": round(est) if est else None, "seconds_actual": int(f["seconds"]),
    })

# per plant: run time
runtime = []
for plant in ("PWR", "BWR", "MSR", "Pebble"):
    c = [x for x in cases if x["plant"] == plant]
    runtime.append({"plant": plant, "cases": len(c),
                    "estimated_h": round(sum(x["seconds_estimated"] or 0 for x in c) / 3600, 2),
                    "actual_h": round(sum(x["seconds_actual"] for x in c) / 3600, 2)})


def v(x):
    return (x["value"], x["sigma"]) if isinstance(x, dict) else (x, None)


kin = D["kinetics"]
P, B, M, PB = D["pwr"], D["bwr"], D["msr"], D["pebble"]
R = []


def add(plant, qty, unit, val, lo, hi, expected, ref=None, ref_label=None, note=""):
    value, sigma = v(val)
    inside = (lo is None or value >= lo) and (hi is None or value <= hi)
    near = False
    if not inside and sigma:
        near = (lo is None or value + 2 * sigma >= lo) and (hi is None or value - 2 * sigma <= hi)
    R.append({"plant": plant, "quantity": qty, "unit": unit, "openmc": round(value, 6),
              "sigma": round(sigma, 6) if sigma is not None else None,
              "expected_low": lo, "expected_high": hi, "expected": expected,
              "published": ref, "published_label": ref_label,
              "verdict": "in range" if inside else ("within 2σ" if near else "outside"), "note": note})


pin = full["pwr/pwr_pin_e31_hzp"]
add("PWR", "Pin k∞ (3.1 %, HZP)", "k", {"value": float(pin["keff"]), "sigma": float(pin["sigma"])}, 1.2, 1.3,
    "about 1.2–1.3")
add("PWR", "Assembly k∞ (3.1 %)", "k", {"value": float(full["pwr/pwr_assy_e31_hzp"]["keff"]),
                                         "sigma": float(full["pwr/pwr_assy_e31_hzp"]["sigma"])}, 1.2, 1.3, "about 1.2–1.3")
add("PWR", "Boron worth", "pcm/ppm", P["boron_worth_pcm_per_ppm"], -11, -7, "−7 to −11",
    note="No Pyrex burnable absorbers in the model, so more thermal flux for boron to eat.")
add("PWR", "Critical boron (HZP, rods out)", "ppm", P["critical_boron_ppm_hzp"], 975, None, "well above 975",
    975, "BEAVRS measured, with 1,266 Pyrex rods")
add("PWR", "Doppler coefficient", "pcm/K", P["doppler_pcm_per_K"], -4, -2, "−2 to −4")
add("PWR", "Moderator temperature coefficient", "pcm/K", P["moderator_temp_coeff_pcm_per_K"], -5, 5, "near zero",
    note="Positive because boron is high and there is no burnable absorber. 18 K step, so the error bar is wide.")
add("PWR", "All rods in, worth", "pcm", P["all_rods_in_worth_pcm"], 2000, 10000, "several thousand")
add("PWR", "Generation time", "µs", {"value": kin["pwr/pwr_core_hzp_aro"]["gen_time"] * 1e6,
                                     "sigma": kin["pwr/pwr_core_hzp_aro"]["gen_time_sigma"] * 1e6}, 16, 32,
    "16–32 (Catawba design limits)")
add("BWR", "Void coefficient, 0→40 %", "pcm/% void", B["void_coeff_0_40_pcm_per_pct"], None, 0, "negative")
add("BWR", "Void coefficient, 40→70 %", "pcm/% void", B["void_coeff_40_70_pcm_per_pct"], None, 0, "negative")
add("BWR", "Cold minus hot", "pcm", B["cold_minus_hot_pcm"], 0, None, "positive (cold is higher)")
add("BWR", "Cold, all blades in", "k", {"value": float(full["bwr/bwr_core_cold_ari"]["keff"]),
                                        "sigma": float(full["bwr/bwr_core_cold_ari"]["sigma"])}, None, 1.0,
    "well subcritical")
add("BWR", "Shutdown margin, strongest rod out", "% Δk/k", B["shutdown_margin_strongest_rod_out_pct_dk_k"], 0.38,
    None, "positive; tech specs ask ≥ 0.38")
add("MSR", "Salt temperature coefficient", "pcm/K", M["salt_temp_coeff_pcm_per_K"], -9, -1, "negative, a few pcm/K")
add("MSR", "Graphite temperature coefficient", "pcm/K", M["graphite_temp_coeff_pcm_per_K"], -5, 5,
    "smaller, either sign")
add("MSR", "Critical UF₄", "mol %", M["critical_uf4_mol_frac"] * 100, 1.5, 3.0, "bracketed by 1.5–3.0")
add("Pebble", "Critical bed height", "cm", PB["critical_bed_height_cm"], 60, 195, "bracketed by 60–195",
    123, "HTR-10 first criticality (57 % fuel pebbles)",
    note="Model has 50 % fuel pebbles, no impurities, boronated bricks or coolant channels.")
add("Pebble", "More fuel pebbles (50→100 %)", "pcm", PB["fuel_fraction_effect_pcm"], None, 0,
    "negative: the bed is under-moderated")
for deck, plant in (("pwr/pwr_core_hzp_aro", "PWR"), ("bwr/bwr_core_hot_aro", "BWR"), ("msr/msr_core_base", "MSR"),
                    ("pebble/pebble_core_h175", "Pebble")):
    note = "The prompt method subtracts two k values, so the error bar is about ±5–7 %." if plant == "MSR" else ""
    add(plant, "β-eff", "", {"value": kin[deck]["beta_eff"], "sigma": kin[deck]["beta_eff_sigma"]}, 0.0065, 0.0075,
        "about 0.0065–0.0075", note=note)


def dump(name, rows, extra):
    meta = [{"label": "compare.py", "value": CODE, "type": "code", "lang": "python"}] + extra
    with open(os.path.join(OUT, name), "w") as f:
        json.dump({"rows": rows, "meta": meta}, f, ensure_ascii=False, indent=1)


src = [{"label": "Input", "value": "results/summary.csv, results_quick/summary.csv, results/derived.json"},
       {"label": "Code", "value": "OpenMC 0.14.0, ENDF/B-VIII.0, AMD Ryzen 7 5800X (16 threads)"}]
dump("cases.json", cases, src)
dump("runtime.json", runtime, src)
dump("checks.json", R, src + [{"label": "Expected", "value": "README.md, 'What to expect', written before the full runs"}])
print(json.dumps(runtime), sum(1 for r in R if r["verdict"] != "in range"), "not in range")
for r in R:
    print(f'{r["plant"]:7s} {r["quantity"]:38s} {r["openmc"]:>12} {r["verdict"]}')
