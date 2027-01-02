#!/usr/bin/env python3
"""The pebble bed's fuel, burned hot, for the Friday pass desk.

  peb_burn         an endless bed of 8.5 % pebbles at 900 K, to 110 MWd/kg
  peb_<b>_<what>   that fuel at 0, 45 or 90 MWd/kg with only the fuel, or the whole pebble, 200 K hotter
  first_cold       HTR-PM's first criticality: 102,300 pebbles, 7 in 15 of them fuel at 4.2 %, cold, in air. The real one was critical there
  first_pure       the same in helium with perfectly clean graphite: what the air and the last traces of boron are worth
  core_<p>x<B>     a full, hot core of pebbles on <p> passes to <B> MWd/kg: how much leaks out, and where the power sits

HTR-PM from public papers: 7 g of heavy metal and 8.5 % in a 6 cm pebble, 250 MW over 420,000 pebbles, a bed 3 m across and 11 m tall.
Particle layers 95, 40, 35 and 40 micrometres on a 0.5 mm kernel. Simplified: pebbles on a regular lattice (61 % of the space), a flat floor,
plain graphite all round with no channels and no rods, so a real core is less reactive. The boron left in the graphite is HTR-10's
(IAEA-TECDOC-1382: 1.3 ppm in the pebbles, 4.8 ppm in the reflector), since HTR-PM's is not public. peb_* leave it out. Teaching model, not a license.
"""
import glob
import json
import math
import os
import sys

import numpy as np
import openmc

import common as C

R = (0.0250, 0.0345, 0.0385, 0.0420, 0.0460)               # kernel, buffer, inner carbon, silicon carbide, outer carbon, cm
R_FZ, R_PEB, FILL, HM = 2.5, 3.0, 0.61, 7.0
RHO_K = 10.4
VK = 4 / 3 * math.pi * R[0] ** 3
A = (2 * 4 / 3 * math.pi * R_PEB ** 3 / FILL) ** (1 / 3)   # the cube that holds two pebbles
WATTS = 250e6 / (420000 * HM)
STEPS = [.1, .5, 1, 2, 4, 7, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110]
DIRECT = ["U235", "U238", "Pu239", "Pu240", "Pu241", "Xe135", "Sm149"]
R_CORE, REFL, H_CORE, ZONES, PASSES = 150.0, 100.0, 1100.0, 10, 15
CORES = {"core_15x90": (15, 90.0), "core_6x90": (6, 90.0), "core_15x80": (15, 80.0), "core_15x100": (15, 100.0)}
CASES = ["first_cold", "first_pure", "peb_burn"] + [f"peb_{b}_{w}" for b in (0, 45, 90) for w in ("base", "fuel", "all")] + list(CORES)


AIR = {"N14": .7783, "N15": .0029, "O16": .2095, "Ar40": .0093}


def mat(name, parts, rho, T, graphite=False, ppm=0.0):
    m = openmc.Material(name=name, temperature=T)
    if ppm:                                                # boron by weight, turned into atoms for each atom of carbon
        b = ppm * 1e-6 * 12.011 / 10.811
        parts = {**parts, "B10": 0.199 * b, "B11": 0.801 * b}
    for x, n in parts.items():
        m.add_nuclide(x, n)
    m.set_density("g/cm3", rho)
    if graphite:
        m.add_s_alpha_beta("c_Graphite")
    return m


CARBON = {"C12": 0.9893, "C13": 0.0107}


def kernel(e, T, name="kernel"):
    w = {"U234": 0.0089 * e / 100, "U235": e / 100}
    w["U238"] = 1 - sum(w.values())
    a = {x: y / openmc.data.atomic_mass(x) for x, y in w.items()}
    m = mat(name, {**{x: y / sum(a.values()) for x, y in a.items()}, "O16": 2.0}, RHO_K, T)
    m.depletable = True
    return m


class Parts:
    """Everything in a pebble but its kernels."""

    def __init__(self, T, air=False, ppm=0.0):
        self.buffer, self.pyc = mat("buffer", CARBON, 1.10, T, True), mat("pyrolytic carbon", CARBON, 1.90, T, True)
        self.sic = mat("silicon carbide", {"Si28": .46115, "Si29": .02342, "Si30": .01546, "C12": .49465, "C13": .00535}, 3.18, T)
        self.matrix = mat("graphite matrix", CARBON, 1.73, T, True, ppm)
        self.he = mat("air", AIR, 1.205e-3, T) if air else mat("helium", {"He4": 1.0}, 1.785e-4 if T < 400 else 3.3e-3, T)
        self.all = [self.buffer, self.pyc, self.sic, self.matrix, self.he]


def grams(k):
    return sum(k.get_mass_density(x.name) for x in k.nuclides if x.name[0] == "U" and x.name[1].isdigit()) * VK


