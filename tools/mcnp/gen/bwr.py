"""BWR/4-type core with GE 8x8R-style bundles and cruciform control blades.

Dimensions follow public Peach Bottom 2 / GE 8x8 data (OECD/NEA PB-2 turbine trip
benchmark specification, NEA/NSC/DOC(2001)1, and NUREG/CR reports on Peach Bottom).
Simplified: one bundle type everywhere, a homogenised B4C/steel blade, symmetric water
gaps (no wide/narrow gap), three axial void zones, no spacers or tie plates.
"""
import math
from .common import (Deck, Mat, uo2, gd2o3, by_mass, water, zircaloy4, ss304, carbon_steel, b4c,
                     elem, kcode, ksrc, spectrum_tally, fission_mesh, finish)

PITCH = 1.6256
FUEL_R, CLAD_IR, CLAD_OR = 0.5207, 0.5321, 0.6134
WR_IR, WR_OR = 0.6985, 0.7493
ASSY = 15.24
CH_IN, CH_T = 6.7031, 0.2032
CH_OUT = CH_IN + CH_T
BLADE_HALF_T = 0.3967
BLADE_SPAN = 12.383
H = 365.76
ZONE = (H / 3, 2 * H / 3)
Z_PLUG_B, Z_PLENUM, Z_PLUG_T = -2.0, H + 25.0, H + 27.0
Z_CORE_B, Z_CORE_T = -40.0, H + 40.0
Z_MODEL_B, Z_MODEL_T = -60.0, H + 60.0
UO2_DENSITY, GD_DENSITY = 10.42, 10.30

# 8x8 map: row 0 at the top. c = corner 1.8 %, e = edge 2.4 %, f = 3.0 %, g = 2.4 % + 3 % Gd2O3,
# w = water rod.
MAP = ["ceeeeeec",
       "effffffe",
       "efgffgfe",
       "efffwffe",
       "effwfffe",
       "efgffgfe",
       "effffffe",
       "ceeeeeec"]
ENR = {"c": 1.8, "e": 2.4, "f": 3.0, "g": 2.4}

HOT = dict(tf=900.0, tc=560.0, tw=560.0, bypass=0.740, zones=(0.740, 0.458, 0.247), label="hot")
COLD = dict(tf=293.6, tc=293.6, tw=293.6, bypass=0.998, zones=(0.998, 0.998, 0.998), label="cold")


def blade_mat(T):
    """Homogenised blade wing: 55 vol % B4C at 70 % of theoretical density, 25 vol % SS304,
    the rest void. Density 2.968 g/cc."""
    comp = by_mass([(b4c(), 0.326), (ss304(), 0.674)])
    return Mat("blade, homogenised B4C + SS304", comp, 2.968, T)


def materials(st):
    M = dict(
        fuel={k: Mat(f"UO2 {ENR[k]} wt%", uo2(ENR[k]), UO2_DENSITY, st["tf"]) for k in "cef"},
        he=Mat("helium fill gas", elem("He"), 0.0015, st["tc"]),
        zr=Mat("Zircaloy-2/4", zircaloy4(), 6.55, st["tc"]),
        bypass=Mat("bypass water", water(), st["bypass"], st["tw"], "lwtr"),
        zone=[Mat(f"channel water {r:.3f} g/cc", water(), r, st["tw"], "lwtr") for r in st["zones"]],
        blade=blade_mat(st["tc"]),
        ss=Mat("SS304", ss304(), 8.0, st["tw"]),
        cs=Mat("carbon steel", carbon_steel(), 7.85, st["tw"]),
    )
    M["fuel"]["g"] = Mat("UO2 2.4 wt% + 3 wt% Gd2O3", by_mass([(uo2(2.4), 0.97), (gd2o3(), 0.03)]),
                         GD_DENSITY, st["tf"])
    return M


