#!/usr/bin/env python3
"""The BWR bundle, burned, for the Friday bundle bench.

  check_v00/v40/v70         the 9x9 bundle of NEA/NSC/R(2022)3 (Phase III-D), to 20 MWd/kg: 39 other calculations to compare with
  low_v00/v40/v70           the game's reference bundle, bottom layer: 92 rods, 8 of them gadolinia
  low_..._nogad             the same with plain 3.8 % fuel in those 8 places: the difference is what the gadolinia is worth
  top_v40/v70               the top layer: the 14 part-length rods have stopped, 78 rods left, no gadolinia in the reference bundle
  fresh_new_low/new_top     the desk's redesigned reference bundle (2 January 2027): weak corner rods, and gadolinia in every layer
  fresh_*                   fresh bundles that change one thing at a time, to fit the desk's sums for a bundle the player draws

Game bundle: GE14 sizes from ORNL (Cumberland 2021, doi 10.2172/1782042). Same temperatures, water and 25 W/gU as the check, so the check
speaks for it. Gadolinia 3.0 % by weight, as in the check: the game does not say how much is in its rods.
Simplified: square channel corners, equal water gaps, no blade, no part-length transition. Teaching model, not a license.
"""
import math
import sys

import numpy as np
import openmc

import common as C

WET = {"v00": (4.3417e-2, 2.1708e-2), "v40": (2.7998e-2, 1.3999e-2), "v70": (1.6434e-2, 8.2170e-3)}     # H, O. NEA table 2.3
ZR2 = {"Sn": 4.9797e-4, "Fe": 9.1782e-5, "Cr": 7.5861e-5, "Ni": 4.0314e-5, "Zr": 4.2465e-2}
UO2 = {"U234": 8.47e-6, "U235": 9.4763e-4, "U238": 2.2447e-2, "O16": 4.6807e-2}                          # 4.0 %. NEA table 2.2
UGD = {"U234": 6.8396e-6, "U235": 7.6521e-4, "U238": 2.1460e-2, "O16": 4.6225e-2, "Gd154": 2.5654e-5, "Gd155": 1.7417e-4, "Gd156": 2.4089e-4,
       "Gd157": 1.8417e-4, "Gd158": 2.9232e-4, "Gd160": 2.5725e-4}                                       # 3.4 % + 3.0 % gadolinia
RINGS = 10
CHECK = dict(n=9, pitch=1.45, fuel=0.48, ci=0.48, co=0.55, chan=13.40, wall=0.25, cell=15.24)
GAME = dict(n=10, pitch=1.295, fuel=0.4380, ci=0.4470, co=0.5130, chan=13.406, wall=0.2032, cell=15.24, wi=1.20, wo=1.28)
ENRICH = {"C": 2.0, "L": 3.4, "H": 4.8, "G": 3.8}                                                        # the desk's pins
WATER = {(3, 5), (3, 6), (4, 5), (4, 6), (5, 3), (5, 4), (6, 3), (6, 4)}
PART = {(2, 5), (2, 6), (4, 7), (5, 2), (7, 3), (7, 4), (0, 3), (0, 6), (3, 0), (6, 0), (9, 3), (9, 6), (3, 9), (6, 9)}
GAD = {(2, 2), (2, 7), (7, 2), (7, 7), (4, 2), (2, 4), (7, 5), (5, 7)}
NEW8 = {(1, 1), (1, 8), (8, 1), (8, 8), (2, 2), (2, 7), (7, 2), (7, 7)}
GAD9 = {(1, 2), (2, 1), (1, 6), (2, 7), (6, 1), (7, 2), (6, 7), (7, 6)}


def material(name, atoms, T, burns=False, water=False):
    m = openmc.Material(name=name, temperature=T)
    for x, n in atoms.items():
        (m.add_nuclide if any(c.isdigit() for c in x) else m.add_element)(x, n)
    m.set_density("atom/b-cm", sum(atoms.values()))
    m.depletable = burns
    if water:
        m.add_s_alpha_beta("c_H_in_H2O")
    return m


def recipe(e, gad=False):
    """Fuel of e weight % scaled from the NEA recipe: the same uranium and oxygen atoms, with or without its gadolinia."""
    base = UGD if gad else UO2
    u = base["U234"] + base["U235"] + base["U238"]
    w = {"U234": 0.0089 * e / 100, "U235": e / 100}
    w["U238"] = 1 - sum(w.values())
    a = {x: y / openmc.data.atomic_mass(x) for x, y in w.items()}
    out = {x: y / sum(a.values()) * u for x, y in a.items()}
    out.update({x: y for x, y in base.items() if x[0] != "U"})
    return out


