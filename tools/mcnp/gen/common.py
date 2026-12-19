"""Shared pieces for the Coffee & Criticality MCNP deck generator.

Standard library only. Builds MCNP6 input text: materials from isotopic data, nuclear data
table selection by temperature, surface/cell bookkeeping, and line wrapping at 80 columns.
"""
import math
import os
import re
from collections import OrderedDict

K_B = 8.617333262e-11  # Boltzmann constant, MeV/K

# ---------------------------------------------------------------------------------------
# Isotopic data: atomic masses (amu) and natural abundances (atom fraction).
# Masses: AME2016-era values. Abundances: IUPAC representative values.
# Keys are (Z, A). A = 0 is the natural element (used for carbon, as ENDF/B-VII.1 has C-nat).
# ---------------------------------------------------------------------------------------
MASS = {
    (1, 1): 1.00782503, (2, 4): 4.00260325, (3, 6): 6.0151223, (3, 7): 7.0160040,
    (4, 9): 9.0121822, (5, 10): 10.0129370, (5, 11): 11.0093054,
    (6, 0): 12.0107, (6, 12): 12.0000000, (6, 13): 13.0033548,
    (8, 16): 15.9949146, (8, 17): 16.9991317, (9, 19): 18.9984032, (13, 27): 26.9815386,
    (14, 28): 27.9769265, (14, 29): 28.9764947, (14, 30): 29.9737702,
    (24, 50): 49.9460442, (24, 52): 51.9405075, (24, 53): 52.9406494, (24, 54): 53.9388804,
    (25, 55): 54.9380451,
    (26, 54): 53.9396105, (26, 56): 55.9349375, (26, 57): 56.9353940, (26, 58): 57.9332756,
    (28, 58): 57.9353429, (28, 60): 59.9307864, (28, 61): 60.9310560, (28, 62): 61.9283451,
    (28, 64): 63.9279660,
    (40, 90): 89.9047044, (40, 91): 90.9056458, (40, 92): 91.9050408, (40, 94): 93.9063152,
    (40, 96): 95.9082734,
    (42, 92): 91.906811, (42, 94): 93.9050883, (42, 95): 94.9058421, (42, 96): 95.9046795,
    (42, 97): 96.9060215, (42, 98): 97.9054082, (42, 100): 99.907477,
    (47, 107): 106.905097, (47, 109): 108.904752,
    (48, 106): 105.906459, (48, 108): 107.904184, (48, 110): 109.9030021, (48, 111): 110.9041781,
    (48, 112): 111.9027578, (48, 113): 112.9044017, (48, 114): 113.9033585, (48, 116): 115.904756,
    (49, 113): 112.904058, (49, 115): 114.903878,
    (50, 112): 111.904818, (50, 114): 113.902779, (50, 115): 114.903342, (50, 116): 115.901741,
    (50, 117): 116.902952, (50, 118): 117.901603, (50, 119): 118.903308, (50, 120): 119.9021947,
    (50, 122): 121.903439, (50, 124): 123.9052739,
    (64, 152): 151.919791, (64, 154): 153.9208656, (64, 155): 154.922622, (64, 156): 155.9221227,
    (64, 157): 156.9239601, (64, 158): 157.9241039, (64, 160): 159.9270541,
    (92, 234): 234.0409521, (92, 235): 235.0439299, (92, 236): 236.045568, (92, 238): 238.0507882,
}

