#!/usr/bin/env python3
"""Burn one case, one step at a time. Stop it whenever you like: it carries on from the last finished step.

    python burn.py assy_35          one assembly of 3.5 % fuel, mirrored on every side
    python burn.py core1            the whole first core, from fresh to the end of its boron
    python burn.py core2_low        the second core: the same fuel, a month later, moved into a new layout
    python burn.py core2_low_rods   the same again, with 16 burnable absorber rods in every fresh assembly
    python burn.py core3_low        the third core, after core2_low

run_burn.py runs them all in order. Results go to out/<case>.json, one record per step.
"""
import json
import math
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

import scipy.sparse

import openmc
import openmc.deplete
import openmc.deplete.chain
import openmc.lib
from openmc.deplete.cram import CRAM48
from openmc.deplete.pool import deplete

import plant as P


class _Table(dict):
    """OpenMC 0.14 fills a SciPy table with dict.update(). SciPy 1.13 and later ignore that, so the burn matrix comes back empty
    and the fuel never ages, without a word of warning. This stands in for that table and works with any SciPy."""

    def __init__(self, shape):
        super().__init__()
        self.shape = shape

    def tocsr(self):
        ij = np.array(list(self.keys()), dtype=int).reshape(-1, 2)
        return scipy.sparse.coo_matrix((np.array(list(self.values()), dtype=float), (ij[:, 0], ij[:, 1])), shape=self.shape).tocsr()


class _Sparse:
    dok_matrix = _Table

    def __getattr__(self, name):
        return getattr(scipy.sparse, name)


openmc.deplete.chain.sp = _Sparse()

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("CC_OUT", os.path.join(HERE, "out"))
CHAIN = os.path.join(HERE, "chain_casl_thermal.xml")
THREADS = int(os.environ.get("CC_THREADS", os.cpu_count()))
TOL = float(os.environ.get("CC_TEMP_TOLERANCE", 60))       # K. Data further off than this stops the run instead of bending it.
QUICK = os.environ.get("CC_QUICK")                         # a rehearsal: a few steps and few neutrons, numbers worthless
FEED = 3.5                                                 # weight % of the fresh fuel in the second core
METHOD = 2                                                 # 2: xenon settles inside each solve (23 December 2026)
COOL_DAYS = 30.0                                           # the outage between the cores
DAY = 86400.0

ASSY_STEPS = [0, .15, .5, 1, 2, 3, 4, 6, 8, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40, 45]     # MWd per kg
CORE_STEPS = [0, .15, .5, 1, 2, 3, 4.5, 6, 7.5, 9, 10.5, 12, 13.5, 15, 16.5, 18, 19.5, 21, 22.5, 24, 25.5, 27]
SIZE = {"assy": (10000, 20, 80), "core": (30000, 45, 125)}        # neutrons per batch, settling batches, all batches
if QUICK:
    ASSY_STEPS, CORE_STEPS = [0, .15, 2, 4], [0, .15, 2, 4, 30]
    SIZE = {"assy": (1000, 5, 15), "core": (3000, 5, 15)}
if os.environ.get("CC_CORE_SIZE"):                         # for a rehearsal on a small machine: "neutrons,settling,all"
    SIZE["core"] = tuple(int(x) for x in os.environ["CC_CORE_SIZE"].split(","))
ALWAYS = {"O16", "U234", "U235", "U236", "U238", "Pu238", "Pu239", "Pu240", "Pu241", "Pu242", "Am241", "Xe135", "Sm149"}
FULL = os.environ.get("CC_ALL_ISOTOPES")                   # track every isotope (slow): the check that the short list is good enough
WATCH = ["U235", "U238", "Pu239", "Pu240", "Pu241"]
KEEP = ["U234", "U235", "U236", "U238", "Np237", "Pu238", "Pu239", "Pu240", "Pu241", "Pu242", "Am241", "Xe135", "Sm149", "Nd148"]


