"""Main corridor, painted to the café's standard.

Same room, same collision (src/game/content.ts ROOMS.corridor). The lamp, the cabinet, the plant,
the two posters and the bench stay on their stamps. The bench is block:false in content, so it stays
walkable. The hall runner is drawn in code (drawHallRunner) and is not painted here. A door sits in
each exit's collision strip only: lot west, control north, engineering south, break east.

The north glass looks into control, not the sky, and not a face. candy-window.png is empty so the
daylight tint does not treat it as outdoors. Lamp light is flat steps, a stronger step replacing a
weaker one.

No image model. Every pixel is hand-painted.

    python3 tools/roomkit/corridor_candy.py
"""
import os, json
from PIL import Image
from materials import finish_shell, restep_image, shadow_under, paint_ramp

REPO = os.environ.get("CC_REPO", os.getcwd())
OUT = os.environ.get("CORRIDOR_OUT", f"{REPO}/public/art/rooms/corridor")
RW, RH = 384, 256
OL = (0x3B, 0x23, 0x18)

# Honey ramp. Same family as the café wainscot and the control room. Objects stay on PAL.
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
                self.p[x, y] = rgb + (max(o[3], a),)
    def top(self, x, y, c, a):
        """A flat light step. A stronger step replaces a weaker one. No colour blend."""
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

