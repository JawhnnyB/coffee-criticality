"""Graphite-moderated molten salt reactor patterned on the Molten Salt Reactor Experiment
(ORNL), fuelled with low-enriched uranium (19.75 %) instead of MSRE's original 33 %.

Geometry follows public ORNL reports (ORNL-TM-728, ORNL-4233) and the IRPhEP MSRE
benchmark description: 2-inch graphite stringers with half-channels on each face that join
into 1.2 x 0.4 inch fuel channels, a core can, a downcomer and three control rods in
thimbles near the centre. Simplified: square-cut stringers, flat plenums and heads, no
sample basket, no lattice bars, thimble radius trimmed to 2.50 cm so it does not touch the
lattice element. The LEU salt keeps MSRE's LiF-BeF2-ZrF4 carrier and raises UF4; the UF4
series brackets the critical loading.
"""
from .common import (Deck, Mat, formula, elem, lithium, uranium, molar_mass, hastelloy_n,
                     inconel600, gd2o3, al2o3, by_mass, kcode, ksrc, spectrum_tally,
                     fission_mesh, finish)

P = 5.08                    # stringer pitch
CH_HALF_W, CH_DEPTH = 1.524, 0.508
HG = 162.56                 # graphite height
R_LAT = 70.485              # graphite matrix radius
R_CAN_I, R_CAN_O = 71.12, 72.39
R_VES_I, R_VES_O = 74.93, 76.36
Z1, Z2 = -15.0, 180.0       # plenum bottom / top
Z0, Z3 = -17.0, 182.0       # outside of the heads
THIMBLE_I, THIMBLE_O = 2.3349, 2.50
ROD_CI, ROD_AI, ROD_AO, ROD_CO = 1.0160, 1.0668, 1.3716, 1.4224
THIMBLES = [(1, 1), (-1, 1), (1, -1)]
ENR = 19.75
T_BASE = 911.0


def salt_comp(x):
    """LiF-BeF2-ZrF4-UF4 with UF4 = x (mole fraction), BeF2 0.291, ZrF4 0.05, LiF the rest."""
    li = lithium(0.99995)
    return formula([(li, 0.659 - x), (elem("Be"), 0.291), (elem("Zr"), 0.05), (uranium(ENR), x),
                    (elem("F"), (0.659 - x) + 2 * 0.291 + 4 * 0.05 + 4 * x)])


def salt_density(x, T):
    """Ideal molar-volume mixing, scaled to MSRE's 2.3275 g/cc at 0.9 mol % UF4 and 911 K,
    with MSRE's thermal expansion, -5.13e-4 g/cc per K."""
    mm = {"LiF": 26.014, "BeF2": 47.009, "ZrF4": 167.218, "UF4": 313.4}
    vm = {"LiF": 13.84, "BeF2": 23.60, "ZrF4": 47.00, "UF4": 46.60}

    def ideal(xu):
        f = {"LiF": 0.659 - xu, "BeF2": 0.291, "ZrF4": 0.05, "UF4": xu}
        return sum(f[k] * mm[k] for k in f) / sum(f[k] * vm[k] for k in f)
    return 2.3275 * ideal(x) / ideal(0.009) - 5.13e-4 * (T - T_BASE)


def materials(x, t_salt, t_graph, t_metal):
    return dict(
        salt=Mat(f"fuel salt, {100*x:.2f} mol % UF4, U {ENR} %", salt_comp(x), salt_density(x, t_salt), t_salt),
        graph=Mat("graphite (CGB)", elem("C"), 1.86, t_graph, "grph"),
        inor=Mat("INOR-8 (Hastelloy N)", hastelloy_n(), 8.86, t_metal),
        inc=Mat("Inconel 600", inconel600(), 8.47, t_metal),
        absb=Mat("70 Gd2O3 - 30 Al2O3 wt %", by_mass([(gd2o3(), 0.7), (al2o3(), 0.3)]), 5.873, t_metal),
    )