# ------------------------------------------------------------------------------------- the second core's layouts
# Found by a search with a quick core model (4,500 tries from three random starts, all ending here): the flattest power it could
# reach with no fresh fuel on the edge. None = fresh. A name = the first-core position the assembly comes from.
LOW = {
    "1-0": None, "1-1": None, "2-0": "5-0", "2-1": "4-3", "2-2": "1-0", "3-0": None,
    "3-1": "6-5", "3-2": "6-4", "4-0": "7-0", "4-1": "3-2", "3-3": None, "4-2": None,
    "4-3": "4-1", "5-0": None, "5-1": "5-2", "5-2": None, "4-4": None, "5-3": "5-4",
    "6-0": None, "6-1": None, "6-2": None, "5-4": None, "6-3": "7-3", "7-0": "3-0",
    "5-5": None, "7-1": "7-2", "6-4": "7-1", "7-2": "6-1", "7-3": "6-3", "6-5": "2-1",
}


# The third core, after core2_low. The game's own solver picked it (src/game/reload/outage.ts): the 72 weakest leave, fresh fuel goes
# in the holes, and then Priya's hints. The game has never been checked past the second core, so this is the check.
THIRD = {
    "0-0": "4-0", "1-0": None, "1-1": "3-3", "2-0": "1-0", "2-1": None, "2-2": "4-4", "3-0": "3-0", "3-1": "3-1", "3-2": None,
    "4-0": "1-1", "4-1": None, "3-3": "5-0", "4-2": "7-1", "4-3": None, "5-0": None, "5-1": None, "5-2": "5-4", "4-4": None,
    "5-3": None, "6-0": "5-5", "6-1": "6-1", "6-2": None, "5-4": "5-2", "6-3": "4-2", "7-0": None, "5-5": "6-0", "7-1": "6-3",
    "6-4": "6-4", "7-2": "7-2", "7-3": "7-3", "6-5": "6-2",
}
BEFORE = {"core2": "core1", "core3": "core2_low"}          # the core each one takes its worn fuel from


def layout(kind, first):
    """Where every assembly goes in the second core: position -> ("fresh", None) or ("used", the position it came from).

    The 1.6 % assemblies leave, except the one in the middle, and fresh ones replace them. Only groups of the same size can
    swap, so every used assembly is a real one with its own history.

      low      tired fuel on the edge, fresh spread inside: the low-leakage way plants load today
      outer    fresh all round the outside, the way early cores were loaded
      middle   fresh bunched in the middle: the mistake
      holes    nothing moved, fresh fuel in the holes: the core to beat in the game
    """
    size = {g: len(v) for g, v in P.GROUPS.items()}
    spots = [g for g in P.ORDER if g != "0-0"]                 # from the middle outwards
    out = {"0-0": ("used", "0-0")}
    if kind == "holes":
        out.update({g: ("fresh", None) if first[g] == 1.6 else ("used", g) for g in spots})
    elif kind == "low":
        out.update({g: ("fresh", None) if s is None else ("used", s) for g, s in LOW.items()})
    else:
        for n in (4, 8):
            same = [g for g in spots if size[g] == n]
            used = [g for g in same if first[g] != 1.6]
            used.sort(key=lambda g: (first[g], P.radius(g)))   # weakest first: 2.4 % before 3.1 %, and the middle burnt hardest
            fresh = (same[::-1] if kind == "outer" else same)[:len(same) - len(used)]
            out.update({g: ("fresh", None) for g in fresh})
            out.update({g: ("used", s) for g, s in zip([g for g in same if g not in fresh], used)})
    taken = [s for how, s in out.values() if how == "used"]
    assert set(out) == set(P.ORDER) and len(set(taken)) == len(taken) and all(first[s] != 1.6 or s == "0-0" for s in taken)
    assert all(s is None or size[s] == size[g] for g, (_, s) in out.items())
    return out


# ------------------------------------------------------------------------------------------------- tallies
E2 = [0.0, 0.625, 2.0e7]


