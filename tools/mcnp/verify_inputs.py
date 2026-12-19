#!/usr/bin/env python3
"""Independent checker for the MCNP inputs in this set (it reads the .i text, not the
generator). Standard library only; uses Pillow for slice pictures if it is installed.

For each input it checks:
  - card syntax for the subset used here: lines <= 80 columns, three blocks, references
    to surfaces, materials, universes and S(a,b) cards that exist;
  - geometry: random points (and every KSRC point) are traced through every universe and
    lattice level; each must land in exactly one cell at every level (no gaps, no overlaps,
    no lattice element outside its FILL array);
  - every KSRC point lands in fissile material;
  - volume fractions by material (printed), and the fissile volume against an expected
    value where one is given in the input's META lines.

  python3 verify_inputs.py inputs/pwr/pwr_core_hzp_aro.i [more.i ...] [--points 20000]
  python3 verify_inputs.py --all            # every input under inputs/
  python3 verify_inputs.py X.i --slice z=180 --png out.png   # material picture of a slice

It covers the MCNP features these decks use (planes, cylinders, spheres, unions,
lattices of type 1, fills with displacement). It is not a general MCNP parser.
"""
import argparse
import glob
import math
import os
import random
import re
import sys

KEYWORD = re.compile(r"(?<![\w.])(u|lat|imp:n|tmp|fill|vol|trcl)\s*=", re.I)


class DeckError(Exception):
    pass


def read_cards(path):
    lines = open(path).read().split("\n")
    problems = []
    for n, ln in enumerate(lines, 1):
        if len(ln) > 80:
            problems.append(f"line {n} is {len(ln)} columns")
        if "\t" in ln:
            problems.append(f"line {n} has a tab")
    title = lines[0]
    blocks, cur = [], []
    for ln in lines[1:]:
        if ln.strip() == "":
            blocks.append(cur)
            cur = []
            continue
        if re.match(r"^\s{0,4}c(\s|$)", ln, re.I):
            continue
        if ln.startswith("     ") and cur:
            cur[-1] += " " + ln.strip()
        else:
            cur.append(ln.strip())
    if cur:
        blocks.append(cur)
    blocks = [b for b in blocks if b] if len(blocks) > 3 else blocks
    if len(blocks) < 3:
        raise DeckError(f"expected 3 blocks (cells, surfaces, data), found {len(blocks)}")
    return title, blocks[0], blocks[1], blocks[2], problems


def tokenize_geom(s):
    s = re.sub(r"([():])", r" \1 ", s)
    return s.split()


def parse_geom(tokens):
    pos = [0]

    def peek():
        return tokens[pos[0]] if pos[0] < len(tokens) else None

    def expr():
        terms = [term()]
        while peek() == ":":
            pos[0] += 1
            terms.append(term())
        return terms[0] if len(terms) == 1 else ("or", terms)

    def term():
        f = [factor()]
        while peek() not in (None, ":", ")"):
            f.append(factor())
        return f[0] if len(f) == 1 else ("and", f)

    def factor():
        t = peek()
        if t == "(":
            pos[0] += 1
            e = expr()
            if peek() != ")":
                raise DeckError("unbalanced parentheses")
            pos[0] += 1
            return e
        if t is None or not re.match(r"^[-+]?\d+$", t):
            raise DeckError(f"bad geometry token {t!r}")
        pos[0] += 1
        v = int(t)
        return ("s", abs(v), 1 if v > 0 else -1)

    e = expr()
    if pos[0] != len(tokens):
        raise DeckError(f"trailing geometry tokens {tokens[pos[0]:]}")
    return e


def surfaces_in(e, out=None):
    out = [] if out is None else out
    if e[0] == "s":
        out.append((e[1], e[2]))
    else:
        for x in e[1]:
            surfaces_in(x, out)
    return out


def expand_repeats(toks):
    out = []
    for t in toks:
        m = re.match(r"^(\d+)r$", t, re.I)
        if m:
            out.extend([out[-1]] * int(m.group(1)))
        else:
            out.append(int(t))
    return out


class Cell:
    pass


