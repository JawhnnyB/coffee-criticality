"""Control room, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.control). Board A, the console, the chair, the cabinet,
the valve and its pipe, the doors and the interact spots stay where they are. The shell is the floor and the
walls. The furniture is stamps packed to the right of the shell, the way cafe_candy.py packs the café.

The room has no window to the sky. Its light is the board, the lamps and the ceiling panels. The glass on the
north wall looks into the reactor hall. It is painted, not a face, and it is not a light source: candy-window.png
is an empty mask so the hour does not tint that glass as outdoors.

Colours are PAL (src/game/palette.ts), the outline #3b2318, and #fff8e4 where a bulb would otherwise be white.
The image model was allowed for this set and was not used. The layout is the collision's.

    python3 tools/roomkit/control_candy.py
"""
import os, json
from PIL import Image

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("CONTROL_OUT", f"{REPO}/public/art/rooms/control")
RW, RH = 352, 256
OL = (0x3B, 0x23, 0x18)

def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

class C:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.p = self.im.load()
    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            rgb = hx(c) if isinstance(c, str) else c
            self.p[x, y] = rgb + (255,)
    def r(self, x, y, w, h, c):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.px(xx, yy, c)
    def box(self, x, y, w, h, fill, edge=OL):
        self.r(x, y, w, h, edge)
        if w > 2 and h > 2:
            self.r(x + 1, y + 1, w - 2, h - 2, fill)

