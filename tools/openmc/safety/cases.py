"""The neutron half of the game's safety analysis: the spent fuel rack, the stuck rod, the thrown-out rod, and what warm water does.

Same pins, spacing and vessel as the burn kit (../burn/plant.py, public BEAVRS dimensions). Everything is a flat slice with mirrors above and
below, so nothing leaks up or down. Teaching models. Not licensing or criticality-safety calculations.
"""
import math
import os
import sys

import openmc

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "burn"))
import plant as P  # noqa: E402

HOT0 = dict(tf=565.0, tc=565.0, tw=565.0, rho=0.7405)       # hot zero power: up to temperature, making no heat
WARM = dict(tf=565.0, tc=565.0, tw=583.0, rho=0.7050)       # the same core with only the water warmer
COLD = dict(tf=293.6, tc=293.6, tw=293.6, rho=0.9982)       # the spent fuel pool, at its densest

# Which assemblies the 53 control rod clusters stand in, as in the first 60 runs. There are as many as in BEAVRS, but only 37 stand in squares where that plant has one, and 13 in the same bank:
# its bank D, for one, has its outer four at (3, 3) and not (3, 7). MIT's layout is in the kit next door (../first_core, core.py, rcca_positions).
# D and C are the two banks that are still in the core when it goes critical at no power. The rest are out by then.
BANKS = {"D": [(7, 7), (3, 7)], "C": [(5, 5), (1, 7)], "B": [(3, 5), (3, 9)], "A": [(5, 7)],
         "SA": [(1, 5), (1, 9)], "SB": [(3, 3)], "SC": [(2, 7)], "SD": [(4, 4)], "SE": [(2, 4), (2, 10)]}


def spin(p):
    out = []
    while p not in out:
        out.append(p)
        p = (p[1], 14 - p[0])
    return out


CLUSTERS = {b: [q for s in seeds for q in spin(s)] for b, seeds in BANKS.items()}
ALL = [q for v in CLUSTERS.values() for q in v]
assert len(ALL) == len(set(ALL)) == 53
LATE = CLUSTERS["D"] + CLUSTERS["C"]
one_of = lambda ps: {P.group(p): p for p in ps}             # noqa: E731  one position to stand for each symmetry group
STUCK, EJECT = one_of(ALL), one_of(LATE)

# Silver-indium-cadmium rod in a steel tube (BEAVRS)
R_AIC, R_CI, R_CO = 0.38227, 0.38608, 0.48387


def water(st, ppm):
    na, b, rho = 0.602214076, ppm * 1e-6, st["rho"]
    h2o, nb = rho * (1 - b) * na / 18.01528, rho * b * na / 10.811
    m = openmc.Material(name="water", temperature=st["tw"])
    n = {"H1": 2 * h2o, "O16": h2o, **({"B10": 0.199 * nb, "B11": 0.801 * nb} if ppm else {})}
    for k, v in n.items():
        m.add_nuclide(k, v)
    m.set_density("atom/b-cm", sum(n.values()))
    m.add_s_alpha_beta("c_H_in_H2O")
    return m


def at(m, t):
    m.temperature = t
    return m


def materials(st, ppm):
    aic = P.metal("silver-indium-cadmium", 10.16, [("Ag", .80), ("In", .15), ("Cd", .05)], st["tc"])
    return at(P.zircaloy(), st["tc"]), at(P.steel(), st["tc"]), water(st, ppm), aic


def uni(*cells):
    return openmc.Universe(cells=[openmc.Cell(fill=f, region=r) if f else openmc.Cell(region=r) for f, r in cells])


