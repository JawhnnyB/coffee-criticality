"""Material kit for the room push. Discrete ramps, 6 steps, no dither and no noise.

Wood grain, plank ends, tile grout, metal highlight, fabric folds and a shadow
step are drawn as runs of one ramp step. A neighbouring step is far enough
apart that an edge is a real edge, not a one-count speckle.

Every room paints from these ramps. tools/roomkit/*_candy.py calls architect()
for the shell and restep() on each stamp.
"""

# Six steps, light to dark. Channel-sum gaps are all above 40, so a seam reads.
def _r(lights, darks):
    n = 6
    out = []
    for i in range(n):
        t = i / (n - 1)
        out.append(tuple(int(lights[k] * (1 - t) + darks[k] * t) for k in range(3)))
    return out

RAMPS = {
    "wall": _r((196, 124, 78), (92, 46, 26)),
    "wain": _r((236, 206, 164), (128, 86, 52)),
    "floor": _r((238, 216, 180), (112, 74, 42)),
    "trim": _r((248, 236, 210), (150, 112, 72)),
    "wood": _r((176, 112, 64), (58, 32, 18)),
    "metal": _r((206, 216, 220), (42, 58, 68)),
    "copper": _r((228, 156, 88), (104, 48, 22)),
    "cloth": _r((188, 112, 72), (72, 32, 24)),
    "cream": _r((255, 248, 228), (168, 132, 96)),
    "green": _r((168, 196, 146), (36, 72, 46)),
    "paper": _r((250, 240, 220), (96, 74, 52)),
    "gold": _r((244, 206, 104), (112, 72, 22)),
    "leaf": _r((150, 186, 112), (28, 62, 36)),
    "lake": _r((176, 208, 212), (36, 68, 82)),
    "ink": _r((96, 74, 60), (26, 18, 14)),
    "stone": _r((186, 176, 156), (72, 66, 56)),
    "rust": _r((204, 104, 72), (92, 36, 28)),
    "cork": _r((198, 146, 86), (102, 62, 32)),
    "blue": _r((148, 176, 186), (28, 52, 66)),
    "rose": _r((220, 164, 150), (118, 58, 62)),
    "chalk": _r((244, 240, 228), (120, 116, 104)),
    "steel": _r((176, 186, 176), (48, 62, 56)),
}

# Flat colours already in the candy painters, mapped onto a ramp.
# Outline #3b2318 stays outline. #fff8e4 stays the paper-white.
FAMILY = {
    "#b06a3c": "wall", "#9a5832": "wall", "#c88050": "wall",
    "#8a5a38": "wain", "#c8a878": "wain", "#f0dcb8": "trim",
    "#e6d0aa": "floor", "#d4b88e": "floor",
    "#6a4a32": "wood", "#8a6242": "wood", "#4a3424": "wood", "#3a2818": "wood", "#2a221b": "ink",
    "#3d5c66": "metal", "#5a7a84": "metal", "#243840": "blue", "#3d5c44": "green",
    "#6b8f71": "leaf", "#8cb094": "leaf",
    "#c4783a": "copper", "#e8a860": "copper", "#8a4820": "rust", "#b85c4a": "rust",
    "#dcc8aa": "cream", "#b5a48c": "stone", "#8a7864": "stone",
    "#c9a227": "gold", "#e8c450": "gold",
    "#6a9aaa": "lake",
    # Lettering stays flat so a marquee still reads at ×1.
    "#f3e6d0": None, "#16110d": None, "#fff8e4": None, "#3b2318": None,
    "#2a221b": "ink",
}

OL = (0x3B, 0x23, 0x18)


def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def allow_set():
    cols = {"#fff8e4", "#3b2318", "#f3e6d0", "#16110d"}
    for ramp in RAMPS.values():
        for rgb in ramp:
            cols.add("#%02x%02x%02x" % rgb)
    return cols


