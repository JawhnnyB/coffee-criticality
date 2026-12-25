"""Read one of the Coffee & Criticality MCNP decks (our own plain-text inputs, public data) into an OpenMC model.

Covers exactly what those decks use: cz px py pz so s c/z surfaces, reflective '*', unions, universes,
square lattices (single fill = endless, or an array with nR repeats), atom-fraction materials, mt tables, tmp.
"""
import re
import openmc

K_B = 8.617333262e-11
SYM = {1: "H", 2: "He", 3: "Li", 4: "Be", 5: "B", 6: "C", 8: "O", 9: "F", 13: "Al", 14: "Si", 24: "Cr", 25: "Mn", 26: "Fe",
       28: "Ni", 40: "Zr", 42: "Mo", 47: "Ag", 48: "Cd", 49: "In", 50: "Sn", 64: "Gd", 92: "U"}
SAB = {"lwtr": "c_H_in_H2O", "grph": "c_Graphite"}
_C0 = []


def has_c0():
    """Whether the library OpenMC will use lists natural carbon (VII.1 does, VIII.0 has only C12 and C13)."""
    if not _C0:
        import os
        import openmc.data
        xs = os.environ.get("OPENMC_CROSS_SECTIONS") or str(openmc.config.get("cross_sections") or "")
        _C0.append(any("C0" in lib["materials"] for lib in openmc.data.DataLibrary.from_xml(xs).libraries))
    return _C0[0]


def cards(text):
    """Join continuation lines (5+ blanks), drop comments; keep the comment just before each cell."""
    out, note = [], ""
    for ln in text.split("\n"):
        if re.match(r"^\s{0,4}[cC](\s|$)", ln):
            note = ln.strip()[2:]
            continue
        ln = ln.split("$")[0].rstrip()
        if not ln.strip():
            continue
        if ln.startswith("     "):
            out[-1][0] += " " + ln.strip()
        else:
            out.append([ln.strip(), note])
            note = ""
    return out