def assembly(S, fuel, zr, h2o, ss, aic=None, glass=None):
    """One assembly. aic: control rods down in all 24 guide tubes. glass: 16 burnable absorber rods instead."""
    pin = uni((fuel, -S["f"]), (None, +S["f"] & -S["ci"]), (zr, +S["ci"] & -S["co"]), (h2o, +S["co"]))
    wall = [(zr, +S["gi"] & -S["go"]), (h2o, +S["go"])]
    tube = uni((h2o, -S["gi"]), *wall)
    full = tube
    if aic:
        full = uni((aic, -S["ra"]), (None, +S["ra"] & -S["rb"]), (ss, +S["rb"] & -S["rc"]), (h2o, +S["rc"] & -S["gi"]), *wall)
    if glass:
        a, b, c, d, e, f = S["rod"]
        full = uni((None, -a), (ss, +a & -b), (None, +b & -c), (glass, +c & -d), (None, +d & -e), (ss, +e & -f), (h2o, +f & -S["gi"]), *wall)
    where = P.RODS if glass else P.GUIDE - {(8, 8)}
    lat = openmc.RectLattice()
    lat.pitch, lat.lower_left = (P.PIN, P.PIN), (-8.5 * P.PIN, -8.5 * P.PIN)
    lat.outer = openmc.Universe(cells=[openmc.Cell(fill=h2o)])
    lat.universes = [[full if (r, c) in where else tube if (r, c) in P.GUIDE else pin for c in range(17)] for r in range(17)]
    return openmc.Universe(cells=[openmc.Cell(fill=lat)])


def surfaces():
    S = P.surfaces()
    S.update({k: openmc.ZCylinder(r=r) for k, r in dict(ra=R_AIC, rb=R_CI, rc=R_CO).items()})
    return S


def fissionable(box):
    try:                                                    # 0.15 and later
        return openmc.IndependentSource(space=box, constraints={"fissionable": True})
    except TypeError:                                       # 0.14, which the first runs used
        return openmc.IndependentSource(space=openmc.stats.Box(box.lower_left, box.upper_right, only_fissionable=True))


def model_of(root, half):
    g = openmc.Geometry(root)
    m = openmc.Model(g, openmc.Materials(g.get_all_materials().values()))
    m.settings.source = fissionable(openmc.stats.Box((-half, -half, 0), (half, half, P.SLICE)))
    m.settings.temperature = {"method": "interpolation", "default": 293.6, "tolerance": 60}
    return m


# ------------------------------------------------------------------------------------------------ the core
def core(down=(), ppm=1000.0, st=HOT0, glass_in=False, power=False, near=None):
    """The first core, a slice. down: the positions whose control rods are in. glass_in: absorber rods in every 2.4 % assembly without a cluster.
    near: start most of the neutrons round this position. With one rod out near the edge the neutrons gather there, and from an even
    start they take hundreds of batches to do it. Count before they have, and the rod looks weaker than it is."""
    S, (zr, ss, h2o, aic) = surfaces(), materials(st, ppm)
    vessel = P.metal("carbon steel", 7.85, [("Fe", .99), ("Mn", .01)], st["tw"])
    load, pos, h, down = P.first_loading(), set(P.POS), P.ASSY / 2, set(down)
    fuel = {e: at(P.uo2(e, f"fuel {e}"), st["tf"]) for e in (1.6, 2.4, 3.1)}
    glass = at(P.glass("glass")[0], st["tc"]) if glass_in else None
    made = {}

    def asm(p):
        e = load[P.group(p)]
        kind = (e, "rod" if p in down else "glass" if glass_in and e == 2.4 and p not in ALL else "")
        if kind not in made:
            made[kind] = assembly(S, fuel[e], zr, h2o, ss, aic if kind[1] == "rod" else None, glass if kind[1] == "glass" else None)
        return made[kind]

    I = {"E": openmc.XPlane(h - P.BAFFLE), "W": openmc.XPlane(-h + P.BAFFLE), "N": openmc.YPlane(h - P.BAFFLE), "S": openmc.YPlane(-h + P.BAFFLE)}
    out = {"E": +I["E"], "W": -I["W"], "N": +I["N"], "S": -I["S"]}

    def beside(r, c):
        """A water square next to the fuel, with the steel baffle on the faces and corners that touch it (as in the burn kit)."""
        nb = {"N": (r - 1, c), "S": (r + 1, c), "E": (r, c + 1), "W": (r, c - 1)}
        sides = tuple(s for s in "NSEW" if nb[s] in pos)
        corners = tuple(k for k, (a, b) in {"NE": (-1, 1), "NW": (-1, -1), "SE": (1, 1), "SW": (1, -1)}.items()
                        if (r + a, c + b) in pos and k[0] not in sides and k[1] not in sides)
        if (sides, corners) not in made:
            plates = [out[s] for s in sides] + [out[k[0]] & out[k[1]] for k in corners]
            reg = openmc.Union(plates) if len(plates) > 1 else plates[0] if plates else None
            made[(sides, corners)] = uni((ss, reg), (h2o, ~reg)) if plates else openmc.Universe(cells=[openmc.Cell(fill=h2o)])
        return made[(sides, corners)]

    lat = openmc.RectLattice()
    lat.pitch, lat.lower_left = (P.ASSY, P.ASSY), (-9.5 * P.ASSY, -9.5 * P.ASSY)
    lat.universes = [[asm((r, c)) if (r, c) in pos else beside(r, c) for c in range(-2, 17)] for r in range(-2, 17)]
    cyl = [openmc.ZCylinder(r=r) for r in (P.R_BI, P.R_BO, P.R_VI)] + [openmc.ZCylinder(r=P.R_VO, boundary_type="vacuum")]
    z = +S["lo"] & -S["hi"]
    m = model_of([openmc.Cell(fill=lat, region=-cyl[0] & z), openmc.Cell(fill=ss, region=+cyl[0] & -cyl[1] & z),
                  openmc.Cell(fill=h2o, region=+cyl[1] & -cyl[2] & z), openmc.Cell(fill=vessel, region=+cyl[2] & -cyl[3] & z)], 7.5 * P.ASSY)
    if near:
        x, y = (near[1] - 7) * P.ASSY, (7 - near[0]) * P.ASSY
        a, r = m.settings.source[0], 2.5 * P.ASSY
        b = fissionable(openmc.stats.Box((x - r, y - r, 0), (x + r, y + r, P.SLICE)))
        a.strength, b.strength = 0.3, 0.7
        m.settings.source = [a, b]
    if power:                                               # a square for every pin, so both the hottest assembly and the hottest pin can be read
        mesh = openmc.RegularMesh()
        mesh.dimension = (15 * 17, 15 * 17)
        mesh.lower_left, mesh.upper_right = (-7.5 * P.ASSY,) * 2, (7.5 * P.ASSY,) * 2
        t = openmc.Tally(name="power")
        t.filters, t.scores = [openmc.MeshFilter(mesh)], ["fission"]
        m.tallies = openmc.Tallies([t])
    return m


