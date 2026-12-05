"""Break room, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.breakroom). The kettle, the couch and the
vending machine stay on their stamps, at the old sizes and places. The north glass is the lake,
not a face. The hall door and the core door sit in their collision strips only.

No image model. Every pixel is hand-painted.

    python3 tools/roomkit/breakroom_candy.py
"""
import os, json
from PIL import Image
from materials import finish_shell, restep_image, shadow_under, allow_set

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("BRK_OUT", f"{REPO}/public/art/rooms/breakroom")
RW, RH = 288, 224
OL = (0x3B, 0x23, 0x18)

WALL, WALL_D, WALL_L = "#b06a3c", "#9a5832", "#c88050"
TRIM, TRIM_D = "#f0dcb8", "#c8a878"
FLOOR, FLOOR_D = "#e6d0aa", "#d4b88e"
SKIRT = "#8a5a38"
GLASS = (100, 12, 60, 16)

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
    "A": ["010", "101", "111", "101", "101"], "C": ["011", "100", "100", "100", "011"],
    "E": ["111", "100", "110", "100", "111"], "H": ["101", "101", "111", "101", "101"],
    "L": ["100", "100", "100", "100", "111"], "O": ["010", "101", "101", "101", "010"],
    "R": ["110", "101", "110", "101", "101"],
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
    c.r(x - 2, y - 1, w + 4, h + 4, "#3b2318")
    c.r(x - 1, y, w + 2, h + 2, "#6a4a32")
    c.r(x, y + 1, w, h, TRIM)
    gx, gy, gw, gh = GLASS
    c.r(gx, gy, gw, gh, "#6a9aaa")
    c.r(gx + 6, gy + 3, 16, 3, "#fff8e4")
    c.r(gx, gy + 7, gw, 3, "#6b8f71")
    c.r(gx, gy + 10, gw, gh - 10, "#5a7a84")
    c.r(gx + 4, gy + 12, gw - 8, 1, "#6a9aaa")
    c.r(gx + gw // 2, gy, 2, gh, TRIM)
    c.r(gx, gy + 7, gw, 2, TRIM)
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
    c.box(0, 2, 96, 5, "#3d5c66")
    c.box(176, 2, 28, 5, "#3d5c66")
    c.r(0, 3, 96, 1, "#5a7a84")
    for x in (8, 28, 48, 68):
        c.r(x, 4, 5, 2, "#243840")
    for x0 in (20, 184):
        c.box(x0, 8, 18, 7, "#f3e6d0")
        c.r(x0 + 2, 10, 14, 3, "#fff8e4")
        c.r(x0 + 7, 15, 4, 2, "#6a4a32")
    lake(c, 96, 8, 72, 24)
    # Core door, the top strip only.
    c.box(208, 0, 64, 16, "#3d5c44")
    c.r(212, 2, 56, 12, "#2a221b")
    c.r(236, 6, 4, 4, "#c9a227")
    text3(c, 220, 5, "CORE", "#f3e6d0")
    c.r(0, 44, RW, 2, TRIM)
    c.r(0, 46, RW, 8, WALL_L)
    c.r(0, 54, RW, 12, SKIRT)
    c.r(0, 64, RW, 2, "#6a4a32")
    text3(c, 22, 50, "HALL", "#f3e6d0")
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            c.px(x, y, FLOOR if tile else FLOOR_D)
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#6a4a32")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#6a4a32")
    # Hall door, the left column only.
    c.box(0, 80, 16, 64, "#6a4a32")
    c.r(2, 84, 12, 56, "#3a2818")
    c.r(5, 92, 6, 10, "#8a6242")
    c.r(6, 110, 4, 4, "#c9a227")
    # Cork board, left of the window. Notes are scraps, not words. Above the HALL label.
    c.box(6, 18, 40, 26, "#8a6242")
    c.r(8, 20, 36, 22, "#c4783a")
    c.r(10, 22, 10, 8, "#f3e6d0")
    c.r(12, 24, 6, 1, "#5a7a84")
    c.r(12, 26, 4, 1, "#5a7a84")
    c.r(22, 22, 10, 8, "#fff8e4")
    c.r(24, 24, 6, 1, "#b85c4a")
    c.r(22, 32, 12, 8, "#dcc8aa")
    c.r(24, 34, 8, 1, "#6b8f71")
    c.r(34, 23, 8, 8, "#6b8f71")
    c.px(14, 22, "#b85c4a")
    c.px(26, 22, "#c9a227")
    c.px(27, 32, "#3d5c66")
    # Fridge against the wall, between the board and the lake. Ends at the walk line.
    c.box(50, 16, 38, 50, "#dcc8aa")
    c.r(52, 18, 34, 20, "#f3e6d0")
    c.r(52, 40, 34, 22, "#c8a878")
    c.r(80, 26, 2, 6, "#3a2818")
    c.r(80, 48, 2, 8, "#3a2818")
    c.r(54, 18, 30, 2, "#fff8e4")
    c.r(68, 38, 18, 2, "#3b2318")
    # Clock under the right-hand light, left of the core door's lane.
    c.box(174, 18, 16, 16, "#f3e6d0")
    c.r(181, 21, 2, 5, "#3a2818")
    c.r(181, 25, 5, 2, "#b85c4a")
    c.px(181, 25, "#c9a227")
    # Bin in the east margin. That strip is solid, so the bin is not a floor you can stand on.
    c.box(277, 184, 11, 26, "#3d5c66")
    c.r(279, 186, 7, 18, "#2a221b")
    c.r(279, 188, 7, 2, "#5a7a84")
    c.r(281, 194, 3, 3, "#c4783a")
    # Cloth on the open floor, a card under the clock, a cork coaster, a rose mat.
    # The lake, the fridge, the corkboard, the doors and the bin stay.
    finish_shell(c, (110, 164, 40, 20), (176, 36, 18, 10), (210, 188, 16, 12), (230, 168, 18, 12))
    shadow_under(c, 98, 128, 44, 4)
    shadow_under(c, 160, 160, 32, 4)
    shadow_under(c, 50, 160, 30, 4)
    return c

def kettle():
    """A table the size of the stamp, with the kettle, two mugs and Tommy's lunchbox.

    The hit is the whole stamp, so the legs are solid.
    """
    c = C(50, 43)
    c.r(3, 16, 5, 26, "#3a2818")
    c.r(42, 16, 5, 26, "#3a2818")
    c.r(4, 18, 3, 3, "#6a4a32")
    c.r(43, 18, 3, 3, "#6a4a32")
    c.box(2, 12, 46, 8, "#6a4a32")
    c.r(4, 14, 42, 2, "#c8a878")
    c.box(6, 2, 12, 11, "#3d5c66")
    c.r(8, 4, 8, 4, "#5a7a84")
    c.r(16, 6, 4, 2, "#243840")
    c.r(10, 1, 3, 2, "#2a221b")
    c.box(20, 6, 6, 6, "#f3e6d0")
    c.r(21, 7, 4, 2, "#6a4a32")
    c.box(28, 6, 6, 6, "#c4783a")
    c.r(29, 7, 4, 2, "#f3e6d0")
    c.box(36, 4, 12, 8, "#c9a227")
    c.r(38, 6, 8, 2, "#e8c450")
    c.r(41, 5, 2, 2, "#3a2818")
    return c

def assert_unstodable(c, origin, solid, where):
    ox, oy = origin
    rx, ry, rw, rh = solid
    bad = []
    for y in range(c.h):
        for x in range(c.w):
            if c.p[x, y][3] == 0:
                continue
            wx, wy = ox + x, oy + y
            nx = min(max(wx, rx), rx + rw)
            ny = min(max(wy, ry), ry + rh)
            dx, dy = wx - nx, wy - ny
            if dx * dx + dy * dy >= 81:
                bad.append((wx, wy))
    if bad:
        raise SystemExit(f"{where} paintable outside the hit, first {bad[:8]}")

def couch():
    """Back, arms, two cushions. The stamp sits inside the couch hit."""
    c = C(36, 34)
    c.box(0, 0, 36, 12, "#6a4a32")
    c.r(2, 2, 32, 3, "#8a6242")
    c.r(2, 6, 32, 4, "#4a3424")
    c.box(0, 10, 8, 16, "#6a4a32")
    c.box(28, 10, 8, 16, "#6a4a32")
    c.r(2, 12, 4, 4, "#8a6242")
    c.r(30, 12, 4, 4, "#8a6242")
    c.box(6, 12, 24, 14, "#8a4820")
    c.box(8, 14, 9, 10, "#dcc8aa")
    c.r(9, 15, 7, 2, "#f3e6d0")
    c.box(19, 14, 9, 10, "#e8a860")
    c.r(20, 15, 7, 2, "#f0dcb8")
    c.r(6, 26, 24, 3, "#4a3424")
    c.r(8, 28, 4, 5, "#3a2818")
    c.r(24, 28, 4, 5, "#3a2818")
    # Native couch is 48×24, bottom-centred in t(10, 8, 2, 2) → world (152, 136, 48, 24).
    assert_unstodable(c, (158, 128), (152, 136, 48, 24), "couch")
    return c

def vending():
    """Snacks behind glass. No brand."""
    c = C(34, 34)
    c.box(2, 0, 30, 34, "#3d5c66")
    c.r(5, 3, 24, 14, "#2a221b")
    c.r(7, 5, 6, 4, "#c4783a")
    c.r(15, 5, 6, 4, "#c9a227")
    c.r(23, 5, 4, 4, "#6b8f71")
    c.r(7, 11, 6, 4, "#b85c4a")
    c.r(15, 11, 6, 4, "#f3e6d0")
    c.r(23, 11, 4, 4, "#5a7a84")
    c.r(6, 19, 22, 4, "#243840")
    c.r(8, 25, 5, 4, "#c9a227")
    c.r(16, 25, 5, 4, "#5a7a84")
    return c

def punch(im, x, y, w, h):
    p = im.load()
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < im.width and 0 <= yy < im.height:
                r, g, b, a = p[xx, yy]
                p[xx, yy] = (r, g, b, 0)

def lamps():
    L = C(RW, RH)
    for cx in (29, 193):
        for rr, a in ((1.0, 22), (0.68, 40), (0.38, 64), (0.16, 86)):
            L.ellipse_top(cx, 14, max(2, round(18 * rr)), max(2, round(8 * rr)), "#ffdc98", a)
        L.ellipse_top(cx, 12, 4, 2, "#fff4c8", 110)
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
    L = C(RW, RH)
    gx, gy, gw, gh = GLASS
    L.r(gx, gy, gw, gh, "#ffffff", 80)
    L.ellipse_top(gx + gw // 2, 72, 32, 10, "#ffffff", 44)
    L.ellipse_top(gx + gw // 2, 72, 16, 5, "#ffffff", 80)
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
        ("kettle", kettle(), 96, 87, 128),
        ("couch", couch(), 158, 128, 160),
        ("vending", vending(), 48, 128, 160),
    ]
    expect = [
        (288, 0, 50, 43),
        (288, 43, 36, 34),
        (288, 77, 34, 34),
    ]
    x, y, colw = RW, 0, 0
    placed = []
    for i, (kind, im, sx, sy, foot) in enumerate(stamps):
        restep_image(im)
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
    for yy in range(atlas.height):
        for xx in range(atlas.width):
            r, g, b, a = px[xx, yy]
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
    print("atlas", atlas.size, "stamps", len(meta), "lamps", sorted(alphas))

if __name__ == "__main__":
    build()
