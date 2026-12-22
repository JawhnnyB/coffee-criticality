#!/usr/bin/env python3
"""Repaint the dark window on each parlor cabinet. The case, marquee and buttons stay.

The same picture is written twice, and they must match:
  public/art/gen/props/cab_<id>.png
  public/art/rooms/parlor/p0.png .. p11.png

The parlor the player walks through is a third copy of those windows, packed in
public/art/rooms/parlor/candy.png. Only the screen rectangle is touched there too.

    python3 tools/artkit/cab_screens.py
    python3 tools/artkit/cab_screens.py --check

No image model. Every pixel inside a window is from the screens table in
docs/STYLE-RULES.md. Ground is #100c14.
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]

# Screens table. Nothing else is allowed inside a window.
GROUND = (0x10, 0x0C, 0x14, 255)
GRID = (0x1D, 0x17, 0x24, 255)
OUTLINE = (0x8D, 0x85, 0x94, 255)
LIGHT = (0xE2, 0xDA, 0xCD, 255)
GREEN = (0x1E, 0xFF, 0x46, 255)
BLUE = (0x24, 0x5C, 0xFF, 255)
PURPLE = (0xA0, 0x32, 0xFF, 255)
RED = (0xFF, 0x1E, 0x2D, 255)
STEEL = (0xF6, 0xEF, 0xE2, 255)
ALLOWED = {GROUND, GRID, OUTLINE, LIGHT, GREEN, BLUE, PURPLE, RED, STEEL,
           (0x3F, 0x6D, 0xFF, 255), (0xE8, 0x28, 0x3C, 255),
           (0x5B, 0x55, 0x60, 255), (0x44, 0x3D, 0x49, 255), (0x2B, 0x26, 0x30, 255),
           (0xB8, 0xB0, 0xA4, 255)}

# Glass on the 38×51 prop / pN cabinets (inside the wood bezel, above the buttons).
PROP_SCREEN = (7, 12, 24, 10)
# Glass painted by tools/roomkit/parlor_candy.py cab(): c.r(4, 13, 30, 20).
CANDY_SCREEN = (4, 13, 30, 20)
# Lit panel on the LOTOTO prop. The clipboard body under it stays.
LOTOTO_SCREEN = (8, 12, 16, 16)

# kind, prop file, parlor stamp file. p11 is the BOARD cabinet.
PAIRS = [
    ("catch", "cab_catch.png", "p0.png"),
    ("delay", "cab_delay.png", "p1.png"),
    ("rods", "cab_rods.png", "p2.png"),
    ("load", "cab_load.png", "p3.png"),
    ("phys", "cab_phys.png", "p4.png"),
    ("pebble", "cab_pebble.png", "p5.png"),
    ("fish", "cab_fish.png", "p6.png"),
    ("golf", "cab_golf.png", "p7.png"),
    ("bowl", "cab_bowl.png", "p8.png"),
    ("horde", "cab_horde.png", "p9.png"),
    ("plot", "cab_plot.png", "p10.png"),
    ("board", "cab_floor.png", "p11.png"),
]

# Candy atlas stamps, same order as PAIRS. From roomAtlas.ts.
CANDY_STAMPS = [
    (384, 0), (384, 51), (384, 102), (384, 153), (384, 204),
    (422, 0), (422, 51), (422, 102), (422, 153), (422, 204),
    (460, 0), (460, 51),
]

NEED = {
    "catch": {RED, BLUE},
    "delay": {RED, GREEN},
    "rods": {LIGHT, PURPLE},
    "load": {GREEN, PURPLE, LIGHT},
    "phys": {RED, BLUE},
    "pebble": {GREEN, BLUE, PURPLE},
    "fish": {BLUE, LIGHT, GREEN},
    "golf": {GREEN, LIGHT, RED},
    "bowl": {LIGHT, PURPLE},
    "horde": {LIGHT, RED},
    "plot": {GREEN, RED},
    "board": {LIGHT, RED},
}


class Win:
    def __init__(self, im, rect):
        self.px = im.load()
        self.x, self.y, self.w, self.h = rect

    def put(self, x, y, col):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[self.x + x, self.y + y] = col

    def fill(self, col=GROUND):
        for y in range(self.h):
            for x in range(self.w):
                self.put(x, y, col)

    def r(self, x, y, w, h, col):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.put(xx, yy, col)

    def disc(self, cx, cy, rad, col):
        r2 = rad * rad
        for dy in range(-rad, rad + 1):
            for dx in range(-rad, rad + 1):
                if dx * dx + dy * dy <= r2:
                    self.put(cx + dx, cy + dy, col)

    def colors(self):
        found = set()
        for y in range(self.h):
            for x in range(self.w):
                found.add(self.px[self.x + x, self.y + y])
        return found


def draw_catch(g):
    """Nine switches. Eight down in blue, the top-middle one up in red."""
    g.fill()
    cols, rows = 3, 3
    gap = 1 if g.w >= 28 else 0
    cw = (g.w - gap * (cols + 1)) // cols
    ch = (g.h - gap * (rows + 1)) // rows
    for r in range(rows):
        for c in range(cols):
            x = gap + c * (cw + gap)
            y = gap + r * (ch + gap)
            g.r(x, y, cw, ch, OUTLINE)
            up = r == 0 and c == 1
            lever = max(1, ch // 3)
            if up:
                g.r(x + 1, y + 1, max(1, cw - 2), lever, RED)
            else:
                g.r(x + 1, y + ch - 1 - lever, max(1, cw - 2), lever, BLUE)


def draw_delay(g):
    """A rising red curve over a flat green line."""
    g.fill()
    base = g.h - 2
    g.r(1, base, g.w - 2, 1, GREEN)
    span = max(1, base - 2)
    for i in range(1, g.w - 1):
        t = (i - 1) / max(1, g.w - 3)
        yy = base - 1 - int(t * t * span)
        g.put(i, yy, RED)
        if yy + 1 < base:
            g.put(i, yy + 1, RED)


def draw_rods(g):
    """Five light rods at different depths over a purple core."""
    g.fill()
    core_y = g.h // 2
    g.r(1, core_y, g.w - 2, g.h - core_y - 1, PURPLE)
    depths = (0.35, 0.75, 0.5, 0.95, 0.28)
    n = 5
    gap = 1
    rw = max(1, (g.w - 2 - gap * (n + 1)) // n)
    for i, d in enumerate(depths):
        x = 1 + gap + i * (rw + gap)
        rh = max(2, int(d * (g.h - 2)))
        g.r(x, 1, rw, rh, STEEL)
        g.r(x, 1, max(1, rw // 2), rh, LIGHT)


def draw_load(g):
    """Two bars, green and purple, meeting at a light line."""
    g.fill()
    mid = g.w // 2
    top, bot = 2, g.h - 2
    g.r(1, top, mid - 2, bot - top, GREEN)
    g.r(mid + 1, top, g.w - mid - 2, bot - top, PURPLE)
    g.r(mid, 1, 1, g.h - 2, LIGHT)


def draw_phys(g):
    """A red centre with three blue sparks flying out."""
    g.fill()
    cx, cy = g.w // 2, g.h // 2
    g.r(cx - 1, cy - 1, 2, 2, RED)
    sparks = ((-g.w // 3, -g.h // 3), (g.w // 3, -g.h // 4), (g.w // 5, g.h // 3))
    for dx, dy in sparks:
        g.r(cx + dx, cy + dy, 2, 2, BLUE)


def draw_pebble(g):
    """A small heap of round pebbles: green, blue and purple."""
    g.fill()
    rad = 1 if g.w < 22 else 2
    cols = (GREEN, BLUE, PURPLE, BLUE, GREEN, PURPLE)
    # Bottom row of three, then two, then one. Centres sit on the lower half.
    spots = (
        (0.22, 0.78), (0.50, 0.78), (0.78, 0.78),
        (0.36, 0.52), (0.64, 0.52),
        (0.50, 0.28),
    )
    for (fx, fy), col in zip(spots, cols):
        g.disc(int(fx * (g.w - 1)), int(fy * (g.h - 1)), rad, col)
        g.put(int(fx * (g.w - 1)) - rad // 2, int(fy * (g.h - 1)) - rad // 2, LIGHT)


def draw_fish(g):
    """A blue water line, a light hook line, one green fish."""
    g.fill()
    water = g.h // 2
    g.r(0, water, g.w, 1, BLUE)
    hook = g.w // 3
    g.r(hook, 1, 1, water - 1, LIGHT)
    g.r(hook, water - 2, 2, 1, LIGHT)
    fy = min(g.h - 2, water + 2)
    g.r(hook + 3, fy, max(3, g.w // 5), max(1, g.h // 6), GREEN)
    g.r(hook + 3 + max(3, g.w // 5), fy, 2, 1, GREEN)


def draw_golf(g):
    """A green field, a light ball, a red flag."""
    g.fill()
    field = g.h // 2
    g.r(0, field, g.w, g.h - field, GREEN)
    g.r(g.w // 5, field - 2, 2, 2, LIGHT)
    pole = (g.w * 2) // 3
    g.r(pole, 1, 1, field - 1, LIGHT)
    g.r(pole + 1, 1, max(2, g.w // 6), max(2, g.h // 8), RED)


def draw_bowl(g):
    """Six light pins in a triangle, and a purple ball."""
    g.fill()
    pins = ((0.50, 0.22), (0.36, 0.42), (0.64, 0.42), (0.22, 0.64), (0.50, 0.64), (0.78, 0.64))
    for fx, fy in pins:
        g.r(int(fx * (g.w - 2)), int(fy * (g.h - 2)), 2, 2, LIGHT)
    g.disc(g.w // 5, g.h - 3, 1 if g.h < 14 else 2, PURPLE)


def draw_horde(g):
    """A light figure in the middle, three red shapes closing in."""
    g.fill()
    g.r(g.w // 2 - 1, g.h // 5, 3, max(3, g.h // 2), LIGHT)
    g.r(g.w // 2 - 2, g.h // 5 + 2, 5, 1, LIGHT)
    spots = ((1, 1), (g.w - 4, 1), (g.w - 4, g.h - 4))
    for x, y in spots:
        g.r(x, y, 3, 3, RED)


def draw_plot(g):
    """Three rows of green sprouts, and one red pest."""
    g.fill()
    rows = (g.h // 5, g.h // 2, (g.h * 4) // 5)
    cols = (g.w // 6, g.w // 3, g.w // 2, (g.w * 2) // 3, (g.w * 5) // 6)
    for y in rows:
        for x in cols:
            g.r(x, y, 1, max(2, g.h // 8), GREEN)
            g.put(x - 1, y, GREEN)
            g.put(x + 1, y, GREEN)
    g.r(cols[-1], rows[1], 2, 2, RED)


def draw_board(g):
    """A light tag hanging on a red valve wheel."""
    g.fill()
    cx, cy = g.w // 3, g.h // 2
    rad = max(2, min(g.w, g.h) // 4)
    g.disc(cx, cy, rad, RED)
    g.disc(cx, cy, max(1, rad // 2), GROUND)
    g.r(cx, cy - rad, 1, rad, STEEL)
    tag_x = min(g.w - 4, cx + rad)
    tag_y = max(0, cy - 1)
    g.r(tag_x, tag_y, max(3, g.w - tag_x - 1), max(3, g.h // 3), LIGHT)
    g.r(tag_x, tag_y, 1, max(3, g.h // 3), OUTLINE)


DRAW = {
    "catch": draw_catch,
    "delay": draw_delay,
    "rods": draw_rods,
    "load": draw_load,
    "phys": draw_phys,
    "pebble": draw_pebble,
    "fish": draw_fish,
    "golf": draw_golf,
    "bowl": draw_bowl,
    "horde": draw_horde,
    "plot": draw_plot,
    "board": draw_board,
}


def outside(im, rects):
    px = im.load()
    w, h = im.size
    skip = []
    for x, y, rw, rh in rects:
        skip.append((x, y, x + rw, y + rh))
    bits = []
    for y in range(h):
        for x in range(w):
            if any(x0 <= x < x1 and y0 <= y < y1 for x0, y0, x1, y1 in skip):
                continue
            bits.append(px[x, y])
    return tuple(bits)


def paint(im, rect, kind):
    g = Win(im, rect)
    DRAW[kind](g)
    bad = g.colors() - ALLOWED
    if bad:
        raise SystemExit(f"{kind} used a colour outside the screens table: {sorted(bad)[:6]}")
    missing = NEED[kind] - g.colors()
    if missing:
        raise SystemExit(f"{kind} is missing {sorted(missing)}")
    return im


def paint_file(path, rect, kind):
    im = Image.open(path).convert("RGBA")
    before = outside(im, [rect])
    paint(im, rect, kind)
    if outside(im, [rect]) != before:
        raise SystemExit(f"{path} changed a pixel outside the screen")
    return im


def same(a, b):
    if a.size != b.size:
        return False
    pa, pb = a.load(), b.load()
    for y in range(a.size[1]):
        for x in range(a.size[0]):
            if pa[x, y] != pb[x, y]:
                return False
    return True


def targets():
    prop = ROOT / "public/art/gen/props"
    room = ROOT / "public/art/rooms/parlor"
    out = []
    for kind, prop_name, stamp_name in PAIRS:
        out.append((prop / prop_name, PROP_SCREEN, kind))
        out.append((room / stamp_name, PROP_SCREEN, kind))
    out.append((prop / "cab_lototo.png", LOTOTO_SCREEN, "board"))
    return out


def run(check):
    files = []
    for path, rect, kind in targets():
        im = paint_file(path, rect, kind)
        if check:
            cur = Image.open(path).convert("RGBA")
            if not same(im, cur):
                raise SystemExit(f"{path.relative_to(ROOT)} does not match the painter")
        else:
            im.save(path)
        files.append(path.name)
    candy_path = ROOT / "public/art/rooms/parlor/candy.png"
    candy = Image.open(candy_path).convert("RGBA")
    rects = []
    for (sx, sy), (kind, _, _) in zip(CANDY_STAMPS, PAIRS):
        x, y, w, h = CANDY_SCREEN
        rects.append((sx + x, sy + y, w, h))
        paint(candy, (sx + x, sy + y, w, h), kind)
    # The shell and every cabinet's case stay. Only the twelve windows move.
    fresh = Image.open(candy_path).convert("RGBA")
    if check:
        if not same(candy, fresh):
            raise SystemExit("parlor/candy.png does not match the painter")
    else:
        # Confirm the case did not move, then write.
        before = outside(fresh, rects)
        if outside(candy, rects) != before:
            raise SystemExit("candy.png changed a pixel outside a screen")
        candy.save(candy_path)
    # The two copies of each parlor cabinet show the same pixels.
    prop = ROOT / "public/art/gen/props"
    room = ROOT / "public/art/rooms/parlor"
    for _, prop_name, stamp_name in PAIRS:
        a = Image.open(prop / prop_name).convert("RGBA")
        b = Image.open(room / stamp_name).convert("RGBA")
        if not check:
            # Just painted; compare the images we would have written.
            a = paint_file(prop / prop_name, PROP_SCREEN, next(k for k, p, _ in PAIRS if p == prop_name))
        if not same(a if check else Image.open(prop / prop_name).convert("RGBA"), b if check else Image.open(room / stamp_name).convert("RGBA")):
            raise SystemExit(f"{prop_name} and {stamp_name} differ")
    print(("checked" if check else "painted"), len(files), "files + parlor candy windows")
    return 0


def main():
    check = "--check" in sys.argv
    return run(check)


if __name__ == "__main__":
    sys.exit(main())
