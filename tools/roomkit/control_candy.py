"""Control room, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.control). Board A, the console, the chair, the cabinet,
the valve and its pipe, the doors and the interact spots stay where they are.

Pass 2 (owner, after the first look): the walls and floor are lifted onto a honey ramp in the café wainscot's
family, so the room is not a cave. Objects stay on PAL. A cable tray, procedure binders, a mug, panel labels
and a rug under the chair fill the empty floor. The hall glass is a wood window with mullions and a vessel,
not stacked boxes, and not a face. Lamp light is flat elliptical steps, like candy-lamps.png in the café,
kept off Board A's lamps and off the paper-log sign, and soft on the floor so it does not wash the walkers.

An image model was allowed and was used once, as a reference for that brighter room. Its picture moved the
furniture and added a person, so it was not shipped. Every pixel here is hand-painted on the collision.

    python3 tools/roomkit/control_candy.py
"""
import os, json
from PIL import Image

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("CONTROL_OUT", f"{REPO}/public/art/rooms/control")
RW, RH = 352, 256
OL = (0x3B, 0x23, 0x18)

# Honey ramp. Same family as the café wainscot (cafe_candy.py). Not PAL. Objects do not use these.
WALL, WALL_D, WALL_L = "#b06a3c", "#9a5832", "#c88050"
TRIM, TRIM_D = "#f0dcb8", "#c8a878"
FLOOR, FLOOR_D = "#e6d0aa", "#d4b88e"
SKIRT = "#8a5a38"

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
                t = a / 255
                self.p[x, y] = tuple(round(o[i] * (1 - t) + rgb[i] * t) for i in range(3)) + (max(o[3], a),)
    def r(self, x, y, w, h, c, a=255):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.px(xx, yy, c, a)
    def box(self, x, y, w, h, fill, edge=OL):
        self.r(x, y, w, h, edge)
        if w > 2 and h > 2:
            self.r(x + 1, y + 1, w - 2, h - 2, fill)
    def ellipse(self, cx, cy, rx, ry, c, a=255):
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                if ((x - cx + 0.5) / (rx + 0.01)) ** 2 + ((y - cy + 0.5) / (ry + 0.01)) ** 2 <= 1:
                    self.px(x, y, c, a)

def text3(c, x, y, txt, col):
    """3x5 caps. Signage that reads at native size, same glyphs as the café chalk."""
    G = {
        "A": ["010", "101", "111", "101", "101"], "B": ["110", "101", "110", "101", "110"],
        "C": ["011", "100", "100", "100", "011"], "E": ["111", "100", "110", "100", "111"],
        "G": ["011", "100", "101", "101", "011"], "I": ["111", "010", "010", "010", "111"],
        "L": ["100", "100", "100", "100", "111"], "O": ["010", "101", "101", "101", "010"],
        "P": ["110", "101", "110", "100", "100"], "R": ["110", "101", "110", "101", "101"],
        "1": ["010", "110", "010", "010", "111"], "4": ["101", "101", "111", "001", "001"],
        " ": ["000", "000", "000", "000", "000"],
    }
    for ch in txt:
        g = G.get(ch, G[" "])
        for yy, row in enumerate(g):
            for xx, bit in enumerate(row):
                if bit == "1":
                    c.px(x + xx, y + yy, col)
        x += 4

