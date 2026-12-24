"""The lot, painted again (24 December 2026).

The owner asked whether the van or the buildings needed a touch-up. They did: the doors came up to your chest, some of
them stood on top of half a window, nothing had its name on it, the ways in from the road were blank wall, and the van
was a box. This paints the same place on the same footprints (content.ts gate.props), so nobody walks anywhere new:
doors a person fits through, signs, paths from door to door, a porch where the road meets the café and the plant, a
van, two cars, the cooling tower and the reactor building you were hired for, one for each kind of reactor.

    python3 tools/roomkit/gate_candy.py            # public/art/rooms/gate/candy.png and the gate stamps in roomAtlas.ts
    python3 tools/roomkit/gate_candy.py --look F   # just the picture, to look at (a reactor's name after it for its building)
    python3 tools/roomkit/gate_candy.py --check    # what's in the game is what this paints
"""
import math, os, random, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.environ.setdefault('CC_REPO', os.path.abspath(f'{HERE}/../..'))
from PIL import Image, ImageDraw
from kit import Cv, OL, T, drk, hashf, hx, lit, mix
from scenekit import GLYPH
ROOT = os.path.abspath(f'{HERE}/../..'); W, H = 96 * T, 40 * T
PANE, PANEL = hx('#a8d0c8'), hx('#d8ecdf')               # render.ts lotWindows lights up exactly these two at night
CREAM, INK = hx('#f6e2c4'), OL

