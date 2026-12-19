"""Pebble-bed HTGR patterned on the HTR-10 test reactor (Tsinghua University, INET).

Data from the public IAEA benchmark (IAEA-TECDOC-1382, "Evaluation of high temperature gas
cooled reactor performance", HTR-10 initial core) and the IRPhEP HTR10-GCR-RESR-001
summary: 6 cm pebbles with a 5 cm fuelled zone, about 8,335 TRISO particles per pebble,
UO2 kernels at 17 % enrichment, 90 cm core radius, graphite reflectors, ten control rods in
the side reflector. Simplified: pebbles on a body-centred cubic lattice (fuelled pebble at
the centre, graphite pebbles at the corners, so 50 % fuel instead of HTR-10's 57 %), cut
pebbles at the walls, flat-bottomed core (no discharge cone), no coolant or absorber-ball
channels, no carbon bricks, no boron impurities. The bed-height series brackets the
critical height, as HTR-10's own first approach to criticality did.
"""
import math
from .common import (Deck, Mat, uo2, elem, sic, b4c, ss304, kcode, ksrc, spectrum_tally,
                     fission_mesh, finish)

R_KERNEL, R_BUF, R_IPYC, R_SIC, R_OPYC = 0.0250, 0.0340, 0.0380, 0.0415, 0.0455
N_PARTICLES = 8335
R_FZ, R_PEB = 2.5, 3.0
PF = 0.61                                       # pebble packing fraction
A_BCC = (2 * (4 / 3) * math.pi * R_PEB ** 3 / PF) ** (1 / 3)
P_TRISO = ((4 / 3) * math.pi * R_FZ ** 3 / N_PARTICLES) ** (1 / 3)
R_CORE, R_REFL = 90.0, 190.0
Z_BOT, Z_CAV_TOP, Z_TOP = -100.0, 200.0, 300.0
R_CR_RING, R_CR_CHAN = 102.1, 6.5
CR_SS_I, CR_B4C_I, CR_B4C_O, CR_SS_O = 2.55, 2.75, 5.25, 5.45
Z_CH_BOT = -20.0
T = 293.6


def materials():
    return dict(
        kernel=Mat("UO2 kernel, 17 wt%", uo2(17.0), 10.4, T),
        buffer=Mat("porous carbon buffer", elem("C"), 1.10, T, "grph"),
        pyc=Mat("pyrolytic carbon", elem("C"), 1.90, T, "grph"),
        sic=Mat("silicon carbide", sic(), 3.18, T),
        matrix=Mat("graphite matrix", elem("C"), 1.73, T, "grph"),
        dummy=Mat("graphite (moderator pebble)", elem("C"), 1.84, T, "grph"),
        refl=Mat("reflector graphite", elem("C"), 1.76, T, "grph"),
        he=Mat("helium", elem("He"), 1.785e-4, T),
        b4c=Mat("B4C, natural boron", b4c(), 1.70, T),
        ss=Mat("SS304", ss304(), 8.0, T),
    )