class Bundle:
    def __init__(self, deck, M, axial, zone2d=0):
        d = self.d = deck
        self.M, self.axial, self.zone2d = M, axial, zone2d
        self.cf, self.cci, self.cco = d.s("cz", FUEL_R), d.s("cz", CLAD_IR), d.s("cz", CLAD_OR)
        self.cwi, self.cwo = d.s("cz", WR_IR), d.s("cz", WR_OR)
        if axial:
            self.zb, self.z0, self.zh = d.s("pz", Z_PLUG_B), d.s("pz", 0.0), d.s("pz", H)
            self.zp, self.zt = d.s("pz", Z_PLENUM), d.s("pz", Z_PLUG_T)
            self.za, self.zz = d.s("pz", ZONE[0]), d.s("pz", ZONE[1])
        self.pin_u, self.fuel_cells, self.lat_u = {}, {}, None
        self.cont = {}

    def _zone_water(self, u, outside):
        """Channel water outside a rod, split into the three void zones. `outside` is the
        region outside the rod (e.g. 'cco'), with the rod spanning zb..zt in 3-D."""
        d, M = self.d, self.M
        if not self.axial:
            return d.c(M["zone"][self.zone2d], outside, u=u)
        za, zz = self.za, self.zz
        if outside.startswith("pin:"):
            o = outside[4:]
            d.c(M["zone"][0], f"({o} : -{self.zb}) -{za}", u=u)
            d.c(M["zone"][1], f"{o} {za} -{zz}", u=u)
            d.c(M["zone"][2], f"({o} : {self.zt}) {zz}", u=u)
        else:
            d.c(M["zone"][0], f"{outside} -{za}", u=u)
            d.c(M["zone"][1], f"{outside} {za} -{zz}", u=u)
            d.c(M["zone"][2], f"{outside} {zz}", u=u)

    def pin(self, kind):
        if kind in self.pin_u:
            return self.pin_u[kind]
        d, M, u = self.d, self.M, self.d.u()
        cf, cci, cco, cwi, cwo = self.cf, self.cci, self.cco, self.cwi, self.cwo
        if kind == "w":
            d.c(M["bypass"], f"-{cwi}", u=u, comment=f"u{u}: water rod")
            d.c(M["zr"], f"{cwi} -{cwo}", u=u)
            self._zone_water(u, f"{cwo}")
        elif kind == "x":
            if self.axial:
                d.c(M["zone"][0], f"-{self.za}", u=u, comment=f"u{u}: channel water only")
                d.c(M["zone"][1], f"{self.za} -{self.zz}", u=u)
                d.c(M["zone"][2], f"{self.zz}", u=u)
            else:
                d.c(M["zone"][self.zone2d], f"-{cf} : {cf}", u=u, comment=f"u{u}: channel water only")
        else:
            mat = M["fuel"][kind]
            if self.axial:
                zb, z0, zh, zp, zt = self.zb, self.z0, self.zh, self.zp, self.zt
                fc = d.c(mat, f"-{cf} {z0} -{zh}", u=u, comment=f"u{u}: fuel rod '{kind}'")
                d.c(M["he"], f"{cf} -{cci} {z0} -{zh}", u=u)
                d.c(M["he"], f"-{cci} {zh} -{zp}", u=u)
                d.c(M["zr"], f"-{cci} {zb} -{z0}", u=u)
                d.c(M["zr"], f"-{cci} {zp} -{zt}", u=u)
                d.c(M["zr"], f"{cci} -{cco} {zb} -{zt}", u=u)
                self._zone_water(u, f"pin:{cco}")
            else:
                fc = d.c(mat, f"-{cf}", u=u, comment=f"u{u}: fuel rod '{kind}'")
                d.c(M["he"], f"{cf} -{cci}", u=u)
                d.c(M["zr"], f"{cci} -{cco}", u=u)
                self._zone_water(u, f"{cco}")
            self.fuel_cells[kind] = fc
        self.pin_u[kind] = u
        return u

    def lattice(self):
        if self.lat_u:
            return self.lat_u
        d = self.d
        u = d.u()
        h = PITCH / 2
        xp, xm, yp, ym = d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h)
        entries = []
        # elements -5..4; element i covers x in [i*p, (i+1)*p] after the (p/2, p/2) shift
        for j in range(-5, 5):
            for i in range(-5, 5):
                row, col = 3 - j, i + 4
                if 0 <= row < 8 and 0 <= col < 8:
                    entries.append(self.pin(MAP[row][col]))
                else:
                    entries.append(self.pin("x"))
        d.c(None, f"-{xp} {xm} -{yp} {ym}", u=u, lat=1, fill=(((-5, 4), (-5, 4), (0, 0)), entries),
            comment=f"u{u}: 8x8 rod lattice (plus a ring of channel water)")
        self.lat_u = u
        return u

    def container(self, corner, tip):
        """corner: None or two letters like 'EN' (blade centre at that corner of the bundle
        cell). tip: 'full' (2-D, blade everywhere), None (no blade) or a z (blade below z)."""
        key = (corner, tip)
        if key in self.cont:
            return self.cont[key]
        d, M = self.d, self.M
        u = d.u()
        lu = self.lattice()
        ip, im = d.s("px", CH_IN), d.s("px", -CH_IN)
        jp, jm = d.s("py", CH_IN), d.s("py", -CH_IN)
        op, om = d.s("px", CH_OUT), d.s("px", -CH_OUT)
        qp, qm = d.s("py", CH_OUT), d.s("py", -CH_OUT)
        d.c(None, f"-{ip} {im} -{jp} {jm}", u=u, fill=lu, tr=(PITCH / 2, PITCH / 2, 0.0),
            comment=f"u{u}: bundle, blade corner {corner}, tip {tip}")
        d.c(M["zr"], f"-{op} {om} -{qp} {qm} ({ip} : -{im} : {jp} : -{jm})", u=u)
        outside = f"({op} : -{om} : {qp} : -{qm})"
        if corner is None or tip is None:
            d.c(M["bypass"], outside, u=u)
        else:
            ex, ny = corner[0] == "E", corner[1] == "N"
            sx, sy = (1 if ex else -1), (1 if ny else -1)
            half = ASSY / 2
            # wing along the x-edge (parallel to y): |x| from half-t to half, y within span
            px_in = d.s("px", sx * (half - BLADE_HALF_T))
            py_in = d.s("py", sy * (half - BLADE_HALF_T))
            py_end = d.s("py", sy * (half - BLADE_SPAN))
            px_end = d.s("px", sx * (half - BLADE_SPAN))

            def side(surf, positive):
                return f"{surf}" if positive else f"-{surf}"
            # region beyond px_in toward the corner, and toward the corner of py_end
            wing_y = f"{side(px_in, ex)} {side(py_end, ny)}"
            wing_x = f"{side(py_in, ny)} {side(px_end, ex)}"
            not_y = f"({side(px_in, not ex)} : {side(py_end, not ny)})"
            not_x = f"({side(py_in, not ny)} : {side(px_end, not ex)})"
            if tip == "full":
                d.c(M["blade"], f"({wing_y}) : ({wing_x})", u=u)
                d.c(M["bypass"], f"{outside} {not_y} {not_x}", u=u)
            else:
                zt = d.s("pz", tip)
                d.c(M["blade"], f"(({wing_y}) : ({wing_x})) -{zt}", u=u)
                d.c(M["bypass"], f"{outside} (({not_y} {not_x}) : {zt})", u=u)
        self.cont[key] = u
        return u