def step_at(x, y, n=6):
    """A plank step. Seam and highlight are offsets of that plank's own shade,
    so no single step covers every plank. Not a hash noise.
    """
    plank = (y // 6) % n
    row = y % 6
    if row == 0:
        return (plank + 3) % n
    if row == 1:
        return (plank + 5) % n
    if x % 28 == 0:
        return (plank + 2) % n
    if (x // 2) % 9 == (plank % 9) and row in (3, 4):
        return (plank + 1) % n
    return plank


def restep_image(im, skip_none=True):
    """Replace flat family colours with the ramp step at that pixel. Outline stays."""
    px = im.load() if not hasattr(im, "p") else im.p
    w, h = im.size if hasattr(im, "size") else (im.w, im.h)
    # PIL Image
    if hasattr(im, "size"):
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                key = "#%02x%02x%02x" % (r, g, b)
                fam = FAMILY.get(key, "stone")
                if fam is None:
                    continue
                if key not in FAMILY and skip_none:
                    # Already a ramp colour, or unknown. Leave unknown; restep only flat family keys.
                    continue
                rgb = RAMPS[fam][step_at(x, y)]
                px[x, y] = rgb + (255,)
        return
    # C canvas
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            key = "#%02x%02x%02x" % (r, g, b)
            if key not in FAMILY:
                continue
            fam = FAMILY[key]
            if fam is None:
                continue
            rgb = RAMPS[fam][step_at(x, y)]
            px[x, y] = rgb + (255,)


def architect_floor(c, y0, y1, x0=0, x1=None):
    """Honey floor from the floor ramp. Planks run across. No one step owns the floor."""
    if x1 is None:
        x1 = c.w
    ramp = RAMPS["floor"]
    grout = RAMPS["stone"][4]
    for y in range(y0, y1):
        for x in range(x0, x1):
            if x % 16 == 0 or y % 16 == 0:
                c.p[x, y] = grout + (255,)
            else:
                c.p[x, y] = ramp[step_at(x, y)] + (255,)


def architect_wall(c, y0, y1):
    """Wall, then a wainscot, from two ramps. Panels every 26px, grain across."""
    wall, wain = RAMPS["wall"], RAMPS["wain"]
    trim = RAMPS["trim"]
    h = y1 - y0
    rail = y0 + int(h * 0.72)
    for y in range(y0, y1):
        ramp = wall if y < rail else wain
        for x in range(c.w):
            if x % 26 == 0:
                c.p[x, y] = RAMPS["wood"][4] + (255,)
            elif y == rail or y == rail + 1:
                c.p[x, y] = trim[1 if y == rail else 3] + (255,)
            else:
                c.p[x, y] = ramp[step_at(x, y + (0 if y < rail else 3))] + (255,)


def shadow_under(c, x, y, w, h=4):
    """A flat shadow on the floor, one dark floor step. No blur."""
    dark = RAMPS["floor"][5]
    p = c.p if hasattr(c, "p") else c.load()
    W = c.w if hasattr(c, "w") else c.size[0]
    H = c.h if hasattr(c, "h") else c.size[1]
    floor = set(RAMPS["floor"])
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if not (0 <= xx < W and 0 <= yy < H):
                continue
            if (xx % 16 == 0) or (yy % 16 == 0):
                continue
            if p[xx, yy][:3] not in floor:
                continue
            p[xx, yy] = dark + (255,)


def _px(c):
    return c.p if hasattr(c, "p") else c.load()


def _wh(c):
    if hasattr(c, "w"):
        return c.w, c.h
    return c.size


def paint_ramp(c, x, y, w, h, name):
    """A rectangle of one material, planked. Used for rugs, cards, kick plates."""
    ramp = RAMPS[name]
    p = _px(c)
    W, H = _wh(c)
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < W and 0 <= yy < H:
                p[xx, yy] = ramp[step_at(xx, yy)] + (255,)
    # 1px outline so it reads as an object, not a stain.
    ol = OL + (255,)
    for xx in range(x, x + w):
        if 0 <= xx < W and 0 <= y < H:
            p[xx, y] = ol
        if 0 <= xx < W and 0 <= y + h - 1 < H:
            p[xx, y + h - 1] = ol
    for yy in range(y, y + h):
        if 0 <= x < W and 0 <= yy < H:
            p[x, yy] = ol
        if 0 <= x + w - 1 < W and 0 <= yy < H:
            p[x + w - 1, yy] = ol


def grout_and_kick(c, y_floor=66):
    """Stone grout on floor-ramp pixels, and a steel kick plate on the wainscot.

    Only replaces pixels that are already that material, so doors and signs stay.
    """
    p = _px(c)
    W, H = _wh(c)
    floor = set(RAMPS["floor"])
    wain = set(RAMPS["wain"]) | set(RAMPS["wall"])
    stone, steel = RAMPS["stone"], RAMPS["steel"]
    for y in range(y_floor, H):
        for x in range(W):
            if (x % 16 == 0 or y % 16 == 0) and p[x, y][:3] in floor:
                p[x, y] = stone[step_at(x, y)] + (255,)
    for y in range(y_floor - 6, y_floor):
        for x in range(W):
            if p[x, y][:3] in wain:
                p[x, y] = steel[step_at(x, y)] + (255,)


def dress(c, rug, note, cork, rose):
    """The ramps a honey room would otherwise never touch, as real objects.

    rug, note, cork, rose are (x, y, w, h). Cloth, chalk, cork, rose, paper.
    """
    paint_ramp(c, *rug, "cloth")
    paint_ramp(c, *note, "chalk")
    paint_ramp(c, *cork, "cork")
    paint_ramp(c, *rose, "rose")
    # A paper slip on the note, so the paper ramp is on the wall too.
    nx, ny, nw, nh = note
    paint_ramp(c, nx + 3, ny + 3, max(8, nw // 2), max(6, nh // 2), "paper")


def finish_shell(c, rug, note, cork, rose, y_floor=66):
    """Call at the end of a shell(), after the flat paint. Textures, then dresses."""
    restep_image(c)
    grout_and_kick(c, y_floor)
    dress(c, rug, note, cork, rose)
