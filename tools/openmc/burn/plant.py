"""The game's PWR as a flat slice that can burn: one fuel material for each position, eighth-core symmetry.

Same pins, spacing, baffle, barrel and vessel as the first 60 runs (public BEAVRS dimensions). Differences, all on purpose:
  - A slice with mirrors above and below. Nothing leaks up or down, so k is a little high (the first runs say how much).
  - Each assembly burns as one lump: every pin in it ages alike.
  - No burnable absorber rods, as in the first runs, unless a case asks for them (names ending in _rods). Without them boron holds
    the whole excess, so it reads higher than a real core's.
"""
import math

import openmc

PIN, ASSY, H = 1.26, 21.50, 365.76
R_FUEL, R_CI, R_CO, R_GI, R_GO = 0.39218, 0.40005, 0.45720, 0.56134, 0.60198
BAFFLE = 2.22
R_BI, R_BO, R_VI, R_VO = 187.96, 193.68, 219.71, 241.30
GUIDE = {(2, 5), (2, 8), (2, 11), (3, 3), (3, 13), (5, 2), (5, 5), (5, 8), (5, 11), (5, 14), (8, 2), (8, 5), (8, 11), (8, 14),
         (11, 2), (11, 5), (11, 8), (11, 11), (11, 14), (13, 3), (13, 13), (14, 5), (14, 8), (14, 11), (8, 8)}
PINS = 17 * 17 - len(GUIDE)
# A burnable absorber rod (BEAVRS): a tube of borosilicate glass between two steel ones, standing in a guide tube. 16 to an assembly,
# in every guide tube but the eight round the middle.
R_ROD = (0.21400, 0.23051, 0.24130, 0.42672, 0.43688, 0.48387)
RODS = {p for p in GUIDE if max(abs(p[0] - 8), abs(p[1] - 8)) > 3}
GLASS = {"O16": .5481, "Al27": .0344, "Si28": .3787 * .91873, "Si29": .3787 * .04818, "Si30": .3787 * .03309, "B10": .0071, "B11": .0317}  # by weight
RHO_GLASS = 2.26
ROWS = {0: (4, 10), 1: (2, 12), 2: (1, 13), 3: (1, 13), 4: (0, 14), 5: (0, 14), 6: (0, 14), 7: (0, 14), 8: (0, 14), 9: (0, 14),
        10: (0, 14), 11: (1, 13), 12: (1, 13), 13: (2, 12), 14: (4, 10)}
POS = [(r, c) for r, (a, b) in ROWS.items() for c in range(a, b + 1)]
MW = 3411.0                      # thermal power of the whole core
SLICE = 20.0                     # cm
T_FUEL, T_CLAD, T_WATER, RHO_WATER = 900.0, 600.0, 583.0, 0.7050
RHO_UO2 = 10.257


def group(p):
    """Positions that match by symmetry share a name: distance from the middle along each axis, bigger first."""
    a, b = abs(p[0] - 7), abs(p[1] - 7)
    return f"{max(a, b)}-{min(a, b)}"


GROUPS = {}
for _p in POS:
    GROUPS.setdefault(group(_p), []).append(_p)
ORDER = sorted(GROUPS, key=lambda g: (math.hypot(*map(int, g.split("-"))), g))


def radius(g):
    return math.hypot(*map(int, g.split("-")))


def first_loading():
    """The first core of the first 60 runs: 3.1 % round the outside, 1.6 and 2.4 % checkerboard inside."""
    pos = set(POS)
    near = ((1, 0), (-1, 0), (0, 1), (0, -1))
    ring0 = {p for p in pos if any((p[0] + a, p[1] + b) not in pos for a, b in near)}
    ring1 = {p for p in pos - ring0 if any((p[0] + a, p[1] + b) in ring0 for a, b in near)}
    out = {}
    for p in pos:
        odd = (p[0] + p[1]) % 2 == 1
        out.setdefault(group(p), set()).add(3.1 if p in ring0 or (p in ring1 and odd) else 2.4 if odd else 1.6)
    assert all(len(v) == 1 for v in out.values())
    return {g: v.pop() for g, v in out.items()}


# ------------------------------------------------------------------------------------------ materials
def uo2(e, name):
    """U-235 = e weight %, U-234 = 0.0089 e (typical), the rest U-238: the recipe of the first runs."""
    w = {"U234": 0.0089 * e / 100, "U235": e / 100}
    w["U238"] = 1 - sum(w.values())
    n = {k: v / openmc.data.atomic_mass(k) for k, v in w.items()}
    t = sum(n.values())
    m = openmc.Material(name=name, temperature=T_FUEL)
    for k, v in n.items():
        m.add_nuclide(k, v / t)
    m.add_nuclide("O16", 2.0)
    m.set_density("g/cm3", RHO_UO2)
    m.depletable = True
    return m


