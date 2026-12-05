"""Engineering offices, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.engineering). Priya's bench, the fuel desk,
the pin-cell drawing, the whiteboard, the cabinet, the chair, the lamp, the poster and the plant
stay on their stamps, at the old sizes and places. The north glass is the lake, not a face.
The hall door and the maintenance door sit in their collision strips only.

No image model. Every pixel is hand-painted.

    python3 tools/roomkit/engineering_candy.py
"""
import os, json
from PIL import Image
from materials import finish_shell, restep_image, paint_ramp, shadow_under, allow_set, RAMPS

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("ENG_OUT", f"{REPO}/public/art/rooms/engineering")
RW, RH = 352, 256
OL = (0x3B, 0x23, 0x18)

# Honey ramp. Same family as the café wainscot, control, and the corridor. Objects stay on PAL.
WALL, WALL_D, WALL_L = "#b06a3c", "#9a5832", "#c88050"
TRIM, TRIM_D = "#f0dcb8", "#c8a878"
FLOOR, FLOOR_D = "#e6d0aa", "#d4b88e"
SKIRT = "#8a5a38"

# The lake glass, left of the hall door (the door owns x144–208, y0–16).
GLASS = (56, 12, 68, 18)

ALLOW = {
    "#b06a3c", "#9a5832", "#c88050", "#f0dcb8", "#c8a878", "#e6d0aa", "#d4b88e", "#8a5a38",
    "#fff8e4", "#3b2318",
    "#f3e6d0", "#dcc8aa", "#b5a48c", "#8a7864", "#c4783a", "#e8a860", "#8a4820",
    "#6b8f71", "#8cb094", "#3d5c44", "#16110d", "#3d5c66", "#5a7a84", "#243840",
    "#c9a227", "#e8c450", "#6a4a32", "#4a3424", "#3a2818", "#8a6242", "#b85c4a",
    "#6a9aaa", "#2a221b",
}

def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

class C:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.p = self.im.load()
    def px(self, x, y, c, a=255):
        x, y = int(x), int(y)
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        rgb = hx(c) if isinstance(c, str) else c[:3]
        if a >= 255:
            self.p[x, y] = rgb + (255,)
        else:
            o = self.p[x, y]
            if o[3] == 0:
                self.p[x, y] = rgb + (a,)
            else:
                self.p[x, y] = rgb + (max(o[3], a),)
    def top(self, x, y, c, a):
        x, y = int(x), int(y)
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        if self.p[x, y][3] >= a:
            return
        rgb = hx(c) if isinstance(c, str) else c[:3]
        self.p[x, y] = rgb + (a,)
    def r(self, x, y, w, h, c, a=255):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.px(xx, yy, c, a)
    def box(self, x, y, w, h, fill, edge=OL):
        self.r(x, y, w, h, edge)
        if w > 2 and h > 2:
            self.r(x + 1, y + 1, w - 2, h - 2, fill)
    def ellipse_top(self, cx, cy, rx, ry, c, a):
        if rx < 1 or ry < 1:
            return
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                if ((x - cx + 0.5) / rx) ** 2 + ((y - cy + 0.5) / ry) ** 2 <= 1:
                    self.top(x, y, c, a)

G = {
    "A": ["010", "101", "111", "101", "101"], "B": ["110", "101", "110", "101", "110"],
    "C": ["011", "100", "100", "100", "011"], "D": ["110", "101", "101", "101", "110"],
    "E": ["111", "100", "110", "100", "111"], "F": ["111", "100", "110", "100", "100"],
    "G": ["011", "100", "101", "101", "011"], "H": ["101", "101", "111", "101", "101"],
    "I": ["111", "010", "010", "010", "111"], "K": ["101", "110", "100", "110", "101"],
    "L": ["100", "100", "100", "100", "111"], "M": ["101", "111", "101", "101", "101"],
    "N": ["110", "101", "101", "101", "101"], "O": ["010", "101", "101", "101", "010"],
    "P": ["110", "101", "110", "100", "100"], "R": ["110", "101", "110", "101", "101"],
    "S": ["011", "100", "010", "001", "110"], "T": ["111", "010", "010", "010", "010"],
    "U": ["101", "101", "101", "101", "011"], "V": ["101", "101", "101", "101", "010"],
    "W": ["101", "101", "101", "111", "101"], "Y": ["101", "101", "010", "010", "010"],
    " ": ["000", "000", "000", "000", "000"],
}

