"""Westinghouse-type 4-loop PWR, 17x17 fuel, 193 assemblies.

Dimensions follow the public MIT BEAVRS benchmark specification (Horelik et al., 2013) for
cycle 1 fuel and AIC control rods. Simplified: no grid spacers, no burnable poison rods,
no neutron shield pads, flat end regions, a stair-step baffle drawn inside the water
elements next to the fuel.
"""
from .common import (Deck, Mat, uo2, borated_water, zircaloy4, ss304, carbon_steel, aic, elem,
                     kcode, ksrc, spectrum_tally, fission_mesh, finish)

PIN_PITCH = 1.26
FUEL_R, CLAD_IR, CLAD_OR = 0.39218, 0.40005, 0.45720
GT_IR, GT_OR = 0.56134, 0.60198
ROD_R, ROD_CI, ROD_CO = 0.38227, 0.38608, 0.48387
ASSY_PITCH = 21.50
LAT_HALF = 17 * PIN_PITCH / 2          # 10.71
H = 365.76                             # active fuel height
Z_PLUG_B, Z_PLENUM, Z_PLUG_T = -1.5, H + 18.0, H + 19.5
BAFFLE_T = 2.22
R_BARREL_I, R_BARREL_O = 187.96, 193.68
R_VESSEL_I, R_VESSEL_O = 219.71, 241.30
Z_CORE_B, Z_CORE_T = -30.0, H + 40.0
Z_MODEL_B, Z_MODEL_T = -60.0, H + 60.0
UO2_DENSITY = 10.257

# 17x17 guide tube positions (row, col); (8,8) is the instrument tube.
GUIDE = [(2, 5), (2, 8), (2, 11), (3, 3), (3, 13), (5, 2), (5, 5), (5, 8), (5, 11), (5, 14),
         (8, 2), (8, 5), (8, 11), (8, 14), (11, 2), (11, 5), (11, 8), (11, 11), (11, 14),
         (13, 3), (13, 13), (14, 5), (14, 8), (14, 11)]
INSTR = (8, 8)

# Core outline: row -> (first col, last col) in the 15x15 grid. 193 positions.
ROWS = {0: (4, 10), 1: (2, 12), 2: (1, 13), 3: (1, 13), 4: (0, 14), 5: (0, 14), 6: (0, 14),
        7: (0, 14), 8: (0, 14), 9: (0, 14), 10: (0, 14), 11: (1, 13), 12: (1, 13), 13: (2, 12),
        14: (4, 10)}


def core_positions():
    return [(r, c) for r, (a, b) in ROWS.items() for c in range(a, b + 1)]


def _rot(rc):
    r, c = rc
    return (c, 14 - r)


def _orbit(rc):
    out = []
    p = rc
    for _ in range(4):
        if p not in out:
            out.append(p)
        p = _rot(p)
    return out


BANK_SEEDS = {"D": [(7, 7), (3, 7)], "C": [(5, 5), (1, 7)], "B": [(3, 5), (3, 9)], "A": [(5, 7)],
              "SA": [(1, 5), (1, 9)], "SB": [(3, 3)], "SC": [(2, 7)], "SD": [(4, 4)],
              "SE": [(2, 4), (2, 10)]}


def banks():
    out, seen = {}, set()
    pos = set(core_positions())
    for b, seeds in BANK_SEEDS.items():
        out[b] = []
        for s in seeds:
            for p in _orbit(s):
                assert p in pos and p not in seen, (b, p)
                seen.add(p)
                out[b].append(p)
    return out