def shell():
    c = C(RW, RH)
    # Wall, down to the walk line. Honey boards, a stile every panel, like the café wainscot.
    for y in range(0, 46):
        for x in range(RW):
            stile = (x % 26) < 2
            band = (y // 8) % 2
            c.px(x, y, WALL_D if stile else WALL_L if band else WALL)
    c.r(0, 0, RW, 2, "#6a4a32")
    # Cable tray under the ceiling. Cables drop on the wall only, and stop before the floor.
    c.box(0, 2, RW, 5, "#3d5c66")
    c.r(0, 3, RW, 1, "#5a7a84")
    for x in range(6, RW - 4, 14):
        c.r(x, 4, 5, 2, "#243840")
    for x in (78, 248):
        c.r(x, 7, 2, 22, "#5a7a84")
        c.r(x + 1, 7, 1, 22, "#243840")
        c.px(x, 28, "#c4783a")
    # Three ceiling lamps, flanking the window. The bulbs are flat steps, not a glow.
    for x0 in (6, 248, 316):
        c.box(x0, 8, 22, 8, "#f3e6d0")
        c.r(x0 + 3, 10, 16, 4, "#fff8e4")
        c.r(x0 + 9, 16, 4, 3, "#6a4a32")
    # Hall window. A frame, two mullions, a sill, and a vessel. Not a stack of boxes, not a face.
    hall_window(c)
    # Procedure binders, on the wall between the prints and the window.
    c.box(50, 32, 64, 5, "#6a4a32")
    c.r(51, 33, 62, 1, WALL_L)
    for i, col in enumerate(("#c4783a", "#6b8f71", "#c9a227", "#3d5c66", "#8a4820")):
        c.box(52 + i * 12, 16, 10, 16, col)
        c.r(54 + i * 12, 18, 6, 3, "#f3e6d0")
    text3(c, 62, 33, "PROC", "#f3e6d0")
    # Rail and skirting. The blocked strip (y < 66) stays wall, not floor.
    c.r(0, 44, RW, 2, TRIM)
    c.r(0, 46, RW, 8, WALL_L)
    c.r(0, 54, RW, 12, SKIRT)
    c.r(0, 64, RW, 2, "#6a4a32")
    # Stone floor, lifted. Two honey tiles and a wood grout, not a black grid.
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            c.px(x, y, FLOOR if tile else FLOOR_D)
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#6a4a32")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#6a4a32")
    # Rug under the chair. Flat, so it is walked on. The chair stamp sits on top of it.
    rug(c, 78, 168, 64, 34)
    # A flat mat in front of the hall door. Not a solid.
    c.r(150, 224, 52, 10, "#3b2318")
    c.r(151, 225, 50, 8, "#6b8f71")
    c.r(151, 225, 50, 2, "#8cb094")
    # Hall door, the bottom row only. Above that is floor and the mat.
    c.box(144, 240, 64, 16, "#6a4a32")
    c.r(148, 242, 56, 12, "#3a2818")
    c.r(170, 246, 4, 4, "#c9a227")
    # Core door, inside its column, so the floor to the left stays floor.
    c.box(336, 96, 16, 64, "#5a7a84")
    c.r(338, 100, 12, 56, "#243840")
    c.r(338, 124, 12, 3, "#c9a227")
    text3(c, 304, 34, "CORE", "#f3e6d0")
    return c

def hall_window(c):
    """Wood frame, two mullions, glass, a dome-topped vessel in the middle pane, a sill."""
    x, y, w, h = 120, 4, 112, 22
    c.r(x - 2, y - 1, w + 4, h + 4, "#3b2318")
    c.r(x - 1, y, w + 2, h + 2, "#6a4a32")
    c.r(x, y + 1, w, h, TRIM)
    # glass
    gx, gy, gw, gh = x + 3, y + 3, w - 6, h - 5
    c.r(gx, gy, gw, gh, "#243840")
    # depth: a darker hall floor along the bottom of the glass
    c.r(gx, gy + gh - 3, gw, 3, "#2a221b")
    # vessel, centered. Dome, barrel, gold band, a pipe to the right. No face.
    vx = x + w // 2 - 6
    c.r(vx + 2, gy + 1, 6, 2, "#5a7a84")
    c.r(vx, gy + 3, 10, 2, "#5a7a84")
    c.r(vx - 1, gy + 5, 12, 7, "#3d5c66")
    c.r(vx, gy + 6, 3, 5, "#5a7a84")
    c.r(vx - 2, gy + 12, 14, 2, "#c9a227")
    c.r(vx + 11, gy + 7, 8, 2, "#5a7a84")
    # mullions
    for mx in (gx + 32, gx + 68):
        c.r(mx, gy, 2, gh, TRIM)
        c.r(mx + 1, gy, 1, gh, TRIM_D)
    # a crossbar
    c.r(gx, gy + 8, gw, 2, TRIM)
    # glint on the left pane, one step, not a glow
    c.r(gx + 3, gy + 2, 1, 4, "#fff8e4")
    c.px(gx + 4, gy + 2, "#fff8e4")
    # sill
    c.r(x - 6, y + h + 1, w + 12, 3, TRIM)
    c.r(x - 6, y + h + 1, w + 12, 1, "#fff8e4")
    c.r(x - 7, y + h + 1, 1, 3, "#3b2318")
    c.r(x + w + 6, y + h + 1, 1, 3, "#3b2318")
    c.r(x - 6, y + h + 4, w + 12, 1, "#6a4a32")

def rug(c, x, y, w, h):
    c.r(x, y, w, h, "#3b2318")
    c.r(x + 1, y + 1, w - 2, h - 2, TRIM)
    c.r(x + 3, y + 3, w - 6, h - 6, "#704060")
    c.r(x + 4, y + 4, w - 8, h - 8, "#8a4820")
    cx, cy = x + w // 2, y + h // 2
    c.r(cx - 1, cy - 3, 3, 7, "#c9a227")
    c.r(cx - 3, cy - 1, 7, 3, "#c9a227")
    c.px(cx, cy, TRIM)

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
    c.r(2, 2, 92, 4, "#3d5c66")
    c.r(3, 3, 90, 1, "#5a7a84")
    letter_a(c, 8, 12, "#e8c450")
    for row, y in enumerate((12, 22, 32)):
        for i in range(10):
            on = (i + row) % 3 != 0
            c.r(36 + i * 5, y, 4, 4, "#8cb094" if on else "#3d5c44")
            c.r(36 + i * 5, y, 4, 1, "#dcc8aa" if on else "#2a221b")
    c.r(4, 42, 88, 3, "#3a2818")
    return c

def console():
    c = C(50, 50)
    c.box(0, 0, 50, 50, "#4a3424")
    c.r(2, 2, 46, 3, "#6a4a32")
    c.r(4, 6, 30, 18, "#243840")
    c.r(6, 8, 18, 2, "#5a7a84")
    c.r(6, 12, 12, 2, "#8cb094")
    c.r(6, 16, 16, 2, "#e8c450")
    # coffee mug on the right of the desk, inside the stamp
    c.box(36, 8, 10, 12, "#f3e6d0")
    c.r(38, 10, 6, 3, "#8a4820")
    c.r(45, 11, 3, 4, "#dcc8aa")
    c.r(46, 12, 1, 2, "#f3e6d0")
    c.r(6, 28, 38, 8, "#2a221b")
    for i in range(5):
        c.r(8 + i * 6, 30, 4, 4, "#6a4a32")
    c.r(8, 40, 20, 4, "#c4783a")
    c.r(10, 41, 16, 1, "#e8a860")
    return c

def chair():
    c = C(29, 30)
    c.box(4, 0, 21, 16, "#6a4a32")
    c.r(6, 2, 17, 3, "#8a6242")
    c.r(8, 6, 13, 6, "#4a3424")
    c.box(2, 14, 25, 8, "#4a3424")
    c.r(3, 15, 23, 2, "#8a6242")
    c.r(6, 22, 3, 7, "#3a2818")
    c.r(20, 22, 3, 7, "#3a2818")
    return c

def cabinet():
    c = C(34, 50)
    c.box(0, 0, 34, 50, "#3d5c66")
    c.r(2, 2, 30, 3, "#5a7a84")
    c.r(4, 8, 12, 16, "#c4783a")
    c.r(17, 8, 12, 16, "#6b8f71")
    c.r(6, 10, 8, 3, "#f3e6d0")
    c.r(19, 10, 8, 3, "#f3e6d0")
    c.r(4, 28, 26, 14, "#2a221b")
    c.px(28, 14, "#c9a227")
    c.px(28, 34, "#c9a227")
    c.r(8, 44, 18, 2, "#5a7a84")
    return c

def valve():
    c = C(14, 31)
    c.r(6, 0, 2, 31, "#5a7a84")
    c.r(5, 0, 1, 31, "#3d5c66")
    c.box(1, 6, 12, 12, "#c4783a")
    c.r(2, 7, 6, 3, "#e8a860")
    c.r(5, 9, 4, 6, "#8a4820")
    text3(c, 3, 20, "14", "#f3e6d0")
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
    c.r(6, 8, 20, 18, "#f3e6d0")
    c.r(8, 16, 16, 2, "#5a7a84")
    c.r(14, 10, 2, 14, "#5a7a84")
    c.r(8, 12, 6, 2, "#c4783a")
    c.r(18, 20, 6, 2, "#c9a227")
    return c

def punch(im, x, y, w, h):
    p = im.load()
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < im.width and 0 <= yy < im.height:
                r, g, b, a = p[xx, yy]
                p[xx, yy] = (r, g, b, 0)

def lamps():
    """Flat elliptical steps, the café's lamp map, not hard rectangles.

    Cores sit on the ceiling lamps and the standing lamp's shade. Floor pools stay soft.
    Board A's lamps and the paper-log sign are punched out so the screen blend does not wash them.
    """
    L = C(RW, RH)
    for cx in (17, 259, 327):
        for rr, a in ((1.0, 22), (0.62, 40), (0.3, 78)):
            L.ellipse(cx, 12, round(16 * rr), round(7 * rr), "#ffdc98", a)
        L.ellipse(cx, 11, 5, 2, "#fff4c8", 110)
    # Standing lamp: a small core on the shade, a soft pool on the floor in front of it.
    L.ellipse(296, 64, 7, 4, "#ffe8b0", 55)
    L.ellipse(296, 64, 3, 2, "#fff4c8", 100)
    for rr, a in ((1.0, 16), (0.62, 28), (0.34, 40)):
        L.ellipse(300, 124, round(22 * rr), round(8 * rr), "#ffd088", a)
    # Light the board casts on the floor in front of it. Not on the indicator lamps.
    for rr, a in ((1.0, 14), (0.66, 26), (0.36, 38)):
        L.ellipse(112, 158, round(34 * rr), round(10 * rr), "#ffd088", a)
    # Walkers stand on the floor. Cap the pool so a body is not blown out.
    p = L.p
    for y in range(66, RH):
        for x in range(RW):
            r, g, b, a = p[x, y]
            if a > 40:
                p[x, y] = (r, g, b, 40)
    punch(L.im, 64, 80, 96, 48)     # Board A, including its lamps
    punch(L.im, 126, 24, 100, 40)   # the paper-log sign
    return L.im

def window_mask():
    """Empty on purpose. The hall window is not a window to the sky."""
    return Image.new("RGBA", (RW, RH), (0, 0, 0, 0))

def shade_map():
    S = Image.new("RGBA", (RW, RH), (255, 255, 255, 255))
    p = S.load()
    def mul(x, y, v):
        o = p[x, y]
        p[x, y] = (min(o[0], v[0]), min(o[1], v[1]), min(o[2], v[2]), 255)
    # A thin rim only. The first pass darkened 18px and crushed the room.
    for y in range(RH):
        for x in range(RW):
            d = min(x, RW - 1 - x, y, RH - 1 - y)
            if d <= 2:
                mul(x, y, (232, 216, 210))
            elif d <= 6:
                mul(x, y, (246, 238, 234))
    for y in range(126, 130):
        for x in range(64, 160):
            mul(x, y, (226, 210, 204))
        for x in range(224, 274):
            mul(x, y, (226, 210, 204))
    for y in range(176, 180):
        for x in range(96, 130):
            mul(x, y, (226, 210, 204))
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
