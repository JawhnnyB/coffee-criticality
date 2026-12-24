"""Six factors, buckling and two-group constants from OpenMC, for any deck of the Coffee & Criticality set.

    python factors.py pebble/pebble_core_h175 [particles] [inactive] [blocks] [batches per block]

Everything is counted inside the fuelled core only (the "region"). Cutoff between fast and thermal: 0.625 eV.
Leakage is the NET loss through the region's edge, from the neutron balance, so neutrons a reflector sends back
do not count as lost. The balance here takes every neutron as born in the core. In the molten-salt plant 11 % are born in
salt outside it; to_game.py puts that right (born_in_core). Each factor's error comes from independent blocks of batches.
"""
import json, math, os, sys, time
import numpy as np
import openmc
from convert import load

ECUT, E = 0.625, [0.0, 0.625, 2.0e7]
HERE = os.path.dirname(os.path.abspath(__file__))
DECKS = os.environ.get("CC_DECKS", os.path.join(HERE, "decks"))
FUEL = ("UO2", "fuel salt", "Gd2O3")
POST = "--post" in sys.argv          # read a finished run again without running it
if POST:
    sys.argv.remove("--post")
deck = sys.argv[1]
part, inact, blocks, per = (int(x) for x in (sys.argv[2:6] + ["20000", "40", "10", "10"][len(sys.argv) - 2:]))
threads = int(os.environ.get("CC_THREADS", os.cpu_count()))
name = deck.split("/")[1]
plant, scale = name.split("_")[0], name.split("_")[1]
model, info, _ = load(f"{DECKS}/{deck}.i")
core = scale == "core"

# ------------------------------------------------------------ the region: fuelled core only
mesh = None
if core:
    if plant in ("pwr", "bwr"):
        n, p, h = {"pwr": (15, 21.5, 365.76), "bwr": (30, 15.24, 365.76)}[plant]
        mesh = openmc.RegularMesh()
        mesh.dimension, mesh.lower_left, mesh.upper_right = (n, n, 1), (-n * p / 2, -n * p / 2, 0.0), (n * p / 2, n * p / 2, h)
        dims = dict(cells=[n, n], pitch=p, H=h)
    else:
        r, h = (70.485, 162.56) if plant == "msr" else (90.0, float(name.split("_h")[1][:3]))
        mesh = openmc.CylindricalMesh(r_grid=[0.0, r], z_grid=[0.0, h])
        dims = dict(R=r, H=h)
region = [openmc.MeshFilter(mesh)] if core else []
eg, eo = openmc.EnergyFilter(E), openmc.EnergyoutFilter(E)
mats = list(model.materials)
fuel = [m for m in mats if any(k in m.name for k in FUEL)]
assert fuel, [m.name for m in mats]
fissile = openmc.MaterialFilter(fuel)


def tally(nm, filters, scores, nuclides=None, estimator=None):
    t = openmc.Tally(name=nm)
    t.filters, t.scores = filters, scores
    if nuclides:
        t.nuclides = nuclides
    if estimator:
        t.estimator = estimator
    model.tallies.append(t)


tally("all", region + [eg], ["absorption", "nu-fission", "flux", "total"], estimator="analog")
tally("tl", region + [eg], ["absorption", "nu-fission", "fission", "flux", "total"])
tally("fuel", region + [fissile, eg], ["absorption", "nu-fission", "flux"])
tally("fuelnuc", region + [eg], ["absorption", "fission", "nu-fission"], ["U235", "U238"])
tally("move", region + [eg, eo], ["scatter", "nu-scatter"], estimator="analog")
tally("p1", region + [eg, openmc.LegendreFilter(1)], ["scatter"], estimator="analog")
tally("bymat", [openmc.MaterialFilter(mats)] + [eg], ["absorption"])
if core:
    tally("bymatin", region + [openmc.MaterialFilter(mats), eg], ["absorption"])
    b = model.geometry.bounding_box
    zlo, zhi = float(b[0][2]), float(b[1][2])
    zs = np.linspace(zlo, zhi, 61)
    rmax = {"pwr": 241.3, "bwr": 300.0, "msr": 76.36, "pebble": 190.0}[plant]
    rs = np.linspace(0, rmax, 49)
    H = dims["H"]
    ax = openmc.CylindricalMesh(r_grid=[0.0, 0.35 * (dims.get("R") or 160.0)], z_grid=zs)
    ra = openmc.CylindricalMesh(r_grid=rs, z_grid=[0.25 * H, 0.75 * H])
    tally("axial", [openmc.MeshFilter(ax), eg], ["flux", "nu-fission"])
    tally("radial", [openmc.MeshFilter(ra), eg], ["flux", "nu-fission"])