def add_tallies(model, fuel, core, poison=()):
    e, eo = openmc.EnergyFilter(E2), openmc.EnergyoutFilter(E2)
    mats = openmc.MaterialFilter(list(fuel.values()))
    where = []
    if core:
        m = openmc.RegularMesh()
        h = 8.5 * P.ASSY
        m.dimension, m.lower_left, m.upper_right = (17, 17), (-h, -h), (h, h)
        where = [openmc.MeshFilter(m)]

    def tally(name, filters, scores, nuclides=None, estimator=None):
        t = openmc.Tally(name=name)
        t.filters, t.scores = filters, scores
        if nuclides:
            t.nuclides = nuclides
        if estimator:
            t.estimator = estimator
        model.tallies.append(t)

    tally("power", [mats], ["kappa-fission"])
    if poison:
        tally("rods", [openmc.MaterialFilter(list(poison)), e], ["absorption"], ["B10"])
    tally("node", where + [e], ["flux", "total", "absorption", "nu-fission", "kappa-fission"])
    tally("boron", where + [e], ["absorption"], ["B10"])
    tally("move", where + [e, eo], ["scatter", "nu-scatter"], estimator="analog")
    tally("p1", where + [e, openmc.LegendreFilter(1)], ["scatter"], estimator="analog")


def read_tallies(path, fuel, core):
    out = {}
    with openmc.StatePoint(path, autolink=False) as sp:
        T = {t.name: t for t in sp.tallies.values() if t.name}
        pw = T["power"].mean.ravel()
        out["rods"] = None
        if "rods" in T:                                    # neutrons eaten by each group's glass, fast and slow, for each neutron born
            out["rods"], out["perNeutron"] = T["rods"].mean.reshape(-1, 2)[:, ::-1], float(pw.sum())     # and the energy made, eV
        se = T["power"].std_dev.ravel()
        out["power"] = (pw / pw.sum()).tolist()
        out["powerErr"] = (se / pw.sum()).tolist()
        n = 17 * 17 if core else 1
        nd = T["node"].mean.reshape(n, 2, 5)
        b = T["boron"].mean.reshape(n, 2)
        mv = T["move"].mean.reshape(n, 2, 2, 2)
        p1 = T["p1"].mean.reshape(n, 2, 2)[:, :, 1]
    groups = {}
    if core:
        for iy in range(17):                               # mesh runs up from the bottom; rows of the core run down from the top
            for ix in range(17):
                g = P.group((15 - iy, ix - 1))
                groups.setdefault(g, []).append(iy * 17 + ix)
    else:
        groups["fuel"] = [0]
    node = {}
    for g, ii in groups.items():
        a, bb, m, q = nd[ii].sum(0), b[ii].sum(0), mv[ii].sum(0), p1[ii].sum(0)
        F = a[:, 0]
        if F.min() <= 0:
            continue
        tr = (a[:, 1] - q) / F
        extra = m[:, :, 1].sum() - m[:, :, 0].sum()
        node[g] = dict(flux=[F[1] / len(ii), F[0] / len(ii)], D=[1 / (3 * tr[1]), 1 / (3 * tr[0])], Sa=[a[1, 2] / F[1], a[0, 2] / F[0]],
                       SaB=[bb[1] / F[1], bb[0] / F[0]], S12=(m[1, 0, 1] - m[0, 1, 1]) / F[1], n2n=extra / F[1],
                       nSf=[a[1, 3] / F[1], a[0, 3] / F[0]], kSf=[a[1, 4] / F[1], a[0, 4] / F[0]])
    out["node"] = {g: {k: [float("%.6g" % x) for x in v] if isinstance(v, list) else float("%.6g" % v) for k, v in d.items()} for g, d in node.items()}
    return out