def tip_z(frac):
    """Blade tip height for an insertion fraction (blades enter from below)."""
    return -2.0 + (H + 2.0) * frac


def assembly_deck(lib, st, zone, rodded, name):
    vf = {0: "0 % void", 1: "40 % void", 2: "70 % void"}[zone] if st is HOT else "cold"
    d = Deck(name, f"BWR 8x8 bundle, {st['label']}, {vf}" + (", blade in" if rodded else ""), lib)
    d.meta.update(reactor="bwr", scale="assembly", state=st["label"], void=vf, rodded=int(rodded))
    M = materials(st)
    b = Bundle(d, M, axial=False, zone2d=zone)
    cu = b.container("WS" if rodded else None, "full" if rodded else None)
    h = ASSY / 2
    xp, xm = d.s("px", h, refl=True), d.s("px", -h, refl=True)
    yp, ym = d.s("py", h, refl=True), d.s("py", -h, refl=True)
    zp, zm = d.s("pz", 10.0, refl=True), d.s("pz", -10.0, refl=True)
    d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", fill=cu, comment="reflected bundle")
    d.c(None, f"{xp} : -{xm} : {yp} : -{ym} : {zp} : -{zm}", imp=0, comment="outside")
    kcode(d, 20000, 40, 190)
    pts = [((col - 3.5) * PITCH, (3.5 - row) * PITCH, 0.0)
           for row in range(8) for col in range(8) if MAP[row][col] == "f"][::4]
    ksrc(d, pts)
    spectrum_tally(d, 4, [b.fuel_cells["f"]], "flux spectrum in 3.0 % fuel")
    fission_mesh(d, 24, (-4 * PITCH, -4 * PITCH, -10.0), (4 * PITCH, 8), (4 * PITCH, 8), (10.0, 1),
                 "rod fission rate map")
    finish(d)
    return d