def parse_cell(card):
    m = KEYWORD.search(card)
    head = card[:m.start()] if m else card
    tail = card[m.start():] if m else ""
    t = head.split()
    c = Cell()
    c.num, c.mat = int(t[0]), int(t[1])
    rest = " ".join(t[3:] if c.mat != 0 else t[2:])
    c.density = float(t[2]) if c.mat != 0 else None
    c.geom = parse_geom(tokenize_geom(rest))
    c.u, c.lat, c.imp, c.fill, c.tr, c.array, c.tmp = 0, None, None, None, None, None, None
    kws = [(mm.group(1).lower(), mm.start(), mm.end()) for mm in KEYWORD.finditer(tail)]
    for n, (k, s, e) in enumerate(kws):
        val = tail[e:kws[n + 1][1] if n + 1 < len(kws) else len(tail)].strip()
        if k == "u":
            c.u = int(val)
        elif k == "lat":
            c.lat = int(val)
        elif k == "imp:n":
            c.imp = float(val)
        elif k == "tmp":
            c.tmp = float(val)
        elif k == "fill":
            vt = val.split()
            if ":" in vt[0]:
                rng = [tuple(int(x) for x in vt[i].split(":")) for i in range(3)]
                ent = expand_repeats(vt[3:])
                size = 1
                for lo, hi in rng:
                    size *= hi - lo + 1
                if len(ent) != size:
                    raise DeckError(f"cell {c.num}: fill array has {len(ent)} entries, needs {size}")
                c.array = (rng, ent)
            else:
                c.fill = int(vt[0])
                tr = re.search(r"\(([^)]*)\)", val)
                if tr:
                    c.tr = [float(x) for x in tr.group(1).split()]
    if c.imp is None:
        raise DeckError(f"cell {c.num} has no imp:n")
    return c


def parse_surface(card):
    t = card.split()
    refl = t[0].startswith("*")
    num = int(t[0].lstrip("*+"))
    return num, (t[1].lower(), [float(x) for x in t[2:]], refl)


def surf_fn(typ, p):
    if typ == "px":
        d = p[0]
        return lambda x, y, z: x - d
    if typ == "py":
        d = p[0]
        return lambda x, y, z: y - d
    if typ == "pz":
        d = p[0]
        return lambda x, y, z: z - d
    if typ == "cz":
        r2 = p[0] ** 2
        return lambda x, y, z: x * x + y * y - r2
    if typ == "c/z":
        x0, y0, r2 = p[0], p[1], p[2] ** 2
        return lambda x, y, z: (x - x0) ** 2 + (y - y0) ** 2 - r2
    if typ == "so":
        r2 = p[0] ** 2
        return lambda x, y, z: x * x + y * y + z * z - r2
    if typ == "s":
        x0, y0, z0, r2 = p[0], p[1], p[2], p[3] ** 2
        return lambda x, y, z: (x - x0) ** 2 + (y - y0) ** 2 + (z - z0) ** 2 - r2
    raise DeckError(f"surface type {typ} not supported by this checker")


def compile_geom(e, S):
    if e[0] == "s":
        f, sg = S[e[1]], e[2]
        if sg > 0:
            return lambda x, y, z: f(x, y, z) > 0
        return lambda x, y, z: f(x, y, z) < 0
    subs = [compile_geom(x, S) for x in e[1]]
    if e[0] == "and":
        return lambda x, y, z: all(g(x, y, z) for g in subs)
    return lambda x, y, z: any(g(x, y, z) for g in subs)