spec = np.logspace(-3, math.log10(2e7), 104)
tally("spectrum", region + [openmc.EnergyFilter(np.concatenate([[0], spec]))], ["flux", "absorption", "nu-fission"])

s = model.settings
s.particles, s.inactive, s.batches, s.seed = part, inact, inact + blocks * per, 11
s.statepoint = {"batches": [inact + per * (i + 1) for i in range(blocks)]}
if core:
    s.track = [(s.batches, 1, i) for i in range(1, 41)]
s.output = {"tallies": False, "summary": False}
cwd = os.path.join(HERE, "out", name)
os.makedirs(cwd, exist_ok=True)
jf = os.path.join(HERE, "out", name + ".json")
if POST:
    secs = json.load(open(jf)).get("seconds", 0) if os.path.exists(jf) else 0
else:
    for f in os.listdir(cwd):
        os.remove(os.path.join(cwd, f))
    t0 = time.time()
    model.run(cwd=cwd, threads=threads, output=False)
    secs = time.time() - t0


def sums(path):
    """Tally totals (sum over active batches, per source neutron) so that blocks can be told apart by subtraction."""
    out = {}
    with openmc.StatePoint(path) as sp:
        n = sp.n_realizations
        for t in sp.tallies.values():
            out[t.name] = t.mean.reshape([f.num_bins for f in t.filters] + [t.num_nuclides, t.num_scores]) * n
        k = sp.keff
    return n, out, k


pts = [sums(os.path.join(cwd, f"statepoint.{b:0{len(str(s.batches))}d}.h5")) for b in s.statepoint["batches"]]
kcomb = pts[-1][2]


def factors(T):
    """T: tally means per source neutron. Region bins are summed; bins with no fission are outside the core."""
    if core:
        live = T["tl"][:, :, 0, 1].sum(axis=1) > 0
        g = lambda a: a[live].sum(axis=0)
    else:
        g = lambda a: a
    A, N = g(T["all"])[:, 0, 0], g(T["all"])[:, 0, 1]
    At, Nt, _, F, Tot = g(T["tl"])[:, 0, :].T
    Af, Nf, _ = g(T["fuel"]).sum(axis=0)[:, 0, :].T
    mv = g(T["move"])[:, :, 0, :]
    sc, ns = mv[:, :, 0], mv[:, :, 1]
    born = 1.0
    extra = (ns - sc).sum()
    # net loss through the edge, group by group (0 thermal, 1 fast)
    L1 = born + ns[:, 1].sum() - sc[1].sum() - At[1]
    L2 = ns[:, 0].sum() - sc[0].sum() - At[0]
    if not core:
        L1, L2 = 0.0, 0.0
    fastpool = born + extra
    slow = At[0] + L2                                   # net number that becomes thermal
    eps = Nt.sum() / Nt[0]
    eta, f = Nf[0] / Af[0], Af[0] / At[0]
    PF, PT = (fastpool - L1) / fastpool, At[0] / slow
    p = slow / (fastpool - L1)
    out = dict(eps=eps, p=p, f=f, eta=eta, PFNL=PF, PTNL=PT, extra=fastpool, product=eps * p * f * eta * PF * PT * fastpool,
               kinf=eps * p * f * eta * fastpool, PNL=PF * PT, L1=L1, L2=L2)
    # flux-weighted two-group constants of the region (fast = 1, thermal = 2)
    s1 = g(T["p1"])[:, 1, 0, 0]
    tr = (Tot - s1) / F
    net12 = sc[1, 0] - sc[0, 1]                         # fast to thermal, less the few that climb back
    out.update(D1=1 / (3 * tr[1]), D2=1 / (3 * tr[0]), Sa1=At[1] / F[1], Sa2=At[0] / F[0], S12=net12 / F[1],
               nSf1=Nt[1] / F[1], nSf2=Nt[0] / F[0])
    out["L2area"] = out["D2"] / out["Sa2"]
    out["tau"] = out["D1"] / (out["Sa1"] + out["S12"])
    out["M2"] = out["L2area"] + out["tau"]
    nuc = g(T["fuelnuc"])
    fis = g(T["tl"])[:, 0, 2]
    out.update(u235abs_fast=nuc[1, 0, 0], u235abs_th=nuc[0, 0, 0], u235fis_fast=nuc[1, 0, 1], u235fis_th=nuc[0, 0, 1],
               u238abs_fast=nuc[1, 1, 0], u238abs_th=nuc[0, 1, 0], u238fis=nuc[:, 1, 1].sum(), fis_fast=fis[1], fis_th=fis[0],
               absfast=At[1], absth=At[0], absfuel_fast=Af[1], absfuel_th=Af[0], nufis=Nt.sum())
    return out