def core_layout(radius=235.0):
    """Control cells (2x2 bundles around one blade) whose centres lie within `radius`.
    Returns the set of bundle indices (i, j); bundle (i, j) is centred at ((i+0.5)A, (j+0.5)A)."""
    cells = []
    for gx in range(-10, 11):
        for gy in range(-10, 11):
            if math.hypot(gx * 2 * ASSY, gy * 2 * ASSY) <= radius:
                cells.append((gx, gy))
    bundles = set()
    for gx, gy in cells:
        for i in (2 * gx - 1, 2 * gx):
            for j in (2 * gy - 1, 2 * gy):
                bundles.add((i, j))
    return cells, bundles


def corner_of(i, j):
    return ("W" if i % 2 == 0 else "E") + ("S" if j % 2 == 0 else "N")


def core_deck(lib, st, frac, name, series, param, single=None):
    """frac: blade insertion fraction for all blades. single: (gx, gy, frac) override for one
    control cell."""
    d = Deck(name, f"BWR full core, {st['label']}, {series}", lib)
    cells, bundles = core_layout()
    d.meta.update(reactor="bwr", scale="core", series=series, param=param, state=st["label"],
                  blades=frac)
    if single:
        d.meta["single_blade"] = f"{single[0]},{single[1]}:{single[2]:g}"
    M = materials(st)
    b = Bundle(d, M, axial=True)

    def tip_for(i, j):
        f = frac
        if single and (i + 1) // 2 == single[0] and (j + 1) // 2 == single[1]:
            f = single[2]
        return tip_z(f)

    lo = min(min(i for i, _ in bundles), min(j for _, j in bundles))
    hi = max(max(i for i, _ in bundles), max(j for _, j in bundles))
    rmax = max(math.hypot(abs(i + 0.5) * ASSY + ASSY / 2, abs(j + 0.5) * ASSY + ASSY / 2)
               for i, j in bundles)
    r_shroud = rmax + 3.0
    n = int(math.ceil(r_shroud / ASSY)) + 1
    lo, hi = -n, n - 1
    water_u = d.u()
    d.c(M["bypass"], f"-{d.s('px', 0.0)} : {d.s('px', 0.0)}", u=water_u, comment=f"u{water_u}: water")
    entries = []
    for j in range(lo, hi + 1):
        for i in range(lo, hi + 1):
            if (i, j) in bundles:
                entries.append(b.container(corner_of(i, j), tip_for(i, j)))
            else:
                entries.append(water_u)
    cl = d.u()
    h = ASSY / 2
    xp, xm, yp, ym = d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h)
    d.c(None, f"-{xp} {xm} -{yp} {ym}", u=cl, lat=1, fill=(((lo, hi), (lo, hi), (0, 0)), entries),
        comment=f"u{cl}: core lattice, 15.24 cm pitch, shifted by half a bundle")
    r1, r2 = d.s("cz", r_shroud), d.s("cz", r_shroud + 5.0)
    r3, r4 = d.s("cz", r_shroud + 35.0), d.s("cz", r_shroud + 50.0)
    z0, z1, z2, z3 = (d.s("pz", Z_MODEL_B), d.s("pz", Z_CORE_B), d.s("pz", Z_CORE_T),
                      d.s("pz", Z_MODEL_T))
    d.c(None, f"-{r1} {z1} -{z2}", fill=cl, tr=(h, h, 0.0), comment="core")
    d.c(M["ss"], f"{r1} -{r2} {z1} -{z2}", comment="shroud")
    d.c(M["bypass"], f"{r2} -{r3} {z1} -{z2}", comment="downcomer")
    d.c(M["bypass"], f"-{r3} {z0} -{z1}", comment="lower plenum water")
    d.c(M["zone"][2], f"-{r3} {z2} -{z3}", comment="upper plenum, two-phase")
    d.c(M["cs"], f"{r3} -{r4} {z0} -{z3}", comment="vessel")
    d.c(None, f"{r4} : -{z0} : {z3}", imp=0, comment="outside")
    kcode(d, 50000, 60, 260)
    pts = []
    for (i, j) in sorted(bundles):
        x, y = (i + 0.5) * ASSY, (j + 0.5) * ASSY
        # rod (row 3, col 6) is a 3.0 % rod: lattice element (2, 0) -> centre (2.5p, 0.5p)
        for z in (H / 6, H / 2, 5 * H / 6):
            pts.append((x + 2.5 * PITCH, y + 0.5 * PITCH, z))
    ksrc(d, pts[::2])
    xs = [i for i, _ in bundles]
    e0, e1 = min(xs) * ASSY, (max(xs) + 1) * ASSY
    nb = max(xs) - min(xs) + 1
    fission_mesh(d, 4, (e0, e0, 0.0), (e1, nb), (e1, nb), (H, 1), "bundle fission rate map")
    fission_mesh(d, 14, (e0, e0, 0.0), (e1, 1), (e1, 1), (H, 24), "axial fission rate, 24 levels")
    finish(d)
    d.notes.append(f"{len(bundles)} bundles in {len(cells)} control cells, one blade each. "
                   f"Shroud inner radius {r_shroud:.2f} cm.")
    return d


