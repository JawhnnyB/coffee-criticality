#!/usr/bin/env python3
"""The salt reactor, burned with things being taken out of the salt as it runs: numbers for the Friday salt desk.

  msre_still        Oak Ridge's own fuel (33 % uranium-235), nothing stripped, 86 days at 7.4 MW. To check against:
                    xenon 1.08 % with no stripping (calculated by Oak Ridge, TM-3464), and samarium 0.53 % and a loss near 0.8 % by 16,450 MWh (TM-1796)
  msre_cool/warm    the same fuel fresh, everything at 911 K and at 1,000 K: the measured total is -13.4 +- 1.5 pcm a degree (Shen 2021)
  strip_0/2/8       our salt for 10 days, with xenon taken out at 0, 2 and 8 x 10^-5 a second
  clean_0/1/3       our salt for a year, xenon taken out at 2 x 10^-5 a second, and 0, 1 or 3 % of the lanthanides a day
  feed_base/more    our salt fresh, and with 2 % more uranium-235: what a gram of feed buys

The core is the first runs' (geometry.xml and materials.xml, the files of msr_core_base). All the salt ages as one: it goes round the loop
in under half a minute, so the salt outside the core is counted in the volume that burns, and sees no neutrons there.
Left out: xenon soaking into the graphite, gas bubbles, delayed neutrons carried out of the core, and everything that chemistry does but
what is listed. Protactinium and uranium stay in. Teaching model, not a license.
"""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("CC_OUT", os.path.join(HERE, "out"))
sys.path.insert(0, os.path.join(HERE, "..", "friday"))

import numpy as np  # noqa: E402

import common as C  # noqa: E402
import openmc  # noqa: E402
import openmc.deplete  # noqa: E402