prev, each = (0, {k: 0 for k in pts[0][1]}), []
for n, tot, _ in pts:
    each.append(factors({k: (tot[k] - prev[1][k]) / (n - prev[0]) for k in tot}))
    prev = (n, tot)
n, tot, _ = pts[-1]
T = {k: v / n for k, v in tot.items()}
best = factors(T)
res = {k: [best[k], float(np.std([e[k] for e in each], ddof=1) / math.sqrt(len(each)))] for k in best}
out = dict(deck=deck, k=[kcomb.nominal_value, kcomb.std_dev], histories=[part, s.batches, inact], seconds=round(secs), threads=threads,
           openmc=openmc.__version__, library=os.environ.get("CC_LIBRARY", "ENDF/B-VIII.0"), factors=res)
bm = T["bymat"][:, :, 0, 0].sum(axis=1)
out["absorbed"] = {}
for m, v in zip(mats, bm):
    out["absorbed"][m.name] = out["absorbed"].get(m.name, 0) + float(v)
if core:
    inside = T["bymatin"][T["tl"][:, :, 0, 1].sum(axis=1) > 0].sum(axis=(0, 2))[:, 0, 0]
    out["absorbedInCore"] = {}
    for m, v in zip(mats, inside):
        out["absorbedInCore"][m.name] = out["absorbedInCore"].get(m.name, 0) + float(v)
    out["outAltogether"] = 1 + (T["move"][..., 1] - T["move"][..., 0]).sum() - float(bm.sum())
    out["dims"] = dims
    dz, area = zs[1] - zs[0], math.pi * (ax.r_grid[-1] ** 2)
    out["axial"] = dict(z=[round(float((a + b) / 2), 2) for a, b in zip(zs, zs[1:])], thermal=[], fast=[])
    fx = T["axial"].reshape(-1, 2, 1, 2)[:, :, 0, 0] / (dz * area)
    out["axial"].update(thermal=fx[:, 0].tolist(), fast=fx[:, 1].tolist())
    vol = np.pi * (rs[1:] ** 2 - rs[:-1] ** 2) * 0.5 * H
    fr = T["radial"].reshape(-1, 2, 1, 2)[:, :, 0, 0] / vol[:, None]
    out["radial"] = dict(r=[round(float((a + b) / 2), 2) for a, b in zip(rs, rs[1:])], thermal=fr[:, 0].tolist(), fast=fr[:, 1].tolist())
sp = T["spectrum"].sum(axis=0) if core else T["spectrum"]
out["spectrum"] = dict(E=[float(x) for x in spec], flux=(sp[1:, 0, 0] / np.log(spec[1:] / spec[:-1])).tolist() if len(sp) == len(spec) else sp[:, 0, 0].tolist())
if core and os.path.exists(os.path.join(cwd, "tracks.h5")):
    mid = {m.id: m.name for m in mats}
    outer = [q for q in model.geometry.get_all_surfaces().values() if q.boundary_type == "vacuum"]

    def at_edge(r):                                    # a neutron that leaves is last seen on the model's outer surface
        return any(abs(q.evaluate(r)) / (2 * q.r if hasattr(q, "r") else 1) < 1e-6 for q in outer)
    paths = []
    for t in openmc.Tracks(os.path.join(cwd, "tracks.h5")):
        st = t.particle_tracks[0].states
        keep, hits = [0], 0
        for i in range(1, len(st)):                    # a wall crossing keeps the direction; a bump changes it
            if any(abs(st["u"][a][i] - st["u"][a][i - 1]) > 1e-9 for a in "xyz"):
                keep.append(i)
                hits += 1
        if keep[-1] != len(st) - 1:
            keep.append(len(st) - 1)
        xyz = [[round(float(st["r"][a][i]), 2) for a in "xyz"] for i in keep]
        paths.append(dict(id=list(t.identifier), hits=hits, xyz=xyz, E=[float("%.3g" % st["E"][i]) for i in keep],
                          us=round(float(st["time"][-1] - st["time"][0]) * 1e6, 2), end="left" if at_edge([float(st["r"][a][-1]) for a in "xyz"]) else mid.get(int(st["material_id"][-1]), "?")))
    out["paths"] = paths
json.dump(out, open(jf, "w"), indent=1)
print(f"{deck}  k = {out['k'][0]:.5f} +/- {out['k'][1]:.5f}   {secs:.0f} s   {part}x{s.batches}")
for k in ("eps", "p", "f", "eta", "PFNL", "PTNL", "extra", "product", "kinf", "PNL", "D1", "D2", "Sa1", "Sa2", "S12", "nSf1", "nSf2", "M2"):
    print(f"   {k:8s} {res[k][0]:.5f} +/- {res[k][1]:.5f}")