def boron_water(ppm):
    """Atom densities (atoms per barn-cm) of water at 583 K with this much boron by weight."""
    na = 0.602214076
    b = ppm * 1e-6
    h2o = RHO_WATER * (1 - b) * na / 18.01528
    nb = RHO_WATER * b * na / 10.811
    return {"H1": 2 * h2o, "O16": h2o, "B10": 0.199 * nb, "B11": 0.801 * nb}


def water(ppm):
    m = openmc.Material(name="water", temperature=T_WATER)
    for k, v in boron_water(ppm).items():
        m.add_nuclide(k, v)
    m.set_density("atom/b-cm", sum(boron_water(ppm).values()))
    m.add_s_alpha_beta("c_H_in_H2O")
    return m


def metal(name, rho, parts, T):
    m = openmc.Material(name=name, temperature=T)
    for el, w in parts:
        m.add_element(el, w, "wo")
    m.set_density("g/cm3", rho)
    return m


def zircaloy():
    return metal("zircaloy", 6.55, [("Zr", .9823), ("Sn", .0145), ("Fe", .0021), ("Cr", .0010)], T_CLAD)


def steel():
    return metal("stainless", 8.0, [("Fe", .695), ("Cr", .19), ("Ni", .095), ("Mn", .02)], T_CLAD)


def glass(name):
    m = openmc.Material(name=name, temperature=T_CLAD)
    n = {k: RHO_GLASS * w * 0.602214076 / openmc.data.atomic_mass(k) for k, w in GLASS.items()}
    for k, v in n.items():
        m.add_nuclide(k, v / sum(n.values()))
    m.set_density("atom/b-cm", sum(n.values()))
    m.depletable = False                                   # burn.py burns its boron itself: OpenMC's burn-up chain is for fuel
    return m, n


# ------------------------------------------------------------------------------------------- geometry
def surfaces():
    S = {k: openmc.ZCylinder(r=r) for k, r in dict(f=R_FUEL, ci=R_CI, co=R_CO, gi=R_GI, go=R_GO).items()}
    S["rod"] = [openmc.ZCylinder(r=r) for r in R_ROD]
    S["lo"] = openmc.ZPlane(0.0, boundary_type="reflective")
    S["hi"] = openmc.ZPlane(SLICE, boundary_type="reflective")
    return S


def assembly(S, fuel, zr, h2o, poison=None, steel_=None):
    pin = openmc.Universe(cells=[openmc.Cell(fill=fuel, region=-S["f"]), openmc.Cell(region=+S["f"] & -S["ci"]),
                                 openmc.Cell(fill=zr, region=+S["ci"] & -S["co"]), openmc.Cell(fill=h2o, region=+S["co"])])
    gt = openmc.Universe(cells=[openmc.Cell(fill=h2o, region=-S["gi"]), openmc.Cell(fill=zr, region=+S["gi"] & -S["go"]),
                                openmc.Cell(fill=h2o, region=+S["go"])])
    rod = gt
    if poison:
        a, b, c, d, e, f = S["rod"]
        rod = openmc.Universe(cells=[openmc.Cell(region=-a), openmc.Cell(fill=steel_, region=+a & -b), openmc.Cell(region=+b & -c),
                                     openmc.Cell(fill=poison, region=+c & -d), openmc.Cell(region=+d & -e), openmc.Cell(fill=steel_, region=+e & -f),
                                     openmc.Cell(fill=h2o, region=+f & -S["gi"]), openmc.Cell(fill=zr, region=+S["gi"] & -S["go"]),
                                     openmc.Cell(fill=h2o, region=+S["go"])])
    lat = openmc.RectLattice()
    lat.pitch, lat.lower_left = (PIN, PIN), (-8.5 * PIN, -8.5 * PIN)
    lat.outer = openmc.Universe(cells=[openmc.Cell(fill=h2o)])
    lat.universes = [[rod if (r, c) in RODS else gt if (r, c) in GUIDE else pin for c in range(17)] for r in range(17)]
    return openmc.Universe(cells=[openmc.Cell(fill=lat)])


def volume(n):
    return n * PINS * math.pi * R_FUEL ** 2 * SLICE


def rod_volume(n):
    return n * len(RODS) * math.pi * (R_ROD[3] ** 2 - R_ROD[2] ** 2) * SLICE


def poison_for(groups):
    """One glass for each position that has rods, so each burns out at its own pace: group -> (material, atoms per barn-cm)."""
    out = {}
    for g, n in groups:
        m, dens = glass(f"glass {g}")
        m.volume = rod_volume(n)
        out[g] = (m, dens)
    return out