def loading():
    """Three-zone cycle-1 style loading: 3.1 % on the outer ring, 1.6/2.4 % checkerboard inside."""
    pos = set(core_positions())
    ring0 = {p for p in pos if any((p[0] + dr, p[1] + dc) not in pos
                                   for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    ring1 = {p for p in pos - ring0 if any((p[0] + dr, p[1] + dc) in ring0
                                           for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    out = {}
    for p in pos:
        if p in ring0 or (p in ring1 and (p[0] + p[1]) % 2 == 1):
            out[p] = 3.1
        elif (p[0] + p[1]) % 2 == 0:
            out[p] = 1.6
        else:
            out[p] = 2.4
    return out


def tip_z(frac):
    """RCCA tip height for an insertion fraction (0 = withdrawn just above the fuel)."""
    return 2.0 + H * (1.0 - frac)


# States ---------------------------------------------------------------------------------
HZP = dict(tf=565.0, tc=565.0, tm=565.0, rho=0.7405, ppm=975.0, label="hot zero power")
HFP = dict(tf=900.0, tc=600.0, tm=583.0, rho=0.7050, ppm=975.0, label="hot full power")


def materials(st):
    return dict(
        fuel={e: Mat(f"UO2 {e} wt%", uo2(e), UO2_DENSITY, st["tf"]) for e in (1.6, 2.4, 3.1)},
        he=Mat("helium fill gas", elem("He"), 0.0015, st["tc"]),
        zr=Mat("Zircaloy-4", zircaloy4(), 6.55, st["tc"]),
        water=Mat(f"water, {st['ppm']:.0f} ppm B", borated_water(st["ppm"]), st["rho"], st["tm"], "lwtr"),
        aic=Mat("Ag-In-Cd 80-15-5", aic(), 10.16, st["tc"]),
        ss=Mat("SS304", ss304(), 8.0, st["tc"]),
        cs=Mat("carbon steel", carbon_steel(), 7.85, st["tm"]),
    )


class Pins:
    """Pin universes. axial=False gives 2-D pins (infinite in z)."""

    def __init__(self, deck, M, axial):
        self.d, self.M, self.axial = deck, M, axial
        self.fuel_u, self.gt_u, self.fuel_cells, self.water_cells = {}, {}, {}, {}
        d = deck
        self.cf, self.cci, self.cco = d.s("cz", FUEL_R), d.s("cz", CLAD_IR), d.s("cz", CLAD_OR)
        self.cgi, self.cgo = d.s("cz", GT_IR), d.s("cz", GT_OR)
        self.cr, self.crci, self.crco = d.s("cz", ROD_R), d.s("cz", ROD_CI), d.s("cz", ROD_CO)
        if axial:
            self.zb, self.z0 = d.s("pz", Z_PLUG_B), d.s("pz", 0.0)
            self.zh, self.zp, self.zt = d.s("pz", H), d.s("pz", Z_PLENUM), d.s("pz", Z_PLUG_T)

    def fuel(self, enr):
        if enr in self.fuel_u:
            return self.fuel_u[enr]
        d, M, u = self.d, self.M, self.d.u()
        cf, cci, cco = self.cf, self.cci, self.cco
        if self.axial:
            zb, z0, zh, zp, zt = self.zb, self.z0, self.zh, self.zp, self.zt
            fc = d.c(M["fuel"][enr], f"-{cf} {z0} -{zh}", u=u, comment=f"u{u}: fuel pin {enr} %")
            d.c(M["he"], f"{cf} -{cci} {z0} -{zh}", u=u)
            d.c(M["he"], f"-{cci} {zh} -{zp}", u=u)
            d.c(M["zr"], f"-{cci} {zb} -{z0}", u=u)
            d.c(M["zr"], f"-{cci} {zp} -{zt}", u=u)
            d.c(M["zr"], f"{cci} -{cco} {zb} -{zt}", u=u)
            wc = d.c(M["water"], f"{cco} : -{zb} : {zt}", u=u)
        else:
            fc = d.c(M["fuel"][enr], f"-{cf}", u=u, comment=f"u{u}: fuel pin {enr} %")
            d.c(M["he"], f"{cf} -{cci}", u=u)
            d.c(M["zr"], f"{cci} -{cco}", u=u)
            wc = d.c(M["water"], f"{cco}", u=u)
        self.fuel_u[enr], self.fuel_cells[enr], self.water_cells[enr] = u, fc, wc
        return u

    def guide(self, tip=None):
        """Guide tube; tip=None is empty, tip='full' is a 2-D rodded tube, a number is the rod
        tip height in a 3-D model."""
        if tip in self.gt_u:
            return self.gt_u[tip]
        d, M, u = self.d, self.M, self.d.u()
        cgi, cgo, cr, crci, crco = self.cgi, self.cgo, self.cr, self.crci, self.crco
        label = "empty guide tube" if tip is None else f"guide tube, rod tip {tip}"
        if tip is None:
            d.c(M["water"], f"-{cgi}", u=u, comment=f"u{u}: {label}")
        elif tip == "full":
            d.c(M["aic"], f"-{cr}", u=u, comment=f"u{u}: {label}")
            d.c(M["he"], f"{cr} -{crci}", u=u)
            d.c(M["ss"], f"{crci} -{crco}", u=u)
            d.c(M["water"], f"{crco} -{cgi}", u=u)
        else:
            zt = d.s("pz", tip)
            d.c(M["water"], f"-{cgi} -{zt}", u=u, comment=f"u{u}: {label}")
            d.c(M["aic"], f"-{cr} {zt}", u=u)
            d.c(M["he"], f"{cr} -{crci} {zt}", u=u)
            d.c(M["ss"], f"{crci} -{crco} {zt}", u=u)
            d.c(M["water"], f"{crco} -{cgi} {zt}", u=u)
        d.c(M["zr"], f"{cgi} -{cgo}", u=u)
        d.c(M["water"], f"{cgo}", u=u)
        self.gt_u[tip] = u
        return u


def assembly(deck, pins, M, enr, tip=None):
    """Assembly container universe: the 17x17 pin lattice inside +/-10.71, water outside."""
    d = deck
    lu = d.u()
    h = PIN_PITCH / 2
    xp, xm, yp, ym = d.s("px", h), d.s("px", -h), d.s("py", h), d.s("py", -h)
    fu, gu, iu = pins.fuel(enr), pins.guide(tip), pins.guide(None)
    entries = []
    for j in range(-8, 9):
        for i in range(-8, 9):
            rc = (8 - j, i + 8)
            entries.append(iu if rc == INSTR else gu if rc in GUIDE else fu)
    d.c(None, f"-{xp} {xm} -{yp} {ym}", u=lu, lat=1, fill=(((-8, 8), (-8, 8), (0, 0)), entries),
        comment=f"u{lu}: 17x17 pin lattice, {enr} %" + ("" if tip is None else f", rods {tip}"))
    cu = d.u()
    bxp, bxm = d.s("px", LAT_HALF), d.s("px", -LAT_HALF)
    byp, bym = d.s("py", LAT_HALF), d.s("py", -LAT_HALF)
    d.c(None, f"-{bxp} {bxm} -{byp} {bym}", u=cu, fill=lu, comment=f"u{cu}: assembly container")
    d.c(M["water"], f"{bxp} : -{bxm} : {byp} : -{bym}", u=cu)
    return cu


# Decks ------------------------------------------------------------------------------------

def pin_deck(lib, enr, st, name):
    d = Deck(name, f"PWR pin cell, UO2 {enr} wt%, {st['label']}, {st['ppm']:.0f} ppm", lib)
    d.meta.update(reactor="pwr", scale="pin", enrichment=enr, state=st["label"], ppm=st["ppm"])
    M = materials(st)
    cf, cci, cco = d.s("cz", FUEL_R), d.s("cz", CLAD_IR), d.s("cz", CLAD_OR)
    h = PIN_PITCH / 2
    xp, xm = d.s("px", h, refl=True), d.s("px", -h, refl=True)
    yp, ym = d.s("py", h, refl=True), d.s("py", -h, refl=True)
    zp, zm = d.s("pz", 10.0, refl=True), d.s("pz", -10.0, refl=True)
    box = f"-{xp} {xm} -{yp} {ym} -{zp} {zm}"
    fc = d.c(M["fuel"][enr], f"-{cf} -{zp} {zm}", comment="fuel")
    d.c(M["he"], f"{cf} -{cci} -{zp} {zm}")
    d.c(M["zr"], f"{cci} -{cco} -{zp} {zm}")
    wc = d.c(M["water"], f"{cco} {box}")
    d.c(None, f"{xp} : -{xm} : {yp} : -{ym} : {zp} : -{zm}", imp=0, comment="outside")
    kcode(d, 20000, 30, 130)
    ksrc(d, [(0, 0, 0)])
    spectrum_tally(d, 4, [fc], "flux spectrum in fuel")
    spectrum_tally(d, 14, [wc], "flux spectrum in water")
    finish(d)
    return d


def assembly_deck(lib, enr, st, rodded, name):
    rod = ", RCCA in" if rodded else ""
    d = Deck(name, f"PWR 17x17 assembly, {enr} wt%{rod}, {st['label']}, {st['ppm']:.0f} ppm", lib)
    d.meta.update(reactor="pwr", scale="assembly", enrichment=enr, rodded=int(rodded),
                  state=st["label"], ppm=st["ppm"])
    M = materials(st)
    pins = Pins(d, M, axial=False)
    cu = assembly(d, pins, M, enr, "full" if rodded else None)
    h = ASSY_PITCH / 2
    xp, xm = d.s("px", h, refl=True), d.s("px", -h, refl=True)
    yp, ym = d.s("py", h, refl=True), d.s("py", -h, refl=True)
    zp, zm = d.s("pz", 10.0, refl=True), d.s("pz", -10.0, refl=True)
    d.c(None, f"-{xp} {xm} -{yp} {ym} -{zp} {zm}", fill=cu, comment="reflected assembly")
    d.c(None, f"{xp} : -{xm} : {yp} : -{ym} : {zp} : -{zm}", imp=0, comment="outside")
    kcode(d, 20000, 40, 190)
    pts = [((c - 8) * PIN_PITCH, (8 - r) * PIN_PITCH, 0.0)
           for r, c in [(8, 9), (8, 7), (7, 8), (9, 8), (1, 1), (15, 15), (1, 15), (15, 1)]]
    ksrc(d, pts)
    spectrum_tally(d, 4, [pins.fuel_cells[enr]], "flux spectrum in fuel")
    spectrum_tally(d, 14, [pins.water_cells[enr]], "flux spectrum in water around fuel")
    fission_mesh(d, 24, (-LAT_HALF, -LAT_HALF, -10.0), (LAT_HALF, 17), (LAT_HALF, 17), (10.0, 1),
                 "pin fission rate map")
    finish(d)
    return d


def core_deck(lib, st, bank_frac, name, series, param):
    """bank_frac: bank -> insertion fraction (0 withdrawn, 1 fully in)."""
    d = Deck(name, f"PWR full core, 193 assemblies, {st['label']}, {st['ppm']:.0f} ppm, {series}", lib)
    d.meta.update(reactor="pwr", scale="core", series=series, param=param, state=st["label"],
                  ppm=st["ppm"], tf=st["tf"], tm=st["tm"])
    d.meta["banks"] = ",".join(f"{b}:{f:g}" for b, f in bank_frac.items() if f > 0) or "all out"
    M = materials(st)
    pins = Pins(d, M, axial=True)
    load, bk = loading(), banks()
    rod_of = {p: b for b, ps in bk.items() for p in ps}
    asm_u = {}
    for p, enr in load.items():
        b = rod_of.get(p)
        tip = None if b is None else tip_z(bank_frac.get(b, 0.0))
        key = (enr, tip)
        if key not in asm_u:
            asm_u[key] = assembly(d, pins, M, enr, tip)
    # water elements beside the fuel, with baffle plates on the faces that touch fuel
    pos = set(load)
    half = ASSY_PITCH / 2
    bx = {"E": d.s("px", half - BAFFLE_T), "W": d.s("px", -half + BAFFLE_T),
          "N": d.s("py", half - BAFFLE_T), "S": d.s("py", -half + BAFFLE_T)}
    filler_u = {}

    def filler(sides, corners):
        key = (sides, corners)
        if key in filler_u:
            return filler_u[key]
        u = d.u()
        regs = []
        for s in sides:
            regs.append({"E": f"{bx['E']}", "W": f"-{bx['W']}", "N": f"{bx['N']}", "S": f"-{bx['S']}"}[s])
        for c in corners:   # c like "NE": the square at that corner
            regs.append({"NE": f"{bx['N']} {bx['E']}", "NW": f"{bx['N']} -{bx['W']}",
                         "SE": f"-{bx['S']} {bx['E']}", "SW": f"-{bx['S']} -{bx['W']}"}[c])
        if not regs:
            d.c(M["water"], f"-{bx['E']} : {bx['E']}", u=u, comment=f"u{u}: reflector water")
        else:
            plate = " : ".join(f"({r})" for r in regs)
            d.c(M["ss"], plate, u=u, comment=f"u{u}: water with baffle {''.join(sides)} {' '.join(corners)}")
            comp = []
            for s in sides:
                comp.append({"E": f"-{bx['E']}", "W": f"{bx['W']}", "N": f"-{bx['N']}", "S": f"{bx['S']}"}[s])
            for c in corners:
                comp.append({"NE": f"(-{bx['N']} : -{bx['E']})", "NW": f"(-{bx['N']} : {bx['W']})",
                             "SE": f"({bx['S']} : -{bx['E']})", "SW": f"({bx['S']} : {bx['W']})"}[c])
            d.c(M["water"], " ".join(comp), u=u)
        filler_u[key] = u
        return u

    cl = d.u()
    entries = []
    for j in range(-9, 10):
        for i in range(-9, 10):
            r, c = 7 - j, i + 7
            if (r, c) in pos:
                entries.append(asm_u[(load[(r, c)], None if (r, c) not in rod_of
                                      else tip_z(bank_frac.get(rod_of[(r, c)], 0.0)))])
                continue
            # neighbours in grid terms: north is r-1
            nb = {"N": (r - 1, c), "S": (r + 1, c), "E": (r, c + 1), "W": (r, c - 1)}
            sides = tuple(s for s in "NSEW" if nb[s] in pos)
            corners = []
            for cn, (dr, dc) in {"NE": (-1, 1), "NW": (-1, -1), "SE": (1, 1), "SW": (1, -1)}.items():
                if (r + dr, c + dc) in pos and cn[0] not in sides and cn[1] not in sides:
                    corners.append(cn)
            entries.append(filler(sides, tuple(corners)))
    xp, xm, yp, ym = d.s("px", half), d.s("px", -half), d.s("py", half), d.s("py", -half)
    d.c(None, f"-{xp} {xm} -{yp} {ym}", u=cl, lat=1, fill=(((-9, 9), (-9, 9), (0, 0)), entries),
        comment=f"u{cl}: core lattice, 21.50 cm pitch")
    r1, r2, r3, r4 = (d.s("cz", R_BARREL_I), d.s("cz", R_BARREL_O), d.s("cz", R_VESSEL_I),
                      d.s("cz", R_VESSEL_O))
    z0, z1, z2, z3 = (d.s("pz", Z_MODEL_B), d.s("pz", Z_CORE_B), d.s("pz", Z_CORE_T),
                      d.s("pz", Z_MODEL_T))
    d.c(None, f"-{r1} {z1} -{z2}", fill=cl, comment="core")
    d.c(M["ss"], f"{r1} -{r2} {z1} -{z2}", comment="core barrel")
    d.c(M["water"], f"{r2} -{r3} {z1} -{z2}", comment="downcomer")
    d.c(M["water"], f"-{r3} {z0} -{z1}", comment="lower plenum water")
    d.c(M["water"], f"-{r3} {z2} -{z3}", comment="upper plenum water")
    d.c(M["cs"], f"{r3} -{r4} {z0} -{z3}", comment="vessel")
    d.c(None, f"{r4} : -{z0} : {z3}", imp=0, comment="outside")
    kcode(d, 50000, 60, 260)
    pts = []
    for (r, c) in sorted(pos):
        x, y = (c - 7) * ASSY_PITCH, (7 - r) * ASSY_PITCH
        for z in (H / 6, H / 2, 5 * H / 6):
            pts.append((x + PIN_PITCH, y, z))
    ksrc(d, pts)
    e = 7.5 * ASSY_PITCH
    fission_mesh(d, 4, (-e, -e, 0.0), (e, 15), (e, 15), (H, 1), "assembly fission rate map")
    fission_mesh(d, 14, (-e, -e, 0.0), (e, 1), (e, 1), (H, 24), "axial fission rate, 24 levels")
    finish(d)
    d.notes.append(f"Loading: {sum(1 for v in load.values() if v == 1.6)} x 1.6 %, "
                   f"{sum(1 for v in load.values() if v == 2.4)} x 2.4 %, "
                   f"{sum(1 for v in load.values() if v == 3.1)} x 3.1 %. "
                   f"RCCAs: {sum(len(v) for v in bk.values())} in banks "
                   + ", ".join(f"{b}={len(v)}" for b, v in bk.items()) + ".")
    return d


def build(lib):
    decks = []
    decks.append(pin_deck(lib, 3.1, HZP, "pwr/pwr_pin_e31_hzp"))
    decks.append(pin_deck(lib, 3.1, HFP, "pwr/pwr_pin_e31_hfp"))
    for e in (1.6, 2.4, 3.1):
        decks.append(assembly_deck(lib, e, HZP, False, f"pwr/pwr_assy_e{int(e*10)}_hzp"))
    decks.append(assembly_deck(lib, 3.1, HZP, True, "pwr/pwr_assy_e31_rodded_hzp"))
    allout = {b: 0.0 for b in BANK_SEEDS}
    decks.append(core_deck(lib, HZP, allout, "pwr/pwr_core_hzp_aro", "base", 0))
    for ppm in (0, 500, 1500):
        st = dict(HZP, ppm=float(ppm))
        decks.append(core_deck(lib, st, allout, f"pwr/pwr_core_hzp_b{ppm:04d}", "boron", ppm))
    for f in (0.25, 0.5, 0.75, 1.0):
        bf = dict(allout, D=f)
        decks.append(core_deck(lib, HZP, bf, f"pwr/pwr_core_hzp_bankD_{int(f*100):03d}", "bankD", f))
    decks.append(core_deck(lib, HZP, {b: 1.0 for b in BANK_SEEDS}, "pwr/pwr_core_hzp_ari", "ari", 1))
    decks.append(core_deck(lib, HFP, allout, "pwr/pwr_core_hfp_aro", "power", 1))
    decks.append(core_deck(lib, dict(HZP, tf=900.0), allout, "pwr/pwr_core_hzp_tf900", "doppler", 900))
    decks.append(core_deck(lib, dict(HZP, tm=583.0, rho=0.7050), allout, "pwr/pwr_core_hzp_tm583",
                           "moderator", 583))
    return decks