# ------------------------------------------------------------------------------------------------ the rack
# One cell of a rack, mirrored for ever: a square steel box, a neutron-absorbing panel on each face under a thin sheath, water between boxes.
# Our own rack with ordinary sizes, in cm. Not any plant's.
RACK = dict(pitch=26.035, box=22.225, wall=0.1905, panel=0.190, width=19.05, sheath=0.060, b10=0.020)


def rack(e=5.0, ppm=0.0, panels=True):
    """b10: grams of boron-10 per square cm of panel. Without panels the space they took is water."""
    S, R = surfaces(), RACK
    zr, ss, h2o, _ = materials(COLD, ppm)
    fuel = at(P.uo2(e, f"fuel {e}"), COLD["tf"])
    a = assembly(S, fuel, zr, h2o, ss)
    # boron carbide in aluminium: the B-10 asked for, its B-11 and carbon, and aluminium to make 2.6 g/cc
    b10 = R["b10"] / R["panel"]
    b11 = b10 * (0.801 * 11.0093) / (0.199 * 10.0129)
    c = (b10 / 10.0129 + b11 / 11.0093) / 4 * 12.011
    m = openmc.Material(name="boron carbide and aluminium", temperature=COLD["tc"])
    n = {"B10": b10 / 10.0129, "B11": b11 / 11.0093, "C12": .9893 * c / 12.011, "C13": .0107 * c / 12.011, "Al27": max(0.1, 2.6 - b10 - b11 - c) / 26.9815}
    for k, v in n.items():
        m.add_nuclide(k, v * 0.602214076)
    m.set_density("atom/b-cm", sum(n.values()) * 0.602214076)
    half = R["pitch"] / 2
    x = [openmc.XPlane(-half, boundary_type="reflective"), openmc.XPlane(half, boundary_type="reflective")]
    y = [openmc.YPlane(-half, boundary_type="reflective"), openmc.YPlane(half, boundary_type="reflective")]
    z = +S["lo"] & -S["hi"]
    sq = lambda d: (+openmc.XPlane(-d) & -openmc.XPlane(d) & +openmc.YPlane(-d) & -openmc.YPlane(d))  # noqa: E731
    b0 = R["box"] / 2
    b1 = b0 + R["wall"]
    b2 = b1 + R["panel"]
    b3 = b2 + R["sheath"]
    w = R["width"] / 2
    cross = (+openmc.XPlane(-w) & -openmc.XPlane(w)) | (+openmc.YPlane(-w) & -openmc.YPlane(w))
    r0, r1, r2, r3 = sq(b0), sq(b1), sq(b2), sq(b3)
    cells = [openmc.Cell(fill=a, region=r0 & z), openmc.Cell(fill=ss, region=r1 & ~r0 & z),
             openmc.Cell(fill=m if panels else h2o, region=r2 & ~r1 & cross & z), openmc.Cell(fill=h2o, region=r2 & ~r1 & ~cross & z),
             openmc.Cell(fill=ss, region=r3 & ~r2 & cross & z), openmc.Cell(fill=h2o, region=r3 & ~r2 & ~cross & z),
             openmc.Cell(fill=h2o, region=+x[0] & -x[1] & +y[0] & -y[1] & ~r3 & z)]
    return model_of(cells, b0)