NATURAL = {
    "H": {(1, 1): 1.0},
    "He": {(2, 4): 1.0},
    "Be": {(4, 9): 1.0},
    "B": {(5, 10): 0.199, (5, 11): 0.801},
    "C": {(6, 0): 1.0},
    # O-18 (0.205%) is lumped into O-16: ENDF/B-VII.1 has no O-18 evaluation.
    "O": {(8, 16): 0.99962, (8, 17): 0.00038},
    "F": {(9, 19): 1.0},
    "Al": {(13, 27): 1.0},
    "Si": {(14, 28): 0.92223, (14, 29): 0.04685, (14, 30): 0.03092},
    "Cr": {(24, 50): 0.04345, (24, 52): 0.83789, (24, 53): 0.09501, (24, 54): 0.02365},
    "Mn": {(25, 55): 1.0},
    "Fe": {(26, 54): 0.05845, (26, 56): 0.91754, (26, 57): 0.02119, (26, 58): 0.00282},
    "Ni": {(28, 58): 0.680769, (28, 60): 0.262231, (28, 61): 0.011399, (28, 62): 0.036345,
           (28, 64): 0.009256},
    "Zr": {(40, 90): 0.5145, (40, 91): 0.1122, (40, 92): 0.1715, (40, 94): 0.1738, (40, 96): 0.0280},
    "Mo": {(42, 92): 0.1453, (42, 94): 0.0915, (42, 95): 0.1584, (42, 96): 0.1667, (42, 97): 0.0960,
           (42, 98): 0.2439, (42, 100): 0.0982},
    "Ag": {(47, 107): 0.51839, (47, 109): 0.48161},
    "Cd": {(48, 106): 0.0125, (48, 108): 0.0089, (48, 110): 0.1249, (48, 111): 0.1280,
           (48, 112): 0.2413, (48, 113): 0.1222, (48, 114): 0.2873, (48, 116): 0.0749},
    "In": {(49, 113): 0.0429, (49, 115): 0.9571},
    "Sn": {(50, 112): 0.0097, (50, 114): 0.0066, (50, 115): 0.0034, (50, 116): 0.1454,
           (50, 117): 0.0768, (50, 118): 0.2422, (50, 119): 0.0859, (50, 120): 0.3258,
           (50, 122): 0.0463, (50, 124): 0.0579},
    "Gd": {(64, 152): 0.0020, (64, 154): 0.0218, (64, 155): 0.1480, (64, 156): 0.2047,
           (64, 157): 0.1565, (64, 158): 0.2484, (64, 160): 0.2186},
}


def _norm(d):
    t = sum(d.values())
    return {k: v / t for k, v in d.items()}


def elem(sym):
    return _norm(dict(NATURAL[sym]))


def uranium(enr_wt):
    """Uranium isotopics by weight: U-235 = enr_wt %, U-234 = 0.0089 x enr (typical), rest U-238.
    Returns atom fractions."""
    w = {(92, 234): 0.0089 * enr_wt / 100.0, (92, 235): enr_wt / 100.0}
    w[(92, 238)] = 1.0 - sum(w.values())
    return mass_to_atom(w)


def lithium(li7_atom):
    return {(3, 7): li7_atom, (3, 6): 1.0 - li7_atom}


def mass_to_atom(wfrac):
    a = {k: v / MASS[k] for k, v in wfrac.items()}
    return _norm(a)


def atom_to_mass(afrac):
    w = {k: v * MASS[k] for k, v in afrac.items()}
    return _norm(w)


def molar_mass(afrac):
    """Mean atomic mass of an atom-fraction composition."""
    return sum(v * MASS[k] for k, v in _norm(afrac).items())


def formula(parts):
    """parts: list of (composition-as-atom-fractions, atoms per formula unit). Returns atom fractions."""
    out = {}
    for comp, n in parts:
        for k, v in _norm(comp).items():
            out[k] = out.get(k, 0.0) + v * n
    return _norm(out)


def by_mass(parts):
    """parts: list of (atom-fraction composition, mass fraction). Returns atom fractions."""
    w = {}
    for comp, mf in parts:
        for k, v in atom_to_mass(comp).items():
            w[k] = w.get(k, 0.0) + v * mf
    return mass_to_atom(w)


def formula_mass(parts):
    """Mass of one formula unit, amu."""
    return sum(molar_mass(c) * n for c, n in parts)


# Common compositions --------------------------------------------------------------------

def uo2(enr):
    return formula([(uranium(enr), 1), (elem("O"), 2)])