def text3(c, x, y, txt, col):
    G = {
        "A": ["010", "101", "111", "101", "101"], "B": ["110", "101", "110", "101", "110"],
        "C": ["011", "100", "100", "100", "011"], "E": ["111", "100", "110", "100", "111"],
        "G": ["011", "100", "101", "101", "011"], "H": ["101", "101", "111", "101", "101"],
        "K": ["101", "110", "100", "110", "101"], "L": ["100", "100", "100", "100", "111"],
        "N": ["110", "101", "101", "101", "101"], "O": ["010", "101", "101", "101", "010"],
        "R": ["110", "101", "110", "101", "101"], "T": ["111", "010", "010", "010", "010"],
        "U": ["101", "101", "101", "101", "011"],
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
    for y in range(0, 46):
        for x in range(RW):
            stile = (x % 26) < 2
            band = (y // 8) % 2
            c.px(x, y, WALL_D if stile else WALL_L if band else WALL)
    c.r(0, 0, RW, 2, "#6a4a32")
    # Cable tray under the ceiling, broken where the control door is.
    c.box(0, 2, 150, 5, "#3d5c66")
    c.box(234, 2, RW - 234, 5, "#3d5c66")
    c.r(0, 3, 150, 1, "#5a7a84")
    c.r(234, 3, RW - 234, 1, "#5a7a84")
    for x in list(range(8, 140, 16)) + list(range(246, RW - 8, 16)):
        c.r(x, 4, 5, 2, "#243840")
    # Ceiling lamps, off the control door.
    for x0 in (20, 108, 250, 332):
        c.box(x0, 8, 22, 8, "#f3e6d0")
        c.r(x0 + 3, 10, 16, 4, "#fff8e4")
        c.r(x0 + 9, 16, 4, 3, "#6a4a32")
    north_door(c)
    control_window(c)
    text3(c, 118, 22, "CTRL", "#f3e6d0")
    # Extinguisher on the wall, left of the posters. Not on the floor.
    c.box(36, 28, 10, 16, "#b85c4a")
    c.r(38, 30, 6, 4, "#f3e6d0")
    c.r(39, 24, 4, 4, "#3d5c66")
    c.r(40, 22, 2, 3, "#5a7a84")
    c.r(0, 44, RW, 2, TRIM)
    c.r(0, 46, RW, 8, WALL_L)
    c.r(0, 54, RW, 12, SKIRT)
    c.r(0, 64, RW, 2, "#6a4a32")
    # A hall plan on the wall under the right poster, where Look is answered.
    hall_plan(c, 292, 48)
    for y in range(66, RH):
        for x in range(RW):
            tile = ((x // 16) + (y // 16)) % 2
            c.px(x, y, FLOOR if tile else FLOOR_D)
    for x in range(0, RW, 16):
        c.r(x, 66, 1, RH - 66, "#6a4a32")
    for y in range(66, RH, 16):
        c.r(0, y, RW, 1, "#6a4a32")
    west_door(c)
    east_door(c)
    south_door(c)
    # Cloth runner, a chalk card, cork, a rose mat. Doors, the control glass and the hall plan stay.
    finish_shell(c, (180, 150, 56, 30), (78, 28, 26, 14), (248, 46, 28, 14), (250, 200, 22, 14))
    # A lake postcard on the wainscot, under the CTRL plate and left of the glass.
    paint_ramp(c, 130, 48, 22, 12, "lake")
    shadow_under(c, 70, 158, 20, 4)
    shadow_under(c, 290, 176, 30, 4)
    shadow_under(c, 34, 222, 26, 4)
    shadow_under(c, 100, 206, 42, 4)
    return c

def north_door(c):
    """Control door, the top strip only (t 10,0 4×1). The floor under it stays floor."""
    c.box(160, 0, 64, 16, "#6a4a32")
    c.r(164, 2, 26, 12, "#3a2818")
    c.r(194, 2, 26, 12, "#3a2818")
    c.r(190, 6, 4, 4, "#c9a227")
    # A pane in the leaf: a board, not a face.
    c.r(168, 4, 16, 8, "#243840")
    c.r(170, 6, 3, 2, "#8cb094")
    c.r(174, 6, 3, 2, "#3d5c44")
    c.r(178, 6, 3, 2, "#8cb094")

def control_window(c):
    """Wall glass under the control door. Mullions and a board. Not a face, not the sky."""
    x, y, w, h = 166, 18, 52, 20
    c.r(x - 2, y - 1, w + 4, h + 3, "#3b2318")
    c.r(x - 1, y, w + 2, h + 1, "#6a4a32")
    c.r(x, y + 1, w, h - 1, TRIM)
    gx, gy, gw, gh = x + 3, y + 3, w - 6, h - 5
    c.r(gx, gy, gw, gh, "#2a221b")
    c.r(gx + 4, gy + 3, gw - 8, 6, "#243840")
    for i in range(6):
        c.r(gx + 6 + i * 6, gy + 4, 4, 4, "#8cb094" if i % 2 == 0 else "#3d5c44")
    c.r(gx + gw // 2, gy, 2, gh, TRIM)
    c.r(gx, gy + gh // 2, gw, 2, TRIM)
    c.r(gx + 2, gy + 1, 1, 3, "#fff8e4")
    c.r(x - 4, y + h + 1, w + 8, 3, TRIM)
    c.r(x - 4, y + h + 1, w + 8, 1, "#fff8e4")

def hall_plan(c, x, y):
    """A small plan of the cross hall. The Look prompt stands under this."""
    c.box(x, y, 28, 16, "#dcc8aa")
    c.r(x + 12, y + 3, 4, 10, "#b85c4a")
    c.r(x + 4, y + 6, 20, 4, "#b85c4a")
    c.px(x + 13, y + 4, "#c9a227")
    c.px(x + 13, y + 11, "#6b8f71")
    c.px(x + 5, y + 7, "#5a7a84")
    c.px(x + 21, y + 7, "#c4783a")

def west_door(c):
    """Lot door, the left column only."""
    c.box(0, 96, 16, 64, "#3d5c66")
    c.r(2, 100, 12, 56, "#243840")
    c.r(4, 108, 8, 14, "#5a7a84")
    c.r(6, 128, 4, 4, "#c9a227")
    text3(c, 18, 50, "LOT", "#f3e6d0")

def east_door(c):
    """Break-room door, the right column only."""
    c.box(368, 96, 16, 64, "#8a4820")
    c.r(370, 100, 12, 56, "#6a4a32")
    c.r(372, 110, 8, 16, "#c4783a")
    c.r(374, 128, 4, 4, "#c9a227")
    text3(c, 332, 50, "BRK", "#f3e6d0")

def south_door(c):
    """Engineering door, the bottom row only."""
    c.box(160, 240, 64, 16, "#3d5c44")
    c.r(164, 242, 56, 12, "#2a221b")
    c.r(188, 246, 8, 4, "#6b8f71")
    c.r(170, 246, 4, 4, "#c9a227")
    text3(c, 200, 244, "ENG", "#f3e6d0")

def poster_hat():
    """Hard hat. No face."""
    c = C(28, 28)
    c.box(0, 0, 28, 28, "#dcc8aa")
    c.r(3, 3, 22, 2, "#f3e6d0")
    c.box(6, 8, 16, 12, "#c9a227")
    c.r(8, 10, 12, 3, "#e8c450")
    c.r(10, 18, 8, 3, "#6a4a32")
    c.r(4, 20, 20, 2, "#3b2318")
    return c

def poster_mark():
    """A trefoil, the plant's mark. No face."""
    c = C(28, 28)
    c.box(0, 0, 28, 28, "#dcc8aa")
    c.r(3, 3, 22, 2, "#f3e6d0")
    c.r(12, 8, 4, 8, "#c9a227")
    c.r(8, 12, 12, 4, "#c9a227")
    c.r(10, 10, 3, 3, "#e8c450")
    c.r(15, 10, 3, 3, "#e8c450")
    c.r(12, 16, 4, 4, "#8a4820")
    c.r(6, 22, 16, 2, "#3d5c66")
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

def bench():
    """A low bench. content.ts marks it block:false, so the feet can cross it."""
    c = C(50, 36)
    c.box(2, 10, 46, 10, "#6a4a32")
    c.r(4, 12, 42, 3, "#8a6242")
    c.box(4, 0, 42, 12, "#4a3424")
    c.r(6, 2, 38, 3, "#6a4a32")
    c.r(4, 20, 4, 14, "#3a2818")
    c.r(42, 20, 4, 14, "#3a2818")
    c.r(16, 22, 3, 10, "#3a2818")
    c.r(31, 22, 3, 10, "#3a2818")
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

def punch(im, x, y, w, h):
    p = im.load()
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < im.width and 0 <= yy < im.height:
                r, g, b, a = p[xx, yy]
                p[xx, yy] = (r, g, b, 0)

def lamps():
    """Flat steps. Floor pools stay at 22 and 40. The control glass is punched so it is not washed."""
    L = C(RW, RH)
    for cx in (31, 119, 261, 343):
        for rr, a in ((1.0, 22), (0.68, 40), (0.38, 64), (0.16, 86)):
            L.ellipse_top(cx, 14, max(2, round(20 * rr)), max(2, round(9 * rr)), "#ffdc98", a)
        L.ellipse_top(cx, 12, 4, 2, "#fff4c8", 110)
    # Standing lamp, left of the runner.
    L.ellipse_top(80, 140, 10, 5, "#ffe8b0", 40)
    L.ellipse_top(80, 140, 5, 3, "#fff4c8", 86)
    L.ellipse_top(80, 140, 3, 2, "#fff4c8", 110)
    L.ellipse_top(96, 176, 24, 10, "#ffd088", 22)
    L.ellipse_top(96, 176, 12, 5, "#ffd088", 40)
    p = L.p
    for y in range(66, RH):
        for x in range(RW):
            r, g, b, a = p[x, y]
            if a > 40:
                p[x, y] = (r, g, b, 40)
    punch(L.im, 164, 18, 56, 28)  # the control glass
    return L.im

def window_mask():
    """Empty on purpose. The north glass is control, not the sky."""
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

def build():
    os.makedirs(OUT, exist_ok=True)
    sh = shell()
    stamps = [
        ("poster", poster_hat(), 66, 18, 48),
        ("poster", poster_mark(), 290, 18, 48),
        ("lamp", lamp(), 68, 124, 160),
        ("cabinet", cabinet(), 288, 128, 176),
        ("bench", bench(), 96, 174, 208),
        ("plant", plant(), 31, 182, 224),
    ]
    expect = [
        (384, 0, 28, 28),
        (384, 28, 28, 28),
        (384, 56, 25, 37),
        (384, 93, 34, 50),
        (384, 143, 50, 36),
        (384, 179, 34, 44),
    ]
    x, y, colw = RW, 0, 0
    placed = []
    for i, (kind, im, sx, sy, foot) in enumerate(stamps):
        restep_image(im)
        w, h = im.w, im.h
        if y + h > RH:
            x += colw
            y = 0
            colw = 0
        placed.append(dict(kind=kind, x=sx, y=sy, foot=foot, sx=x, sy=y, sw=w, sh=h, im=im))
        got = (x, y, w, h)
        if got != expect[i]:
            raise SystemExit(f"stamp {kind} packed {got} expected {expect[i]}")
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
    lamps().save(f"{OUT}/candy-lamps.png")
    window_mask().save(f"{OUT}/candy-window.png")
    shade_map().save(f"{OUT}/candy-shade.png")
    meta = [{k: v for k, v in s.items() if k != "im"} for s in placed]
    with open(f"{OUT}/candy.json", "w") as fh:
        json.dump(meta, fh, indent=1)
        fh.write("\n")
    print("atlas", atlas.size, "stamps", len(meta), "partial", bad)
    return meta

if __name__ == "__main__":
    build()