def cell_universe(k, P, graphite_share=None):
    """The cube with two pebbles: one in the middle and eight eighths at the corners. Returns a maker of cubes: middle and corners fuel or not."""
    n = HM / grams(k)
    p = (4 / 3 * math.pi * R_FZ ** 3 / n) ** (1 / 3)
    s = [openmc.Sphere(r=r) for r in R]
    dot = openmc.Universe(cells=[openmc.Cell(fill=k, region=-s[0]), openmc.Cell(fill=P.buffer, region=+s[0] & -s[1]), openmc.Cell(fill=P.pyc, region=+s[1] & -s[2]),
                                 openmc.Cell(fill=P.sic, region=+s[2] & -s[3]), openmc.Cell(fill=P.pyc, region=+s[3] & -s[4]), openmc.Cell(fill=P.matrix, region=+s[4])])
    lat = openmc.RectLattice()
    m = 2 * math.ceil(R_FZ / p) + 2
    lat.pitch, lat.lower_left, lat.outer = (p,) * 3, (-m * p / 2,) * 3, openmc.Universe(cells=[openmc.Cell(fill=P.matrix)])
    lat.universes = np.full((m, m, m), dot)
    fz = openmc.Sphere(r=R_FZ)
    fuel = openmc.Universe(cells=[openmc.Cell(fill=lat, region=-fz), openmc.Cell(fill=P.matrix, region=+fz)])
    plain = openmc.Universe(cells=[openmc.Cell(fill=P.matrix)])
    mid, out = openmc.Sphere(r=R_PEB), []
    corners = [tuple(a * A / 2 for a in (x, y, z)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    balls = [openmc.Sphere(x0=x, y0=y, z0=z, r=R_PEB) for x, y, z in corners]

    def cube(middle, corner):
        cells = [openmc.Cell(fill=fuel if middle else plain, region=-mid)]
        gas = +mid
        for b, c in zip(balls, corners):
            q = openmc.Cell(fill=fuel if corner else plain, region=-b)
            q.translation = c
            cells.append(q)
            gas &= +b
        cells.append(openmc.Cell(fill=P.he, region=gas))
        return openmc.Universe(cells=cells)
    return cube


def faces(a, edge):
    return (+openmc.XPlane(-a, boundary_type=edge) & -openmc.XPlane(a, boundary_type=edge) & +openmc.YPlane(-a, boundary_type=edge)
            & -openmc.YPlane(a, boundary_type=edge) & +openmc.ZPlane(-a, boundary_type=edge) & -openmc.ZPlane(a, boundary_type=edge))


def endless(k, T, size):
    P = Parts(T)
    model = openmc.Model(openmc.Geometry([openmc.Cell(fill=cell_universe(k, P)(True, True), region=faces(A / 2, "reflective"))]), openmc.Materials([k, *P.all]))
    C.settings(model, *size, ((-1.7,) * 3, (1.7,) * 3), method="interpolation")
    return model


def aged(burnups, T, name):
    """The kernel as peb_burn left it, averaged over a list of burnups."""
    with open(os.path.join(C.OUT, "peb_burn_fuel.json")) as f:
        rec = json.load(f)
    b = np.array(rec["burnup"])
    n = {x: float(np.mean(np.interp(np.minimum(burnups, b[-1]), b, v))) for x, v in rec["atoms"].items()}
    n = {x: v for x, v in n.items() if v > 1e-12}
    m = openmc.Material(name=name, temperature=T)
    for x, v in n.items():
        m.add_nuclide(x, v)
    m.set_density("atom/b-cm", sum(n.values()))
    return m


def save_fuel():
    """Every isotope of the burned kernel that has neutron data, for the cases that take their fuel from it."""
    res = openmc.deplete.Results("depletion_results.h5")
    have = {lib["materials"][0] for lib in openmc.data.DataLibrary.from_xml().libraries if lib["type"] == "neutron"}
    mid = next(iter(res[0].index_mat))
    names = [x for x in res[0].index_nuc if x in have]
    with open(os.path.join(C.OUT, "peb_burn_fuel.json"), "w") as f:
        json.dump(dict(burnup=[0.0] + [float(x) for x in (STEPS if not C.QUICK else [0.1, 2.0])],
                       atoms={x: [float(y) for y in res.get_atoms(mid, x, nuc_units="atom/b-cm")[1]] for x in names}), f)


def core(kernels, temps, refl_T, height, pattern, size, air=False, clean=False):
    """A bed in graphite. kernels and temps run from the top zone down. pattern(i, j, k): is the middle pebble, is the corner pebble, fuel?"""
    zones, mats, cells = len(kernels), [], []
    side, wall = openmc.ZCylinder(r=R_CORE), openmc.ZCylinder(r=R_CORE + REFL, boundary_type="vacuum")
    z = [openmc.ZPlane(height * i / zones) for i in range(zones + 1)]
    gap = 80.0                                              # helium above the bed
    lo, hi, top = openmc.ZPlane(-REFL, boundary_type="vacuum"), openmc.ZPlane(height + gap + REFL, boundary_type="vacuum"), openmc.ZPlane(height + gap)
    n = math.ceil(R_CORE / A) + 1
    for i in range(zones):                                  # i from the floor up
        k, P = kernels[zones - 1 - i], Parts(temps[zones - 1 - i], air, 0.0 if clean else 1.3)
        cube, made = cell_universe(k, P), {}
        k0, k1 = math.floor(height * i / zones / A) - 1, math.ceil(height * (i + 1) / zones / A) + 1
        lat = openmc.RectLattice()
        lat.pitch, lat.lower_left = (A,) * 3, (-(n + .5) * A, -(n + .5) * A, k0 * A)
        lat.outer = openmc.Universe(cells=[openmc.Cell(fill=P.he)])
        u = np.empty((k1 - k0, 2 * n + 1, 2 * n + 1), dtype=object)
        for a in range(u.shape[0]):
            for b in range(u.shape[1]):
                for c in range(u.shape[2]):
                    key = pattern(c, b, a)
                    if key not in made:
                        made[key] = cube(*key)
                    u[a, b, c] = made[key]
        lat.universes = u
        cells.append(openmc.Cell(fill=lat, region=-side & +z[i] & -z[i + 1]))
        mats += [k, *P.all]
    g, he = mat("reflector graphite", CARBON, 1.76, refl_T, True, 0.0 if clean else 4.8), P.he
    cells += [openmc.Cell(fill=he, region=-side & +z[-1] & -top), openmc.Cell(fill=g, region=+side & -wall & +lo & -hi),
              openmc.Cell(fill=g, region=-side & +lo & -z[0]), openmc.Cell(fill=g, region=-side & +top & -hi)]
    model = openmc.Model(openmc.Geometry(cells), openmc.Materials(mats + [g]))
    C.settings(model, *size, ((-R_CORE, -R_CORE, 0), (R_CORE, R_CORE, height)), method="interpolation")
    e = openmc.RegularMesh()
    e.dimension, e.lower_left, e.upper_right = (4, 4, 10), (-R_CORE, -R_CORE, 0), (R_CORE, R_CORE, height)
    model.settings.entropy_mesh = e
    m = openmc.RegularMesh()
    m.dimension, m.lower_left, m.upper_right = (1, 1, 20), (-R_CORE, -R_CORE, 0), (R_CORE, R_CORE, height)
    t = openmc.Tally(name="axial")
    t.filters, t.scores = [openmc.MeshFilter(m)], ["kappa-fission"]
    model.tallies.append(t)
    return model


def read_axial(sp):
    t = sp.get_tally(name="axial")
    v, e = t.mean.ravel()[::-1], t.std_dev.ravel()[::-1]
    return dict(axial=[round(float(x), 4) for x in v / v.mean()], axialErr=round(float((e / v.mean()).max()), 4))


def run(case):
    if case.startswith("first_"):
        h = 102300 * 4 / 3 * math.pi * R_PEB ** 3 / FILL / (math.pi * R_CORE ** 2)
        full = lambda i, j, k: ((i + 2 * j + 3 * k) % 15 != 0, False)          # noqa: E731  14 of 15 middles and no corners: 7 in 15
        C.fixed(case, core([kernel(4.2, 293.6)], [293.6], 293.6, h, full, (20000, 60, 260), air=case == "first_cold", clean=case == "first_pure"), read_axial, height=h)
    elif case == "peb_burn":
        k = kernel(8.5, 900.0)
        k.volume = 2 * HM / grams(k) * VK                                       # two pebbles in the cube
        C.burn(case, endless(k, 900.0, (8000, 15, 65)), STEPS, WATTS, DIRECT, wattsPerGram=WATTS)
        save_fuel()
    elif case.startswith("peb_"):
        _, b, what = case.split("_")
        k = aged([float(b)], 1100.0 if what != "base" else 900.0, "kernel")
        C.fixed(case, endless(k, 1100.0 if what == "all" else 900.0, (20000, 20, 220)), burnup=float(b))
    else:
        passes, B = CORES[case]
        ks, temps = [], []
        for i in range(ZONES):
            depth = (i + 0.5) / ZONES
            T = 523.0 + 500.0 * depth + 60.0                                    # helium warms from 250 to 750 C on the way down
            temps.append(T)
            ks.append(aged([(j + depth) / passes * B for j in range(passes)], T + 40.0, f"kernel zone {i + 1}"))
        C.fixed(case, core(ks, temps, 800.0, H_CORE, lambda i, j, k: (True, True), (20000, 100, 300)), read_axial, passes=passes, burnup=B)


if __name__ == "__main__":
    run(sys.argv[1])