def stringer(d, M):
    """One graphite stringer element with four half-channels; salt above and below the graphite."""
    u = d.u()
    a, b = P / 2 - CH_DEPTH, CH_HALF_W
    x1, x0, xa, xb = d.s("px", a), d.s("px", -a), d.s("px", b), d.s("px", -b)
    y1, y0, ya, yb = d.s("py", a), d.s("py", -a), d.s("py", b), d.s("py", -b)
    zb, zt = d.s("pz", 0.0), d.s("pz", HG)
    g = (f"(-{x1} {x0} -{y1} {y0}) : ({x1} ({ya} : -{yb})) : (-{x0} ({ya} : -{yb})) : "
         f"({y1} (({xa} -{x1}) : (-{xb} {x0}))) : (-{y0} (({xa} -{x1}) : (-{xb} {x0})))")
    gc = d.c(M["graph"], f"{zb} -{zt} ({g})", u=u, comment=f"u{u}: graphite stringer")
    sc = d.c(M["salt"], f"-{zb} : {zt} : ({x1} -{ya} {yb}) : (-{x0} -{ya} {yb}) : "
                        f"({y1} -{xa} {xb}) : (-{y0} -{xa} {xb})", u=u)
    return u, gc, sc


def thimble(d, M, tip):
    u = d.u()
    ti, to = d.s("cz", THIMBLE_I), d.s("cz", THIMBLE_O)
    ci, ai, ao, co = d.s("cz", ROD_CI), d.s("cz", ROD_AI), d.s("cz", ROD_AO), d.s("cz", ROD_CO)
    zt = d.s("pz", tip)
    d.c(M["salt"], f"{to}", u=u, comment=f"u{u}: control rod thimble, rod tip {tip:.2f}")
    d.c(M["inor"], f"{ti} -{to}", u=u)
    d.c(None, f"-{ti} -{zt}", u=u)
    d.c(None, f"-{ci} {zt}", u=u)
    d.c(M["inc"], f"{ci} -{ai} {zt}", u=u)
    d.c(M["absb"], f"{ai} -{ao} {zt}", u=u)
    d.c(M["inc"], f"{ao} -{co} {zt}", u=u)
    d.c(None, f"{co} -{ti} {zt}", u=u)
    return u


def tip_z(frac):
    """Rod tip: withdrawn 2 cm above the graphite; full travel 131.54 cm (MSRE: 51 in)."""
    return HG + 2.0 - 131.54 * frac


def cell_deck(lib, x, name):
    d = Deck(name, f"MSR unit cell (one stringer, reflected), {100*x:.2f} mol % UF4, 911 K", lib)
    d.meta.update(reactor="msr", scale="cell", uf4=x, t_salt=T_BASE, t_graph=T_BASE)
    M = materials(x, T_BASE, T_BASE, T_BASE)
    su, gc, sc = stringer(d, M)
    h = P / 2
    xp, xm = d.s("px", h, refl=True), d.s("px", -h, refl=True)
    yp, ym = d.s("py", h, refl=True), d.s("py", -h, refl=True)
    zp, zm = d.s("pz", 90.0, refl=True), d.s("pz", 70.0, refl=True)
    d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", fill=su, comment="reflected stringer")
    d.c(None, f"{xp} : -{xm} : {yp} : -{ym} : {zp} : -{zm}", imp=0, comment="outside")
    kcode(d, 20000, 30, 130)
    ksrc(d, [(h - 0.25, 0.0, 80.0), (-h + 0.25, 0.0, 80.0), (0.0, h - 0.25, 80.0)])
    spectrum_tally(d, 4, [sc], "flux spectrum in fuel salt")
    spectrum_tally(d, 14, [gc], "flux spectrum in graphite")
    finish(d)
    return d