def shell():
    c = C(RW, RH)
    # Wall down to the walk line (y < 66 is solid). Horizontal boards, not a barcode.
    for y in range(0, 56):
        band = (y // 8) % 2
        for x in range(RW):
            stile = (x % 88) < 2
            c.px(x, y, "#2a221b" if stile else "#3a2818" if band else "#4a3424")
    c.r(0, 0, RW, 3, "#6a4a32")
    # Three ceiling panels. Flat steps, not a glow.
    for x0 in (52, 164, 276):
        c.box(x0, 6, 32, 10, "#f3e6d0")
        c.r(x0 + 3, 8, 26, 4, "#fff8e4")
        c.r(x0 + 14, 16, 4, 4, "#6a4a32")
    # North glass into the hall: a vessel, no face. Above the walk line.
    c.box(128, 8, 96, 30, "#243840")
    c.r(168, 14, 16, 18, "#3d5c66")
    c.r(172, 16, 8, 12, "#5a7a84")
    c.r(166, 28, 20, 2, "#c9a227")
    # Chair rail and baseboard. The baseboard is the blocked strip, so it is wall, not floor.
    c.r(0, 48, RW, 2, "#dcc8aa")
    c.r(0, 50, RW, 6, "#8a6242")
    c.r(0, 56, RW, 10, "#4a3424")
    c.r(0, 64, RW, 2, "#3a2818")
    # Stone floor. Two tones, outline grout. Lighter tiles in front of Board A (the board's light).
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            near = 48 <= x <= 176 and 112 <= y <= 200
            if near:
                c.px(x, y, "#8a7864" if tile else "#4a3424")
            else:
                c.px(x, y, "#3a2818" if tile else "#2a221b")
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#3b2318")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#3b2318")
    # Hall door, south. Only the bottom row is the opening (the collision). Above that is floor.
    c.box(144, 240, 64, 16, "#4a3424")
    c.r(148, 242, 56, 12, "#243840")
    c.r(172, 246, 3, 4, "#c9a227")
    # Core door, east. Painted inside the door column so the floor to its left stays floor.
    c.box(336, 96, 16, 64, "#3d5c66")
    c.r(338, 100, 12, 56, "#243840")
    c.r(338, 126, 12, 3, "#c9a227")
    return c

def letter_a(c, x, y, col):
    rows = (
        "01110",
        "10001",
        "10001",
        "11111",
        "10001",
        "10001",
        "10001",
    )
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch == "1":
                c.px(x + dx, y + dy, col)

def board():
    c = C(96, 48)
    c.box(0, 0, 96, 48, "#2a221b")
    c.r(2, 2, 92, 3, "#3d5c66")
    c.r(2, 43, 92, 3, "#3a2818")
    letter_a(c, 8, 10, "#e8c450")
    # Indicator rows. Green is the leaf ramp, not a new neon.
    for row, y in enumerate((12, 22, 32)):
        for i in range(10):
            on = (i + row) % 3 != 0
            c.r(36 + i * 5, y, 4, 4, "#8cb094" if on else "#3d5c44")
    return c

def console():
    c = C(50, 50)
    c.box(0, 0, 50, 50, "#4a3424")
    c.r(2, 2, 46, 3, "#6a4a32")
    c.r(4, 6, 42, 20, "#243840")
    c.r(7, 9, 28, 3, "#5a7a84")
    c.r(7, 14, 16, 2, "#8cb094")
    c.r(7, 18, 22, 2, "#e8c450")
    c.r(6, 30, 38, 8, "#2a221b")
    for i in range(6):
        c.r(8 + i * 6, 32, 4, 4, "#6a4a32")
    c.r(18, 42, 14, 4, "#c4783a")
    c.r(20, 43, 10, 1, "#e8a860")
    return c

def chair():
    c = C(29, 30)
    c.box(4, 0, 21, 16, "#6a4a32")
    c.r(6, 2, 17, 3, "#8a6242")
    c.r(8, 6, 13, 6, "#4a3424")
    c.box(2, 14, 25, 8, "#4a3424")
    c.r(3, 15, 23, 2, "#6a4a32")
    c.r(6, 22, 3, 7, "#3a2818")
    c.r(20, 22, 3, 7, "#3a2818")
    return c

def cabinet():
    c = C(34, 50)
    c.box(0, 0, 34, 50, "#3d5c66")
    c.r(2, 2, 30, 3, "#5a7a84")
    c.r(4, 8, 26, 14, "#243840")
    c.r(4, 26, 26, 16, "#2a221b")
    c.px(28, 14, "#c9a227")
    c.px(28, 34, "#c9a227")
    c.r(8, 44, 18, 2, "#5a7a84")
    return c

def valve():
    c = C(14, 31)
    c.r(6, 0, 2, 31, "#5a7a84")
    c.r(5, 0, 1, 31, "#3d5c66")
    c.box(1, 8, 12, 12, "#c4783a")
    c.r(2, 9, 6, 3, "#e8a860")
    c.r(5, 11, 4, 6, "#8a4820")
    c.r(6, 2, 2, 4, "#8a4820")
    return c

def pipe():
    c = C(32, 12)
    c.box(0, 2, 32, 8, "#5a7a84")
    c.r(1, 3, 30, 2, "#3d5c66")
    c.r(1, 7, 30, 2, "#243840")
    return c

def lamp():
    c = C(25, 37)
    c.r(11, 0, 3, 18, "#3a2818")
    c.r(12, 0, 1, 18, "#6a4a32")
    c.box(4, 16, 17, 10, "#f3e6d0")
    c.r(6, 18, 13, 4, "#fff8e4")
    c.r(8, 28, 3, 8, "#6a4a32")
    c.r(14, 28, 3, 8, "#6a4a32")
    return c

def prints():
    c = C(32, 32)
    c.box(0, 0, 32, 32, "#dcc8aa")
    c.r(3, 3, 26, 2, "#f3e6d0")
    c.r(4, 8, 24, 20, "#f3e6d0")
    c.r(8, 12, 16, 1, "#5a7a84")
    c.r(8, 16, 12, 1, "#5a7a84")
    c.r(8, 20, 14, 1, "#c4783a")
    return c

def lamps():
    """Warm pools in flat steps of alpha, the same way the café's lamp map is built.
    Ceiling panels, the board, and the standing lamp. Not the hall glass."""
    L = Image.new("RGBA", (RW, RH), (0, 0, 0, 0))
    for x0 in (52, 164, 276):
        ImageDraw_rect(L, x0 - 8, 18, 48, 16, (255, 224, 160, 36))
        ImageDraw_rect(L, x0, 20, 32, 8, (255, 244, 200, 70))
    ImageDraw_rect(L, 56, 108, 112, 36, (255, 208, 136, 40))
    ImageDraw_rect(L, 72, 116, 80, 16, (255, 224, 160, 80))
    ImageDraw_rect(L, 268, 78, 56, 28, (255, 208, 136, 50))
    ImageDraw_rect(L, 276, 86, 36, 12, (255, 244, 200, 90))
    return L

def window_mask():
    """Empty on purpose. This room has no window to the sky."""
    return Image.new("RGBA", (RW, RH), (0, 0, 0, 0))

def ImageDraw_rect(im, x, y, w, h, rgba):
    p = im.load()
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < im.width and 0 <= yy < im.height:
                p[xx, yy] = rgba

def shade_map():
    S = Image.new("RGBA", (RW, RH), (255, 255, 255, 255))
    p = S.load()
    def mul(x, y, v):
        o = p[x, y]
        p[x, y] = (min(o[0], v[0]), min(o[1], v[1]), min(o[2], v[2]), 255)
    for y in range(RH):
        for x in range(RW):
            d = min(x, RW - 1 - x, y, RH - 1 - y)
            if d < 8:
                mul(x, y, (214, 196, 188))
            elif d < 18:
                mul(x, y, (236, 224, 216))
    # Under the board, the console, the chair and the cabinet.
    for y in range(124, 132):
        for x in range(64, 160):
            mul(x, y, (210, 190, 180))
        for x in range(224, 274):
            mul(x, y, (210, 190, 180))
    for y in range(174, 182):
        for x in range(96, 130):
            mul(x, y, (210, 190, 180))
    for y in range(190, 198):
        for x in range(288, 322):
            mul(x, y, (210, 190, 180))
    return S

def build():
    os.makedirs(OUT, exist_ok=True)
    sh = shell()
    stamps = [
        ("prints", prints(), 16, 16, 48),
        ("lamp", lamp(), 284, 44, 80),
        ("board", board(), 64, 80, 128),
        ("console", console(), 224, 80, 128),
        ("pipe_h", pipe(), 16, 162, 176),
        ("valve", valve(), 33, 146, 176),
        ("chair", chair(), 98, 147, 176),
        ("cabinet", cabinet(), 288, 144, 192),
    ]
    x, y, colw = RW, 0, 0
    placed = []
    for kind, im, sx, sy, foot in stamps:
        w, h = im.w, im.h
        if y + h > RH:
            x += colw
            y = 0
            colw = 0
        placed.append(dict(kind=kind, x=sx, y=sy, foot=foot, sx=x, sy=y, sw=w, sh=h, im=im))
        y += h
        colw = max(colw, w)
    atlas = Image.new("RGBA", (x + colw, RH), (0, 0, 0, 0))
    atlas.alpha_composite(sh.im, (0, 0))
    for s in placed:
        atlas.alpha_composite(s["im"].im, (s["sx"], s["sy"]))
    # Alpha is only 0 or 255 on the atlas. Lamp and window maps keep stepped alpha.
    px = atlas.load()
    for yy in range(atlas.height):
        for xx in range(atlas.width):
            r, g, b, a = px[xx, yy]
            px[xx, yy] = (r, g, b, 255 if a >= 128 else 0)
    atlas.save(f"{OUT}/candy.png")
    lamps().save(f"{OUT}/candy-lamps.png")
    window_mask().save(f"{OUT}/candy-window.png")
    shade_map().save(f"{OUT}/candy-shade.png")
    meta = [{k: v for k, v in s.items() if k != "im"} for s in placed]
    with open(f"{OUT}/candy.json", "w") as fh:
        json.dump(meta, fh, indent=1)
        fh.write("\n")
    print("atlas", atlas.size, "stamps", len(meta))
    return meta

if __name__ == "__main__":
    build()