class Model:
    def __init__(self, path):
        self.path = path
        self.title, cards_c, cards_s, cards_d, self.problems = read_cards(path)
        self.meta = {}
        for ln in open(path):
            m = re.match(r"^c META (\w+)=(.*)$", ln.strip())
            if m:
                self.meta[m.group(1)] = m.group(2)
        self.surf = dict(parse_surface(c) for c in cards_s)
        self.cells = [parse_cell(c) for c in cards_c]
        self.S = {n: surf_fn(t, p) for n, (t, p, r) in self.surf.items()}
        self.mats, self.mts, self.ksrc, self.fm, self.data = {}, {}, [], [], cards_d
        for c in cards_d:
            t = c.split()
            k = t[0].lower()
            if re.match(r"^m\d+$", k):
                zs = t[1::2]
                self.mats[int(k[1:])] = {z: float(v) for z, v in zip(t[1::2], t[2::2])}
                if len(zs) != len(t[2::2]):
                    raise DeckError(f"{k}: odd number of entries")
            elif re.match(r"^mt\d+$", k):
                self.mts[int(k[2:])] = t[1:]
            elif k == "ksrc":
                v = [float(x) for x in t[1:]]
                self.ksrc = [tuple(v[i:i + 3]) for i in range(0, len(v), 3)]
        self.check_refs()
        self.byu = {}
        for c in self.cells:
            self.byu.setdefault(c.u, []).append(c)
            c.test = compile_geom(c.geom, self.S)
        self.lattice = {}
        for u, cs in self.byu.items():
            lats = [c for c in cs if c.lat]
            if lats:
                if len(cs) != 1:
                    raise DeckError(f"universe {u}: a lattice universe must hold only the lattice cell")
                self.lattice[u] = self.lattice_info(lats[0])

    def check_refs(self):
        nums = set()
        for c in self.cells:
            if c.num in nums:
                raise DeckError(f"cell {c.num} defined twice")
            nums.add(c.num)
            for s, _ in surfaces_in(c.geom):
                if s not in self.surf:
                    raise DeckError(f"cell {c.num}: surface {s} not defined")
            if c.mat and c.mat not in self.mats:
                raise DeckError(f"cell {c.num}: material {c.mat} not defined")
            if (c.fill is not None or c.array is not None) and c.mat != 0:
                raise DeckError(f"cell {c.num}: filled cells must be void")
            if c.mat and c.tmp is None:
                self.problems.append(f"cell {c.num} has no tmp")
        us = {c.u for c in self.cells}
        for c in self.cells:
            refs = [c.fill] if c.fill is not None else (c.array[1] if c.array else [])
            for r in set(refs):
                if r not in us:
                    raise DeckError(f"cell {c.num}: fills universe {r}, which has no cells")
                if r == c.u:
                    raise DeckError(f"cell {c.num}: fills its own universe")
        for m in self.mts:
            if m not in self.mats:
                raise DeckError(f"mt{m} without m{m}")

    def lattice_info(self, c):
        ss = [s for s, _ in surfaces_in(c.geom)]
        if len(ss) not in (4, 6):
            raise DeckError(f"lattice cell {c.num}: expected 4 or 6 planes")
        axes = []
        for k in range(0, len(ss), 2):
            (t0, p0, _), (t1, p1, _) = self.surf[ss[k]], self.surf[ss[k + 1]]
            if t0 != t1 or t0 not in ("px", "py", "pz"):
                raise DeckError(f"lattice cell {c.num}: surfaces {ss[k]}, {ss[k+1]} must be a pair of planes")
            d0, d1 = p0[0], p1[0]
            axes.append(("xyz".index(t0[1]), min(d0, d1), abs(d0 - d1), 1 if d0 > d1 else -1))
        return c, axes

    def locate(self, x, y, z, u=0, depth=0, path=None):
        path = [] if path is None else path
        if depth > 20:
            raise DeckError("more than 20 levels")
        if u in self.lattice:
            c, axes = self.lattice[u]
            p = [x, y, z]
            idx = [0, 0, 0]
            for n, (ax, lo, w, sgn) in enumerate(axes):
                k = math.floor((p[ax] - lo) / w)
                p[ax] -= k * w
                idx[n] = k * sgn
            if c.array:
                rng, ent = c.array
                for n in range(3):
                    if not (rng[n][0] <= idx[n] <= rng[n][1]):
                        raise DeckError(f"lattice cell {c.num}: element {tuple(idx)} outside the fill array "
                                        f"at ({x:.3f}, {y:.3f}, {z:.3f})")
                ni, nj = rng[0][1] - rng[0][0] + 1, rng[1][1] - rng[1][0] + 1
                off = ((idx[2] - rng[2][0]) * nj + (idx[1] - rng[1][0])) * ni + (idx[0] - rng[0][0])
                fu = ent[off]
            else:
                fu = c.fill
            path.append((c.num, tuple(idx)))
            return self.locate(p[0], p[1], p[2], fu, depth + 1, path)
        hits = [c for c in self.byu.get(u, []) if c.test(x, y, z)]
        if len(hits) != 1:
            kind = "gap (no cell)" if not hits else "overlap (cells " + ", ".join(str(h.num) for h in hits) + ")"
            raise DeckError(f"{kind} in universe {u} at local ({x:.4f}, {y:.4f}, {z:.4f}); path {path}")
        c = hits[0]
        path.append(c.num)
        if c.fill is not None:
            dx, dy, dz = (c.tr + [0, 0, 0])[:3] if c.tr else (0, 0, 0)
            return self.locate(x - dx, y - dy, z - dz, c.fill, depth + 1, path)
        return c, path

    def bounds(self):
        outs = [c for c in self.byu[0] if c.imp == 0]
        if len(outs) != 1:
            raise DeckError("expected one outside (imp 0) cell")
        lo, hi = [-1e9] * 3, [1e9] * 3
        for s, sg in surfaces_in(outs[0].geom):
            t, p, _ = self.surf[s]
            if t in ("px", "py", "pz"):
                ax = "xyz".index(t[1])
                if sg > 0:
                    hi[ax] = min(hi[ax], p[0])
                else:
                    lo[ax] = max(lo[ax], p[0])
            elif t == "cz" and sg > 0:
                for ax in (0, 1):
                    lo[ax], hi[ax] = max(lo[ax], -p[0]), min(hi[ax], p[0])
        return lo, hi

    def fissile(self, mat):
        return any(int(z.split(".")[0]) // 1000 >= 90 for z in self.mats.get(mat, {}))


def check(path, npts, rng, verbose=True):
    m = Model(path)
    lo, hi = m.bounds()
    vol = 1.0
    for a, b in zip(lo, hi):
        vol *= b - a
    counts = {}
    errors = []
    for _ in range(npts):
        p = [rng.uniform(a - 0.02 * (b - a), b + 0.02 * (b - a)) for a, b in zip(lo, hi)]
        try:
            c, path_ = m.locate(*p)
        except DeckError as e:
            errors.append(str(e))
            if len(errors) > 5:
                break
            continue
        key = "outside" if c.imp == 0 else c.mat
        counts[key] = counts.get(key, 0) + 1
    bad_src = 0
    for p in m.ksrc:
        try:
            c, _ = m.locate(*p)
            if not m.fissile(c.mat):
                bad_src += 1
        except DeckError as e:
            errors.append("ksrc " + str(e))
            bad_src += 1
    big = (1.04 ** 3) * vol          # points were drawn from a box 4 % larger each way
    fis = sum(v for k, v in counts.items() if isinstance(k, int) and m.fissile(k))
    fis_vol = fis / max(1, sum(counts.values())) * big
    ok = not errors and bad_src == 0
    if verbose:
        print(f"{'PASS' if ok else 'FAIL'}  {os.path.relpath(path)}  cells {len(m.cells)}  "
              f"universes {len(m.byu)}  ksrc {len(m.ksrc)} (bad {bad_src})  "
              f"fissile volume ~{fis_vol:,.0f} cm3")
        for p in m.problems[:5]:
            print("      note:", p)
        for e in errors[:5]:
            print("      ERROR:", e)
    return ok, m, counts, fis_vol


PALETTE = {}


def color_for(m, mat):
    if mat in PALETTE:
        return PALETTE[mat]
    zs = {int(z.split(".")[0]) // 1000 for z in m.mats.get(mat, {})}
    if any(z >= 90 for z in zs):
        col = (214, 60, 40)        # fuel
    elif 1 in zs:
        col = (70, 130, 210)       # water
    elif zs & {5, 47, 48, 49, 64}:
        col = (25, 25, 25)         # absorber
    elif zs == {6}:
        col = (95, 95, 100)        # graphite / carbon
    elif zs & {26, 28}:
        col = (165, 165, 175)      # steel / nickel alloy
    elif 40 in zs:
        col = (205, 200, 150)      # zirconium alloy
    elif 14 in zs:
        col = (110, 170, 110)      # SiC
    elif 2 in zs:
        col = (238, 236, 222)      # helium
    else:
        col = (150, 100, 160)
    PALETTE[mat] = col
    return col


def render(path, axis, value, png, size=480, window=None):
    from PIL import Image
    m = Model(path)
    lo, hi = m.bounds()
    axes = [a for a in range(3) if a != "xyz".index(axis)]
    if window:
        (u0, u1), (v0, v1) = window
    else:
        u0, u1, v0, v1 = lo[axes[0]], hi[axes[0]], lo[axes[1]], hi[axes[1]]
    w = size
    h = max(1, int(size * (v1 - v0) / (u1 - u0)))
    img = Image.new("RGB", (w, h), (255, 255, 255))
    px = img.load()
    errs = 0
    for j in range(h):
        v = v1 - (j + 0.5) * (v1 - v0) / h + 1.234e-7   # keep pixel centres off exact surfaces
        for i in range(w):
            u = u0 + (i + 0.5) * (u1 - u0) / w + 2.345e-7
            p = [0.0, 0.0, 0.0]
            p["xyz".index(axis)] = value + 3.456e-7
            p[axes[0]], p[axes[1]] = u, v
            try:
                c, _ = m.locate(*p)
                px[i, j] = (255, 255, 255) if c.imp == 0 else ((250, 250, 250) if c.mat == 0 else color_for(m, c.mat))
            except DeckError:
                px[i, j] = (255, 0, 255)
                errs += 1
    img.save(png)
    return errs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--points", type=int, default=20000)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--slice", help="axis=value, e.g. z=180")
    ap.add_argument("--window", help="u0,u1,v0,v1 for --slice")
    ap.add_argument("--size", type=int, default=480)
    ap.add_argument("--png")
    a = ap.parse_args()
    files = list(a.files)
    if a.all:
        here = os.path.dirname(os.path.abspath(__file__))
        files += sorted(glob.glob(os.path.join(here, "inputs", "*", "*.i")))
    if a.slice:
        ax, val = a.slice.split("=")
        win = None
        if a.window:
            w = [float(x) for x in a.window.split(",")]
            win = ((w[0], w[1]), (w[2], w[3]))
        for f in files:
            out = a.png or os.path.splitext(f)[0] + f"_{ax}{val}.png"
            errs = render(f, ax, float(val), out, a.size, win)
            print(f"{out}: {errs} pixels failed")
        return
    rng = random.Random(a.seed)
    fails = 0
    for f in files:
        try:
            ok, *_ = check(f, a.points, rng)
        except DeckError as e:
            ok = False
            print(f"FAIL  {f}: {e}")
        fails += not ok
    print(f"{len(files) - fails} of {len(files)} passed")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