class Pebbles:
    def __init__(self, d, M, all_fuel=False):
        self.d, self.M = d, M
        pu = d.u()
        s = [d.s("so", r) for r in (R_KERNEL, R_BUF, R_IPYC, R_SIC, R_OPYC)]
        self.kernel_cell = d.c(M["kernel"], f"-{s[0]}", u=pu, comment=f"u{pu}: TRISO particle")
        d.c(M["buffer"], f"{s[0]} -{s[1]}", u=pu)
        d.c(M["pyc"], f"{s[1]} -{s[2]}", u=pu)
        d.c(M["sic"], f"{s[2]} -{s[3]}", u=pu)
        d.c(M["pyc"], f"{s[3]} -{s[4]}", u=pu)
        self.matrix_cell = d.c(M["matrix"], f"{s[4]}", u=pu)
        tl = d.u()
        h = P_TRISO / 2
        xp, xm, yp, ym, zp, zm = (d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h),
                                  d.s("pz", h), d.s("pz", -h))
        d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", u=tl, lat=1, fill=pu,
            comment=f"u{tl}: cubic TRISO lattice, pitch {P_TRISO:.4f} cm")
        self.fuel_u = d.u()
        fz, pb = d.s("so", R_FZ), d.s("so", R_PEB)
        d.c(None, f"-{fz}", u=self.fuel_u, fill=tl, comment=f"u{self.fuel_u}: fuelled pebble")
        d.c(M["matrix"], f"{fz} -{pb}", u=self.fuel_u)
        d.c(M["he"], f"{pb}", u=self.fuel_u)
        # BCC unit cell: fuelled pebble at the centre, eight corner pebbles
        self.bcc_u = d.u()
        a2 = A_BCC / 2
        corners = [(sx * a2, sy * a2, sz * a2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        cs = [d.s("s", cx, cy, cz, R_PEB) for cx, cy, cz in corners]
        d.c(None, f"-{pb}", u=self.bcc_u, fill=self.fuel_u,
            comment=f"u{self.bcc_u}: BCC cell, a = {A_BCC:.4f} cm, " + ("all fuel" if all_fuel else "fuel centre"))
        for c, (cx, cy, cz) in zip(cs, corners):
            if all_fuel:
                d.c(None, f"-{c}", u=self.bcc_u, fill=self.fuel_u, tr=(cx, cy, cz))
            else:
                d.c(M["dummy"], f"-{c}", u=self.bcc_u)
        d.c(M["he"], f"{pb} " + " ".join(str(c) for c in cs), u=self.bcc_u)


def unit_deck(lib, all_fuel, name):
    kind = "all pebbles fuelled" if all_fuel else "1 fuel : 1 graphite pebble"
    d = Deck(name, f"Pebble bed unit cell (BCC, reflected), {kind}, 293 K", lib)
    d.meta.update(reactor="pebble", scale="cell", fuel_fraction=1.0 if all_fuel else 0.5)
    M = materials()
    p = Pebbles(d, M, all_fuel)
    h = A_BCC / 2
    xp, xm = d.s("px", h, refl=True), d.s("px", -h, refl=True)
    yp, ym = d.s("py", h, refl=True), d.s("py", -h, refl=True)
    zp, zm = d.s("pz", h, refl=True), d.s("pz", -h, refl=True)
    d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", fill=p.bcc_u, comment="reflected BCC cell")
    d.c(None, f"{xp} : -{xm} : {yp} : -{ym} : {zp} : -{zm}", imp=0, comment="outside")
    kcode(d, 20000, 30, 130)
    ksrc(d, [(0.0, 0.0, 0.0)])
    spectrum_tally(d, 4, [p.kernel_cell], "flux spectrum in UO2 kernels")
    spectrum_tally(d, 14, [p.matrix_cell], "flux spectrum in pebble matrix")
    finish(d)
    return d


def tip_z(frac):
    """Rods enter from the top: withdrawn tip 5 cm into the top reflector, full in at z = 0."""
    return (Z_CAV_TOP + 5.0) * (1.0 - frac)


def core_deck(lib, height, frac, name, series, param):
    d = Deck(name, f"Pebble bed core (HTR-10-like), bed height {height:g} cm, {series}", lib)
    d.meta.update(reactor="pebble", scale="core", series=series, param=param, bed_height=height,
                  rods=frac)
    M = materials()
    p = Pebbles(d, M)
    cl = d.u()
    h = A_BCC / 2
    xp, xm, yp, ym, zp, zm = (d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h),
                              d.s("pz", h), d.s("pz", -h))
    d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", u=cl, lat=1, fill=p.bcc_u,
        comment=f"u{cl}: pebble bed lattice")
    rc, rr = d.s("cz", R_CORE), d.s("cz", R_REFL)
    zb, z0, zh, zc, zt = (d.s("pz", Z_BOT), d.s("pz", 0.0), d.s("pz", height), d.s("pz", Z_CAV_TOP),
                          d.s("pz", Z_TOP))
    zchb = d.s("pz", Z_CH_BOT)
    ztip = d.s("pz", tip_z(frac))
    d.c(None, f"-{rc} {z0} -{zh}", fill=cl, comment="pebble bed")
    if height < Z_CAV_TOP:
        d.c(M["he"], f"-{rc} {zh} -{zc}", comment="cavity above the bed")
    d.c(M["refl"], f"-{rc} {zb} -{z0}", comment="bottom reflector")
    d.c(M["refl"], f"-{rc} {zc} -{zt}", comment="top reflector")
    chans = []
    for k in range(10):
        th = math.radians(18 + 36 * k)
        x, y = R_CR_RING * math.cos(th), R_CR_RING * math.sin(th)
        ch = d.s("c/z", x, y, R_CR_CHAN)
        s1, s2, s3, s4 = (d.s("c/z", x, y, r) for r in (CR_SS_I, CR_B4C_I, CR_B4C_O, CR_SS_O))
        lim = f"{ztip} -{zt}"
        d.c(M["he"], f"-{s1} {lim}", comment=f"control rod {k + 1}")
        d.c(M["ss"], f"{s1} -{s2} {lim}")
        d.c(M["b4c"], f"{s2} -{s3} {lim}")
        d.c(M["ss"], f"{s3} -{s4} {lim}")
        d.c(M["he"], f"{s4} -{ch} {lim}")
        d.c(M["he"], f"-{ch} {zchb} -{ztip}", comment=f"channel {k + 1} below the rod")
        chans.append(ch)
    d.c(M["refl"], f"{rc} -{rr} {zb} -{zt} " + " ".join(f"({c} : -{zchb})" for c in chans),
        comment="side reflector")
    d.c(None, f"{rr} : -{zb} : {zt}", imp=0, comment="outside")
    kcode(d, 40000, 50, 250)
    pts = []
    n = int(R_CORE / A_BCC)
    for i in range(-n, n + 1, 2):
        for j in range(-n, n + 1, 2):
            for k in range(1, int(height / A_BCC), 2):
                x, y, z = i * A_BCC, j * A_BCC, k * A_BCC
                if math.hypot(x, y) < R_CORE - R_PEB and z < height - R_PEB:
                    pts.append((x, y, z))
    ksrc(d, pts)
    spectrum_tally(d, 4, [p.kernel_cell], "flux spectrum in UO2 kernels, whole bed")
    fission_mesh(d, 14, (-R_CORE, -R_CORE, 0.0), (R_CORE, 18), (R_CORE, 18), (height, 1),
                 "radial fission rate map, 10 cm bins")
    fission_mesh(d, 24, (-R_CORE, -R_CORE, 0.0), (R_CORE, 1), (R_CORE, 1), (height, 20),
                 "axial fission rate, 20 levels")
    finish(d)
    d.notes.append("Control rod absorber and cladding radii are representative values; the public "
                   "HTR-10 summary gives the channel position and size.")
    d.notes.append(f"BCC pitch {A_BCC:.4f} cm (packing {PF}), TRISO pitch {P_TRISO:.4f} cm "
                   f"(about {N_PARTICLES} particles per pebble). Rod tip at {tip_z(frac):.1f} cm.")
    return d


def build(lib):
    decks = []
    decks.append(unit_deck(lib, False, "pebble/pebble_cell_half_fuel"))
    decks.append(unit_deck(lib, True, "pebble/pebble_cell_all_fuel"))
    for hgt in (100, 125, 150, 175, 195):
        decks.append(core_deck(lib, float(hgt), 0.0, f"pebble/pebble_core_h{hgt:03d}", "height", hgt))
    for f in (0.5, 1.0):
        decks.append(core_deck(lib, 175.0, f, f"pebble/pebble_core_h175_rods_{int(f*100):03d}", "rods", f))
    return decks