MW = 7.4                                       # ORNL-4676: the power the MSRE really made
LOOP = 1.91e6                                  # cm3, all the salt: its 227.02 kg of uranium (ORNL-4676, table 2.1) in salt with 0.9 % UF4. Ours fills the same loop
DAYS = {"strip": [.5, 1.5, 4, 10], "clean": [1, 4, 10, 25, 50, 90, 140, 200, 280, 365], "msre": [1, 4, 10, 25, 50, 85.7]}
LANTHANIDES = ["Y", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy"]
WATCH = ["U235", "U236", "U238", "Np239", "Pu239", "Pu240", "Pu241", "Xe131", "Xe135", "Cs133", "Nd143", "Nd145", "Pm147", "Pm149", "Sm149", "Sm150", "Sm151",
         "Sm152", "Eu153", "Eu155", "Gd157", "Rh103", "Tc99", "I135"]
DIRECT = ["U235", "U238", "Pu239", "Pu240", "Pu241", "Xe135", "Sm149", "Sm151", "Pm147", "Nd143"]
SIZE = (20000, 30, 100)                        # neutrons a batch, batches thrown away, all batches
FIXED = (50000, 50, 250)
CASES = ["feed_base", "feed_more", "msre_cool", "msre_warm", "strip_0", "strip_2", "strip_8", "msre_still", "clean_0", "clean_1", "clean_3"]
STRIP = {"strip_0": 0, "strip_2": 2e-5, "strip_8": 8e-5, "clean_0": 2e-5, "clean_1": 2e-5, "clean_3": 2e-5}
CLEAN = {"clean_1": .01, "clean_3": .03}


def recipe(x, enrich):
    """Atoms of each kind for LiF-BeF2-ZrF4-UF4 with a share x of UF4: as in the first runs (gen/msr.py)."""
    w = {"U234": .0089 * enrich / 100, "U235": enrich / 100}
    w["U238"] = 1 - sum(w.values())
    a = {n: f / openmc.data.atomic_mass(n) for n, f in w.items()}
    out = {n: x * f / sum(a.values()) for n, f in a.items()}
    li, zr = .659 - x, openmc.data.NATURAL_ABUNDANCE
    out.update({"Li6": li * 5e-5, "Li7": li * (1 - 5e-5), "Be9": .291, "F19": li + .582 + .2 + 4 * x})
    out.update({n: .05 * f for n, f in zr.items() if n.startswith("Zr")})
    return out


def core(fuel=None, T=None):
    """The first runs' core. fuel: (share of UF4, enrichment) to put other salt in it; T: everything at this temperature."""
    mats = openmc.Materials.from_xml(os.path.join(HERE, "materials.xml"))
    salt = next(m for m in mats if "fuel salt" in (m.name or ""))
    if fuel:
        for n in salt.get_nuclides():
            salt.remove_nuclide(n)
        for n, f in recipe(*fuel).items():
            salt.add_nuclide(n, f)
        salt.set_density("g/cm3", 2.3275 if T is None else 2.3275 - 5.13e-4 * (T - 911.0))
    salt.name, salt.depletable = "salt", True
    salt.volume = LOOP
    if T:
        for m in mats:
            m.temperature = T
    geo = openmc.Geometry.from_xml(os.path.join(HERE, "geometry.xml"), mats)
    return openmc.Model(geo, mats), salt


def count(model):
    t = openmc.Tally(name="all")
    t.scores = ["absorption", "fission", "nu-fission"]
    model.tallies.append(t)


def read(sp):
    t = sp.get_tally(name="all")
    return dict(zip(("absorbed", "split", "born"), (float(x) for x in t.mean.ravel())))


def taken(rates, atoms, mat, per_split):
    """The share of all new neutrons that each isotope swallows, in pcm: what it costs. From the rates the burn itself used. They are far
    steadier than k. (A tally can't do it: OpenMC reads zero for isotopes that were not in the salt at the start.)"""
    def rate(n, *kinds):
        return sum(rates.get(mat, n, q) for q in kinds) * atoms[n]
    splits = sum(rate(n, "fission") for n in atoms)
    return {n: float("%.5g" % (1e5 * rate(n, "fission", "(n,gamma)") / splits / per_split)) for n in WATCH if n in atoms}


def settle(model, size):
    C.settings(model, *size, ((-60, -60, 10), (60, 60, 150)), method="interpolation")
    model.settings.temperature["default"] = 911.0


def still(case, **kw):
    more = kw.pop("more", 0)
    model, salt = core(**kw)
    if more:
        # add uranium-235 and its fluorine, and leave the rest of the salt alone
        n = {x: d for x, d in salt.get_nuclide_atom_densities().items()}
        add = n["U235"] * more
        for x in salt.get_nuclides():
            salt.remove_nuclide(x)
        n["U235"] += add
        n["F19"] += 4 * add
        for x, d in n.items():
            salt.add_nuclide(x, d)
        salt.set_density("atom/b-cm", sum(n.values()))
    settle(model, FIXED)
    count(model)
    C.fixed(case, model, read, loopLitres=salt.volume / 1000, uranium235kg=salt.get_mass_density("U235") * salt.volume / 1000)


def burn(case, days, fuel=None):
    model, salt = core(fuel)
    settle(model, SIZE)
    count(model)
    C.workdir(case)
    days = [1, 10] if C.QUICK else days
    t0 = time.time()
    model.tallies.export_to_xml()
    opts = dict(energies=np.concatenate([[1e-5], np.logspace(-3, np.log10(2e7), 500)]), nuclides=DIRECT, reactions=["fission", "(n,gamma)"])
    op = openmc.deplete.CoupledOperator(model, C.CHAIN, reaction_rate_mode="flux", reaction_rate_opts=opts)
    openmc.deplete.pool.USE_MULTIPROCESSING = False
    go = openmc.deplete.CECMIntegrator(op, np.diff([0.0] + days), power=MW * 1e6, timestep_units="d")
    if STRIP.get(case):
        go.add_transfer_rate(salt, ["Xe", "Kr"], STRIP[case], "1/s")
    if CLEAN.get(case):
        go.add_transfer_rate(salt, LANTHANIDES, CLEAN[case], "1/d")
    go.integrate()
    res = openmc.deplete.Results("depletion_results.h5")
    k = res.get_keff()[1]
    rec = dict(days=[0.0] + days, k=k[:, 0].tolist(), s=k[:, 1].tolist(), strip=STRIP.get(case, 0), clean=CLEAN.get(case, 0), loopLitres=salt.volume / 1000, MW=MW)
    rec["atoms"] = {n: [float("%.6g" % a) for a in res.get_atoms(salt, n)[1]] for n in WATCH if n in op.chain.nuclide_dict}
    rec["tallies"], rec["taken"] = [], []
    for i in range(len(rec["days"])):
        with openmc.StatePoint(f"openmc_simulation_n{i}.h5", autolink=False) as sp:
            rec["tallies"].append(read(sp))
        r, t = res[i], rec["tallies"][-1]
        rates = r.rates[0] if isinstance(r.rates, list) else r.rates
        mat = str(salt.id)
        rec["taken"].append(taken(rates, {n: r[0, mat, n] for n in rates.index_nuc if n in r.index_nuc}, mat, t["born"] / t["split"]))
    # Each atom split gives about 200 MeV. Count the heavy atoms gone, and stop if they don't match the power.
    heavy = [x.name for x in op.chain.nuclides if x.name.split("_")[0].rstrip("0123456789") in ("U", "Np", "Pu", "Am", "Cm", "Pa", "Th")]
    tot = sum(np.array(res.get_atoms(salt, x)[1]) for x in heavy)
    rec["balance"] = float((tot[0] - tot[-1]) * 200 * 1.602177e-13 / (MW * 1e6 * 86400 * days[-1]))
    if not .9 < rec["balance"] < 1.1:
        sys.exit(f"{case}: the atoms split are {rec['balance']:.3f} of what the power calls for. Stopped.")
    rec["seconds"] = round(time.time() - t0)
    C.write(case, rec)
    for d, kk, s, t in zip(rec["days"], rec["k"], rec["s"], rec["taken"]):
        print(f"{case}  day {d:5.1f}  k {kk:.5f} +/- {s:.5f}   Xe135 {t.get('Xe135', 0):6.0f}  Sm149 {t.get('Sm149', 0):6.0f} pcm")
    print(f"{case}: finished in {rec['seconds']} s, atom balance {rec['balance']:.3f}", flush=True)


def run(case):
    kind = case.split("_")[0]
    oak = (.009, 33.0)
    if case == "feed_base":
        still(case)
    elif case == "feed_more":
        still(case, more=.02)
    elif case in ("msre_cool", "msre_warm"):
        still(case, fuel=oak, T=911.0 if case == "msre_cool" else 1000.0)
    else:
        burn(case, DAYS[kind], oak if kind == "msre" else None)


if __name__ == "__main__":
    run(sys.argv[1])