def words(cv, x, y, t, col, k=1):
    for ch in t.upper():
        for i, b in enumerate(GLYPH.get(ch, GLYPH[' '])):
            if b == '1': cv.r(x + (i % 3) * k, y + (i // 3) * k, k, k, col)
        x += 4 * k
def poly(cv, pts, fill, line=OL): cv.d.polygon([(round(x), round(y)) for x, y in pts], fill=tuple(fill), outline=line)
def soft(cv, x, y, w, h, a): cv.blend(x, y, w, h, (42, 22, 16), a)

# ------------------------------------------------------------------------------------------------ the ground
def ground():
    cv = Cv(W, H); r = random.Random(7); g = [hx(c) for c in ('#8ab75b', '#83b156', '#93be62')]
    # grass: broad, soft patches, four pixels at a time, not a stamp repeated
    waves = [(r.uniform(.006, .03), r.uniform(.006, .03), r.uniform(0, 6)) for _ in range(6)]
    for y in range(0, H, 4):
        for x in range(0, W, 4):
            v = sum(math.sin(x * a + y * b + p) for a, b, p in waves) + (hashf(x // 4, y // 4) % 100 - 50) / 120
            cv.r(x, y, 4, 4, g[1] if v < -1.3 else g[2] if v > 1.5 else g[0])
    for _ in range(1500):
        x, y = r.randrange(W - 4), r.randrange(100, H - 4); c = hx(r.choice(['#a4cc6c', '#a4cc6c', '#74a24c'])); cv.r(x, y, 1, 3, c); cv.r(x + 2, y + 1, 1, 2, c)
    for _ in range(46):                                    # flowers grow in company
        cx, cy = r.randrange(20, W - 20), r.randrange(230, H - 20); c = hx(r.choice(['#fff4e0', '#f0c878', '#e89070', '#d8c8f0', '#fff4e0']))
        for _ in range(r.randrange(4, 9)): x, y = cx + r.randrange(-14, 15), cy + r.randrange(-8, 9); cv.r(x, y, 2, 2, c); cv.px(x, y, lit(c, .5)); cv.r(x, y + 2, 1, 2, hx('#5a9438'))
    # the far shore, and the lake
    cv.r(0, 0, W, 47, hx('#7fae5a'))
    for x in range(-10, W, 15):                            # woods, two deep, no two trees the same
        for row, (by, base, top) in enumerate(((20, '#3d6b42', '#4d7f4c'), (34, '#3a6a34', '#558f42'))):
            h = hashf(x // 15, row, 3); cx = x + h % 9 + row * 7; rad = 9 + h % 5
            if h % 5 == 0: [cv.d.polygon([(cx - 8 + i * 2, by + 8 - i * 7), (cx + 8 - i * 2, by + 8 - i * 7), (cx, by - 6 - i * 7)], fill=drk(hx(base), .12), outline=None) for i in range(3)]
            else: cv.circle(cx, by - 2, rad, hx(base), False); cv.circle(cx - 2, by - 5, rad - 4, hx(top), False); cv.circle(cx - 4, by - 8, max(2, rad - 8), hx('#7cb050'), False)
    cv.r(0, 42, W, 5, hx('#d2bc8c')); cv.r(0, 42, W, 1, lit(hx('#d2bc8c'), .35)); cv.r(0, 47, W, 1, INK)
    for yy, c in ((48, '#74b0cc'), (56, '#62a2c0'), (66, '#5296b8'), (80, '#4688ac')): cv.r(0, yy, W, 98 - yy, hx(c))
    for _ in range(230):
        y = r.randrange(50, 94); x = r.randrange(W - 14); n = r.choice([4, 7, 11]) + (y - 48) // 12; cv.r(x, y, n, 1, hx(r.choice(['#a8d0e0', '#8cc0d6', '#3f7aa0']))); cv.r(x + 2, y + 1, max(1, n - 5), 1, hx('#5c9cbc'))
    cv.r(0, 95, W, 1, hx('#cfe6ea')); cv.r(0, 96, W, 5, hx('#d2bc8c')); cv.r(0, 96, W, 1, lit(hx('#d2bc8c'), .35)); cv.r(0, 100, W, 1, drk(hx('#d2bc8c'), .35))
    for x in range(6, W, 27):
        x += hashf(x, 2) % 14
        if hashf(x, 5) % 3 == 0: continue
        for dx, h in ((0, 7), (2, 11), (4, 6), (6, 9)): cv.r(x + dx, 98 - h, 1, h, hx('#3a6824' if dx % 4 else '#5a9438'))
        cv.r(x + 2, 85, 1, 4, hx('#8a5a30')); cv.r(x + 6, 87, 1, 3, hx('#8a5a30'))
    # paths
    slab, joint, edge = hx('#dccfae'), hx('#c4b48e'), hx('#8a7a58')
    paths = [(192, 128, 656, 16), (200, 208, 20, 196), (40, 388, 362, 24), (388, 350, 24, 62), (402, 388, 300, 24), (678, 388, 24, 92), (678, 456, 446, 24), (924, 290, 40, 28), (832, 292, 362, 24), (1056, 292, 24, 188), (1056, 322, 200, 20), (1160, 318, 24, 14), (1262, 196, 24, 156), (1174, 196, 270, 24), (1056, 484, 364, 24), (1330, 190, 30, 10), (932, 446, 30, 14), (1236, 478, 32, 12), (96, 382, 32, 10)]
    for x, y, w, h in paths: cv.r(x - 1, y - 1, w + 2, h + 2, edge)
    for x, y, w, h in paths:
        cv.r(x, y, w, h, slab)
        if w > h: [cv.r(xx, y, 1, h, joint) for xx in range(x + 11, x + w - 1, 12)]
        else: [cv.r(x, yy, w, 1, joint) for yy in range(y + 11, y + h - 1, 12)]
    for x, y, w, h in paths:
        for _ in range(w * h // 260): cv.r(x + r.randrange(max(1, w - 3)), y + r.randrange(max(1, h - 1)), r.choice([1, 2, 3]), 1, r.choice([joint, lit(slab, .3)]))
    # the road, and somewhere to park
    asp = hx('#77737b')
    def tar(x, y, w, h):
        cv.r(x, y, w, h, asp)
        for _ in range(w * h // 46): cv.r(x + r.randrange(w), y + r.randrange(h), r.choice([1, 1, 2]), 1, r.choice([lit(asp, .12), drk(asp, .12), drk(asp, .06)]))
        for _ in range(w // 90):                           # where it's been mended
            px, py = x + r.randrange(max(1, w - 40)), y + 8 + r.randrange(max(1, h - 24)); cv.r(px, py, 24, 9, drk(asp, .1)); cv.r(px, py, 24, 1, drk(asp, .22))
    tar(192, 144, 656, 64); tar(224, 208, 352, 128)
    for x, w, y in ((192, 656, 143), (192, 32, 207), (576, 272, 207)): cv.r(x, y, w, 1, INK)
    cv.r(223, 208, 1, 128, INK); cv.r(576, 208, 1, 128, INK)
    for x in range(192, 848, 24): cv.r(x, 141, 23, 2, hx('#eadfc2')); cv.r(x + 23, 141, 1, 2, joint)
    for x in range(212, 836, 24): cv.r(x, 175, 12, 2, hx('#f0c878'))
    white = hx('#efe4cc')
    cv.r(244, 216, 118, 2, white); cv.r(244, 282, 118, 2, white); cv.r(244, 216, 2, 68, white); cv.r(360, 216, 2, 68, white)     # room for a van
    for x in (376, 442, 508, 573): cv.r(x, 218, 2, 74, white)
    for i in range(6): cv.d.line([(364, 222 + i * 11), (374, 230 + i * 11)], fill=white)
    cv.r(224, 336, 352, 16, hx('#e6d9b8')); cv.r(224, 336, 352, 2, lit(hx('#e6d9b8'), .35)); cv.r(224, 335, 352, 1, INK); cv.r(224, 349, 352, 3, drk(hx('#e6d9b8'), .28)); cv.r(224, 351, 352, 1, INK); [cv.r(x, 338, 1, 11, joint) for x in range(247, 576, 24)]
    for k in range(0, 64, 8): cv.r(352 + k, 322, 4, 13, hx('#e8c848')); cv.r(356 + k, 322, 4, 13, INK)
    for x, y in ((610, 164), (700, 188), (300, 190)): soft(cv, x, y, 14, 4, .12)                                                 # oil
    cv.r(770, 152, 3, 48, white);
    # flower beds round the doors people use
    for x0, x1, y in ((848, 918, 290), (972, 1040, 290)):
        cv.r(x0, y, x1 - x0, 9, hx('#6a4a2e')); cv.r(x0, y, x1 - x0, 1, hx('#8a6a44'))
        for x in range(x0 + 2, x1 - 3, 5): c = hx(['#e0605a', '#f0c848', '#e890b0', '#fff4e0'][hashf(x, y) % 4]); cv.r(x, y + 3, 1, 4, hx('#5a9438')); cv.r(x - 1, y + 1, 3, 3, c); cv.px(x, y + 2, lit(c, .6))
    return cv

# ------------------------------------------------------------------------------------------------ buildings
def window(cv, x, y, w=20, h=20, trim=CREAM, sill=True):
    cv.r(x - 1, y - 1, w + 2, h + 2, INK); cv.r(x, y, w, h, trim); cv.r(x + 2, y + 2, w - 4, h - 4, PANE); cv.r(x + 2, y + 2, w - 4, (h - 4) // 3, PANEL)
    cv.r(x + w // 2 - 1, y + 2, 2, h - 4, trim); cv.r(x + 2, y + h // 2, w - 4, 1, trim)
    cv.d.line([(x + 4, y + h - 5), (x + 7, y + 4)], fill=PANEL)
    if sill: cv.r(x - 3, y + h + 1, w + 6, 3, INK); cv.r(x - 2, y + h + 1, w + 4, 2, lit(trim, .2))
def doors(cv, x, y, w, h, col, glass=True, double=True):
    """`x` is the middle and `y` is the step."""
    x0 = x - w // 2; cv.r(x0 - 3, y - h - 3, w + 6, h + 3, INK); cv.r(x0 - 2, y - h - 2, w + 4, h + 2, CREAM); cv.r(x0, y - h, w, h, INK); n = 2 if double else 1; lw = (w - n + 1) // n
    for i in range(n):
        lx = x0 + i * (lw + 1); cv.r(lx, y - h + 1, lw - (1 if n == 1 else 0), h - 1, col); cv.r(lx, y - h + 1, 1, h - 1, lit(col, .25)); cv.r(lx + lw - 2, y - h + 1, 1, h - 1, drk(col, .25))
        if glass: cv.r(lx + 2, y - h + 4, lw - 5, h // 2 - 1, INK); cv.r(lx + 3, y - h + 5, lw - 7, h // 2 - 3, PANE); cv.r(lx + 3, y - h + 5, lw - 7, 4, PANEL)
        cv.r(lx + 2, y - 11, lw - 5, 7, drk(col, .16)); hx_ = lx + (lw - 5 if i == 0 else 2) if n == 2 else lx + lw - 5; cv.r(hx_, y - h // 2 + 2, 2, 4, hx('#e8c848'))
    cv.r(x0 - 6, y - 1, w + 12, 4, INK); cv.r(x0 - 5, y - 1, w + 10, 2, hx('#c8bca0'))
def lantern(cv, x, y): cv.r(x - 1, y - 2, 4, 1, INK); cv.r(x - 2, y - 1, 6, 8, INK); cv.r(x - 1, y, 4, 6, PANEL); cv.r(x, y + 7, 2, 1, INK)
def sign(cv, x, y, t, back, col, k=2):
    w = len(t) * 4 * k - k + 10; h = 5 * k + 6; x0 = x - w // 2; cv.r(x0 - 1, y - 1, w + 2, h + 2, INK); cv.r(x0, y, w, h, back); cv.r(x0, y, w, 1, lit(back, .35)); cv.r(x0, y + h - 1, w, 1, drk(back, .3)); words(cv, x0 + 5, y + 3, t, col, k); return w
def bush(cv, x, y, r=7, c='#4f8a3e'):
    c = hx(c); cv.circle(x, y - r + 1, r, c); cv.circle(x - r + 1, y - r + 4, r - 3, c); cv.circle(x + r - 1, y - r + 4, r - 3, c); cv.circle(x, y - r + 1, r - 1, c, False); cv.circle(x - 2, y - r - 1, r - 4, lit(c, .18), False); cv.circle(x - 3, y - r - 2, 2, hx('#9ec85a'), False); cv.r(x - r - 1, y, 2 * r + 2, 1, INK)
def roof(cv, x, y, w, h, col, kind):
    cv.r(x - 3, y, w + 6, h + 3, INK); cv.r(x - 2, y + 1, w + 4, h + 1, col); k = drk(col, .16)
    if kind == 'tile':
        for j, yy in enumerate(range(y + 4, y + h, 7)):
            cv.r(x - 2, yy + 5, w + 4, 1, drk(col, .26)); [cv.r(xx, yy, 1, 5, k) for xx in range(x + (j % 2) * 5, x + w, 10)]; [cv.r(xx + 1, yy, 8, 1, lit(col, .1)) for xx in range(x + (j % 2) * 5, x + w - 8, 10) if hashf(xx, yy) % 4 == 0]
    elif kind == 'rib':
        for xx in range(x + 4, x + w, 9): cv.r(xx, y + 2, 1, h - 1, k); cv.r(xx + 1, y + 2, 1, h - 1, lit(col, .14))
    else:
        cv.r(x + 3, y + 5, w - 6, h - 8, drk(col, .07)); cv.r(x + 3, y + 5, w - 6, 1, drk(col, .3)); cv.r(x + 3, y + 5, 1, h - 8, drk(col, .2))                 # flat, with a rim
        r = random.Random(x); [cv.r(x + 6 + r.randrange(w - 16), y + 8 + r.randrange(max(1, h - 14)), 2, 1, drk(col, .14)) for _ in range(w * h // 180)]
    cv.r(x - 2, y + 1, w + 4, 2, lit(col, .32)); cv.r(x - 2, y + h - 1, w + 4, 2, drk(col, .32)); cv.r(x + w, y + 3, 2, h - 3, drk(col, .2))
def wall(cv, x, y, w, h, col, kind):
    cv.r(x, y, w, h, INK); cv.r(x + 1, y, w - 2, h - 1, col); k = drk(col, .1)
    if kind == 'brick':
        for j, yy in enumerate(range(y + 6, y + h - 8, 5)): cv.r(x + 1, yy, w - 2, 1, k); [cv.r(xx, yy + 1, 1, 4, k) for xx in range(x + 5 + (j % 2) * 5, x + w - 2, 10)]
    elif kind == 'board': [cv.r(x + 1, yy, w - 2, 1, k) for yy in range(y + 7, y + h - 8, 4)]
    elif kind == 'panel': [(cv.r(xx, y + 4, 1, h - 12, k), cv.r(xx + 1, y + 4, 1, h - 12, lit(col, .2))) for xx in range(x + 16, x + w - 4, 24)]
    cv.r(x + 1, y, w - 2, 5, drk(col, .34)); cv.r(x + 1, y + 5, w - 2, 1, drk(col, .16)); base = drk(col, .3); cv.r(x + 1, y + h - 8, w - 2, 7, base); cv.r(x + 1, y + h - 8, w - 2, 1, lit(base, .2)); cv.r(x + w - 3, y + 5, 2, h - 6, drk(col, .14))
def shadow(cv, x, y, w, h): soft(cv, x + 6, y + h, w + 2, 7, .24); soft(cv, x + w, y + 12, 8, h - 12, .2)
def row(cv, x, w, y, door, dw, trim=CREAM, size=(20, 20), n=None, skip=()):
    """Windows either side of the door, evenly, and none behind it."""
    for a, b in ((x + 8, door - dw // 2 - 10), (door + dw // 2 + 10, x + w - 8)):
        k = n or max(0, (b - a + 12) // (size[0] + 14)); gap = (b - a - k * size[0]) / (k + 1) if k else 0
        for i in range(k):
            wx = round(a + gap + i * (size[0] + gap))
            if not any(p < wx + size[0] and wx < q for p, q in skip): window(cv, wx, y, *size, trim)
def crate(cv, x, y, w, h, c='#9aa4a6'):                    # an air handler on a roof
    soft(cv, x + 3, y + h, w, 3, .25); cv.ob(x, y, w, h, hx(c)); [cv.r(x + 3, yy, w - 6, 1, drk(hx(c), .3)) for yy in range(y + 4, y + h - 3, 3)]

def cafe(cv):
    x, y, w, h = 32, 112, 160, 128; f = 58; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#c46040'), 'tile'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#eccfa2'), 'board')
    cv.ob(x + w - 34, y - 12, 16, 26, hx('#a8583a')); cv.r(x + w - 36, y - 14, 20, 4, INK); cv.r(x + w - 35, y - 13, 18, 2, CREAM); [cv.r(x + w - 33, yy, 14, 1, drk(hx('#a8583a'), .3)) for yy in range(y - 6, y + 12, 4)]
    cv.ob(x + 20, y + 16, 26, 20, CREAM); cv.r(x + 23, y + 19, 20, 14, PANE); cv.r(x + 23, y + 19, 20, 5, PANEL); cv.r(x + 32, y + 19, 2, 14, CREAM)       # a skylight
    for wx in (x + 10, x + 112): window(cv, wx, fy + 20, 38, 24); cv.r(wx + 12, fy + 22, 2, 20, CREAM); cv.r(wx + 25, fy + 22, 2, 20, CREAM); [cv.r(wx + 2, fy + 47, 36, 5, hx('#8a5a30')), [(cv.r(wx + 4 + i * 6, fy + 43, 1, 4, hx('#4f8a3e')), cv.r(wx + 3 + i * 6, fy + 42, 3, 3, hx(['#e0605a', '#f0c848', '#fff4e0'][i % 3]))) for i in range(6)]]
    doors(cv, x + 80, y + h - 1, 30, 38, hx('#8a4a2c'))
    for i in range(0, 156, 12): c = hx('#c8503e') if (i // 12) % 2 == 0 else CREAM; cv.r(x + 2 + i, fy + 5, 12, 9, c); cv.r(x + 2 + i, fy + 13, 12, 2, drk(c, .2)); cv.r(x + 3 + i, fy + 15, 10, 1, drk(c, .3))
    cv.r(x, fy + 4, w, 1, INK); cv.r(x + 1, fy + 16, w - 2, 1, INK); sign(cv, x + 80, fy - 13, 'CAFE', hx('#4a2c20'), hx('#ffe6a8'), 2); bush(cv, x + 57, y + h, 6); bush(cv, x + 104, y + h, 6)
def cafe_porch(cv):
    """The way out to the road: you come and go by this side."""
    x, y = 190, 150; soft(cv, x + 2, 208, 22, 3, .2); cv.r(x + 2, 178, 22, 30, hx('#a8402e')); cv.r(x + 2, 178, 22, 1, INK); cv.r(x + 2, 207, 22, 1, INK); cv.r(x + 23, 178, 1, 30, INK); [cv.r(x + 5, yy, 16, 1, hx('#c8604a')) for yy in range(182, 206, 4)]; words(cv, x + 6, 190, 'HI', hx('#ffe6a8'))
def cafe_awning(cv):
    x, y = 190, 138; [cv.r(xx, y + 14, 2, 44, INK) for xx in (x + 24,)]; cv.r(x + 24, y + 14, 1, 44, hx('#c89a60'))
    for i in range(0, 28, 7): c = hx('#c8503e') if (i // 7) % 2 == 0 else CREAM; cv.r(x + i, y, 7, 15, c); cv.r(x + i, y + 13, 7, 4, drk(c, .18))
    cv.r(x - 1, y - 1, 30, 1, INK); cv.r(x + 28, y, 1, 17, INK); cv.r(x, y + 17, 28, 1, INK); lantern(cv, x + 24, y + 22)
def arcade(cv):
    x, y, w, h = 32, 256, 160, 128; f = 58; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#7c5aa4'), 'flat'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#c4acd6'), 'brick')
    crate(cv, x + 14, y + 16, 26, 18); crate(cv, x + 118, y + 30, 26, 18); cv.circle(x + 84, y + 34, 9, hx('#8a8f9a')); cv.circle(x + 84, y + 34, 5, hx('#5a5f6a'))
    for wx in (x + 8, x + 110): window(cv, wx, fy + 22, 42, 22, hx('#5a3c7a')); [cv.r(wx + 5 + i * 9, fy + 34, 6, 8, hx(c)) for i, c in enumerate(('#2a2440', '#3a2a50', '#2a2440', '#3a2a50'))]; [cv.r(wx + 6 + i * 9, fy + 35, 4, 3, hx(c)) for i, c in enumerate(('#60e890', '#ff6aa8', '#60c8f0', '#f0c848'))]
    doors(cv, x + 80, y + h - 1, 30, 38, hx('#4a3468')); cv.r(x + 30, fy - 8, 100, 20, INK); cv.r(x + 31, fy - 7, 98, 18, hx('#2a1c38')); cv.r(x + 33, fy - 5, 94, 1, hx('#ff6aa8')); cv.r(x + 33, fy + 8, 94, 1, hx('#ff6aa8')); words(cv, x + 57, fy - 3, 'ARCADE', hx('#ffb0d8'), 2)
    [cv.r(x + 34 + i * 8, fy - 5, 1, 1, hx('#ffe6a8')) for i in range(12)]; bush(cv, x + 58, y + h, 6, '#477a48'); bush(cv, x + 103, y + h, 6, '#477a48')
def hall(cv):
    x, y, w, h = 848, 128, 192, 160; f = 60; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#6f9276'), 'flat'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#dcd6bc'), 'panel')
    cv.ob(x + 66, y + 18, 60, 34, hx('#c8ccc0')); [cv.r(x + 69 + i * 19, y + 21, 16, 28, PANE) for i in range(3)]; [cv.r(x + 69 + i * 19, y + 21, 16, 8, PANEL) for i in range(3)]; crate(cv, x + 18, y + 22, 30, 20); crate(cv, x + 146, y + 54, 30, 20); cv.circle(x + 160, y + 26, 8, hx('#9aa4a6')); cv.circle(x + 160, y + 26, 4, hx('#5a6a6c'))
    row(cv, x, w, fy + 24, x + 96, 46); doors(cv, x + 96, y + h - 1, 38, 40, hx('#4a6a5a')); cv.r(x + 66, fy + 8, 60, 5, INK); cv.r(x + 67, fy + 8, 58, 3, hx('#8aa890')); sign(cv, x + 96, fy - 11, 'UNIT 1', hx('#2e4a40'), hx('#f6ecd0'), 2); lantern(cv, x + 66, fy + 24); lantern(cv, x + 124, fy + 24)
def hall_mat(cv):
    cv.r(816, 152, 32, 50, hx('#3f5a50')); cv.r(816, 152, 32, 1, INK); cv.r(816, 201, 32, 1, INK); cv.r(815, 152, 1, 50, INK); [cv.r(820, yy, 24, 1, hx('#5c7c6e')) for yy in range(156, 200, 4)]
def hall_porch(cv):
    """Where the road goes in. The post on the near side is in front of you."""
    x, y = 802, 104; cv.r(x, y, 44, 30, INK); cv.r(x + 1, y + 1, 42, 17, hx('#7f9f86')); cv.r(x + 1, y + 1, 42, 2, lit(hx('#7f9f86'), .3)); [cv.r(xx, y + 4, 1, 13, drk(hx('#7f9f86'), .18)) for xx in range(x + 7, x + 43, 7)]; cv.r(x + 1, y + 19, 42, 10, hx('#2e4a40')); words(cv, x + 13, y + 22, 'PLANT', hx('#f6ecd0'))
    cv.r(x + 3, y + 30, 4, 72, INK); cv.r(x + 4, y + 30, 2, 72, hx('#c8ccc0')); cv.r(x + 1, y + 100, 8, 4, INK); lantern(cv, x + 20, y + 33)
def control(cv):
    x, y, w, h = 896, 64, 192, 64; f = 40; roof(cv, x, y - 2, w, h - f + 2, hx('#b89430'), 'flat'); fy = y + h - f; soft(cv, x + w, y + 10, 8, h - 10, .2); wall(cv, x, fy, w, f, hx('#e8dcb4'), 'panel')
    cv.r(x + 8, fy + 11, w - 16, 21, INK); cv.r(x + 10, fy + 13, w - 20, 17, PANE); cv.r(x + 10, fy + 13, w - 20, 6, PANEL); [cv.r(xx, fy + 13, 2, 17, hx('#6a5a3a')) for xx in range(x + 28, x + w - 12, 19)]
    sign(cv, x + 96, fy - 9, 'CONTROL ROOM', hx('#4a3a1c'), hx('#ffe6a8'), 1); mx = x + w - 26; cv.r(mx, y - 34, 3, 40, INK); cv.r(mx + 1, y - 34, 1, 40, hx('#b8bcb8')); [cv.r(mx - 7 + i * 2, y - 28 + i * 8, 17 - i * 4, 2, INK) for i in range(3)]; cv.r(mx, y - 38, 3, 4, hx('#e0483a')); crate(cv, x + 20, y + 3, 24, 13); crate(cv, x + 56, y + 3, 24, 13)
def eng(cv):
    x, y, w, h = 832, 320, 224, 128; f = 60; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#7aa482'), 'rib'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#ccd2b8'), 'board')
    for i in range(3): cv.ob(x + 22 + i * 62, y + 16, 40, 26, CREAM); cv.r(x + 25 + i * 62, y + 19, 34, 20, PANE); cv.r(x + 25 + i * 62, y + 19, 34, 7, PANEL); cv.r(x + 41 + i * 62, y + 19, 2, 20, CREAM)
    row(cv, x, w, fy + 24, x + 112, 34, skip=((x + 166, x + w),)); doors(cv, x + 112, y + h - 1, 30, 40, hx('#6a5234')); sign(cv, x + 112, fy - 9, 'ENGINEERING', hx('#33503a'), hx('#f6ecd0'), 2)
    dx = x + 172; cv.r(dx - 2, fy + 14, 44, 46, INK); cv.r(dx, fy + 16, 40, 43, hx('#b8bcb0')); [cv.r(dx, yy, 40, 1, drk(hx('#b8bcb0'), .25)) for yy in range(fy + 20, fy + 58, 5)]; cv.r(dx + 17, fy + 53, 6, 2, INK); [cv.r(dx - 2 + i * 8, fy + 11, 4, 3, hx('#e8c848') if i % 2 == 0 else INK) for i in range(6)]; bush(cv, x + 82, y + h, 6); bush(cv, x + 142, y + h, 6)
def breakroom(cv):
    x, y, w, h = 1088, 192, 160, 128; f = 58; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#d89a6c'), 'tile'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#f4e0c4'), 'board')
    cv.ob(x + 22, y - 12, 15, 28, hx('#b07050')); cv.r(x + 20, y - 14, 19, 4, INK); cv.r(x + 21, y - 13, 17, 2, CREAM)
    for wx in (x + 12, x + 38, x + 104, x + 130): window(cv, wx, fy + 22, 20, 22)
    doors(cv, x + 80, y + h - 1, 30, 38, hx('#a8583a')); sign(cv, x + 80, fy - 9, 'BREAK ROOM', hx('#7a3c28'), hx('#ffe6a8'), 2); [cv.r(x + 60 + i, fy + 12, 1, 5, hx('#c8503e') if (i // 6) % 2 else CREAM) for i in range(40)]; cv.r(x + 60, fy + 11, 40, 1, INK); cv.r(x + 60, fy + 17, 40, 1, INK); bush(cv, x + 63, y + h, 5); bush(cv, x + 98, y + h, 5)
def core(cv):
    """The hall the reactor building stands on. What's on top of it depends on the reactor."""
    x, y, w, h = 1248, 96, 192, 96; f = 54; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#aeb4ac'), 'flat'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#d6dad0'), 'panel')
    row(cv, x, w, fy + 22, x + 96, 46, hx('#eef0e6')); doors(cv, x + 96, y + h - 1, 38, 38, hx('#5a6a74'), glass=False); [cv.r(x + 74 + i * 8, fy + 9, 4, 4, hx('#e8c848') if i % 2 == 0 else INK) for i in range(6)]; sign(cv, x + 96, fy - 7, 'REACTOR', hx('#8a2e24'), hx('#fff4e0'), 2)
def cylinder(cv, cx, foot, r, body, cap, col):
    """A round concrete building with a dome, from a little above."""
    top = foot - body; e = r // 4; L = []
    for i in range(-r, r + 1):
        t = i / r; edge = round(math.sqrt(1 - t * t) * e); k = .5 + .5 * math.sin((t + .35) * 1.9); c = lit(col, .3 * max(0, k - .5) * 2) if k > .5 else drk(col, .34 * (.5 - k) * 2); cv.r(cx + i, top, 1, body + edge, c); L.append((cx + i, foot + edge))
    for j in range(cap + 1):                               # the dome, a ring at a time
        t = j / cap; hw = round(r * math.sqrt(max(0, 1 - t * t)))
        for i in range(-hw, hw + 1): u = i / max(1, r); k = .55 + .45 * math.sin((u + .5) * 1.5) + t * .25; c = lit(col, min(.55, .5 * max(0, k - .55) * 2)) if k > .55 else drk(col, .3 * (.55 - k) * 2); cv.r(cx + i, top - j, 1, 1, c)
        cv.r(cx - hw - 1, top - j, 1, 1, INK); cv.r(cx + hw + 1, top - j, 1, 1, INK)
    cv.r(cx - max(2, round(r * .12)), top - cap - 1, 2 * max(2, round(r * .12)) + 1, 1, INK); cv.r(cx - r - 1, top, 1, body + 1, INK); cv.r(cx + r + 1, top, 1, body + 1, INK); [cv.r(a, b + 1, 1, 1, INK) for a, b in L]
    for yy in (top, top + body // 2):                      # the seams where it was poured
        for i in range(-r, r + 1): cv.r(cx + i, yy + round(math.sqrt(1 - (i / r) ** 2) * e), 1, 1, drk(col, .2))
def flash(cv, x, y): cv.r(x - 1, y - 4, 3, 4, INK); cv.r(x, y - 3, 1, 2, hx('#ff6a4a'))
def dome_pwr(cv): cylinder(cv, 1344, 113, 52, 48, 38, hx('#dcdcd0')); flash(cv, 1344, 27); cv.r(1370, 82, 5, 16, INK); cv.r(1371, 83, 3, 14, hx('#8a9094')); [cv.r(1300, yy, 5, 1, INK) for yy in range(70, 112, 4)]; cv.r(1300, 68, 1, 46, INK); cv.r(1304, 68, 1, 46, INK)
def dome_bwr(cv):
    x, y, w, h = 1294, 22, 100, 104; cv.r(x - 1, y - 1, w + 2, h + 2, INK); cv.r(x, y, w, 20, hx('#c2c8c4')); cv.r(x, y, w, 2, hx('#e8ece4')); cv.r(x, y + 20, w, h - 20, hx('#b4c4cc')); cv.r(x, y + 20, w, 2, hx('#7a8a92'))
    [(cv.r(xx, y + 22, 1, h - 22, hx('#98aab4')), cv.r(xx + 1, y + 22, 1, h - 22, hx('#c8d6dc'))) for xx in range(x + 8, x + w, 10)]; cv.r(x, y + 46, w, 10, hx('#3f6a86')); cv.r(x, y + 46, w, 1, hx('#6a94ae')); crate(cv, x + 10, y + 4, 24, 12); crate(cv, x + 66, y + 4, 24, 12); [cv.r(x + 40 + i, y - 22, 1, 30, hx('#d8dcd4' if i < 7 else '#b0b4ac')) for i in range(12)]; cv.r(x + 39, y - 23, 14, 1, INK); cv.r(x + 39, y - 22, 1, 30, INK); cv.r(x + 52, y - 22, 1, 30, INK); cv.r(x + 40, y - 14, 12, 4, hx('#c04a38')); flash(cv, x + 46, y - 23)
def dome_pebble(cv): cylinder(cv, 1306, 117, 28, 74, 12, hx('#a8c8b4')); cylinder(cv, 1382, 117, 28, 74, 12, hx('#a8c8b4')); cv.r(1334, 62, 20, 12, INK); cv.r(1334, 63, 20, 10, hx('#8aa090')); flash(cv, 1306, 34); flash(cv, 1382, 34)
def maint(cv):
    x, y, w, h = 1120, 352, 256, 128; f = 60; shadow(cv, x, y, w, h); roof(cv, x, y, w, h - f, hx('#5f86a2'), 'rib'); fy = y + h - f; wall(cv, x, fy, w, f, hx('#c6d2d6'), 'panel')
    for px in (x + 24, x + 60): cv.r(px, y + 8, 8, h - f - 10, INK); cv.r(px + 1, y + 8, 6, h - f - 11, hx('#c4783a')); cv.r(px + 2, y + 8, 1, h - f - 11, hx('#e8a868')); [cv.r(px - 2, yy, 12, 3, INK) for yy in (y + 18, y + 44)]
    cv.circle(x + 208, y + 26, 14, hx('#9aa8ac')); cv.circle(x + 208, y + 26, 9, hx('#4a5a62')); [cv.d.line([(x + 208, y + 26), (x + 208 + math.cos(a) * 8, y + 26 + math.sin(a) * 8)], fill=hx('#b8c4c8')) for a in (0, 2.09, 4.19)]; crate(cv, x + 150, y + 18, 30, 20)
    row(cv, x, w, fy + 24, x + 128, 34, skip=((x, x + 92), (x + 214, x + w))); doors(cv, x + 128, y + h - 1, 30, 40, hx('#3f5a6a')); sign(cv, x + 128, fy - 9, 'MAINTENANCE', hx('#24465c'), hx('#f6ecd0'), 2)
    for dx in (x + 10, x + 52): cv.r(dx - 2, fy + 14, 38, 46, INK); cv.r(dx, fy + 16, 34, 43, hx('#e0a850')); [cv.r(dx, yy, 34, 1, drk(hx('#e0a850'), .25)) for yy in range(fy + 21, fy + 58, 6)]; words(cv, dx + 15, fy + 24, '12'[dx > x + 20], INK)
    cv.ob(x + 222, y + h - 22, 14, 20, hx('#c0503e')); cv.ob(x + 238, y + h - 18, 12, 16, hx('#4a7a98')); cv.r(x + 223, y + h - 15, 12, 2, CREAM); cv.r(x + 239, y + h - 12, 10, 2, CREAM)

# ------------------------------------------------------------------------------------------------ the rest of it
def tower(cv):
    """The cooling tower. Its steam is drawn in the game, so it can move."""
    cx, foot, h = 1144, 160, 132
    prof = lambda t: 15 + 10 * ((t - .72) / .72) ** 2 if t < .72 else 15 + 4 * ((t - .72) / .28) ** 2; col = hx('#dcd4c0'); soft(cv, cx - 20, foot - 2, 62, 8, .22)
    for j in range(h):
        t = j / h; hw = round(prof(t) * 1.0); yy = foot - j
        for i in range(-hw, hw + 1): u = i / hw; c = lit(col, .28 * max(0, math.sin((u + .7) * 1.6))) if u < .25 else drk(col, .34 * (u - .25) / .75); cv.r(cx + i, yy, 1, 1, c)
        cv.r(cx - hw - 1, yy, 1, 1, INK); cv.r(cx + hw + 1, yy, 1, 1, INK)
    for j in (30, 62, 96): hw = round(prof(j / h)); cv.r(cx - hw, foot - j, 2 * hw + 1, 1, drk(col, .18))
    hw = round(prof(1)); cv.d.ellipse([cx - hw - 1, foot - h - 5, cx + hw + 1, foot - h + 5], fill=INK); cv.d.ellipse([cx - hw + 1, foot - h - 3, cx + hw - 1, foot - h + 3], fill=hx('#8a8478')); hw = round(prof(0)); cv.r(cx - hw, foot - 9, 2 * hw + 1, 9, drk(col, .3)); [cv.r(xx, foot - 9, 3, 9, INK) for xx in range(cx - hw + 2, cx + hw - 1, 6)]; cv.r(cx - hw - 2, foot, 2 * hw + 5, 1, INK)
def stack(cv):
    cx, foot, h = 1208, 160, 128; soft(cv, cx - 8, foot - 2, 26, 6, .22)
    for j in range(h):
        hw = round(9 - 3 * j / h); yy = foot - j; band = (j // 16) % 2 == 1 and j > 40; c = hx('#c8503e') if band else hx('#efe6d2'); cv.r(cx - hw, yy, 2 * hw + 1, 1, c); cv.r(cx - hw, yy, 2, 1, lit(c, .3)); cv.r(cx + hw - 3, yy, 4, 1, drk(c, .22)); cv.r(cx - hw - 1, yy, 1, 1, INK); cv.r(cx + hw + 1, yy, 1, 1, INK)
    cv.r(cx - 8, foot - h - 1, 17, 3, INK); cv.r(cx - 7, foot - h, 15, 1, hx('#8a8a86')); cv.ob(cx - 14, foot - 12, 28, 13, hx('#b8bcb0')); flash(cv, cx, foot - h - 1)
def van(cv):
    """Elena's: cream over green, a dent, a child's seat, and a coffee gone cold on the dash."""
    x, y = 254, 272; cream, green = hx('#f4e6c8'), hx('#3f7a6a'); soft(cv, x + 2, y - 4, 100, 7, .34)
    body = [(x + 3, y - 10), (x + 2, y - 38), (x + 7, y - 47), (x + 70, y - 48), (x + 80, y - 44), (x + 90, y - 28), (x + 99, y - 24), (x + 101, y - 10)]
    poly(cv, body, cream); poly(cv, [(x + 3, y - 10), (x + 2, y - 25), (x + 91, y - 26), (x + 99, y - 23), (x + 101, y - 10)], green); cv.r(x + 3, y - 27, 90, 2, hx('#e8c848')); cv.r(x + 8, y - 46, 62, 2, lit(cream, .6)); cv.r(x + 3, y - 13, 97, 2, drk(green, .3)); cv.r(x + 4, y - 24, 86, 1, lit(green, .3))
    [cv.r(x + 14 + i * 14, y - 51, 2, 4, INK) for i in range(4)]; cv.r(x + 11, y - 53, 50, 3, INK); cv.r(x + 12, y - 52, 48, 1, hx('#b8bcb8')); cv.ob(x + 20, y - 58, 26, 6, hx('#a8703a'))                                                                                    # a rack, and a box on it
    for wx, w in ((8, 19), (31, 19)): cv.r(x + wx, y - 43, w, 14, INK); cv.r(x + wx + 1, y - 42, w - 2, 12, hx('#7fb0b4')); cv.r(x + wx + 1, y - 42, w - 2, 4, hx('#c4e0dc'))
    cv.r(x + 35, y - 38, 10, 8, hx('#c85848')); cv.r(x + 37, y - 37, 6, 6, hx('#f0b0a0')); cv.r(x + 34, y - 38, 1, 8, INK)                                                                                      # the child's seat
    poly(cv, [(x + 54, y - 43), (x + 69, y - 43), (x + 69, y - 29), (x + 54, y - 29)], hx('#7fb0b4')); cv.r(x + 55, y - 42, 14, 4, hx('#c4e0dc')); poly(cv, [(x + 72, y - 43), (x + 78, y - 42), (x + 86, y - 29), (x + 72, y - 29)], hx('#94c0c2')); cv.d.line([(x + 75, y - 40), (x + 80, y - 31)], fill=hx('#e0f0ec')); cv.r(x + 79, y - 33, 3, 4, hx('#fff4e0'))
    cv.r(x + 51, y - 45, 1, 34, INK); cv.r(x + 70, y - 28, 1, 17, INK); cv.r(x + 28, y - 45, 1, 34, drk(cream, .3)); cv.r(x + 54, y - 21, 6, 2, hx('#e0e4e0')); cv.r(x + 45, y - 21, 5, 2, hx('#e0e4e0')); cv.r(x + 71, y - 34, 4, 6, INK); cv.r(x + 72, y - 33, 2, 4, hx('#b8bcb8'))
    cv.r(x + 95, y - 22, 5, 6, INK); cv.r(x + 96, y - 21, 4, 4, hx('#fff0b0')); cv.r(x + 1, y - 22, 3, 7, INK); cv.r(x + 2, y - 21, 2, 5, hx('#e0483a')); cv.r(x + 94, y - 11, 10, 4, INK); cv.r(x + 95, y - 10, 8, 2, hx('#c8ccc8')); cv.r(x, y - 11, 8, 4, INK); cv.r(x + 1, y - 10, 6, 2, hx('#c8ccc8')); cv.r(x + 14, y - 20, 9, 4, drk(green, .16)); cv.r(x + 15, y - 17, 7, 1, lit(green, .3))
    for wx in (x + 20, x + 81): cv.circle(wx, y - 8, 11, drk(green, .55)); cv.circle(wx, y - 7, 9, hx('#2a2422')); cv.circle(wx, y - 7, 5, hx('#c8ccc8')); cv.circle(wx, y - 7, 2, hx('#7a7e7c')); cv.r(wx - 6, y - 13, 4, 1, hx('#5a5250'))
def car(cv, cx, foot, col):
    """Parked nose in, so this is the back of it."""
    c = hx(col); x = cx - 21; soft(cv, x + 2, foot - 3, 44, 7, .32); poly(cv, [(x + 5, foot - 44), (x + 37, foot - 44), (x + 40, foot - 26), (x + 2, foot - 26)], lit(c, .12)); cv.r(x + 6, foot - 43, 31, 2, lit(c, .4)); poly(cv, [(x + 6, foot - 38), (x + 36, foot - 38), (x + 39, foot - 25), (x + 3, foot - 25)], hx('#7fb0b4')); cv.d.line([(x + 10, foot - 28), (x + 15, foot - 36)], fill=hx('#d8ecdf')); cv.d.line([(x + 13, foot - 28), (x + 18, foot - 36)], fill=hx('#d8ecdf'))
    for wx in (x + 2, x + 32): cv.r(wx, foot - 8, 8, 9, INK); cv.r(wx + 1, foot - 7, 6, 7, hx('#3a3230'))
    cv.r(x, foot - 25, 42, 20, INK); cv.r(x + 1, foot - 24, 40, 18, c); cv.r(x + 1, foot - 24, 40, 2, lit(c, .3)); cv.r(x + 1, foot - 10, 40, 4, drk(c, .3)); cv.r(x + 2, foot - 21, 8, 5, INK); cv.r(x + 3, foot - 20, 6, 3, hx('#e0483a')); cv.r(x + 32, foot - 21, 8, 5, INK); cv.r(x + 33, foot - 20, 6, 3, hx('#e0483a')); cv.r(x + 14, foot - 19, 14, 7, INK); cv.r(x + 15, foot - 18, 12, 5, CREAM); cv.r(x + 17, foot - 16, 8, 1, INK); cv.r(x + 19, foot - 23, 4, 1, hx('#c8ccc8'))
def boom(cv):
    x, foot = 356, 334; soft(cv, x, foot - 1, 16, 4, .3); cv.ob(x, foot - 28, 12, 28, hx('#e8c848')); cv.r(x + 1, foot - 14, 10, 3, INK); cv.r(x + 3, foot - 24, 6, 5, hx('#4a3428')); cv.r(x + 4, foot - 23, 4, 3, hx('#e0483a'))
    for i in range(46): a = .92; px, py = x + 6 + math.cos(a) * i, foot - 26 - math.sin(a) * i; cv.r(px - 1, py - 1, 4, 4, INK)
    for i in range(46): a = .92; px, py = x + 6 + math.cos(a) * i, foot - 26 - math.sin(a) * i; cv.r(px, py, 2, 2, hx('#e0483a') if (i // 8) % 2 == 0 else CREAM)
def lamp(cv, cx, foot):
    soft(cv, cx - 5, foot - 1, 14, 3, .3); cv.r(cx - 2, foot - 58, 4, 58, INK); cv.r(cx - 1, foot - 58, 1, 58, hx('#9aa0a0')); cv.r(cx - 4, foot - 5, 8, 5, INK); cv.r(cx - 3, foot - 4, 6, 3, hx('#6a706e')); cv.r(cx - 7, foot - 66, 14, 9, INK); cv.r(cx - 6, foot - 65, 12, 3, hx('#6a706e')); cv.r(cx - 5, foot - 62, 10, 4, hx('#fff0c0'))
def fence(cv, x, last):
    foot = 351
    if not last: [(cv.r(x + 4, yy, 29, 3, INK), cv.r(x + 4, yy + 1, 29, 1, hx('#f0e4c8'))) for yy in (foot - 13, foot - 7)]
    cv.r(x, foot - 18, 5, 18, INK); cv.r(x + 1, foot - 17, 3, 16, hx('#f0e4c8')); cv.r(x + 3, foot - 17, 1, 16, hx('#c8b894'))
def oak(cv, x, foot, r, c='#4a8040'):
    q = random.Random(x * 7 + foot); base = hx(c); cv.ellipse_shadow(x + 5, foot, r + 3, 4, .26); cv.r(x - 3, foot - 16, 7, 16, INK); cv.r(x - 2, foot - 16, 5, 15, hx('#7a4a2a')); cv.r(x - 2, foot - 16, 2, 15, hx('#a87040')); cy = foot - 14 - r
    lumps = [(math.cos(a) * r * .55, math.sin(a) * r * .42, r * q.uniform(.5, .66)) for a in [i * math.tau / 7 + q.uniform(-.2, .2) for i in range(7)]] + [(0, 0, r * .8)]
    for dx, dy, rr in lumps: cv.circle(round(x + dx), round(cy + dy), round(rr), base)
    for dx, dy, rr in lumps: cv.circle(round(x + dx), round(cy + dy), round(rr) - 1, base, False)
    for dx, dy, rr in lumps: cv.circle(round(x + dx - 2), round(cy + dy - 3), max(2, round(rr * .6)), lit(base, .14), False)
    for _ in range(r * 2): a, d = q.uniform(0, math.tau), q.uniform(0, .8); px, py = x + math.cos(a) * r * d - 3, cy + math.sin(a) * r * d * .8 - 4; cv.r(px, py, 3, 2, hx('#8cc054') if py < cy else hx('#66a048'))
    for _ in range(r): a = q.uniform(.3, 2.8); cv.r(x + math.cos(a) * r * .75, cy + math.sin(a) * r * .75, 3, 2, drk(base, .22))
def pine(cv, x, foot, h):
    cv.ellipse_shadow(x + 4, foot, h // 4, 3, .26); cv.r(x - 2, foot - 8, 5, 8, INK); cv.r(x - 1, foot - 8, 3, 7, hx('#7a4a2a'))
    for i in range(4): w = h * (.34 - i * .065); yy = foot - 6 - i * h * .2; poly(cv, [(x - w, yy), (x + w, yy), (x, yy - h * .36)], hx('#3a6a44')); poly(cv, [(x - w + 3, yy - 1), (x - 1, yy - 1), (x - 1, yy - h * .3)], hx('#4f8450'), None)
def bench(cv, x): soft(cv, x + 2, 116, 44, 4, .25); cv.r(x + 3, 107, 3, 10, INK); cv.r(x + 38, 107, 3, 10, INK); [(cv.r(x, yy, 44, 4, INK), cv.r(x + 1, yy + 1, 42, 2, hx('#b07a44'))) for yy in (96, 100)]; cv.r(x - 1, 105, 46, 5, INK); cv.r(x, 106, 44, 3, hx('#c48a50'))
def picnic(cv, x, foot): soft(cv, x + 3, foot - 2, 54, 5, .26); [(cv.r(x + dx, foot - 16, 4, 16, INK), cv.r(x + dx + 1, foot - 16, 2, 15, hx('#8a5a34'))) for dx in (10, 42)]; cv.r(x - 2, foot - 9, 60, 5, INK); cv.r(x - 1, foot - 8, 58, 3, hx('#a8703a')); cv.r(x + 2, foot - 24, 52, 9, INK); cv.r(x + 3, foot - 23, 50, 7, hx('#c48a50')); [cv.r(x + 3, yy, 50, 1, hx('#9a6838')) for yy in (foot - 21, foot - 19)]; cv.r(x + 12, foot - 28, 4, 5, hx('#fff4e0')); cv.r(x + 30, foot - 27, 9, 4, hx('#c85848'))
def flagpole(cv): x, foot = 806, 330; cv.r(x - 6, foot - 4, 13, 5, INK); cv.r(x - 5, foot - 3, 11, 3, hx('#c8bca0')); cv.r(x - 1, foot - 92, 3, 90, INK); cv.r(x, foot - 92, 1, 90, hx('#d8dcd8')); cv.circle(x + 1, foot - 93, 2, hx('#e8c848'))
def yard(cv):
    """The switchyard, fenced, with the lines going off to town."""
    x, y, w, h = 1440, 224, 84, 176; cv.r(x, y + 10, w, h - 10, INK); cv.r(x + 1, y + 11, w - 2, h - 12, hx('#b4ac9c')); q = random.Random(3); [cv.r(x + 2 + q.randrange(w - 5), y + 12 + q.randrange(h - 15), 2, 1, hx(q.choice(['#c8c0b0', '#9a9284']))) for _ in range(420)]
    for ty in (y + 74, y + 140):                           # two transformers
        soft(cv, x + 14, ty, 50, 5, .3); cv.ob(x + 12, ty - 28, 48, 28, hx('#8a9a94')); [cv.r(xx, ty - 24, 2, 21, hx('#6a7a74')) for xx in range(x + 16, x + 57, 5)]; cv.ob(x + 18, ty - 38, 26, 10, hx('#a0aea8'))
        for i in range(3): bx = x + 20 + i * 10; cv.r(bx, ty - 50, 4, 12, INK); cv.r(bx + 1, ty - 49, 2, 11, hx('#a8583a')); cv.r(bx - 1, ty - 46, 6, 1, INK); cv.r(bx - 1, ty - 42, 6, 1, INK)
    for i in range(-1, 2): cv.d.line([(x + 42 + i * 24, y - 44), (x + 31 + i * 10, y + 24)], fill=INK)
    for s in (-1, 1): cv.d.line([(x + 42 + s * 4, y - 60), (x + 42 + s * 16, y + 28)], fill=INK, width=2)
    [cv.d.line([(x + 42 - 5 - i * 3, y - 40 + i * 20), (x + 42 + 8 + i * 3, y - 24 + i * 20)], fill=INK) for i in range(3)]; [cv.r(x + 42 - q_, yy, 2 * q_, 2, INK) for q_, yy in ((26, y - 46), (20, y - 34))]; flash(cv, x + 42, y - 60)
    for yy in (y + 10, y + h - 14): [cv.r(xx, yy - 8, 1, 22, hx('#6a6e6c')) for xx in range(x, x + w, 6)]; cv.r(x, yy - 8, w, 1, INK); cv.r(x, yy + 13, w, 1, INK)
    sign(cv, x + 42, y + h - 14, 'DANGER', hx('#e8c848'), INK, 1)
def rack(cv): x, foot = 690, 236; [cv.r(x + i * 12, foot - 14, 2, 14, INK) for i in range(5)]; cv.r(x, foot - 15, 50, 2, INK); [(cv.circle(x + 8 + d, foot - 6, 6, hx('#3a3230')), cv.circle(x + 8 + d, foot - 6, 4, hx('#e6d9b8'), False)) for d in (0, 20)]; cv.d.line([(x + 8, foot - 6), (x + 15, foot - 16), (x + 24, foot - 16), (x + 28, foot - 6)], fill=hx('#c8503e'), width=2)

THINGS = [
    ('roof', 240, cafe), ('mat', 100, cafe_porch), ('porch', 150, cafe_awning), ('roof', 384, arcade), ('roof', 288, hall), ('mat', 100, hall_mat), ('porch', 208, hall_porch), ('roof', 128, control), ('roof', 448, eng), ('roof', 320, breakroom), ('roof', 192, core),
    ('dome-pwr', 193, dome_pwr), ('dome-bwr', 193, dome_bwr), ('dome-pebble', 193, dome_pebble), ('roof', 480, maint), ('stack', 160, tower), ('stack', 160.5, stack), ('van', 272, van), ('car', 288, lambda c: car(c, 475, 288, '#4a7aa0')), ('car', 288, lambda c: car(c, 541, 288, '#b8583e')), ('boom', 336, boom),
    ('lamp', 144, lambda c: lamp(c, 328, 144)), ('lamp', 144, lambda c: lamp(c, 584, 144)), ('lamp', 144, lambda c: lamp(c, 776, 144)), *(('fence', 352, lambda c, x=x: fence(c, x, x in (320, 640))) for x in [k * 16 for k in range(14, 41, 2) if not 22 <= k <= 26]),
    *(('bench', 117, lambda c, x=x: bench(c, x)) for x in (250, 480, 700)), ('bench', 470, lambda c: picnic(c, 300, 470)), ('bench', 508, lambda c: picnic(c, 420, 508)), ('plant', 330, flagpole), ('yard', 400, yard), ('bench', 236, rack),
    *(('plant', y, lambda c, x=x, y=y, r=r: oak(c, x, y, r, '#4a8040' if (x + y) % 3 else '#5a8a3c')) for x, y, r in ((236, 470, 20), (508, 452, 22), (620, 440, 17), (760, 452, 20), (380, 584, 22), (180, 540, 18), (60, 470, 19), (806, 600, 18), (560, 600, 17), (1420, 470, 19), (1010, 586, 20), (1300, 596, 18), (1476, 560, 21), (740, 258, 17), (660, 300, 15))),
    *(('plant', y, lambda c, x=x, y=y, h=h: pine(c, x, y, h)) for x, y, h in ((24, 566, 50), (58, 604, 56), (120, 614, 48), (300, 626, 54), (470, 628, 48), (650, 620, 56), (700, 580, 46), (900, 618, 54), (946, 560, 46), (1110, 616, 56), (1180, 580, 48), (1390, 620, 54), (1510, 470, 50), (1518, 622, 56), (18, 436, 46))),
    *(('plant', y, lambda c, x=x, y=y: bush(c, x, y, 8)) for x, y in ((588, 232), (602, 238), (636, 226), (700, 330), (1100, 350), (1200, 350), (1400, 214), (240, 372), (560, 372))),
]
def pieces():
    out = []
    for kind, foot, draw in THINGS:
        cv = Cv(W, H); draw(cv); box = cv.im.getbbox(); out.append((kind, foot, box[0], box[1], cv.im.crop(box)))
    return out
def whole(kind='pwr'):
    im = ground().im
    for k, foot, x, y, p in sorted(pieces(), key=lambda q: q[1]):
        if not k.startswith('dome-') or k == f'dome-{kind}': im.alpha_composite(p, (x, y))
    return im
def plan(kind):
    im = whole(kind).convert('RGB')
    if kind == 'msr':                                      # its air coolers are drawn in the game (hallPlant.ts), so the plan needs them put in
        d = ImageDraw.Draw(im); d.rectangle([1252, 98, 1435, 129], fill=hx('#b8bcb0'), outline=INK)
        for cx in range(1270, 1430, 37): d.ellipse([cx - 11, 103, cx + 11, 125], fill=hx('#4a5a62'), outline=INK); d.ellipse([cx - 3, 111, cx + 3, 117], fill=hx('#c9a227'))
    return im.resize((W // 2, H // 2), Image.BOX).quantize(160, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
if __name__ == '__main__':
    if '--look' in sys.argv: f = sys.argv[sys.argv.index('--look') + 1]; whole(sys.argv[-1] if sys.argv[-1] in ('bwr', 'pebble', 'salt') else 'pwr').convert('RGB').save(f); sys.exit(0)
    base = ground().im; stamps = []; x = W; y = wide = 0; place = []
    for kind, foot, px, py, im in sorted(pieces(), key=lambda q: (-q[4].width, -q[4].height)):
        if y + im.height > H: x, y, wide = x + wide, 0, 0
        place.append((im, x, y)); stamps.append((foot, f'    {{ kind: "{kind}", x: {px}, y: {py}, foot: {foot}, sx: {x}, sy: {y}, sw: {im.width}, sh: {im.height} }},')); y += im.height; wide = max(wide, im.width)
    sheet = Image.new('RGBA', (x + wide, H), (0, 0, 0, 0)); sheet.paste(base, (0, 0)); [sheet.alpha_composite(im, (sx, sy)) for im, sx, sy in place]
    art, p = f'{ROOT}/public/art/rooms/gate/candy.png', f'{ROOT}/src/game/roomAtlas.ts'; t = open(p).read(); a = t.index('  gate: {'); b = t.index('  ] },', a) + len('  ] },')
    lines = '  gate: { src: "/art/rooms/gate/candy.png?v=candy1", stamps: [\n' + '\n'.join(q for _, q in sorted(stamps, key=lambda q: q[0])) + '\n  ] },'
    if '--check' in sys.argv:
        same = os.path.exists(art) and Image.open(art).convert('RGBA').tobytes() == sheet.tobytes(); print('picture', 'same' if same else 'DIFFERS', '- stamps', 'same' if t[a:b] == lines else 'DIFFER'); sys.exit(0 if same and t[a:b] == lines else 1)
    sheet.save(art); open(p, 'w').write(t[:a] + lines + t[b:]); whole().crop((176, 126, 496, 306)).save(f'{ROOT}/public/art/gen/stills/look_gate.png'); whole().crop((0, 40, 840, 600)).resize((48, 32), Image.BOX).convert('RGB').save(f'{ROOT}/public/art/gen/stills/glimpse_gate.png')
    # the plant map on the pause screen: the same place, half the size, one for each reactor
    for k in ('pwr', 'bwr', 'pebble', 'msr'): plan(k).save(f'{ROOT}/public/art/ui/plant-map-{k}.png')
    print('the lot', sheet.size, len(stamps), 'stamps', os.path.getsize(art) // 1024, 'KB')