# ------------------------------------------------------------------------------------------------ the list
def everything():
    """name -> (what makes the model, neutrons a batch, batches counted, batches thrown away first)"""
    out = {
        "rack_50": (lambda: rack(5.0), 20000, 250, 50),
        "rack_50_boron": (lambda: rack(5.0, ppm=2000), 20000, 250, 50),
        "rack_50_nopanels": (lambda: rack(5.0, panels=False), 20000, 250, 50),
        "rack_50_nopanels_boron": (lambda: rack(5.0, ppm=2000, panels=False), 20000, 250, 50),
        "rack_31": (lambda: rack(3.1), 20000, 250, 50),
        "all_out": (lambda: core(), 50000, 260, 100),
        "all_in": (lambda: core(ALL), 50000, 260, 100),
    }
    for g, p in STUCK.items():
        out[f"stuck_{g}"] = (lambda p=p: core([q for q in ALL if q != p], near=p), 50000, 260, 250)
    out["late_in"] = (lambda: core(LATE, power=True), 50000, 400, 100)
    for g, p in EJECT.items():
        out[f"eject_{g}"] = (lambda p=p: core([q for q in LATE if q != p], power=True), 50000, 400, 100)
    for ppm in (600, 1200):
        for name, st in (("565", HOT0), ("583", WARM)):
            out[f"glass_{name}_{ppm}"] = (lambda st=st, ppm=ppm: core(ppm=ppm, st=st, glass_in=True), 100000, 600, 100)
    return out


def power_of(sp):
    """From the pin squares: the hottest assembly and pin against the average, and the map."""
    import numpy as np
    t = sp.get_tally(name="power")
    v, s = (a.reshape(255, 255)[::-1] for a in (t.mean.ravel(), t.std_dev.ravel()))
    a = v.reshape(15, 17, 15, 17).sum((1, 3))
    ea = np.sqrt((s ** 2).reshape(15, 17, 15, 17).sum((1, 3)))
    mean = a.sum() / 193
    i = np.unravel_index(a.argmax(), a.shape)
    pins = v.reshape(15, 17, 15, 17)[i[0], :, i[1], :]
    j = np.unravel_index(pins.argmax(), pins.shape)
    err = s.reshape(15, 17, 15, 17)[i[0], :, i[1], :][j]
    return dict(hottest=[int(i[0]), int(i[1])], assembly=a.max() / mean, assembly_sigma=float(ea[i] / mean),
                pin=float(pins.max() / (mean / P.PINS)), pin_sigma=float(err / (mean / P.PINS)), map=[[round(x / mean, 4) for x in row] for row in a.tolist()])


pcm = lambda k0, k1: (1 / k0 - 1 / k1) * 1e5                # noqa: E731  how much reactivity goes in between k0 and k1
hyp = math.hypot