def bundle(S, pins, void, n, skip, batches, same):
    """pins: {(row, col): ("name", recipe, rings)}; a place left out is channel water. same(r, c): the places that age alike."""
    zr = material("zircaloy", ZR2, 600.0)
    wet = material("channel water", dict(H1=WET[void][0], O16=WET[void][1]), 600.0, water=True)
    full = material("unboiled water", dict(H1=WET["v00"][0], O16=WET["v00"][1]), 600.0, water=True)
    cyl = {k: openmc.ZCylinder(r=S[k]) for k in ("fuel", "co")}
    ci = cyl["fuel"] if S["ci"] == S["fuel"] else openmc.ZCylinder(r=S["ci"])
    ring = [openmc.ZCylinder(r=S["fuel"] * math.sqrt((i + 1) / RINGS)) for i in range(RINGS - 1)] + [cyl["fuel"]]
    area, kinds, fuels, count = math.pi * S["fuel"] ** 2, {}, [], {}
    for p in pins:
        count[same(*p)] = count.get(same(*p), 0) + 1
    for p, (name, atoms, rings) in pins.items():
        key = same(*p)
        if key in kinds:
            continue
        cells = []
        for i in range(RINGS if rings else 1):
            m = material(f"{name} {key[0]}-{key[1]}" + (f" ring {i + 1}" if rings else ""), atoms, 900.0, burns=True)
            m.volume = count[key] * area / (RINGS if rings else 1)
            fuels.append(m)
            cells.append(openmc.Cell(fill=m, region=-(ring[i] if rings else cyl["fuel"]) & (+ring[i - 1] if i else -cyl["fuel"])))
        if ci is not cyl["fuel"]:
            cells.append(openmc.Cell(region=+cyl["fuel"] & -ci))
        cells += [openmc.Cell(fill=zr, region=+ci & -cyl["co"]), openmc.Cell(fill=wet, region=+cyl["co"])]
        kinds[key] = openmc.Universe(cells=cells)
    empty = openmc.Universe(cells=[openmc.Cell(fill=wet)])
    lat, N = openmc.RectLattice(), S["n"]
    h = N * S["pitch"] / 2
    lat.pitch, lat.lower_left, lat.outer = (S["pitch"],) * 2, (-h, -h), empty
    lat.universes = [[kinds[same(r, c)] if (r, c) in pins else empty for c in range(N)] for r in range(N)]

    def square(a, edge=None):
        kw = dict(boundary_type=edge) if edge else {}
        return +openmc.XPlane(-a, **kw) & -openmc.XPlane(a, **kw) & +openmc.YPlane(-a, **kw) & -openmc.YPlane(a, **kw)
    inside, box, cell = square(S["chan"] / 2), square(S["chan"] / 2 + S["wall"]), square(S["cell"] / 2, "reflective")
    cells, hole = [openmc.Cell(fill=zr, region=box & ~inside), openmc.Cell(fill=full, region=cell & ~box)], None
    if N == 9:
        a, b = square(1.85), square(1.925)                  # the square water channel in the middle
        cells += [openmc.Cell(fill=full, region=a), openmc.Cell(fill=zr, region=b & ~a)]
        hole = b
    else:
        for r0, c0 in ((4, 6), (6, 4)):                     # two big round water rods, each over a 2x2 block of places
            x, y = (c0 - N / 2) * S["pitch"], (N / 2 - r0) * S["pitch"]
            i, o = openmc.ZCylinder(x0=x, y0=y, r=S["wi"]), openmc.ZCylinder(x0=x, y0=y, r=S["wo"])
            cells += [openmc.Cell(fill=full, region=-i), openmc.Cell(fill=zr, region=+i & -o)]
            hole = -o if hole is None else hole | -o
    cells.append(openmc.Cell(fill=lat, region=inside & ~hole))
    model = openmc.Model(openmc.Geometry(cells), openmc.Materials([*fuels, zr, wet, full]))
    C.settings(model, n, skip, batches, ((-h, -h, -1), (h, h, 1)))
    mesh = openmc.RegularMesh()
    mesh.dimension, mesh.lower_left, mesh.upper_right = (N, N), (-h, -h), (h, h)
    t = openmc.Tally(name="pins")
    t.filters, t.scores = [openmc.MeshFilter(mesh)], ["kappa-fission"]
    model.tallies.append(t)
    return model


def read_pins(pins, N, same):
    def read(sp):
        """Pin power, average 1, folded over the places that match by symmetry."""
        t = sp.get_tally(name="pins")
        v, e = t.mean.reshape(N, N)[::-1], t.std_dev.reshape(N, N)[::-1]      # the mesh runs up from the bottom, the map runs down
        avg, out, err = sum(v[p] for p in pins) / len(pins), {}, {}
        for p in pins:
            out.setdefault(same(*p), []).append(v[p] / avg)
            err.setdefault(same(*p), []).append(e[p] / avg)
        return dict(pins={f"{a}-{b}": round(float(np.mean(x)), 4) for (a, b), x in out.items()},
                    err=round(max(math.sqrt(sum(y * y for y in x)) / len(x) for x in err.values()), 4))
    return read


def eighth(r, c):
    a, b = abs(r - 4), abs(c - 4)
    return max(a, b), min(a, b)


def mirror(r, c):
    """The bottom layer matches across both diagonals."""
    return min((r, c), (c, r), (9 - c, 9 - r), (9 - r, 9 - c))


