"""Mabel's parlor, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.parlor). All twelve cabinets stay stamps,
each keeping its kind, size and place, so the arcade still opens by kind. The chair stays
walkable. The café door sits in the north collision strip only. No window to the sky.

No image model. Every pixel is hand-painted.

    python3 tools/roomkit/parlor_candy.py
"""
import os, json
from PIL import Image
from materials import finish_shell, restep_image, shadow_under, allow_set

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("PARLOR_OUT", f"{REPO}/public/art/rooms/parlor")
RW, RH = 384, 256
OL = (0x3B, 0x23, 0x18)

WALL, WALL_D, WALL_L = "#b06a3c", "#9a5832", "#c88050"
TRIM, TRIM_D = "#f0dcb8", "#c8a878"
FLOOR, FLOOR_D = "#e6d0aa", "#d4b88e"
SKIRT = "#8a5a38"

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
    "I": ["111", "010", "010", "010", "111"], "L": ["100", "100", "100", "100", "111"],
    "O": ["010", "101", "101", "101", "010"], "P": ["110", "101", "110", "100", "100"],
    "R": ["110", "101", "110", "101", "101"], "S": ["011", "100", "010", "001", "110"],
    "T": ["111", "010", "010", "010", "010"], "W": ["101", "101", "101", "111", "101"],
    "Y": ["101", "101", "010", "010", "010"],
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