def core_deck(lib, x, t_salt, t_graph, frac, name, series, param):
    d = Deck(name, f"MSR core (MSRE-like, LEU), {100*x:.2f} mol % UF4, {series}", lib)
    d.meta.update(reactor="msr", scale="core", series=series, param=param, uf4=x, t_salt=t_salt,
                  t_graph=t_graph, rods=frac)
    M = materials(x, t_salt, t_graph, t_salt)
    su, gc, sc = stringer(d, M)
    tu = thimble(d, M, tip_z(frac))
    n = 14
    entries = []
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            entries.append(tu if (i, j) in THIMBLES else su)
    lu = d.u()
    h = P / 2
    xp, xm, yp, ym = d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h)
    d.c(None, f"-{xp} {xm} -{yp} {ym}", u=lu, lat=1, fill=(((-n, n), (-n, n), (0, 0)), entries),
        comment=f"u{lu}: stringer lattice, 5.08 cm pitch")
    r0, r1, r2, r3, r4 = (d.s("cz", R_LAT), d.s("cz", R_CAN_I), d.s("cz", R_CAN_O), d.s("cz", R_VES_I),
                          d.s("cz", R_VES_O))
    z0, z1, z2, z3 = d.s("pz", Z0), d.s("pz", Z1), d.s("pz", Z2), d.s("pz", Z3)
    d.c(None, f"-{r0} {z1} -{z2}", fill=lu, comment="core: graphite lattice and plenums")
    d.c(M["salt"], f"{r0} -{r1} {z1} -{z2}", comment="salt gap")
    d.c(M["inor"], f"{r1} -{r2} {z1} -{z2}", comment="core can")
    d.c(M["salt"], f"{r2} -{r3} {z1} -{z2}", comment="downcomer")
    d.c(M["inor"], f"{r3} -{r4} {z1} -{z2}", comment="vessel wall")
    d.c(M["inor"], f"-{r4} {z0} -{z1}", comment="bottom head")
    d.c(M["inor"], f"-{r4} {z2} -{z3}", comment="top head")
    d.c(None, f"{r4} : -{z0} : {z3}", imp=0, comment="outside")
    kcode(d, 40000, 50, 250)
    pts = []
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            if (i, j) in THIMBLES or (abs(i) + 1) ** 2 + (abs(j) + 1) ** 2 > (R_LAT / P - 1) ** 2:
                continue
            if (i + j) % 3:
                continue
            for z in (HG / 4, HG / 2, 3 * HG / 4):
                pts.append((i * P + h - 0.25, j * P, z))
    ksrc(d, pts)
    spectrum_tally(d, 4, [sc], "flux spectrum in fuel salt, whole lattice")
    fission_mesh(d, 14, (-14 * P, -14 * P, 0.0), (14 * P, 28), (14 * P, 28), (HG, 1),
                 "radial fission rate map, one bin per stringer")
    fission_mesh(d, 24, (-R_CAN_O, -R_CAN_O, Z1), (R_CAN_O, 1), (R_CAN_O, 1), (Z2, 39),
                 "axial fission rate, 5 cm levels")
    finish(d)
    d.notes.append(f"Salt density {M['salt'].density:.4f} g/cc. Three rods in thimbles at lattice "
                   f"elements {THIMBLES}.")
    return d


def build(lib):
    decks = []
    base = 0.020
    decks.append(cell_deck(lib, base, "msr/msr_cell_uf4_200"))
    decks.append(core_deck(lib, base, T_BASE, T_BASE, 0.0, "msr/msr_core_base", "base", 0))
    for f in (0.25, 0.5, 0.75, 1.0):
        decks.append(core_deck(lib, base, T_BASE, T_BASE, f, f"msr/msr_core_rods_{int(f*100):03d}", "rods", f))
    decks.append(core_deck(lib, base, 1200.0, T_BASE, 0.0, "msr/msr_core_tsalt1200", "salt_temp", 1200))
    decks.append(core_deck(lib, base, T_BASE, 1200.0, 0.0, "msr/msr_core_tgraph1200", "graphite_temp", 1200))
    decks.append(core_deck(lib, base, 1200.0, 1200.0, 0.0, "msr/msr_core_tboth1200", "both_temp", 1200))
    for x in (0.015, 0.025, 0.030):
        decks.append(core_deck(lib, x, T_BASE, T_BASE, 0.0, f"msr/msr_core_uf4_{int(round(x*1e4)):03d}",
                               "loading", x))
    return decks