def text3(c, x, y, txt, col):
    for ch in txt:
        g = G.get(ch, G[" "])
        for yy, row in enumerate(g):
            for xx, bit in enumerate(row):
                if bit == "1":
                    c.px(x + xx, y + yy, col)
        x += 4

def lake(c, x, y, w, h):
    """A wood window onto the lake. One cloud bar, a shore, water. Not a face."""
    c.r(x - 2, y - 1, w + 4, h + 4, "#3b2318")
    c.r(x - 1, y, w + 2, h + 2, "#6a4a32")
    c.r(x, y + 1, w, h, TRIM)
    gx, gy, gw, gh = GLASS
    c.r(gx, gy, gw, gh, "#6a9aaa")
    c.r(gx + 6, gy + 3, 18, 3, "#fff8e4")
    c.r(gx, gy + 8, gw, 3, "#6b8f71")
    c.r(gx, gy + 11, gw, gh - 11, "#5a7a84")
    c.r(gx + 4, gy + 14, gw - 10, 1, "#6a9aaa")
    c.r(gx + gw // 2, gy, 2, gh, TRIM)
    c.r(gx, gy + 8, gw, 2, TRIM)
    c.r(x - 3, y + h + 2, w + 6, 3, TRIM)
    c.r(x - 3, y + h + 2, w + 6, 1, "#fff8e4")

def shell():
    c = C(RW, RH)
    for y in range(0, 46):
        for x in range(RW):
            stile = (x % 26) < 2
            band = (y // 8) % 2
            c.px(x, y, WALL_D if stile else WALL_L if band else WALL)
    c.r(0, 0, RW, 2, "#6a4a32")
    # Cable tray, broken across the hall door.
    c.box(0, 2, 140, 5, "#3d5c66")
    c.box(212, 2, RW - 212, 5, "#3d5c66")
    c.r(0, 3, 140, 1, "#5a7a84")
    c.r(212, 3, RW - 212, 1, "#5a7a84")
    for x in list(range(8, 132, 16)) + list(range(220, RW - 8, 16)):
        c.r(x, 4, 5, 2, "#243840")
    for x0 in (16, 228, 300):
        c.box(x0, 8, 18, 7, "#f3e6d0")
        c.r(x0 + 2, 10, 14, 3, "#fff8e4")
        c.r(x0 + 7, 15, 4, 2, "#6a4a32")
    lake(c, 52, 8, 80, 26)
    # Hall door, the top strip only.
    c.box(144, 0, 64, 16, "#6a4a32")
    c.r(148, 2, 56, 12, "#3a2818")
    c.r(174, 6, 4, 4, "#c9a227")
    text3(c, 152, 5, "HALL", "#f3e6d0")
    c.r(0, 44, RW, 2, TRIM)
    c.r(0, 46, RW, 8, WALL_L)
    c.r(0, 54, RW, 12, SKIRT)
    c.r(0, 64, RW, 2, "#6a4a32")
    text3(c, 216, 50, "MAINT", "#f3e6d0")
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            c.px(x, y, FLOOR if tile else FLOOR_D)
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#6a4a32")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#6a4a32")
    # A flat rug under the chair. The chair itself is not a solid.
    c.r(88, 168, 48, 28, TRIM_D)
    c.r(88, 168, 48, 2, "#6a4a32")
    c.r(88, 194, 48, 2, "#6a4a32")
    # Maintenance door, the right column only.
    c.box(336, 96, 16, 64, "#3d5c66")
    c.r(338, 100, 12, 56, "#243840")
    c.r(341, 108, 6, 10, "#5a7a84")
    c.r(342, 126, 4, 4, "#c9a227")
    # Cloth under the chair, a chalk card, cork, a rose mat. The lake glass and both doors stay.
    finish_shell(c, (88, 168, 48, 28), (160, 28, 24, 12), (8, 48, 26, 12), (250, 200, 20, 14))
    shadow_under(c, 66, 144, 60, 4)
    shadow_under(c, 194, 144, 60, 4)
    shadow_under(c, 18, 128, 30, 4)
    shadow_under(c, 305, 96, 28, 4)
    shadow_under(c, 290, 190, 28, 4)
    return c

def poster():
    """A pencil and a sheet. No face."""
    c = C(28, 28)
    c.box(0, 0, 28, 28, "#dcc8aa")
    c.r(4, 4, 14, 18, "#f3e6d0")
    c.r(6, 7, 10, 1, "#5a7a84")
    c.r(6, 10, 8, 1, "#5a7a84")
    c.r(6, 13, 10, 1, "#5a7a84")
    c.r(16, 6, 3, 16, "#c9a227")
    c.r(17, 4, 1, 3, "#3a2818")
    c.r(15, 20, 5, 2, "#e8a860")
    return c

def whiteboard():
    """The wall board. A three-step line, not a procedure and not a face."""
    c = C(64, 32)
    c.box(0, 0, 64, 32, "#f3e6d0")
    c.r(2, 2, 60, 3, "#e8c450")
    c.r(6, 10, 1, 16, "#16110d")
    c.r(6, 25, 30, 1, "#16110d")
    c.r(8, 22, 8, 2, "#5a7a84")
    c.r(16, 17, 8, 2, "#c4783a")
    c.r(24, 12, 8, 2, "#b85c4a")
    text3(c, 40, 12, "DT", "#16110d")
    c.r(40, 22, 16, 3, "#3d5c66")
    c.r(42, 23, 3, 1, "#b85c4a")
    c.r(47, 23, 3, 1, "#6b8f71")
    c.r(52, 23, 3, 1, "#16110d")
    return c

def plant():
    c = C(34, 44)
    c.box(8, 28, 18, 14, "#c4783a")
    c.r(10, 30, 14, 3, "#e8a860")
    c.r(14, 22, 6, 8, "#6b8f71")
    c.box(4, 10, 12, 14, "#3d5c44")
    c.box(16, 6, 14, 16, "#6b8f71")
    c.r(18, 8, 8, 4, "#8cb094")
    c.box(8, 14, 8, 10, "#2a221b")
    c.r(10, 16, 4, 3, "#6b8f71")
    return c

def cabinet():
    c = C(34, 50)
    c.box(0, 0, 34, 50, "#3d5c66")
    c.r(2, 2, 30, 3, "#5a7a84")
    c.r(4, 8, 26, 10, "#dcc8aa")
    c.r(6, 10, 16, 1, "#5a7a84")
    c.r(6, 13, 12, 1, "#5a7a84")
    c.r(4, 20, 26, 12, "#2a221b")
    c.r(4, 34, 26, 12, "#243840")
    c.px(28, 24, "#c9a227")
    c.px(28, 38, "#c9a227")
    return c

def desk():
    """Fuel desk. A sheet and a small grid. The mug sits on the top."""
    c = C(66, 54)
    c.r(8, 4, 22, 16, "#f3e6d0")
    c.r(10, 6, 14, 1, "#5a7a84")
    c.r(10, 9, 10, 1, "#5a7a84")
    c.r(10, 12, 12, 1, "#c4783a")
    c.r(34, 6, 16, 14, "#2a221b")
    for i in range(3):
        for j in range(3):
            c.r(36 + i * 4, 8 + j * 4, 3, 3, "#c9a227" if (i + j) % 2 == 0 else "#6b8f71")
    c.box(52, 2, 8, 8, "#f3e6d0")
    c.r(54, 4, 4, 3, "#6a4a32")
    c.box(2, 18, 62, 10, "#6a4a32")
    c.r(4, 20, 58, 3, "#c8a878")
    # Two rolled drawings on the top. Inside the desk's stand-off, not out on the floor.
    c.box(10, 21, 16, 5, "#f3e6d0")
    c.r(10, 21, 3, 5, "#6a4a32")
    c.r(23, 21, 3, 5, "#8a6242")
    c.r(14, 23, 8, 1, "#c8a878")
    c.box(28, 22, 12, 4, "#dcc8aa")
    c.r(28, 22, 3, 4, "#6a4a32")
    c.r(37, 22, 3, 4, "#8a6242")
    # Drafting lamp: shade over the front of the top, base on it.
    c.box(42, 20, 14, 6, "#f3e6d0")
    c.r(44, 22, 10, 2, "#fff8e4")
    c.r(48, 26, 2, 6, "#3a2818")
    c.box(44, 30, 10, 4, "#3d5c66")
    c.r(6, 28, 5, 24, "#3a2818")
    c.r(55, 28, 5, 24, "#3a2818")
    c.r(16, 36, 34, 10, "#4a3424")
    # Parts bin in the desk's solid, between the legs.
    c.box(22, 38, 18, 14, "#4a3424")
    c.r(24, 40, 14, 5, "#2a221b")
    c.r(26, 41, 3, 3, "#c9a227")
    c.r(31, 41, 3, 3, "#5a7a84")
    c.r(26, 46, 10, 3, "#c4783a")
    return c

def bench():
    """Priya's bench. Two gauges and a hot line over a cold line. Not the live schematic."""
    c = C(66, 52)
    c.box(6, 2, 16, 16, "#2a221b")
    c.r(9, 5, 10, 10, "#243840")
    c.r(13, 6, 2, 7, "#c9a227")
    c.box(26, 2, 16, 16, "#2a221b")
    c.r(29, 5, 10, 10, "#243840")
    c.r(33, 6, 2, 7, "#8cb094")
    c.r(46, 4, 16, 14, "#f3e6d0")
    c.r(48, 7, 10, 2, "#b85c4a")
    c.r(48, 12, 10, 2, "#5a7a84")
    c.box(2, 18, 62, 10, "#3d5c66")
    c.r(4, 20, 58, 3, "#5a7a84")
    c.r(6, 28, 5, 22, "#3a2818")
    c.r(55, 28, 5, 22, "#3a2818")
    c.r(30, 28, 4, 14, "#243840")
    return c

def prints():
    """The pin-cell sheet. A ring and a centre. Not a face."""
    c = C(32, 32)
    c.box(0, 0, 32, 32, "#f3e6d0")
    c.r(6, 6, 20, 20, "#2a221b")
    c.r(9, 8, 14, 16, "#6a9aaa")
    c.r(12, 11, 8, 10, "#c9a227")
    c.r(14, 14, 4, 4, "#b85c4a")
    return c

def chair():
    c = C(29, 30)
    c.box(6, 0, 17, 12, "#6a4a32")
    c.r(8, 2, 13, 3, "#8a6242")
    c.box(4, 12, 21, 6, "#c4783a")
    c.r(6, 18, 3, 10, "#3a2818")
    c.r(20, 18, 3, 10, "#3a2818")
    c.r(10, 20, 9, 2, "#6a4a32")
    return c

def lamp():
    c = C(25, 37)
    c.r(11, 0, 3, 16, "#3a2818")
    c.r(12, 0, 1, 16, "#6a4a32")
    c.box(4, 14, 17, 10, "#f3e6d0")
    c.r(6, 16, 13, 4, "#fff8e4")
    c.r(8, 26, 3, 9, "#6a4a32")
    c.r(14, 26, 3, 9, "#6a4a32")
    return c

def punch(im, x, y, w, h):
    p = im.load()
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < im.width and 0 <= yy < im.height:
                r, g, b, a = p[xx, yy]
                p[xx, yy] = (r, g, b, 0)

def lamps():
    """Flat steps. Floor pools stay at 22 and 40. The lake glass is punched."""
    L = C(RW, RH)
    for cx in (25, 237, 309):
        for rr, a in ((1.0, 22), (0.68, 40), (0.38, 64), (0.16, 86)):
            L.ellipse_top(cx, 14, max(2, round(18 * rr)), max(2, round(8 * rr)), "#ffdc98", a)
        L.ellipse_top(cx, 12, 4, 2, "#fff4c8", 110)
    # The desk lamp. Its hit is not a solid; the pool is still the lamp's.
    L.ellipse_top(144, 168, 10, 5, "#ffe8b0", 40)
    L.ellipse_top(144, 168, 5, 3, "#fff4c8", 86)
    L.ellipse_top(144, 168, 3, 2, "#fff4c8", 110)
    L.ellipse_top(148, 196, 22, 9, "#ffd088", 22)
    L.ellipse_top(148, 196, 12, 5, "#ffd088", 40)
    p = L.p
    for y in range(66, RH):
        for x in range(RW):
            r, g, b, a = p[x, y]
            if a > 40:
                p[x, y] = (r, g, b, 40)
    gx, gy, gw, gh = GLASS
    punch(L.im, gx, gy, gw, gh)
    return L.im

def window_mask():
    """The lake is outdoors. The glass is a flat step, and a short pool falls on the floor."""
    L = C(RW, RH)
    gx, gy, gw, gh = GLASS
    L.r(gx, gy, gw, gh, "#ffffff", 80)
    L.ellipse_top(gx + gw // 2, 78, 36, 10, "#ffffff", 44)
    L.ellipse_top(gx + gw // 2, 78, 18, 5, "#ffffff", 80)
    return L.im

def shade_map():
    S = Image.new("RGBA", (RW, RH), (255, 255, 255, 255))
    p = S.load()
    def mul(x, y, v):
        o = p[x, y]
        p[x, y] = (min(o[0], v[0]), min(o[1], v[1]), min(o[2], v[2]), 255)
    for y in range(RH):
        for x in range(RW):
            d = min(x, RW - 1 - x, y, RH - 1 - y)
            if d <= 2:
                mul(x, y, (232, 216, 210))
            elif d <= 6:
                mul(x, y, (246, 238, 234))
    return S

def priya(im):
    """Notes and two coffee rings on the fuel desk. Painted after the ramp, so the rings stay rings."""
    paint_ramp(im, 8, 4, 20, 14, "paper")
    ink, rose = RAMPS["ink"][3], RAMPS["rose"][1]
    p = im.p
    for cx, cy in ((16, 10), (40, 10)):
        for y in range(cy - 4, cy + 5):
            for x in range(cx - 4, cx + 5):
                d = (x - cx) ** 2 + (y - cy) ** 2
                if 7 <= d <= 13:
                    p[x, y] = rose + (255,)
                elif d == 5:
                    p[x, y] = ink + (255,)
    p[10, 6] = ink + (255,)
    p[11, 6] = ink + (255,)
    p[12, 6] = ink + (255,)
    p[10, 8] = ink + (255,)
    p[11, 8] = ink + (255,)

def check_palette(im, where):
    bad = set()
    allowed = allow_set()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if a != 255:
                bad.add(f"alpha {a}")
                continue
            col = f"#{r:02x}{g:02x}{b:02x}"
            if col not in allowed:
                bad.add(col)
    if bad:
        raise SystemExit(f"{where} off palette {sorted(bad)[:12]}")

def build():
    os.makedirs(OUT, exist_ok=True)
    sh = shell()
    check_palette(sh.im, "shell")
    stamps = [
        ("board", whiteboard(), 240, 16, 48),
        ("poster", poster(), 18, 18, 48),
        ("plant", plant(), 303, 54, 96),
        ("cabinet", cabinet(), 16, 80, 128),
        ("desk", desk(), 64, 92, 144),
        ("bench", bench(), 192, 94, 144),
        ("prints", prints(), 288, 160, 192),
        ("chair", chair(), 98, 163, 192),
        ("lamp", lamp(), 132, 156, 192),
    ]
    expect = [
        (352, 0, 64, 32),
        (352, 32, 28, 28),
        (352, 60, 34, 44),
        (352, 104, 34, 50),
        (352, 154, 66, 54),
        (418, 0, 66, 52),
        (418, 52, 32, 32),
        (418, 84, 29, 30),
        (418, 114, 25, 37),
    ]
    x, y, colw = RW, 0, 0
    placed = []
    for i, (kind, im, sx, sy, foot) in enumerate(stamps):
        restep_image(im)
        if kind == "desk":
            priya(im)
        check_palette(im.im, kind)
        w, h = im.w, im.h
        if y + h > RH:
            x += colw
            y = 0
            colw = 0
        got = (x, y, w, h)
        if got != expect[i]:
            raise SystemExit(f"stamp {kind} packed {got} expected {expect[i]}")
        placed.append(dict(kind=kind, x=sx, y=sy, foot=foot, sx=x, sy=y, sw=w, sh=h, im=im))
        y += h
        colw = max(colw, w)
    atlas = Image.new("RGBA", (x + colw, RH), (0, 0, 0, 0))
    atlas.alpha_composite(sh.im, (0, 0))
    for s in placed:
        atlas.alpha_composite(s["im"].im, (s["sx"], s["sy"]))
    px = atlas.load()
    bad = 0
    for yy in range(atlas.height):
        for xx in range(atlas.width):
            r, g, b, a = px[xx, yy]
            if a not in (0, 255):
                bad += 1
            px[xx, yy] = (r, g, b, 255 if a >= 128 else 0)
    atlas.save(f"{OUT}/candy.png")
    lm = lamps()
    alphas = {}
    q = lm.load()
    for yy in range(lm.height):
        for xx in range(lm.width):
            a = q[xx, yy][3]
            alphas[a] = alphas.get(a, 0) + 1
    if set(alphas) - {0, 22, 40, 64, 86, 110}:
        raise SystemExit(f"lamp alphas {sorted(alphas)}")
    lm.save(f"{OUT}/candy-lamps.png")
    window_mask().save(f"{OUT}/candy-window.png")
    shade_map().save(f"{OUT}/candy-shade.png")
    meta = [{k: v for k, v in s.items() if k != "im"} for s in placed]
    with open(f"{OUT}/candy.json", "w") as fh:
        json.dump(meta, fh, indent=1)
        fh.write("\n")
    print("atlas", atlas.size, "stamps", len(meta), "partial", bad, "lamps", sorted(alphas))

if __name__ == "__main__":
    build()