def shell():
    c = C(RW, RH)
    for y in range(0, 46):
        for x in range(RW):
            stile = (x % 26) < 2
            band = (y // 8) % 2
            c.px(x, y, WALL_D if stile else WALL_L if band else WALL)
    c.r(0, 0, RW, 2, "#6a4a32")
    c.box(0, 2, 156, 5, "#3d5c66")
    c.box(228, 2, RW - 228, 5, "#3d5c66")
    c.r(0, 3, 156, 1, "#5a7a84")
    c.r(228, 3, RW - 228, 1, "#5a7a84")
    # A wire of bulbs, broken across the café door. Flat colour, not a glow.
    def wire(x0, x1):
        for x in range(x0, x1):
            c.px(x, 9, "#3a2818")
    def bulb(x):
        c.px(x + 3, 10, "#6a4a32")
        c.box(x, 11, 7, 6, "#c9a227")
        c.r(x + 2, 13, 3, 2, "#fff8e4")
    wire(4, 156)
    wire(228, RW - 4)
    for x in list(range(10, 146, 18)) + list(range(232, RW - 16, 18)):
        bulb(x)
    # Café door, the top strip only.
    c.box(160, 0, 64, 16, "#6a4a32")
    c.r(164, 2, 56, 12, "#3a2818")
    c.r(190, 6, 4, 4, "#c9a227")
    text3(c, 172, 5, "CAFE", "#f3e6d0")
    # Prize case on the left wall. Toys are shapes, not faces. Clear of the door lane.
    c.box(8, 18, 136, 24, "#6a4a32")
    c.r(10, 20, 132, 14, "#2a221b")
    c.r(12, 21, 36, 1, "#f3e6d0")
    c.r(10, 34, 132, 3, "#8a6242")
    c.r(18, 26, 2, 8, "#e8c450")
    c.r(16, 28, 6, 2, "#c9a227")
    c.r(16, 32, 6, 2, "#e8c450")
    c.box(28, 27, 7, 7, "#b85c4a")
    c.r(30, 29, 3, 3, "#f3e6d0")
    c.r(40, 30, 12, 3, "#5a7a84")
    c.r(44, 27, 2, 3, "#f3e6d0")
    c.box(58, 27, 8, 7, "#6b8f71")
    c.r(58, 30, 8, 1, "#c9a227")
    c.box(72, 28, 12, 5, "#c4783a")
    c.r(74, 32, 3, 2, "#2a221b")
    c.r(80, 32, 3, 2, "#2a221b")
    c.r(92, 29, 5, 2, "#e8c450")
    c.r(94, 27, 1, 6, "#e8c450")
    c.box(104, 26, 6, 8, "#f3e6d0")
    c.r(106, 28, 2, 3, "#6a4a32")
    c.box(116, 28, 8, 6, "#8cb094")
    c.r(118, 30, 4, 2, "#fff8e4")
    # Posters on the right wall, outside the door lane (the lane ends near x234).
    c.box(248, 18, 40, 24, "#f3e6d0")
    c.r(256, 26, 18, 6, "#6a9aaa")
    c.r(272, 24, 6, 4, "#5a7a84")
    c.r(252, 27, 5, 4, "#8cb094")
    c.box(296, 18, 40, 24, "#dcc8aa")
    c.r(312, 24, 8, 3, "#c9a227")
    c.r(315, 21, 2, 12, "#c9a227")
    c.r(306, 28, 20, 2, "#e8c450")
    c.box(344, 18, 32, 24, "#8a4820")
    c.r(348, 22, 24, 16, "#f3e6d0")
    c.r(352, 26, 16, 2, "#c9a227")
    c.r(352, 30, 12, 2, "#6a4a32")
    c.r(352, 34, 8, 2, "#b85c4a")
    c.r(0, 44, RW, 2, TRIM)
    c.r(0, 46, RW, 8, WALL_L)
    c.r(0, 54, RW, 12, SKIRT)
    c.r(0, 64, RW, 2, "#6a4a32")
    # Coin and ticket ledge. On the wall, above the walk line, not in the door lane.
    c.box(248, 46, 120, 16, "#6a4a32")
    c.r(250, 48, 116, 3, "#c8a878")
    c.box(256, 49, 5, 4, "#e8c450")
    c.box(264, 49, 5, 4, "#c9a227")
    c.box(272, 49, 5, 4, "#e8c450")
    c.r(286, 49, 14, 5, "#f3e6d0")
    c.r(288, 51, 10, 1, "#b85c4a")
    c.r(304, 49, 14, 5, "#dcc8aa")
    c.r(306, 51, 10, 1, "#6b8f71")
    c.box(328, 48, 28, 12, "#3d5c66")
    c.r(332, 50, 20, 4, "#2a221b")
    c.r(338, 51, 6, 2, "#c9a227")
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            c.px(x, y, FLOOR if tile else FLOOR_D)
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#6a4a32")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#6a4a32")
    # A rug under the chair. Patterned, and only floor: the chair is not a solid.
    rx, ry, rw, rh = 146, 200, 80, 42
    c.r(rx, ry, rw, rh, "#c4783a")
    c.r(rx, ry, rw, 2, "#3b2318")
    c.r(rx, ry + rh - 2, rw, 2, "#3b2318")
    c.r(rx, ry, 2, rh, "#3b2318")
    c.r(rx + rw - 2, ry, 2, rh, "#3b2318")
    c.r(rx + 4, ry + 4, rw - 8, 2, "#e8a860")
    c.r(rx + 4, ry + rh - 6, rw - 8, 2, "#e8a860")
    c.r(rx + 4, ry + 4, 2, rh - 8, "#e8a860")
    c.r(rx + rw - 6, ry + 4, 2, rh - 8, "#e8a860")
    cx, cy = rx + rw // 2, ry + rh // 2
    for yy in range(ry + 8, ry + rh - 8):
        for xx in range(rx + 8, rx + rw - 8):
            if abs(xx - cx) + abs(yy - cy) < 10:
                c.px(xx, yy, "#8a4820")
            elif (xx + yy) % 6 == 0:
                c.px(xx, yy, "#e8c450")
    # Cloth rug under the chair, Mabel's chalk card, a cork slip, a rose mat.
    # The prize case, the posters, the ticket ledge and the café door stay.
    finish_shell(c, (146, 200, 80, 42), (200, 28, 28, 12), (200, 48, 24, 12), (96, 210, 18, 12))
    for x0 in (13, 77, 141, 205, 269, 333):
        shadow_under(c, x0 + 2, 113, 34, 4)
        shadow_under(c, x0 + 2, 193, 34, 4)
    return c

def cab(word, marquee, ink, draw):
    """38×51 cabinet. The word is the marquee. draw() paints the screen, no face."""
    c = C(38, 51)
    c.box(0, 0, 38, 51, "#4a3424")
    c.r(2, 2, 34, 9, marquee)
    tw = len(word) * 4 - 1
    text3(c, 19 - tw // 2, 4, word, ink)
    c.r(4, 13, 30, 20, "#2a221b")
    draw(c)
    c.r(4, 35, 30, 12, "#243840")
    c.r(7, 38, 5, 5, "#b85c4a")
    c.r(15, 38, 5, 5, "#c9a227")
    c.r(24, 40, 7, 2, "#5a7a84")
    return c

def screen_catch(c):
    c.r(8, 18, 6, 8, "#c4783a")
    c.r(16, 16, 6, 10, "#e8a860")
    c.r(22, 22, 8, 3, "#f3e6d0")

def screen_delay(c):
    for i, h in enumerate((14, 11, 8, 6, 4, 3)):
        c.r(7 + i * 4, 30 - h, 3, h, "#8cb094" if i % 2 == 0 else "#6b8f71")

def screen_rods(c):
    for i in range(4):
        c.r(8 + i * 6, 16, 3, 14, "#5a7a84")
        c.r(8 + i * 6, 16, 3, 4, "#c9a227")

def screen_load(c):
    for i in range(3):
        for j in range(3):
            col = "#c9a227" if (i + j) % 2 == 0 else "#6b8f71"
            c.r(8 + i * 7, 16 + j * 5, 5, 4, col)

def screen_phys(c):
    c.r(10, 16, 18, 14, "#6a9aaa")
    c.r(14, 19, 10, 8, "#c9a227")
    c.r(17, 21, 4, 4, "#b85c4a")

def screen_pebble(c):
    for x, y in ((10, 18), (18, 16), (26, 18), (14, 24), (22, 24), (18, 21)):
        c.r(x, y, 4, 4, "#e8a860")

def screen_fish(c):
    c.r(10, 20, 14, 6, "#6a9aaa")
    c.r(22, 18, 6, 4, "#5a7a84")
    c.r(8, 21, 4, 4, "#8cb094")

def screen_golf(c):
    c.r(20, 16, 2, 12, "#6b8f71")
    c.r(14, 16, 6, 4, "#f3e6d0")
    c.r(10, 26, 4, 3, "#fff8e4")

def screen_bowl(c):
    c.r(12, 16, 3, 8, "#f3e6d0")
    c.r(18, 16, 3, 8, "#f3e6d0")
    c.r(24, 16, 3, 8, "#f3e6d0")
    c.r(16, 26, 6, 3, "#c4783a")

def screen_horde(c):
    c.r(8, 20, 6, 8, "#b85c4a")
    c.r(16, 18, 6, 10, "#8a4820")
    c.r(24, 20, 6, 8, "#b85c4a")

def screen_plot(c):
    c.r(8, 16, 1, 14, "#f3e6d0")
    c.r(8, 29, 18, 1, "#f3e6d0")
    c.r(10, 26, 4, 2, "#8cb094")
    c.r(14, 22, 4, 2, "#c9a227")
    c.r(18, 18, 4, 2, "#b85c4a")

def screen_board(c):
    c.r(6, 15, 26, 16, "#f3e6d0")
    c.r(9, 24, 4, 5, "#c4783a")
    c.r(15, 20, 4, 9, "#c9a227")
    c.r(21, 17, 4, 12, "#6b8f71")

def chair():
    c = C(29, 30)
    c.box(6, 0, 17, 12, "#6a4a32")
    c.r(8, 2, 13, 3, "#8a6242")
    c.box(4, 12, 21, 6, "#c4783a")
    c.r(6, 18, 3, 10, "#3a2818")
    c.r(20, 18, 3, 10, "#3a2818")
    c.r(10, 20, 9, 2, "#6a4a32")
    return c

def lamps():
    L = C(RW, RH)
    for cx in (48, 112, 272, 336):
        for rr, a in ((1.0, 22), (0.68, 40), (0.38, 64), (0.16, 86)):
            L.ellipse_top(cx, 16, max(2, round(20 * rr)), max(2, round(8 * rr)), "#ffdc98", a)
        L.ellipse_top(cx, 12, 3, 2, "#fff4c8", 110)
    # A pool down the aisle, still only the two floor steps.
    L.ellipse_top(192, 180, 28, 10, "#ffd088", 22)
    L.ellipse_top(192, 180, 14, 5, "#ffd088", 40)
    p = L.p
    for y in range(66, RH):
        for x in range(RW):
            r, g, b, a = p[x, y]
            if a > 40:
                p[x, y] = (r, g, b, 40)
    return L.im

def window_mask():
    """Empty. The parlor has no window to the sky."""
    return Image.new("RGBA", (RW, RH), (0, 0, 0, 0))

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

def verify_word(im, word, ink, x0, y0, where):
    """Read the baked letters back off the pixels. A missing glyph is a space, which is a bug."""
    rgb = hx(ink)
    rows = ["", "", "", "", ""]
    for i, ch in enumerate(word):
        if ch not in G:
            raise SystemExit(f"{where} missing glyph {ch!r}")
        g = G[ch]
        for yy, row in enumerate(g):
            bits = ""
            for xx, bit in enumerate(row):
                px = im.p[x0 + i * 4 + xx, y0 + yy]
                on = px[3] == 255 and px[:3] == rgb
                if (bit == "1") != on:
                    raise SystemExit(
                        f"{where} {word} letter {ch} at {xx},{yy}: pixel {tuple(px)} wanted {'ink' if bit == '1' else 'empty'}"
                    )
                bits += "#" if bit == "1" else "."
            rows[yy] += bits + " "
    print(f"MARQUEE {where} {word}")
    for row in rows:
        print("   " + row)

def build():
    os.makedirs(OUT, exist_ok=True)
    sh = shell()
    check_palette(sh.im, "shell")
    cabs = [
        ("cab_catch", "CATCH", "#c9a227", "#16110d", screen_catch, 13, 64, 112),
        ("cab_delay", "DELAY", "#6b8f71", "#16110d", screen_delay, 77, 64, 112),
        ("cab_rods", "RODS", "#5a7a84", "#fff8e4", screen_rods, 141, 64, 112),
        ("cab_load", "LOAD", "#c4783a", "#16110d", screen_load, 205, 64, 112),
        ("cab_phys", "PHYS", "#e8c450", "#16110d", screen_phys, 269, 64, 112),
        ("cab_pebble", "PEBBLE", "#8a4820", "#f3e6d0", screen_pebble, 333, 64, 112),
        ("cab_fish", "FISH", "#6a9aaa", "#16110d", screen_fish, 13, 144, 192),
        ("cab_golf", "GOLF", "#3d5c44", "#f3e6d0", screen_golf, 77, 144, 192),
        ("cab_bowl", "BOWL", "#8a6242", "#f3e6d0", screen_bowl, 141, 144, 192),
        ("cab_horde", "HORDE", "#b85c4a", "#16110d", screen_horde, 205, 144, 192),
        ("cab_plot", "PLOT", "#3d5c66", "#f3e6d0", screen_plot, 269, 144, 192),
        ("cab_floor", "BOARD", "#dcc8aa", "#16110d", screen_board, 333, 144, 192),
    ]
    stamps = []
    verify_word(sh, "CAFE", "#f3e6d0", 172, 5, "door")
    for kind, word, marquee, ink, draw, x, y, foot in cabs:
        im = cab(word, marquee, ink, draw)
        tw = len(word) * 4 - 1
        verify_word(im, word, ink, 19 - tw // 2, 4, kind)
        restep_image(im)
        verify_word(im, word, ink, 19 - tw // 2, 4, kind + "-ramped")
        stamps.append((kind, im, x, y, foot))
    stamps.append(("chair", chair(), 162, 211, 240))
    restep_image(stamps[-1][1])
    expect = [
        (384, 0, 38, 51), (384, 51, 38, 51), (384, 102, 38, 51), (384, 153, 38, 51), (384, 204, 38, 51),
        (422, 0, 38, 51), (422, 51, 38, 51), (422, 102, 38, 51), (422, 153, 38, 51), (422, 204, 38, 51),
        (460, 0, 38, 51), (460, 51, 38, 51), (460, 102, 29, 30),
    ]
    x, y, colw = RW, 0, 0
    placed = []
    for i, (kind, im, sx, sy, foot) in enumerate(stamps):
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