def build(lib):
    decks = []
    for z in (0, 1, 2):
        decks.append(assembly_deck(lib, HOT, z, False, f"bwr/bwr_assy_hot_v{[0, 40, 70][z]:02d}"))
    decks.append(assembly_deck(lib, HOT, 1, True, "bwr/bwr_assy_hot_v40_blade"))
    decks.append(assembly_deck(lib, COLD, 0, False, "bwr/bwr_assy_cold"))
    decks.append(assembly_deck(lib, COLD, 0, True, "bwr/bwr_assy_cold_blade"))
    decks.append(core_deck(lib, HOT, 0.0, "bwr/bwr_core_hot_aro", "base", 0))
    for f in (0.25, 0.5, 0.75, 1.0):
        decks.append(core_deck(lib, HOT, f, f"bwr/bwr_core_hot_blades_{int(f*100):03d}", "blades", f))
    decks.append(core_deck(lib, HOT, 0.0, "bwr/bwr_core_hot_one_blade", "one_blade", 1, single=(0, 0, 1.0)))
    decks.append(core_deck(lib, COLD, 0.0, "bwr/bwr_core_cold_aro", "cold", 0))
    decks.append(core_deck(lib, COLD, 1.0, "bwr/bwr_core_cold_ari", "cold", 1))
    decks.append(core_deck(lib, COLD, 1.0, "bwr/bwr_core_cold_ari_one_out", "cold_one_out", 1,
                           single=(0, 0, 0.0)))
    return decks