# -------------------------------------------------------------------------------------------------- one case
class Case:
    def __init__(self, name):
        self.name, self.core = name, name.startswith("core")
        self.dir = os.path.join(OUT, name)
        os.makedirs(self.dir, exist_ok=True)
        self.js, self.st = os.path.join(OUT, name + ".json"), os.path.join(self.dir, "state.npz")
        self.steps = CORE_STEPS if self.core else [b for b in ASSY_STEPS if b <= (30 if name == "assy_16" else 45)]
        self.rec = json.load(open(self.js)) if os.path.exists(self.js) else {}
        if self.rec.get("method") != METHOD:               # nothing yet, or burnt by an older version that let the power swing
            self.rec = dict(case=name, method=METHOD, steps=[], done=False)
        self.start = None
        ppm = 600.0
        if self.core:
            first = P.first_loading()
            enrich, ppm = dict(first), 1200.0
            if name != "core1":
                stage, kind = name.split("_")[:2]
                last = BEFORE[stage]
                old = np.load(os.path.join(OUT, last, "end.npz"), allow_pickle=False)
                names, dens, src = [str(x) for x in old["nuclides"]], old["density"], [str(x) for x in old["groups"]]
                if stage == "core3":
                    first = json.load(open(os.path.join(OUT, last + ".json")))["fuel"]
                    self.plan = {g: ("fresh", None) if s is None else ("used", s) for g, s in THIRD.items()}
                else:
                    self.plan = layout(kind, first)
                enrich = {g: FEED if how == "fresh" else first[s] for g, (how, s) in self.plan.items()}
                self.start = (names, {g: dens[src.index(s)] for g, (how, s) in self.plan.items() if how == "used"})
                self.sigma0 = old["sigma"]
                self.rec["layout"] = {g: [how, s] for g, (how, s) in self.plan.items()}
            self.rec["fuel"] = enrich
            fresh = [g for g, (how, _) in self.plan.items() if how == "fresh"] if name != "core1" else []
            self.model, self.water, self.fuel, self.watts, self.rods = P.whole_core(enrich, ppm, fresh if name.endswith("_rods") else ())
        else:
            e = int(name.split("_")[1]) / 10
            self.rec["fuel"] = e
            self.model, self.water, self.fuel, self.watts, self.rods = P.one_assembly(e, ppm, name.endswith("_rods"))
        # Every isotope the chain can make starts as a trace: OpenMC 0.14 cannot tally an isotope that a material did not begin with.
        have = {lib["materials"][0] for lib in openmc.data.DataLibrary.from_xml().libraries if lib["type"] == "neutron"}
        for m in self.fuel.values():
            old = {x.name for x in m.nuclides}
            for x in openmc.deplete.Chain.from_xml(CHAIN).nuclides:
                if x.name in have and x.name not in old and x.name not in ("B10", "B11"):    # boron here would count as the water's
                    m.add_nuclide(x.name, 1e-16)
        self.ppm, self.sigma, self.dropped = ppm, None, 0.0
        self.loaded, self.bank, self.share, self.burnout = {}, None, None, None
        self.cell = np.full((8, 8), len(self.fuel))        # which group a neutron's birthplace belongs to; the last bin is "none"
        for g in self.fuel if self.core else ():
            a, b = map(int, g.split("-"))
            self.cell[a, b] = self.cell[b, a] = list(self.fuel).index(g)
        self.b10 = {g: dens["B10"] for g, (_, dens) in self.rods.items()}      # what is left in the glass, atoms per barn-cm
        add_tallies(self.model, self.fuel, self.core, [m for m, _ in self.rods.values()])
        s, (n, inactive, batches) = self.model.settings, SIZE["core" if self.core else "assy"]
        s.particles, s.inactive, s.batches, s.seed = n, inactive, batches, 1
        s.temperature = {"method": "nearest", "default": 600.0, "tolerance": TOL}
        s.output = {"tallies": False, "summary": False}
        s.sourcepoint = {"write": False}
        s.verbosity = 1
        self.kg = sum(m.get_mass_density(x) * m.volume for m in self.fuel.values() for x in ("U234", "U235", "U238")) / 1000
        self.rec.update(kgU=self.kg, watts=self.watts, wattsPerGram=self.watts / self.kg / 1000, openmc=openmc.__version__,
                        library=os.environ.get("CC_LIBRARY", "ENDF/B-VIII.0"), neutrons=[n, inactive, batches], groups=list(self.fuel))

    # -- plumbing
    def save(self, **arr):
        tmp = self.st + ".tmp.npz"
        np.savez(tmp, **arr)
        os.replace(tmp, self.st)
        with open(self.js + ".tmp", "w") as f:
            json.dump(self.rec, f)
        os.replace(self.js + ".tmp", self.js)

    def set_boron(self, ppm):
        d = P.boron_water(max(0.05, ppm))
        openmc.lib.materials[self.water.id].set_densities(list(d), list(d.values()))
        self.ppm = ppm

    def transport(self, n, seed):
        openmc.lib.settings.seed = seed
        t = time.time()
        r = self.op(n, self.watts)
        self.sigma = np.array(r.rates).sum(axis=2)
        for g, use in self.loaded.items():                 # what the fuel holds is what the neutrons just saw
            if self.core and use.get("Xe135", 0) > 1e-10:
                n[self.row[g]][self.xe] = use["Xe135"] * self.fuel[g].volume * 1e24
        return r, time.time() - t

    def remember(self, r):
        """The power this fuel was last seen at, and how hard it burnt its xenon: what the next solve moves the xenon from."""
        i, lam = r.rates.index_nuc["Xe135"], math.log(2) / next(x.half_life for x in self.op.chain.nuclides if x.name == "Xe135")
        self.burnout = np.array([r.rates[self.row[g], i, :].sum() / lam for g in self.fuel])
        self.share = np.ones(1) if self.seen is None else self.seen

    def load_fuel(self):
        """Hand OpenMC the fuel. Tracking neutrons through 200 isotopes is many times slower than through the 60 or so that absorb
        99.7 % of what the fuel absorbs, so only those go in, and the rest of the absorption goes in as a trace of boron-10 that
        absorbs the same amount. Every isotope still ages: this is only what the neutrons see."""
        num, rn = self.op.number, self.rate_names
        worst = 0.0
        for g, m in self.fuel.items():
            dens = {x: 1e-24 * num.get_atom_density(str(m.id), x) for x in rn}
            row = self.row[g]
            sig = self.sigma[row] if self.sigma is not None and self.sigma.ndim == 2 else self.sigma
            if sig is None:                                # nothing known yet: fresh fuel is uranium and oxygen
                use = {x: d for x, d in dens.items() if d > 1e-12}
            else:
                eat = {x: dens[x] * sig[i] for i, x in enumerate(rn)}
                total, left = sum(eat.values()), 0.0
                use = dict(dens)
                for x in sorted(eat, key=eat.get):
                    if x in ALWAYS or left + eat[x] > (0 if FULL else 3e-3) * total:
                        if x in ALWAYS:
                            continue
                        break
                    left += eat[x]
                    del use[x]
                use = {x: d for x, d in use.items() if d > 0}
                b10 = sig[rn.index("B10")]
                if left > 0 and b10 > 0:
                    use["B10"] = use.get("B10", 0) + left / b10
                worst = max(worst, left / total)
            openmc.lib.materials[m.id].set_densities(list(use), list(use.values()))
            self.loaded[g] = use
            self.tracked = len(use)
        self.dropped = worst
        for g, (m, dens) in self.rods.items():
            now = dict(dens, B10=max(self.b10[g], 1e-12))
            openmc.lib.materials[m.id].set_densities(list(now), list(now.values()))

    def solve(self, output=True):
        """Stands in for openmc.lib.run(). Two differences, both for the whole core:
          - it starts from the last solve's neutrons, so the source is already settled;
          - after every batch it looks at where the neutrons are being born and moves each assembly's xenon to the level that
            power would hold. Xenon and power settle together. Solved one after the other instead, they swing, and the swing grows."""
        lib = openmc.lib
        lib.simulation_init()
        bank = lib.source_bank()
        if self.bank is not None and len(self.bank) == len(bank):
            bank[:] = self.bank
        base = {g: self.loaded[g].get("Xe135", 0.0) for g in self.fuel}
        follow = self.core and self.share is not None and max(base.values()) > 1e-10
        names, share, batch, stop = list(self.fuel), None, 0, 0
        while not stop:
            stop = lib.next_batch()
            batch += 1
            if not self.core:
                continue
            r = lib.source_bank()["r"]
            ix = np.clip(np.rint(np.abs(r[:, 0]) / P.ASSY).astype(int), 0, 7)
            iy = np.clip(np.rint(np.abs(r[:, 1]) / P.ASSY).astype(int), 0, 7)
            now = np.bincount(self.cell[iy, ix], minlength=len(names) + 1)[:len(names)] / len(r)
            share = now if share is None else share + (now - share) / min(batch, 20 if batch <= self.model.settings.inactive else 60)
            if follow and batch >= 5:
                for i, g in enumerate(names):
                    f = share[i] / self.share[i]
                    a = self.burnout[i]                    # xenon burnt out by neutrons for each one that decays, at the old power
                    self.loaded[g]["Xe135"] = base[g] * f * (1 + a) / (1 + a * f)
                    lib.materials[self.fuel[g].id].set_densities(list(self.loaded[g]), list(self.loaded[g].values()))
        self.bank, self.seen = lib.source_bank().copy(), share
        lib.simulation_finalize()

    def density(self, n):
        """atoms per barn-cm, one row for each fuel material in the order of self.fuel"""
        return np.array([n[self.row[g]] / (self.fuel[g].volume * 1e24) for g in self.fuel])

    def run(self):
        if self.rec["done"]:
            return
        direct = ["U235", "U238", "Pu239", "Pu240", "Pu241", "Pu242", "Xe135", "Sm149"]
        opts = dict(energies=np.concatenate([[1e-5], np.logspace(-3, math.log10(2e7), 400)]), nuclides=direct, reactions=["fission", "(n,gamma)"])
        self.op = openmc.deplete.CoupledOperator(self.model, CHAIN, reaction_rate_mode="flux", reaction_rate_opts=opts)
        self.op.output_dir = self.dir
        os.chdir(self.dir)
        openmc.deplete.pool.USE_MULTIPROCESSING = False
        self.model.tallies.export_to_xml()                 # the burn-up driver writes the other inputs, but not ours to count
        n = self.op.initial_condition()
        nuc = list(self.op.number.nuclides)[:len(n[0])]
        self.rate_names = [x for x, _ in sorted(self.op.reaction_rates.index_nuc.items(), key=lambda t: t[1])]
        self.op._update_materials = self.load_fuel
        openmc.lib.run = self.solve
        self.row = {g: self.op.burnable_mats.index(str(m.id)) for g, m in self.fuel.items()}
        ix = {x: i for i, x in enumerate(nuc)}
        self.xe = nuc.index("Xe135")
        if self.start:                                     # used fuel: put each assembly's own atoms where it now sits
            self.sigma = self.sigma0
            names, dens = self.start
            for g, d in dens.items():
                v = np.zeros(len(nuc))
                for x, y in zip(names, d):
                    v[ix[x]] = y * self.fuel[g].volume * 1e24
                n[self.row[g]] = v
        i, prev, worth = 0, None, 10e-5
        if self.rec["steps"] and os.path.exists(self.st):
            z = np.load(self.st, allow_pickle=False)
            assert [str(x) for x in z["nuclides"]] == nuc, "the saved run used a different chain"
            i, worth = int(z["next"]), float(z["worth"])
            n = [x for x in z["n"]]
            self.ppm = float(z["ppm"])
            self.sigma, self.share, self.burnout = z["sigma"], z["share"], z["burnout"]
            if "rates" in z:
                prev = (z["rates"], float(z["dt"]), z["before"])
            if self.rods:
                self.b10 = dict(zip(self.b10, (float(x) for x in z["b10"])))
            self.rec["steps"] = self.rec["steps"][:i]
        chain = self.op.chain
        while i < len(self.steps):
            self.set_boron(self.ppm)
            r, secs = self.transport(n, 100 + i)
            sp = os.path.join(self.dir, "now.h5")
            openmc.lib.statepoint_write(sp, write_source=False)
            tl = read_tallies(sp, self.fuel, self.core)
            k, s = float(r.k.nominal_value), float(r.k.std_dev)
            rec = dict(burnup=self.steps[i], days=self.steps[i] * self.kg * 1e6 / self.watts, k=k, s=s, ppm=self.ppm, seconds=round(secs), **tl)
            self.remember(r)
            if self.core:
                rho = 1 - 1 / k
                if i in (0, 1):                            # weigh the boron itself: same fuel, boron moved to where k should be 1
                    ppm0 = self.ppm
                    self.set_boron(max(0.0, ppm0 + rho / worth) if abs(rho) > 0.01 else ppm0 + (150 if ppm0 < 300 else -150))
                    r2, more = self.transport(n, 100 + i)
                    rho2 = 1 - 1 / float(r2.k.nominal_value)
                    worth = float(np.clip((rho2 - rho) / (ppm0 - self.ppm), 4e-5, 16e-5))
                    rec["seconds"] += round(more)
                    self.ppm = ppm0
                rec["worth"] = worth
                rec["ppmCritical"] = self.ppm + rho / worth
                rec["hottest"] = max(p / len(P.GROUPS[g]) for p, g in zip(tl["power"], self.fuel)) * 193
            fis, everything = r.rates.index_rx["fission"], 0.0
            rec["who"] = {}
            for x in self.op.chain.nuclides:
                q = next((y.Q for y in x.reactions if y.type == "fission"), None)
                if q and x.name in r.rates.index_nuc:
                    e = q * sum(n[a][ix[x.name]] * r.rates[a, r.rates.index_nuc[x.name], fis] for a in range(len(n)))
                    everything += e
                    if x.name in WATCH:
                        rec["who"][x.name] = float(e)
            rec["who"] = {x: e / everything for x, e in rec["who"].items()}
            rec["tracked"], rec["asBoron"] = self.tracked, round(self.dropped, 5)
            rec["atoms"] = {x: [float("%.5g" % y) for y in self.density(n)[:, ix[x]]] for x in KEEP}
            self.rec["steps"].append(rec)
            msg = f"{self.name:12s} step {i + 1:2d}  {self.steps[i]:5.2f} MWd/kg  k {k:.5f} +/- {s:.5f}"
            print(msg + (f"  boron for k = 1: {rec['ppmCritical']:6.0f} ppm  hottest {rec['hottest']:.2f}" if self.core else "") + (f"  rods {100 * sum(self.b10.values()) / sum(d['B10'] for _, d in self.rods.values()):3.0f} % left" if self.rods else "") + f"  {rec['seconds']} s", flush=True)
            eaten = rec.pop("rods")
            if eaten is not None:                          # how fast each group's boron-10 is going, for each atom of it, per second
                born = self.watts / (rec.pop("perNeutron") * 1.602176634e-19)
                pace = {g: float(eaten[j].sum() * born / (self.b10[g] * 1e24 * m.volume)) for j, (g, (m, _)) in enumerate(self.rods.items())}
                rec["rods"] = {g: dict(left=round(self.b10[g] / self.rods[g][1]["B10"], 5), eats=[float("%.5g" % x) for x in eaten[j]]) for j, g in enumerate(self.rods)}
            rates = r.rates
            over = self.core and rec["ppmCritical"] <= 0
            if over and i:                                 # the boron ran out between the last step and this one: stop exactly there
                a, b = self.rec["steps"][i - 1], rec
                f = a["ppmCritical"] / (a["ppmCritical"] - b["ppmCritical"])
                end = a["burnup"] + f * (b["burnup"] - a["burnup"])
                old = rates.copy()
                old[:] = prev[0]
                last = deplete(CRAM48, chain, [x for x in prev[2]], old, f * prev[1])
                self.finish(last, end, nuc, chain, rates)
                return
            if i + 1 == len(self.steps):
                self.finish(n, self.steps[i], nuc, chain, rates)
                return
            dt = (self.steps[i + 1] - self.steps[i]) * self.kg * 1e6 / self.watts * DAY
            before = np.array(n)
            # Plain and stable: burn on the power of the fuel as it is now. Leaning forward, or going back to burn on a mean, both
            # use a power that belongs to different fuel, and in a core this wide that sets middle against edge.
            n = deplete(CRAM48, chain, n, rates, dt)
            self.weigh(before, n, nuc, self.steps[i + 1] - self.steps[i])
            for g in self.rods:
                self.b10[g] *= math.exp(-pace[g] * dt)
            prev = (np.array(rates), dt, before)
            if self.core:
                self.ppm = max(0.0, rec["ppmCritical"])
                if len(self.rec["steps"]) > 2:             # aim at where the boron will be, not where it was
                    a, b = self.rec["steps"][-2], rec
                    slope = (b["ppmCritical"] - a["ppmCritical"]) / (b["burnup"] - a["burnup"])
                    self.ppm = max(0.0, rec["ppmCritical"] + slope * (self.steps[i + 1] - self.steps[i]))
            i += 1
            self.save(n=np.array(n), sigma=self.sigma, share=self.share, burnout=self.burnout, next=i, ppm=self.ppm, worth=worth, rates=prev[0], dt=dt, before=before, nuclides=np.array(nuc), b10=np.array(list(self.b10.values())))

    def weigh(self, a, b, nuc, burnt):
        """Atoms split must match the energy made: 1 MWd per kg splits about 0.105 % of the heavy atoms. If not, stop."""
        heavy = [i for i, x in enumerate(nuc) if x[:2] in ("Th", "Pa", "Np", "Pu", "Am", "Cm") or (x[0] == "U" and x[1].isdigit())]
        split = 1 - sum(x[heavy].sum() for x in b) / sum(x[heavy].sum() for x in a)
        ratio = split * 100 / (0.105 * burnt)
        self.rec.setdefault("balance", []).append(round(float(ratio), 3))
        if not 0.85 < ratio < 1.15:
            sys.exit(f"{self.name}: the fuel lost {split:.5%} of its heavy atoms, but the power calls for {0.105 * burnt:.5f} %. Stopped. Send me this line.")

    def finish(self, n, burnup, nuc, chain, rates):
        """Write the fuel as it stands at the end, after a month's cooling, for the next core to use."""
        still = rates.copy()
        still[:] = 0.0
        cold = deplete(CRAM48, chain, n, still, COOL_DAYS * DAY)
        np.savez(os.path.join(self.dir, "end.npz"), density=self.density(cold), sigma=self.sigma.mean(axis=0), nuclides=np.array(nuc), groups=np.array(list(self.fuel)))
        self.rec.update(done=True, end=burnup, endDays=burnup * self.kg * 1e6 / self.watts)
        with open(self.js, "w") as f:
            json.dump(self.rec, f)
        print(f"{self.name}: finished at {burnup:.2f} MWd/kg, {self.rec['endDays']:.0f} days at full power", flush=True)


if __name__ == "__main__":
    os.environ.setdefault("OMP_NUM_THREADS", str(THREADS))
    Case(sys.argv[1]).run()
    os._exit(0)                                            # skip OpenMC's slow tidy-up; everything is already on disk