def half_turn(r, c):
    """The top layer, with its part-length rods gone, only matches when it is turned half round."""
    return min((r, c), (9 - r, 9 - c))


def one_by_one(r, c):
    return r, c


# two layers drawn by chance, to test the desk's sums on bundles they were not fitted to
DRAWN = {"drawn_low": "CLLLHLLLLCLLHHGGHGHLLHGHHHHLHLHHHHH..GHLLHGHG..HHLLHH..HHHHLLLH..HHHHLLHLHHHHHHLLHLHHHHHHLCLLLLLLLLC", "drawn_top": "CLL.LL.HLCLHHHLHHHHLLHHHH..LHL.HHHH..HH.LHHHH...HLLH...HHGGL.HH..GHHG.LHG..HHLHLLHHHHLHHGLCLL.LL.LLC"}


def game_pins(layer, gad=True, only=None, plus=(), corner="L", drawn=None):
    pins = {}
    if drawn:
        return {divmod(i, 10): (k, recipe(ENRICH[k], k == "G"), k == "G") for i, k in enumerate(DRAWN[drawn]) if k != "."}
    for r in range(10):
        for c in range(10):
            if (r, c) in WATER or (layer == "top" and (r, c) in PART):
                continue
            kind = only or ("L" if r in (0, 9) or c in (0, 9) else "G" if layer == "low" and (r, c) in GAD else "H")
            if r in (0, 9) and c in (0, 9) and not only:
                kind = corner
            if (r, c) in plus:
                kind = "G"
            g = kind == "G" and gad
            pins[r, c] = (kind, recipe(ENRICH[kind], g), g)
    return pins


CHECK_STEPS = [.1, .25, .5] + [x / 2 for x in range(2, 25)] + list(range(13, 21))
GAD_STEPS = [.1, .25, .5] + [x / 2 for x in range(2, 25)] + [14, 16, 18, 20, 25, 30, 35, 40, 45, 50]
PLAIN_STEPS = [.1, .5, 1, 2, 4, 6, 8, 10, 12.5, 15, 17.5, 20, 25, 30, 35, 40, 45, 50]
DIRECT = ["U235", "U238", "Pu239", "Pu240", "Pu241", "Xe135", "Sm149", "Gd155", "Gd157"]
SIZE = (10000, 20, 80)
FRESH = {"low": dict(layer="low"), "low_nogad": dict(layer="low", gad=False), "top": dict(layer="top"), "allL": dict(layer="low", only="L"),
         "allH": dict(layer="low", only="H"), "topH": dict(layer="top", only="H"), "gad1": dict(layer="mid", plus=((2, 2),)),
         "gad4": dict(layer="mid", plus=((2, 2), (2, 7), (7, 2), (7, 7))), "gad0": dict(layer="mid"),
         "gad14": dict(layer="mid", plus=tuple(GAD) + ((1, 1), (1, 8), (8, 1), (8, 8), (4, 4), (5, 5))),
         "new_low": dict(layer="mid", corner="C", plus=(*NEW8, (4, 4), (5, 5))), "new_top": dict(layer="top", corner="C", plus=tuple(NEW8)),
         "corner": dict(layer="mid", corner="C"), "drawn_low": dict(layer="low", drawn="drawn_low"), "drawn_top": dict(layer="top", drawn="drawn_top")}
CASES = [f"check_{v}" for v in WET] + [f"low_{v}{g}" for v in WET for g in ("", "_nogad")] + ["top_v40", "top_v70"]
CASES = [f"fresh_{k}_{v}" for k in FRESH for v in WET] + CASES


def run(case):
    part = case.split("_")
    void = next(p for p in part if p in WET)
    if part[0] == "check":
        places = {(r, c) for r in range(9) for c in range(9)} - {(r, c) for r in (3, 4, 5) for c in (3, 4, 5)}
        pins = {p: ("G", UGD, True) if p in GAD9 else ("U", UO2, False) for p in places}
        C.burn(case, bundle(CHECK, pins, void, *SIZE, eighth), CHECK_STEPS, 25.0, DIRECT, read_pins(pins, 9, eighth), rods=len(pins))
    elif part[0] == "fresh":
        pins = game_pins(**FRESH["_".join(part[1:-1])])
        C.fixed(case, bundle(GAME, pins, void, 20000, 20, 220, one_by_one), read_pins(pins, 10, one_by_one), rods=len(pins))
    else:
        gad = "nogad" not in part
        pins, same = game_pins(part[0], gad), mirror if part[0] == "low" else half_turn
        groups = {}
        for p, (kind, *_) in pins.items():
            groups.setdefault(same(*p), set()).add(kind)
        assert all(len(k) == 1 for k in groups.values()) and all(same(*p) in pins for p in pins)
        C.burn(case, bundle(GAME, pins, void, *SIZE, same), GAD_STEPS if gad and part[0] == "low" else PLAIN_STEPS, 25.0, DIRECT,
               read_pins(pins, 10, same), rods=len(pins))


if __name__ == "__main__":
    run(sys.argv[1])
