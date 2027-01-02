"""What the bundle and the pebble share: one way to burn, one way to run a fixed fuel, one way to write the answer."""
import glob
import json
import os
import sys
import time
import types

import numpy as np

try:
    import pkg_resources                                   # noqa: F401  (OpenMC 0.14 asks for it; new Pythons dropped it)
except ImportError:
    import importlib.util
    _m = types.ModuleType("pkg_resources")
    _m.resource_filename = lambda pkg, res: os.path.join(os.path.dirname(importlib.util.find_spec(pkg).origin), res)
    sys.modules["pkg_resources"] = _m

import scipy
import openmc
import openmc.deplete

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("CC_OUT", os.path.join(HERE, "out"))
CHAIN = os.path.join(HERE, "..", "burn", "chain_casl_thermal.xml")
QUICK = bool(os.environ.get("CC_QUICK"))                   # a rehearsal: few neutrons, few steps, numbers worthless
SEED = int(os.environ.get("CC_SEED", 1))
KEEP = ["U235", "U236", "U238", "Pu239", "Pu240", "Pu241", "Pu242", "Xe135", "Sm149", "Gd154", "Gd155", "Gd156", "Gd157", "Gd158"]
if tuple(int(x) for x in scipy.__version__.split(".")[:2]) >= (1, 13) and openmc.__version__.startswith("0.14"):
    sys.exit("OpenMC 0.14 with SciPy 1.13 or later builds an empty burn matrix and the fuel never ages. Use the openmc-env of the first runs.")


def settings(model, n, skip, batches, box, method="nearest", tol=60):
    if QUICK:
        n, skip, batches = 500, 5, 15
    s = model.settings
    s.particles, s.inactive, s.batches, s.seed = n, skip, batches, SEED
    s.temperature = {"method": method, "default": 600.0, "tolerance": tol}
    s.output = {"tallies": False, "summary": False}
    s.sourcepoint = {"write": False}
    s.verbosity = 1
    s.source = openmc.Source(space=openmc.stats.Box(*box, only_fissionable=True))


def workdir(case):
    d = os.path.join(OUT, case)
    os.makedirs(d, exist_ok=True)
    for f in glob.glob(os.path.join(d, "*.h5")) + glob.glob(os.path.join(d, "*.xml")):
        os.remove(f)                                       # left by a try that did not finish; a finished case is never run again
    os.chdir(d)
    return d


def write(case, rec):
    rec.update(case=case, done=True, quick=QUICK, seed=SEED, openmc=openmc.__version__, library="ENDF/B-VIII.0")
    with open(os.path.join(OUT, case + ".json.tmp"), "w") as f:
        json.dump(rec, f)
    os.replace(os.path.join(OUT, case + ".json.tmp"), os.path.join(OUT, case + ".json"))


def fixed(case, model, read=None, **rec):
    """One solve of fuel that does not age."""
    workdir(case)
    t = time.time()
    model.export_to_xml()
    openmc.run(output=False)
    with openmc.StatePoint(glob.glob("statepoint.*.h5")[0], autolink=False) as sp:
        k = sp.keff
        rec.update(k=float(k.nominal_value), s=float(k.std_dev), entropy=[float(x) for x in sp.entropy] if model.settings.entropy_mesh else None)
        if read:
            rec.update(read(sp))
    rec["seconds"] = round(time.time() - t)
    write(case, rec)
    print(f"{case}: k {rec['k']:.5f} +/- {rec['s']:.5f}  {rec['seconds']} s", flush=True)


def burn(case, model, steps, watts_per_gram, direct, read=None, **rec):
    """Burn through `steps` (MWd/kg, starting above 0), two solves a step: once to guess the middle of the step, once to burn on it.
    One solve a step is not enough while gadolinium burns (NEA/NSC/R(2022)3, section 4.3)."""
    workdir(case)
    if QUICK:
        steps = [0.1, 2.0]
    t0 = time.time()
    model.tallies.export_to_xml()                          # the burn-up driver writes the other inputs, but not ours to count
    opts = dict(energies=np.concatenate([[1e-5], np.logspace(-3, np.log10(2e7), 500)]), nuclides=direct, reactions=["fission", "(n,gamma)"])
    op = openmc.deplete.CoupledOperator(model, CHAIN, reaction_rate_mode="flux", reaction_rate_opts=opts)
    openmc.deplete.pool.USE_MULTIPROCESSING = False
    openmc.deplete.CECMIntegrator(op, np.diff([0.0] + list(steps)), power_density=watts_per_gram, timestep_units="MWd/kg").integrate()
    res = openmc.deplete.Results("depletion_results.h5")
    k = res.get_keff()[1]
    mats = [m for m in model.materials if m.depletable]
    rec["burnup"] = [0.0] + [float(s) for s in steps]
    rec["k"], rec["s"] = [float(x) for x in k[:, 0]], [float(x) for x in k[:, 1]]
    rec["volume"] = {m.name: m.volume for m in mats}
    rec["atoms"] = {m.name: {x: [float("%.6g" % a) for a in res.get_atoms(m, x, nuc_units="atom/b-cm")[1]] for x in KEEP if x in op.chain.nuclide_dict} for m in mats}
    if read:
        rec["tallies"] = []
        for i in range(len(rec["burnup"])):
            with openmc.StatePoint(f"openmc_simulation_n{i}.h5", autolink=False) as sp:
                rec["tallies"].append(read(sp))
    # 1 MWd per kg splits about 0.105 % of the heavy atoms. If the fuel did not age at the pace the power calls for, say so and stop.
    heavy = [x.name for x in op.chain.nuclides if x.name.split("_")[0].rstrip("0123456789") in ("U", "Np", "Pu", "Am", "Cm", "Pa", "Th")]
    tot = sum(np.array(res.get_atoms(m, x)[1]) for m in mats for x in heavy)
    rec["balance"] = float((1 - tot[-1] / tot[0]) * 100 / (0.105 * rec["burnup"][-1]))
    if not 0.9 < rec["balance"] < 1.1:
        sys.exit(f"{case}: the atoms split are {rec['balance']:.3f} of what the power calls for. Stopped.")
    rec["seconds"] = round(time.time() - t0)
    write(case, rec)
    for b, kk, s in zip(rec["burnup"], rec["k"], rec["s"]):
        print(f"{case}  {b:6.2f} MWd/kg  k {kk:.5f} +/- {s:.5f}")
    print(f"{case}: finished in {rec['seconds']} s, atom balance {rec['balance']:.3f}", flush=True)