def water():
    return formula([(elem("H"), 2), (elem("O"), 1)])


def borated_water(ppm):
    """ppm boron by mass in light water (natural boron)."""
    f = ppm * 1e-6
    if f <= 0:
        return water()
    return by_mass([(water(), 1.0 - f), (elem("B"), f)])


def zircaloy4():
    return mass_to_atom(_alloy({"Zr": 0.9823, "Sn": 0.0145, "Fe": 0.0021, "Cr": 0.0010, "O": 0.0001}))


def ss304():
    return mass_to_atom(_alloy({"Fe": 0.695, "Cr": 0.19, "Ni": 0.095, "Mn": 0.01, "Si": 0.01}))


def carbon_steel():
    return mass_to_atom(_alloy({"Fe": 0.985, "C": 0.0025, "Mn": 0.010, "Si": 0.0025}))


def inconel600():
    return mass_to_atom(_alloy({"Ni": 0.76, "Cr": 0.155, "Fe": 0.08, "Mn": 0.005}))


def hastelloy_n():
    """INOR-8 / Hastelloy N, nominal (ORNL): Ni-16Mo-7Cr-5Fe-1Si (wt %), balance Ni."""
    return mass_to_atom(_alloy({"Ni": 0.71, "Mo": 0.16, "Cr": 0.07, "Fe": 0.05, "Si": 0.01}))


def aic():
    """Ag-In-Cd 80-15-5 wt %."""
    return mass_to_atom(_alloy({"Ag": 0.80, "In": 0.15, "Cd": 0.05}))


def b4c():
    return formula([(elem("B"), 4), (elem("C"), 1)])


def sic():
    return formula([(elem("Si"), 1), (elem("C"), 1)])


def gd2o3():
    return formula([(elem("Gd"), 2), (elem("O"), 3)])


def al2o3():
    return formula([(elem("Al"), 2), (elem("O"), 3)])


def _alloy(wt_by_element):
    w = {}
    for sym, f in wt_by_element.items():
        for k, v in atom_to_mass(elem(sym)).items():
            w[k] = w.get(k, 0.0) + v * f
    return _norm(w)


# ---------------------------------------------------------------------------------------
# Nuclear data library selection.
# Default: ENDF/B-VII.1 as shipped with MCNP6.1/6.2/6.3 ("endf71x" + "ENDF71SaB").
# With an xsdir, every table is chosen from what that xsdir actually lists, nearest in
# temperature, so the decks always match the user's install.
# ---------------------------------------------------------------------------------------
VII1_SUFFIX = [(293.6, "80c"), (600.0, "81c"), (900.0, "82c"), (1200.0, "83c"), (2500.0, "84c"),
               (0.1, "85c"), (250.0, "86c")]
VII1_SAB = {
    "lwtr": [(293.6, "lwtr.20t"), (350.0, "lwtr.21t"), (400.0, "lwtr.22t"), (450.0, "lwtr.23t"),
             (500.0, "lwtr.24t"), (550.0, "lwtr.25t"), (600.0, "lwtr.26t"), (650.0, "lwtr.27t"),
             (800.0, "lwtr.28t")],
    "grph": [(296.0, "grph.20t"), (400.0, "grph.21t"), (500.0, "grph.22t"), (600.0, "grph.23t"),
             (700.0, "grph.24t"), (800.0, "grph.25t"), (1000.0, "grph.26t"), (1200.0, "grph.27t"),
             (1600.0, "grph.28t"), (2000.0, "grph.29t")],
}
# S(a,b) families, in order of preference, when reading a user xsdir.
SAB_FAMILIES = {"lwtr": ["lwtr", "h-h2o"], "grph": ["grph", "c-graphite", "grph10", "grph30"]}


# A natural element with no table of its own is split into isotopes in these proportions.
NAT_SPLIT = {6: {(6, 12): 0.9893, (6, 13): 0.0107}}