def one_assembly(e, ppm, rods=False):
    S, zr, h2o = surfaces(), zircaloy(), water(ppm)
    fuel = uo2(e, f"fuel {e}")
    fuel.volume = volume(1)
    poison, ss = poison_for([("fuel", 1)] if rods else []), steel()
    h = ASSY / 2
    box = (+openmc.XPlane(-h, boundary_type="reflective") & -openmc.XPlane(h, boundary_type="reflective")
           & +openmc.YPlane(-h, boundary_type="reflective") & -openmc.YPlane(h, boundary_type="reflective") & +S["lo"] & -S["hi"])
    root = openmc.Cell(fill=assembly(S, fuel, zr, h2o, *((poison["fuel"][0], ss) if rods else ())), region=box)
    model = openmc.Model(openmc.Geometry([root]), openmc.Materials([fuel, zr, h2o, *([poison["fuel"][0], ss] if rods else [])]))
    model.settings.source = openmc.Source(space=openmc.stats.Box((-h, -h, 0), (h, h, SLICE), only_fissionable=True))
    return model, h2o, {"fuel": fuel}, MW * 1e6 / 193 * SLICE / H, poison


def whole_core(enrich, ppm, rods=()):
    """enrich: group -> weight % (only the starting recipe; a burnt core overwrites it). rods: the groups with absorber rods in them."""
    S, zr, h2o, ss = surfaces(), zircaloy(), water(ppm), steel()
    vessel = metal("carbon steel", 7.85, [("Fe", .99), ("Mn", .01)], T_WATER)
    fuel = {}
    for g in ORDER:
        fuel[g] = uo2(enrich[g], f"fuel {g}")
        fuel[g].volume = volume(len(GROUPS[g]))
    poison = poison_for([(g, len(GROUPS[g])) for g in ORDER if g in rods])
    asm = {g: assembly(S, fuel[g], zr, h2o, *((poison[g][0], ss) if g in poison else ())) for g in ORDER}
    pos, h = set(POS), ASSY / 2
    P = {"E": openmc.XPlane(h - BAFFLE), "W": openmc.XPlane(-h + BAFFLE), "N": openmc.YPlane(h - BAFFLE), "S": openmc.YPlane(-h + BAFFLE)}
    out = {"E": +P["E"], "W": -P["W"], "N": +P["N"], "S": -P["S"]}
    made = {}

    def beside(r, c):
        """A water square next to the fuel, with the steel baffle on the faces and corners that touch it."""
        nb = {"N": (r - 1, c), "S": (r + 1, c), "E": (r, c + 1), "W": (r, c - 1)}
        sides = tuple(s for s in "NSEW" if nb[s] in pos)
        corners = tuple(k for k, (a, b) in {"NE": (-1, 1), "NW": (-1, -1), "SE": (1, 1), "SW": (1, -1)}.items()
                        if (r + a, c + b) in pos and k[0] not in sides and k[1] not in sides)
        if (sides, corners) not in made:
            plates = [out[s] for s in sides] + [out[k[0]] & out[k[1]] for k in corners]
            if plates:
                reg = openmc.Union(plates) if len(plates) > 1 else plates[0]
                cells = [openmc.Cell(fill=ss, region=reg), openmc.Cell(fill=h2o, region=~reg)]
            else:
                cells = [openmc.Cell(fill=h2o)]
            made[(sides, corners)] = openmc.Universe(cells=cells)
        return made[(sides, corners)]

    lat = openmc.RectLattice()
    lat.pitch, lat.lower_left = (ASSY, ASSY), (-9.5 * ASSY, -9.5 * ASSY)
    lat.universes = [[asm[group((r, c))] if (r, c) in pos else beside(r, c) for c in range(-2, 17)] for r in range(-2, 17)]
    cyl = [openmc.ZCylinder(r=r) for r in (R_BI, R_BO, R_VI)] + [openmc.ZCylinder(r=R_VO, boundary_type="vacuum")]
    z = +S["lo"] & -S["hi"]
    root = [openmc.Cell(fill=lat, region=-cyl[0] & z), openmc.Cell(fill=ss, region=+cyl[0] & -cyl[1] & z),
            openmc.Cell(fill=h2o, region=+cyl[1] & -cyl[2] & z), openmc.Cell(fill=vessel, region=+cyl[2] & -cyl[3] & z)]
    model = openmc.Model(openmc.Geometry(root), openmc.Materials([*fuel.values(), zr, h2o, ss, vessel, *(m for m, _ in poison.values())]))
    e = 7.5 * ASSY
    model.settings.source = openmc.Source(space=openmc.stats.Box((-e, -e, 0), (e, e, SLICE), only_fissionable=True))
    return model, h2o, fuel, MW * 1e6 * SLICE / H, poison