def load(path):
    txt = open(path).read()
    title, rest = txt.split("\n", 1)
    b_cells, b_surf, b_data = re.split(r"\n[ \t]*\n", rest, maxsplit=2)
    openmc.reset_auto_ids()
    surfs = {}
    for c, _ in cards(b_surf):
        t = c.split()
        refl = t[0].startswith("*")
        n, kind, p = int(t[0].lstrip("*")), t[1].lower(), [float(x) for x in t[2:]]
        kw = dict(surface_id=n, boundary_type="reflective" if refl else "transmission")
        surfs[n] = {"cz": lambda: openmc.ZCylinder(r=p[0], **kw), "px": lambda: openmc.XPlane(p[0], **kw),
                    "py": lambda: openmc.YPlane(p[0], **kw), "pz": lambda: openmc.ZPlane(p[0], **kw),
                    "so": lambda: openmc.Sphere(r=p[0], **kw), "s": lambda: openmc.Sphere(*p, **kw),
                    "c/z": lambda: openmc.ZCylinder(p[0], p[1], p[2], **kw)}[kind]()
    comps, sabs, run = {}, {}, {}
    for c, note in cards(b_data):
        t = c.split()
        m = re.fullmatch(r"(mt?)(\d+)", t[0].lower())
        if m and m[1] == "m":
            comps[int(m[2])] = (note, [(t[i].split(".")[0], float(t[i + 1])) for i in range(1, len(t) - 1, 2)])
        elif m:
            sabs[int(m[2])] = [SAB[x.split(".")[0]] for x in t[1:]]
        elif t[0] in ("kcode", "ksrc"):
            run[t[0]] = [float(x) for x in t[1:]]
    mats = {}

    def material(n, rho):
        if (n, rho) not in mats:
            note, comp = comps[n]
            m = openmc.Material(name=re.sub(r"^m\d+: ", "", note))
            for za, f in comp:
                za = int(za)
                if za == 6000 and not has_c0():
                    # ENDF/B-VIII.0 has no natural carbon: split it as the first 60 runs did (gen/common.py NAT_SPLIT)
                    m.add_nuclide("C12", f * 0.9893, "ao")
                    m.add_nuclide("C13", f * 0.0107, "ao")
                    continue
                m.add_nuclide(f"{SYM[za // 1000]}{za % 1000}", f, "ao")
            m.set_density("g/cm3", -rho) if rho < 0 else m.set_density("atom/b-cm", rho)
            for s in sabs.get(n, []):
                m.add_s_alpha_beta(s)
            mats[(n, rho)] = m
        return mats[(n, rho)]

    rows, lats = [], {}
    for c, note in cards(b_cells):
        head, *kws = re.split(r"\s+(?=(?:imp:n|tmp|u|lat|fill|vol)=)", c)
        kw = dict(k.split("=", 1) for k in kws)
        t = head.split()
        rho = None
        if t[1] != "0":
            rho, t = float(t[2]), t[:2] + t[3:]
        expr = " ".join(t[2:])
        if kw.get("imp:n") == "0":
            for n in re.findall(r"\d+", expr):
                if surfs[int(n)].boundary_type == "transmission":
                    surfs[int(n)].boundary_type = "vacuum"
            continue
        rows.append(dict(id=int(t[0]), mat=int(t[1]), rho=rho, expr=expr, kw=kw, note=note))
    unis, info = {}, {}
    lat_rows = {int(r["kw"]["u"]): r for r in rows if "lat" in r["kw"]}

    def universe(u):
        if u in unis:
            return unis[u]
        if u in lat_rows:
            unis[u] = lattice(lat_rows[u])
            return unis[u]
        U = openmc.Universe(universe_id=1000 + u)
        unis[u] = U
        for r in rows:
            if int(r["kw"].get("u", 0)) == u:
                U.add_cell(cell(r))
        return U

    def cell(r):
        reg = openmc.Region.from_expression(re.sub(r"\s*:\s*", " | ", r["expr"]), surfs)
        c = openmc.Cell(cell_id=r["id"], name=r["note"], region=reg)
        if r["mat"]:
            c.fill = material(r["mat"], r["rho"])
            if "tmp" in r["kw"]:
                c.temperature = float(r["kw"]["tmp"]) / K_B
        elif "fill" in r["kw"]:                             # neither a material nor a fill is an empty space
            f = re.fullmatch(r"(\d+)(?:\s*\(([^)]*)\))?", r["kw"]["fill"].strip())
            c.fill = universe(int(f[1]))
            if f[2]:
                c.translation = [float(x) for x in f[2].split()]
        info[r["id"]] = r
        return c

    def lattice(r):
        s = [int(x) for x in r["expr"].split()]
        assert len(s) in (4, 6), r
        lo, hi = {}, {}
        for n in s:
            S = surfs[abs(n)]
            ax = {"x-plane": "x", "y-plane": "y", "z-plane": "z"}[S.type]
            (hi if n < 0 else lo)[ax] = getattr(S, ax + "0")
        axes = [a for a in "xyz" if a in lo]
        pitch = [hi[a] - lo[a] for a in axes]
        for a in axes:
            assert abs(hi[a] + lo[a]) < 1e-6, "lattice element off centre"
        L = openmc.RectLattice(name=r["note"])
        f = r["kw"]["fill"].split()
        if len(f) == 1:
            fill = universe(int(f[0]))
            L.pitch, L.lower_left, L.outer = pitch, [-p / 2 for p in pitch], fill
            L.universes = [[fill]] if len(axes) == 2 else [[[fill]]]
            return L
        rng = [tuple(int(x) for x in q.split(":")) for q in f[:3]]
        seq = []
        for q in f[3:]:
            m = re.fullmatch(r"(\d*)[rR]", q)
            seq += [seq[-1]] * int(m[1] or 1) if m else [int(q)]
        nx, ny, nz = [b - a + 1 for a, b in rng]
        assert len(seq) == nx * ny * nz and nz == 1, (len(seq), nx, ny, nz)
        L.pitch = pitch[:2]
        L.lower_left = [rng[0][0] * pitch[0] - pitch[0] / 2, rng[1][0] * pitch[1] - pitch[1] / 2]
        L.universes = [[universe(seq[j * nx + i]) for i in range(nx)] for j in reversed(range(ny))]
        return L

    root = openmc.Universe(universe_id=1)
    for r in rows:
        if "u" not in r["kw"]:
            root.add_cell(cell(r))
    geo = openmc.Geometry(root)
    model = openmc.Model(geometry=geo, materials=openmc.Materials(mats.values()))
    pts = run["ksrc"]
    pts = [tuple(pts[i:i + 3]) for i in range(0, len(pts), 3)]
    model.settings.source = [openmc.Source(space=openmc.stats.Point(p), energy=openmc.stats.Watt(), strength=1 / len(pts)) for p in pts]
    model.settings.temperature = {"method": "interpolation", "default": 293.6, "tolerance": 60.0, "range": (290.0, 1250.0)}
    return model, info, run