class Library:
    def __init__(self, xsdir=None):
        self.xsdir = xsdir
        self.zaids = None   # base zaid string -> list of (T_K, full name)
        self.sab = None     # family prefix -> list of (T_K, full name)
        self.used = set()
        self.substitutions = set()
        if xsdir:
            self._read(xsdir)

    def resolve(self, comp):
        """Map a composition onto nuclides this library has. A missing isotope is merged into
        the natural element if that has a table, else into the most abundant isotope of the
        same element that has one. A missing natural element is split into its isotopes.
        Every substitution is recorded. Raises KeyError if an element has no data at all."""
        if self.zaids is None:
            return dict(comp)
        out = {}
        todo = list(comp.items())
        while todo:
            (z, a), v = todo.pop(0)
            if self.has(z, a):
                out[(z, a)] = out.get((z, a), 0.0) + v
                continue
            if a == 0 and z in NAT_SPLIT:
                for k, f in NAT_SPLIT[z].items():
                    todo.append((k, v * f))
                self.substitutions.add(f"{z * 1000}: no natural-element table, split into isotopes")
                continue
            if self.has(z, 0):
                sub = (z, 0)
            else:
                present = [int(b) % 1000 for b in self.zaids if int(b) // 1000 == z and int(b) % 1000 > 0]
                if not present:
                    raise KeyError(f"no nuclear data at all for element Z={z} in {self.xsdir}")
                in_comp = [aa for aa in present if (z, aa) in comp]
                sub = (z, max(in_comp, key=lambda aa: comp[(z, aa)]) if in_comp
                       else min(present, key=lambda aa: abs(aa - a)))
            self.substitutions.add(f"{z * 1000 + a}: not in xsdir, merged into {sub[0] * 1000 + sub[1]}")
            out[sub] = out.get(sub, 0.0) + v
        return out

    def _read(self, path):
        self.zaids, self.sab = {}, {}
        text = open(path, "r", errors="replace").read()
        m = re.search(r"^\s*directory\s*$", text, re.I | re.M)
        body = text[m.end():] if m else text
        lines, buf = [], ""
        for raw in body.splitlines():
            s = raw.rstrip()
            if s.endswith("+"):
                buf += s[:-1] + " "
                continue
            lines.append(buf + s)
            buf = ""
        for ln in lines:
            tok = ln.split()
            if len(tok) < 3 or "." not in tok[0]:
                continue
            name = tok[0]
            temp = None
            if len(tok) >= 10:
                try:
                    temp = float(tok[9]) / K_B
                except ValueError:
                    temp = None
            base, suf = name.rsplit(".", 1)
            if suf.endswith("c") and base.isdigit():
                self.zaids.setdefault(base, []).append((temp, name))
            elif suf.endswith("t"):
                self.sab.setdefault(base.lower(), []).append((temp, name))

    def has(self, z, a):
        base = str(z * 1000 + a)
        if self.zaids is None:
            return True
        return base in self.zaids

    def zaid(self, z, a, T):
        base = str(z * 1000 + a)
        if self.zaids is None:
            suf = min(VII1_SUFFIX, key=lambda p: abs(p[0] - T))[1]
            name = f"{base}.{suf}"
        else:
            allc = self.zaids.get(base, [])
            if not allc:
                raise KeyError(f"{base} not in {self.xsdir}")
            cands = [c for c in allc if c[0] is not None]
            name = min(cands, key=lambda p: abs(p[0] - T))[1] if cands else allc[0][1]
        self.used.add(name)
        return name

    def sab_name(self, kind, T):
        if self.sab is None:
            name = min(VII1_SAB[kind], key=lambda p: abs(p[0] - T))[1]
        else:
            name = None
            for fam in SAB_FAMILIES[kind]:
                allc = self.sab.get(fam, [])
                cands = [c for c in allc if c[0] is not None]
                if cands:
                    name = min(cands, key=lambda p: abs(p[0] - T))[1]
                    break
                if allc:
                    name = allc[0][1]
                    break
            if name is None:
                raise KeyError(f"no S(a,b) table for {kind} in {self.xsdir}")
        self.used.add(name)
        return name


# ---------------------------------------------------------------------------------------
# Materials and decks
# ---------------------------------------------------------------------------------------
class Mat:
    """A material at a temperature and density. comp: atom fractions keyed by (Z, A)."""

    def __init__(self, name, comp, density, T, sab=None):
        self.name, self.comp, self.density, self.T, self.sab = name, _norm(comp), density, T, sab

    def fissile(self):
        return any(z >= 90 for (z, a) in self.comp)


def fmt(x, nd=6):
    """Compact float formatting for MCNP."""
    if x == 0:
        return "0"
    if abs(x) >= 1e-3 and abs(x) < 1e5:
        s = f"{x:.{nd}f}".rstrip("0").rstrip(".")
        return s if s not in ("", "-0") else "0"
    return f"{x:.{nd}e}"


def wrap(text, width=80, indent=5):
    """Wrap one MCNP card into lines of at most `width` columns. Continuation lines start
    with `indent` blanks. Breaks only between tokens."""
    toks = text.split()
    lines, cur = [], ""
    for t in toks:
        if not cur:
            cur = t
        elif len(cur) + 1 + len(t) <= width:
            cur += " " + t
        else:
            lines.append(cur)
            cur = " " * indent + t
    if cur:
        lines.append(cur)
    for ln in lines:
        assert len(ln) <= width, ln
    return lines


def repeat_compress(seq):
    """Write a fill array with MCNP 'nR' repeats."""
    out, i = [], 0
    while i < len(seq):
        j = i
        while j + 1 < len(seq) and seq[j + 1] == seq[i]:
            j += 1
        n = j - i
        out.append(str(seq[i]))
        if n == 1:
            out.append(str(seq[i]))
        elif n > 1:
            out.append(f"{n}r")
        i = j + 1
    return " ".join(out)


class Deck:
    def __init__(self, name, title, lib):
        self.name, self.title, self.lib = name, title[:78], lib
        self.meta = OrderedDict()
        self.notes = []
        self.cells, self.data = [], []
        self._surf = OrderedDict()   # key -> (num, card)
        self._mats = OrderedDict()   # card text -> num
        self._nc, self._nu = 0, 0
        self.fissile_cells = set()

    # surfaces ------------------------------------------------------------------------
    def s(self, typ, *params, refl=False):
        key = (typ, tuple(round(p, 7) for p in params), refl)
        if key in self._surf:
            return self._surf[key][0]
        num = len(self._surf) + 1
        card = ("*" if refl else "") + f"{num} {typ} " + " ".join(fmt(p) for p in params)
        self._surf[key] = (num, card)
        return num

    # materials -----------------------------------------------------------------------
    def m(self, mat):
        parts = []
        comp = self.lib.resolve(mat.comp)
        for (z, a), v in sorted(comp.items()):
            if v <= 0:
                continue
            parts.append(f"{self.lib.zaid(z, a, mat.T)} {v:.6e}")
        body = " ".join(parts)
        sab = self.lib.sab_name(mat.sab, mat.T) if mat.sab else None
        key = body + "|" + (sab or "")
        if key not in self._mats:
            self._mats[key] = (len(self._mats) + 1, mat.name, body, sab, mat.T)
        return self._mats[key][0]

    # cells ---------------------------------------------------------------------------
    def u(self):
        self._nu += 1
        return self._nu

    def c(self, mat, geom, u=None, fill=None, lat=None, imp=1, tr=None, comment=None):
        """mat: Mat or None (void). geom: string of signed surface numbers.
        fill: universe number, or (lo/hi ranges, list) for a lattice array."""
        self._nc += 1
        num = self._nc
        if mat is None:
            card = f"{num} 0 {geom}"
        else:
            mnum = self.m(mat)
            card = f"{num} {mnum} -{fmt(mat.density, 6)} {geom}"
            if mat.fissile():
                self.fissile_cells.add(num)
        if u is not None:
            card += f" u={u}"
        if lat is not None:
            card += f" lat={lat}"
        card += f" imp:n={imp}"
        if mat is not None:
            card += f" tmp={K_B * mat.T:.4e}"
        if fill is not None:
            if isinstance(fill, tuple):
                ranges, entries = fill
                rng = " ".join(f"{lo}:{hi}" for lo, hi in ranges)
                card += f" fill={rng} " + repeat_compress(entries)
            else:
                card += f" fill={fill}"
                if tr is not None:
                    card += " (" + " ".join(fmt(t) for t in tr) + ")"
        self.cells.append((card, comment))
        return num

    def d(self, card):
        self.data.append(card)

    def text(self):
        out = [self.title]
        out.append(f"c Coffee & Criticality MCNP set. Deck: {self.name}")
        out.append("c Teaching model built from public benchmark data. Not a design basis,")
        out.append("c not a licensing or criticality-safety calculation. See README.md.")
        for k, v in self.meta.items():
            out.append(f"c META {k}={v}")
        for n in self.notes:
            for ln in wrap(n, 76, 0):
                out.append("c " + ln)
        out.append("c ---------------------------------------------------------------- cells")
        for card, com in self.cells:
            if com:
                out.append(f"c {com}"[:80])
            out.extend(wrap(card))
        out.append("")
        for _, (num, card) in self._surf.items():
            out.extend(wrap(card))
        out.append("")
        out.append("c ------------------------------------------------------------ materials")
        for key, (num, name, body, sab, T) in self._mats.items():
            out.append(f"c m{num}: {name}, {T:.0f} K"[:80])
            out.extend(wrap(f"m{num} {body}"))
            if sab:
                out.append(f"mt{num} {sab}")
        out.append("c --------------------------------------------------------- run control")
        for card in self.data:
            out.extend(wrap(card))
        out.append("")
        return "\n".join(out)

    def write(self, root):
        path = os.path.join(root, self.name + ".i")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w") as f:
            f.write(self.text())
        return path


# ---------------------------------------------------------------------------------------
# Run-control helpers
# ---------------------------------------------------------------------------------------
def kcode(deck, n, inactive, total, k0=1.0):
    deck.d(f"kcode {n} {fmt(k0)} {inactive} {total}")
    deck.meta["histories"] = f"{n}x{total}"


def ksrc(deck, pts):
    toks = []
    for p in pts:
        toks += [fmt(p[0], 4), fmt(p[1], 4), fmt(p[2], 4)]
    deck.d("ksrc " + " ".join(toks))


def spectrum_tally(deck, num, cells, label):
    """Track-length flux spectrum in cells, 100 log bins from 1e-11 to 20 MeV. sd=1 so no
    volume is needed (the shape is what matters)."""
    cl = " ".join(str(c) for c in cells)
    deck.d(f"fc{num} {label}"[:80])
    deck.d(f"f{num}:n {cl}")
    deck.d(f"e{num} 1e-11 98ilog 20")
    deck.d(f"sd{num} " + " ".join("1" for _ in cells))


def fission_mesh(deck, num, origin, imesh, jmesh, kmesh, label):
    """Fission-rate mesh: FMESH with FM -1 0 -6 (atom density x total fission, material of
    the cell where the track is). imesh etc: (upper edge, intervals)."""
    deck.d(f"fc{num} {label}"[:80])
    deck.d(f"fmesh{num}:n geom=xyz origin={fmt(origin[0])} {fmt(origin[1])} {fmt(origin[2])} "
           f"imesh={fmt(imesh[0])} iints={imesh[1]} jmesh={fmt(jmesh[0])} jints={jmesh[1]} "
           f"kmesh={fmt(kmesh[0])} kints={kmesh[1]}")
    deck.d(f"fm{num} -1 0 -6")


def finish(deck):
    deck.d("prdmp 2j 1")
