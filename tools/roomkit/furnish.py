"""The plant's rooms and Mabel's parlor, furnished again (24 December 2026).

The owner asked whether the desks and the other props could use a touch-up in the new design, and what looked out of
place. Next to the café and the lot, nearly all of it did: lamps whose legs didn't touch them, plants made of squares,
desks with nothing holding them up, a sitting-room lamp in the reactor hall, doors that were dark slabs, and dashes and
stains on the floors. This paints the same seven rooms with everything where it was (content.ts), so nobody walks
anywhere new and nothing you use has moved.

    python3 tools/roomkit/furnish.py             # public/art/rooms/<room>/plant*.png and the stamps in roomAtlas.ts
    python3 tools/roomkit/furnish.py --look DIR  # just the rooms, to look at
    python3 tools/roomkit/furnish.py --check     # what's in the game is what this paints
"""
import math, os, random, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.environ.setdefault('CC_REPO', os.path.abspath(f'{HERE}/../..'))
from PIL import Image
from kit import Cv, OL as INK, drk, hashf, hx, lit, mix
from gate_candy import CREAM, crate, doors, poly, sign, soft, words
ROOT = os.path.abspath(f'{HERE}/../..')
FLOOR = 66                                              # where the wall meets the floor
STEEL, STEELD, WOOD, WOODL, WOODD, PAPER, SCREEN, GREENL = [hx(c) for c in ('#9aa6aa', '#6a787e', '#a06a3c', '#c48a50', '#6e4526', '#f6ecd6', '#1e3a3c', '#7fd0a0')]

# ------------------------------------------------------------------------------------------------ small things
def paper(cv, x, y, w, h, col=PAPER, lines=True, tilt=0):
    cv.r(x - 1, y - 1, w + 2, h + 2, INK); cv.r(x, y, w, h, col)
    if lines: [cv.r(x + 2, yy, w - 4 - (hashf(x, yy) % 3), 1, drk(col, .4)) for yy in range(y + 2, y + h - 1, 3)]
def mug(cv, x, y, c='#c8503e'): cv.r(x - 1, y - 1, 7, 7, INK); cv.r(x, y, 5, 5, hx(c)); cv.r(x, y, 5, 1, hx('#4a2c1c')); cv.r(x + 6, y + 1, 2, 3, INK); cv.r(x, y + 1, 1, 4, lit(hx(c), .35))
def monitor(cv, x, y, w, h, face, body='#d8d0bc', foot=True):
    b = hx(body); foot and (cv.r(x + w // 2 - 4, y + h - 1, 9, 4, INK), cv.r(x + w // 2 - 3, y + h, 7, 2, drk(b, .25)), cv.r(x + w // 2 - 7, y + h + 2, 15, 3, INK), cv.r(x + w // 2 - 6, y + h + 3, 13, 1, b))
    cv.r(x, y, w, h, INK); cv.r(x + 1, y + 1, w - 2, h - 2, b); cv.r(x + 1, y + 1, w - 2, 1, lit(b, .4)); cv.r(x + w - 2, y + 1, 1, h - 2, drk(b, .2)); cv.r(x + 3, y + 3, w - 6, h - 7, INK); cv.r(x + 4, y + 4, w - 8, h - 9, SCREEN); face(x + 4, y + 4, w - 8, h - 9); cv.r(x + w - 6, y + h - 3, 2, 1, hx('#7fd080'))
def text(cv, x, y, w, h, cols=('#7fd0a0', '#e8c450', '#7fd0a0', '#a8d0c8')):
    for i, yy in enumerate(range(y + 1, y + h - 1, 2)): cv.r(x + 1 + (i % 3 == 2) * 2, yy, max(2, (hashf(x + i, y) % (w - 4)) + 2 if w > 5 else 2), 1, hx(cols[i % len(cols)]))
def keyboard(cv, x, y, w=18, c='#d8d0bc'): cv.r(x - 1, y - 1, w + 2, 6, INK); cv.r(x, y, w, 4, hx(c)); [cv.r(x + 1 + i * 2, y + 1 + (j * 2), 1, 1, drk(hx(c), .4)) for i in range(w // 2) for j in range(2)]
def drawers(cv, x, y, w, h, n, col, pull='#e8c450'):
    c = hx(col); cv.r(x, y, w, h, INK); cv.r(x + 1, y + 1, w - 2, h - 2, c); each = (h - 2) / n
    for i in range(n): yy = round(y + 1 + i * each); hh = round(y + 1 + (i + 1) * each) - yy; cv.r(x + 2, yy + 1, w - 4, hh - 2, lit(c, .1)); cv.r(x + 2, yy + 1, w - 4, 1, lit(c, .32)); cv.r(x + 2, yy + hh - 2, w - 4, 1, drk(c, .25)); cv.r(x + 1, yy + hh - 1, w - 2, 1, drk(c, .5)); cv.r(x + w // 2 - 3, yy + hh // 2, 6, 2, INK); cv.r(x + w // 2 - 3, yy + hh // 2, 6, 1, hx(pull))
def desktop(cv, x, y, w, d, col):
    """The top of a desk: how deep it is, and its front edge."""
    c = hx(col); cv.r(x, y, w, d + 5, INK); cv.r(x + 1, y + 1, w - 2, d - 1, lit(c, .1)); cv.r(x + 1, y + 1, w - 2, 1, lit(c, .38)); [cv.r(x + 3 + hashf(x, yy) % 7, yy, w - 14 - hashf(yy, x) % 11, 1, drk(c, .07)) for yy in range(y + 3, y + d - 1, 3)]; cv.r(x + 1, y + d, w - 2, 4, drk(c, .14)); cv.r(x + 1, y + d, w - 2, 1, lit(c, .26)); cv.r(x + 1, y + d + 3, w - 2, 1, drk(c, .36))
def under(cv, x, y, w, foot, h=5): soft(cv, x + 3, foot - 2, w, h, .26)
def books(cv, x, y, w, h, seed=0):
    r = random.Random(seed); xx = x
    while xx < x + w - 2:
        bw = r.choice([3, 4, 4, 5]); bh = h - r.choice([0, 0, 1, 3]); c = hx(r.choice(['#c8503e', '#3f6a86', '#d8a63a', '#5f8f68', '#7c5aa4', '#e8dcc0', '#8a4a2c', '#d8784a']))
        if xx + bw > x + w: break
        cv.r(xx, y + h - bh, bw, bh, INK); cv.r(xx + 1, y + h - bh + 1, bw - 1, bh - 1, c); cv.r(xx + 1, y + h - bh + 1, 1, bh - 1, lit(c, .3)); cv.r(xx + 1, y + h - bh + 4, bw - 1, 2, lit(c, .55)); xx += bw
def fern(cv, x, foot, h=46, pot='#c8643c', seed=1):
    """A real plant: stems from one place, leaves that hang."""
    r = random.Random(seed); p = hx(pot); cv.ellipse_shadow(x + 3, foot, 13, 3, .28); ph = 16; poly(cv, [(x - 9, foot - ph), (x + 9, foot - ph), (x + 7, foot), (x - 7, foot)], p); cv.r(x - 7, foot - ph + 1, 3, ph - 2, lit(p, .25)); cv.r(x + 4, foot - ph + 4, 3, ph - 5, drk(p, .2)); cv.r(x - 11, foot - ph - 2, 23, 5, INK); cv.r(x - 10, foot - ph - 1, 21, 3, lit(p, .16)); cv.r(x - 8, foot - ph - 1, 17, 1, hx('#4a3020'))
    top, g = foot - ph - 2, [hx(c) for c in ('#2f6a3c', '#3f8248', '#58994e', '#74b05a')]
    for k, (deg, ln, wd) in enumerate(((90, 1, 7), (52, .92, 7), (128, .92, 7), (22, .72, 6), (158, .72, 6), (72, .7, 6), (108, .66, 6), (38, .56, 5), (142, .52, 5))):
        a = math.radians(deg + r.uniform(-5, 5)); L = (h - ph) * ln; c = g[min(3, k // 3 + (k % 2))]; up, dn = [], []; mid = []
        for q in range(9):
            u = q / 8; bx = x + math.cos(a) * L * u; by = top - math.sin(a) * L * u + u ** 2.4 * L * .42 * abs(math.cos(a)); w2 = wd * math.sin(math.pi * min(1, .1 + u * .9)) ** .8 * .62; nx, ny = math.sin(a), math.cos(a); up.append((bx - nx * w2, by - ny * w2)); dn.append((bx + nx * w2, by + ny * w2)); mid.append((round(bx), round(by)))
        poly(cv, up + dn[::-1], c, drk(c, .62)); cv.d.line(mid[1:7], fill=lit(c, .3))
def floor_lamp(cv, x, foot, shade='#f6e2b4', tall=48):
    cv.ellipse_shadow(x + 2, foot - 1, 9, 3, .28); cv.r(x - 7, foot - 4, 15, 4, INK); cv.r(x - 6, foot - 4, 13, 2, hx('#b8883a')); cv.r(x - 1, foot - tall + 14, 3, tall - 17, INK); cv.r(x, foot - tall + 14, 1, tall - 17, hx('#e8c878')); s = hx(shade); y = foot - tall; poly(cv, [(x - 6, y), (x + 6, y), (x + 10, y + 15), (x - 10, y + 15)], s); [cv.r(x - 7 + i * 4, y + 2, 1, 12, drk(s, .12)) for i in range(4)]; cv.r(x - 5, y + 1, 11, 1, lit(s, .6)); cv.r(x - 9, y + 13, 19, 1, drk(s, .28)); cv.r(x + 5, y + 16, 1, 5, INK)
def work_light(cv, x, foot, tall=54):
    """What a plant stands in a dark corner: two floodlights on a yellow tripod."""
    cv.ellipse_shadow(x + 2, foot - 1, 13, 3, .28); mid = foot - 24
    for dx in (-10, 0, 10): cv.d.line([(x, mid), (x + dx, foot - 1)], fill=INK, width=3); cv.d.line([(x, mid), (x + dx, foot - 2)], fill=hx('#e8c040'), width=1)
    cv.r(x - 1, foot - tall + 14, 3, tall - 36, INK); cv.r(x, foot - tall + 14, 1, tall - 36, hx('#e8c040')); y = foot - tall; cv.r(x - 13, y + 12, 27, 3, INK); cv.r(x - 12, y + 13, 25, 1, hx('#e8c040'))
    for dx in (-13, 2): cv.r(x + dx, y, 12, 13, INK); cv.r(x + dx + 1, y + 1, 10, 11, hx('#d89a28')); cv.r(x + dx + 2, y + 3, 8, 8, hx('#fff6cc')); cv.r(x + dx + 2, y + 3, 8, 2, hx('#ffffff')); [cv.r(x + dx + 4 + i * 3, y + 3, 1, 8, hx('#e8d088')) for i in range(2)]
def office_chair(cv, x, foot, col='#3f6a86'):
    """Pushed in, with its back to you."""
    c = hx(col); cv.ellipse_shadow(x + 1, foot - 1, 12, 3, .28); [(cv.r(x + dx - 1, foot - 4, 4, 4, INK), cv.r(x + dx, foot - 3, 2, 2, hx('#5a5658'))) for dx in (-10, 0, 9)]; cv.r(x - 10, foot - 6, 22, 3, INK); cv.r(x - 9, foot - 6, 20, 1, STEEL); cv.r(x - 1, foot - 13, 4, 8, INK); cv.r(x, foot - 13, 2, 8, STEEL)
    cv.r(x - 12, foot - 17, 26, 6, INK); cv.r(x - 11, foot - 16, 24, 4, drk(c, .12)); cv.r(x - 14, foot - 23, 4, 9, INK); cv.r(x + 12, foot - 23, 4, 9, INK); cv.r(x - 13, foot - 23, 2, 3, STEELD); cv.r(x + 13, foot - 23, 2, 3, STEELD)
    cv.r(x - 9, foot - 38, 20, 23, INK); cv.r(x - 8, foot - 39, 18, 25, INK); cv.r(x - 8, foot - 38, 18, 22, c); cv.r(x - 7, foot - 38, 16, 1, lit(c, .4)); cv.r(x - 8, foot - 37, 1, 20, lit(c, .25)); cv.r(x + 8, foot - 37, 2, 20, drk(c, .22)); [cv.r(x - 6, yy, 14, 1, drk(c, .16)) for yy in range(foot - 33, foot - 18, 5)]
def rug(cv, x, y, w, h, col, edge):
    c, e = hx(col), hx(edge); soft(cv, x + 2, y + h, w, 2, .18); cv.r(x, y, w, h, INK); cv.r(x + 1, y + 1, w - 2, h - 2, e); cv.r(x + 4, y + 4, w - 8, h - 8, drk(c, .3)); cv.r(x + 5, y + 5, w - 10, h - 10, c); [cv.r(xx, yy, 2, 2, mix(c, e, .5)) for yy in range(y + 9, y + h - 8, 8) for xx in range(x + 9 + ((yy - y) // 8 % 2) * 5, x + w - 8, 10)]
def tube(cv, cx): cv.r(cx - 12, 5, 24, 2, INK); cv.r(cx - 13, 7, 26, 9, INK); cv.r(cx - 12, 8, 24, 7, hx('#d8d4c8')); cv.r(cx - 10, 9, 20, 5, hx('#fffbe8')); cv.r(cx - 10, 11, 20, 1, hx('#f0e4b8'))
def frame(cv, x, y, w, h, col='#8a5a34'): cv.r(x - 1, y - 1, w + 2, h + 2, INK); cv.r(x, y, w, h, hx(col)); cv.r(x, y, w, 1, lit(hx(col), .4)); cv.r(x + 2, y + 2, w - 4, h - 4, PAPER)
def extinguisher(cv, x, y): cv.r(x - 1, y - 6, 12, 26, hx('#f6ecd6')); cv.r(x + 1, y + 2, 8, 17, INK); cv.r(x + 2, y + 3, 6, 15, hx('#d8402e')); cv.r(x + 2, y + 3, 2, 14, hx('#f08070')); cv.r(x + 3, y - 1, 4, 4, INK); cv.r(x + 1, y - 2, 8, 2, INK); cv.r(x + 8, y, 1, 8, INK); cv.r(x + 3, y + 9, 5, 4, PAPER)

# ------------------------------------------------------------------------------------------------ rooms: walls, floors, doors
def walls(cv, w, top, low, trim, kind='panel', rail=40):
    a, b, t = hx(top), hx(low), hx(trim); cv.r(0, 0, w, FLOOR, a); cv.r(0, 0, w, 3, drk(a, .42)); cv.r(0, 3, w, 1, lit(a, .25)); cv.blend(0, 4, w, 8, (42, 22, 16), .06)
    if kind == 'panel': [(cv.r(x, 4, 1, rail - 4, drk(a, .07)), cv.r(x + 1, 4, 1, rail - 4, lit(a, .12))) for x in range(24, w, 48)]
    if kind == 'metal': [(cv.r(x, 4, 1, 56, drk(a, .16)), cv.r(x + 1, 4, 1, 56, lit(a, .14)), [cv.r(x + 4, yy, 1, 1, lit(a, .3)) for yy in (10, 34)]) for x in range(0, w, 32)]
    cv.r(0, rail, w, FLOOR - rail, b); cv.r(0, rail, w, 1, INK); cv.r(0, rail + 1, w, 3, t); cv.r(0, rail + 1, w, 1, lit(t, .35)); cv.r(0, rail + 4, w, 1, drk(b, .35))
    if kind == 'panel':
        for x in range(4, w, 24): cv.r(x, rail + 8, 18, 10, drk(b, .1)); cv.r(x, rail + 8, 18, 1, drk(b, .28)); cv.r(x, rail + 8, 1, 10, drk(b, .22)); cv.r(x + 17, rail + 8, 1, 10, lit(b, .2)); cv.r(x, rail + 17, 18, 1, lit(b, .2))
    cv.r(0, FLOOR - 6, w, 1, drk(b, .4)); cv.r(0, FLOOR - 5, w, 4, drk(b, .32)); cv.r(0, FLOOR - 5, w, 1, lit(b, .08)); cv.r(0, FLOOR - 1, w, 1, INK)
def tiles(cv, w, h, size, a, b, seam=.12, seed=1):
    a, b = hx(a), hx(b); r = random.Random(seed)
    for j, y in enumerate(range(FLOOR, h, size)):
        for i, x in enumerate(range(0, w, size)):
            c = a if (i + j) % 2 == 0 else b; v = hashf(i, j, seed) % 7; c = lit(c, .04) if v == 1 else drk(c, .03) if v == 2 else c; cv.r(x, y, size, size, c); cv.r(x, y, size, 1, lit(c, .16)); cv.r(x, y, 1, size, lit(c, .1)); cv.r(x, y + size - 1, size, 1, drk(c, seam)); cv.r(x + size - 1, y, 1, size, drk(c, seam))
            for _ in range(size // 11): cv.r(x + 2 + r.randrange(size - 5), y + 2 + r.randrange(size - 4), r.choice([1, 1, 2]), 1, r.choice([lit(c, .12), drk(c, .06)]))
    soft(cv, 0, FLOOR, w, 4, .16); soft(cv, 0, FLOOR + 4, w, 3, .07)
def planks(cv, w, h, col, seed=1):
    base = hx(col)
    for row, y in enumerate(range(FLOOR, h, 10)):
        x = -(hashf(row, seed) % 5) * 14
        while x < w:
            ln = 48 + (hashf(row, x + 99, seed) % 4) * 14; v = hashf(x + 77, row, seed) % 5; c = [base, lit(base, .07), drk(base, .05), base, lit(base, .035)][v]; cv.r(x, y, ln, 10, c); cv.r(x, y, ln, 1, lit(c, .16)); cv.r(x, y + 9, ln, 1, drk(c, .2)); cv.r(x + ln - 1, y, 1, 10, drk(c, .24)); [cv.r(x + 5 + hashf(x, q, row) % max(6, ln - 22), y + 3 + q * 3, 6 + hashf(q, x) % 8, 1, drk(c, .08)) for q in range(2)]; cv.px(x + 2, y + 4, drk(c, .34)); cv.px(x + ln - 4, y + 4, drk(c, .34)); x += ln
    soft(cv, 0, FLOOR, w, 4, .16); soft(cv, 0, FLOOR + 4, w, 3, .07)
def plates(cv, w, h, col, grilles=()):
    base = hx(col)
    for j, y in enumerate(range(FLOOR, h, 32)):
        for i, x in enumerate(range(0, w, 32)):
            v = hashf(i, j, 5) % 6; c = lit(base, .04) if v == 1 else drk(base, .04) if v == 2 else base; cv.r(x, y, 32, 32, c); cv.r(x, y, 32, 1, lit(c, .2)); cv.r(x, y, 1, 32, lit(c, .12)); cv.r(x, y + 31, 32, 1, drk(c, .3)); cv.r(x + 31, y, 1, 32, drk(c, .3)); [(cv.r(x + a, y + b, 2, 2, drk(c, .28)), cv.px(x + a, y + b, lit(c, .35))) for a in (3, 27) for b in (3, 27)]
            [cv.r(x + 7 + q * 6 + (p % 2) * 3, y + 8 + p * 5, 3, 1, lit(c, .13) if (q + p) % 2 else drk(c, .1)) for p in range(4) for q in range(3)]
            if (i, j) in grilles: cv.r(x + 8, y + 9, 16, 14, INK); cv.r(x + 9, y + 10, 14, 12, drk(c, .5)); [cv.r(x + 9, yy, 14, 1, lit(c, .02)) for yy in range(y + 11, y + 22, 3)]
    soft(cv, 0, FLOOR, w, 5, .2)
def lip(cv, w, h, col, gaps):
    """The wall nearest you, cut off low, with a way through it at each door."""
    c = hx(col); cv.r(0, h - 9, w, 9, INK); cv.r(0, h - 8, w, 8, drk(c, .3)); cv.r(0, h - 8, w, 3, c); cv.r(0, h - 8, w, 1, lit(c, .3))
    for x0, x1, name, mat in gaps:
        cv.r(x0 + 2, h - 9, x1 - x0 - 4, 9, INK); cv.r(x0 + 4, h - 9, x1 - x0 - 8, 9, hx('#2a1c16')); [(cv.r(a, h - 15, 6, 15, INK), cv.r(a + 1, h - 14, 4, 14, hx('#a06a3c')), cv.r(a + 1, h - 14, 4, 2, hx('#d8a468'))) for a in (x0 - 2, x1 - 4)]; m = hx(mat); mx, mw, my = x0 + 6, x1 - x0 - 12, h - 26; cv.r(mx, my, mw, 16, INK); cv.r(mx + 1, my + 1, mw - 2, 14, m); cv.r(mx + 3, my + 3, mw - 6, 1, lit(m, .3)); cv.r(mx + 3, my + 12, mw - 6, 1, lit(m, .3)); words(cv, mx + (mw - len(name) * 4 + 1) // 2, my + 6, name, CREAM)
def side(cv, w, y0, y1, name, mat, right=False, wood='#a06a3c'):
    """A door in a side wall: you see its frame, its mat, and the dark through it."""
    X = (lambda x, n: w - x - n) if right else (lambda x, n: x); c = hx(wood); B = lambda x, y, n, t, col: cv.r(X(x, n), y, n, t, col)
    B(0, y0 - 14, 15, y1 - y0 + 18, INK); B(0, y0, 13, y1 - y0, hx('#241712')); B(0, y0, 6, y1 - y0, hx('#170e0a')); B(0, y0 - 13, 14, 13, c); B(0, y0 - 13, 14, 2, lit(c, .35)); B(0, y0 - 3, 14, 3, drk(c, .3)); B(0, y1, 14, 3, c); B(0, y1, 14, 1, lit(c, .3)); B(11, y0, 3, y1 - y0, drk(c, .1)); B(13, y0, 1, y1 - y0, lit(c, .2))
    if name: n = len(name) * 4 + 5; B(1, y0 - 24, n, 11, INK); B(2, y0 - 23, n - 2, 9, hx('#2a1c16')); words(cv, X(4, len(name) * 4 - 1), y0 - 21, name, hx('#ffe6a8'))
    if mat: m = hx(mat); B(16, y0 + 10, 22, y1 - y0 - 20, INK); B(17, y0 + 11, 20, y1 - y0 - 22, m); B(19, y0 + 13, 1, y1 - y0 - 26, lit(m, .3)); B(34, y0 + 13, 1, y1 - y0 - 26, lit(m, .3)); [B(22, yy, 10, 1, lit(m, .14)) for yy in range(y0 + 16, y1 - 14, 4)]
def north(cv, cx, name, col='#5a6a74', back='#2a1c16', w=40): doors(cv, cx, FLOOR - 1, w, 42, hx(col)); sign(cv, cx, 6, name, hx(back), hx('#ffe6a8'), 1)

# ------------------------------------------------------------------------------------------------ the corridor
def corridor():
    cv = Cv(384, 256); walls(cv, 384, '#ecdcbc', '#8fae92', '#f8ecd0'); tiles(cv, 384, 256, 32, '#ecdcb6', '#e2cfa4'); [tube(cv, x) for x in (31, 119, 261, 343)]; north(cv, 192, 'CONTROL ROOM', '#4a6478')
    extinguisher(cv, 40, 26);
    cv.r(122, 17, 38, 23, INK); cv.r(123, 18, 36, 21, hx('#8a5a34')); cv.r(125, 20, 32, 17, hx('#d0a070'))   # what's on: a rota, a cake sale, a lost glove
    for px, py, pw, ph, c in ((127, 21, 9, 12, '#fbf8ee'), (138, 22, 8, 7, '#ffe080'), (148, 21, 8, 10, '#a8d4e8'), (138, 31, 11, 5, '#f0b8a8')): cv.r(px, py, pw, ph, hx(c)); cv.r(px + pw // 2, py - 1, 2, 2, hx('#c8403a')); [cv.r(px + 1, yy, pw - 3, 1, drk(hx(c), .3)) for yy in range(py + 3, py + ph - 1, 2)]
    cv.r(320, 20, 26, 20, INK); cv.r(321, 21, 24, 18, PAPER); cv.r(331, 24, 4, 12, hx('#c8403a')); cv.r(327, 28, 12, 4, hx('#c8403a')); cv.r(321, 21, 24, 1, hx('#ffffff'))
    side(cv, 384, 96, 160, 'LOT', None); side(cv, 384, 96, 160, 'BREAK', None, True); lip(cv, 384, 256, '#8fae92', [(160, 224, 'ENG', '#5f8f68')])
    def poster(cv):                                     # hard hats, eyes, ears
        frame(cv, 67, 17, 26, 24, '#c8a040'); cv.r(69, 19, 22, 20, hx('#3f6a86')); cv.r(74, 26, 12, 7, INK); cv.r(75, 26, 10, 6, hx('#e0a878')); cv.r(73, 21, 14, 5, INK); cv.r(74, 21, 12, 4, hx('#e8b830')); cv.r(76, 21, 5, 1, hx('#fff0a8')); cv.r(71, 25, 18, 2, INK); cv.r(72, 25, 16, 1, hx('#c8901c')); cv.r(74, 28, 12, 2, INK); cv.r(75, 28, 4, 2, hx('#a8e0f0')); cv.r(81, 28, 4, 2, hx('#a8e0f0')); cv.r(69, 33, 22, 6, INK); words(cv, 75, 34, 'PPE', hx('#ffe080'))
    def plan(cv):                                       # where you are
        frame(cv, 291, 17, 26, 24, '#8a5a34'); [cv.r(x, y, w, h, hx(c)) for x, y, w, h, c in ((294, 20, 7, 6, '#c46040'), (303, 20, 5, 8, '#6f9276'), (310, 20, 5, 5, '#aeb4ac'), (303, 30, 5, 5, '#7aa482'), (310, 28, 5, 4, '#d89a6c'), (294, 33, 7, 4, '#5f86a2'))]; cv.r(294, 28, 21, 1, hx('#b8a888')); cv.r(301, 20, 1, 17, hx('#b8a888')); cv.r(304, 23, 2, 2, hx('#e0483a'))
    def machine(cv):                                    # coffee that isn't Mabel's
        x, y, foot = 288, 138, 198; under(cv, x, y, 34, foot); cv.r(x, y, 34, foot - y, INK); cv.r(x + 1, y + 1, 32, foot - y - 3, hx('#3f6a86')); cv.r(x + 1, y + 1, 32, 1, lit(hx('#3f6a86'), .5)); cv.r(x + 1, y + 1, 2, foot - y - 3, lit(hx('#3f6a86'), .22)); cv.r(x + 29, y + 2, 4, foot - y - 4, drk(hx('#3f6a86'), .22)); cv.r(x + 3, y + 3, 28, 9, INK); cv.r(x + 4, y + 4, 26, 7, hx('#ffe6a8')); words(cv, x + 6, y + 5, 'COFFEE', hx('#8a3a22'))
        cv.r(x + 4, y + 14, 17, 26, INK); cv.r(x + 5, y + 15, 15, 24, hx('#24343c')); [[(cv.r(x + 6 + i * 5, y + 17 + j * 8, 4, 5, hx(['#c8503e', '#e8c040', '#7fae5a', '#d8784a', '#f0e4c8', '#8a5aa4'][(i + j * 2) % 6])), cv.r(x + 6 + i * 5, y + 22 + j * 8, 4, 1, hx('#6a7a80'))) for i in range(3)] for j in range(3)]
        cv.r(x + 23, y + 15, 8, 6, INK); cv.r(x + 24, y + 16, 6, 4, hx('#7fd0a0')); [cv.r(x + 24 + (i % 2) * 3, y + 24 + (i // 2) * 3, 2, 2, PAPER) for i in range(6)]; cv.r(x + 25, y + 35, 4, 1, INK); cv.r(x + 5, y + 43, 24, 11, INK); cv.r(x + 6, y + 44, 22, 9, hx('#1c2a30')); cv.r(x + 13, y + 47, 6, 6, PAPER); cv.r(x + 13, y + 47, 6, 1, hx('#6a3a20')); cv.r(x + 2, foot - 2, 5, 2, INK); cv.r(x + 27, foot - 2, 5, 2, INK)
    def bench(cv):                                      # and yesterday's paper
        x, foot = 96, 208; under(cv, x, foot, 50, foot); [(cv.r(xx, foot - 34, 4, 34, INK), cv.r(xx + 1, foot - 34, 2, 33, STEELD)) for xx in (x + 4, x + 42)]; [(cv.r(x, yy, 50, 6, INK), cv.r(x + 1, yy + 1, 48, 4, WOODL), cv.r(x + 1, yy + 1, 48, 1, lit(WOODL, .35))) for yy in (foot - 34, foot - 27)]; cv.r(x - 1, foot - 18, 52, 10, INK); cv.r(x, foot - 17, 50, 5, lit(WOODL, .12)); cv.r(x, foot - 17, 50, 1, lit(WOODL, .45)); cv.r(x, foot - 14, 50, 1, drk(WOODL, .16)); cv.r(x, foot - 12, 50, 3, WOOD)
        cv.r(x + 29, foot - 23, 15, 7, INK); cv.r(x + 30, foot - 22, 13, 5, PAPER); cv.r(x + 31, foot - 21, 6, 1, INK); [cv.r(x + 31 + i * 6, foot - 19, 4, 1, hx('#8a7864')) for i in range(2)]; cv.r(x + 7, foot - 25, 7, 9, INK); cv.r(x + 8, foot - 24, 5, 7, PAPER); cv.r(x + 8, foot - 22, 5, 3, hx('#a8583a')); cv.r(x + 7, foot - 26, 7, 2, hx('#6a3a20'))
    return cv, [('poster', 48, poster), ('poster', 48, plan), ('lamp', 188, lambda c: floor_lamp(c, 80, 188)), ('cabinet', 198, machine), ('bench', 208, bench), ('plant', 224, lambda c: fern(c, 48, 224, 50, '#c8643c', 3))]

# ------------------------------------------------------------------------------------------------ the control room
def control():
    cv = Cv(352, 256); walls(cv, 352, '#7f97a8', '#5c7486', '#c8d4d6'); tiles(cv, 352, 256, 32, '#a3b0bb', '#9ba9b5', .2, 3); [tube(cv, x) for x in (32, 330)]
    for x, y in ((224, 194), (32, 98), (64, 194)):   # floor grilles: cold air for the cabinets
        cv.r(x + 5, y + 5, 22, 22, drk(hx('#9ba9b5'), .3)); [cv.r(x + 7, yy, 18, 1, drk(hx('#9ba9b5'), .5)) for yy in range(y + 8, y + 25, 3)]
    # the glass onto the hall
    cv.r(126, 6, 58, 36, INK); cv.r(127, 7, 56, 34, hx('#c8d4d6')); cv.r(129, 9, 52, 30, INK); g = Cv(50, 28); g.r(0, 0, 50, 28, hx('#24505c')); g.r(0, 0, 50, 9, hx('#2f6a78')); g.circle(25, 24, 14, hx('#3f7a86'), False); g.circle(25, 24, 9, hx('#2a5a68'), False); g.r(21, 19, 8, 5, hx('#58b0f0')); g.r(23, 20, 4, 2, hx('#c8ecff')); g.r(0, 4, 50, 3, hx('#c9a227')); g.d.line([(4, 24), (12, 2)], fill=hx('#4a8a96')); cv.im.alpha_composite(g.im, (130, 10)); cv.r(154, 10, 2, 28, hx('#c8d4d6')); cv.r(124, 41, 62, 4, INK); cv.r(125, 42, 60, 2, hx('#e8eef0'))
    # procedures, one colour a binder, and the shelf they stand on
    books(cv, 190, 42, 28, 14, 5); cv.r(188, 56, 32, 5, INK); cv.r(189, 57, 30, 2, WOODL); cv.r(189, 59, 30, 1, WOODD);
    [cv.r(66 + i * 8, 131, 4, 4, hx('#e8c040')) for i in range(12)]; [cv.r(70 + i * 8, 131, 4, 4, INK) for i in range(11)]; cv.r(65, 130, 95, 1, INK); cv.r(65, 135, 95, 1, INK)
    rug(cv, 74, 150, 76, 40, '#8a4634', '#e8d8b0'); side(cv, 352, 96, 160, 'CORE', None, True, '#6a7a86'); lip(cv, 352, 256, '#5c7486', [(144, 208, 'HALL', '#6b8f71')])
    def prints(cv): frame(cv, 17, 19, 30, 24, '#6a7a86'); cv.r(19, 21, 26, 20, hx('#2f5a86')); [cv.d.line(q, fill=hx('#c8e0f0')) for q in ([(22, 26), (42, 26)], [(28, 22), (28, 39)], [(28, 34), (42, 34)], [(38, 26), (38, 34)])]; cv.circle(38, 26, 2, hx('#c8e0f0'), False); cv.circle(28, 34, 2, hx('#c8e0f0'), False)
    def lamp(cv): x, y = 296, 11; cv.r(x - 1, 4, 3, 9, INK); cv.r(x, 4, 1, 9, STEEL); poly(cv, [(x - 6, y), (x + 6, y), (x + 13, y + 11), (x - 13, y + 11)], hx('#e8eef0')); cv.r(x - 5, y + 1, 11, 1, hx('#ffffff')); cv.r(x - 11, y + 10, 23, 3, INK); cv.r(x - 10, y + 10, 21, 2, hx('#fff2c0'))
    def board(cv):
        """Board A: a bench of controls you stand at, and the panel behind it. The lamps are the game's (roomLife.ts)."""
        x, foot = 62, 129; under(cv, x, foot, 100, foot, 6); b = hx('#7f9c92'); cv.r(x, 78, 100, 42, INK); cv.r(x + 1, 79, 98, 40, b); cv.r(x + 1, 79, 98, 2, lit(b, .4)); cv.r(x + 1, 81, 2, 38, lit(b, .2)); cv.r(x + 96, 81, 3, 38, drk(b, .2)); cv.r(x + 5, 88, 86, 30, INK); cv.r(x + 6, 89, 84, 28, hx('#22302e')); [cv.r(x + 6, yy, 84, 1, hx('#33443f')) for yy in (99, 109)]
        [(cv.r(x + 6 + i * 11, 82, 9, 5, PAPER), cv.r(x + 7 + i * 11, 84, 5 + i % 3, 1, hx('#8a7864'))) for i in range(8)]; cv.r(x + 92, 90, 6, 8, INK); cv.r(x + 93, 91, 4, 6, PAPER); cv.d.line([(x + 95, 96), (x + 96, 92)], fill=hx('#c8403a')); cv.r(x + 92, 102, 6, 8, INK); cv.r(x + 93, 103, 4, 6, PAPER); cv.d.line([(x + 95, 108), (x + 93, 104)], fill=hx('#c8403a'))
        poly(cv, [(x - 1, 118), (x + 101, 118), (x + 104, 126), (x - 4, 126)], lit(b, .16)); cv.r(x, 119, 100, 1, lit(b, .5)); [(cv.r(x + 4 + i * 9, 120, 5, 4, INK), cv.r(x + 5 + i * 9, 120, 3, 3, hx(['#e0483a', '#7fae5a', '#e8c040', PAPER and '#f6ecd6'][i % 4]))) for i in range(11)]; cv.r(x - 4, 126, 109, 3, INK); cv.r(x - 3, 126, 107, 1, drk(b, .2))
    def console(cv):
        """The Academy's terminal: an old green screen that still works."""
        x, foot = 222, 130; under(cv, x, foot, 54, foot); [(cv.r(xx, 108, 16, 22, INK), cv.r(xx + 1, 109, 14, 20, WOOD), cv.r(xx + 2, 110, 12, 1, lit(WOOD, .3))) for xx in (x + 1, x + 37)]; [cv.r(x + 39, yy, 12, 1, WOODD) for yy in (115, 121)]; [cv.r(x + 43, yy, 4, 1, hx('#e8c450')) for yy in (112, 118, 125)]; cv.r(x + 17, 112, 20, 12, hx('#3a2418')); desktop(cv, x, 94, 54, 12, '#b07a48'); monitor(cv, x + 5, 68, 32, 29, lambda a, b, c, d: (text(cv, a, b, c, d), cv.r(a + 1, b + d - 2, 3, 1, GREENL)), foot=False); cv.r(x + 7, 97, 28, 3, INK); cv.r(x + 8, 97, 26, 2, hx('#b8b09c')); keyboard(cv, x + 9, 101, 22)
        cv.r(x + 38, 90, 15, 13, INK); cv.r(x + 39, 91, 13, 11, hx('#c8c0ac')); cv.r(x + 39, 91, 13, 1, PAPER); cv.r(x + 41, 95, 9, 3, INK); mug(cv, x + 40, 83, '#3f7a6a'); sign(cv, x + 21, 58, 'ACADEMY', hx('#2e4a40'), hx('#ffe6a8'), 1)
    def pipe(cv): cv.r(0, 164, 60, 11, INK); cv.r(0, 165, 59, 9, hx('#5f8fa8')); cv.r(0, 166, 59, 2, hx('#a8cede')); cv.r(0, 172, 59, 1, hx('#3f6a80')); [(cv.r(xx, 162, 5, 15, INK), cv.r(xx + 1, 163, 3, 13, STEEL), cv.r(xx + 1, 163, 3, 2, lit(STEEL, .5))) for xx in (14, 52)]; under(cv, 2, 176, 56, 178, 4)
    def valve(cv):                                      # the one everybody argues about
        cx = 40; cv.r(cx - 6, 158, 13, 18, INK); cv.r(cx - 5, 159, 11, 16, hx('#4f7a92')); cv.r(cx - 5, 159, 3, 16, hx('#8ab4c8')); cv.r(cx - 1, 146, 3, 13, INK); cv.r(cx, 146, 1, 13, hx('#c8ccc8')); cv.circle(cx + 1, 144, 9, hx('#d8402e')); cv.circle(cx + 1, 144, 6, INK, False); cv.r(cx - 7, 143, 16, 3, hx('#d8402e')); cv.r(cx - 1, 136, 3, 16, hx('#d8402e')); cv.circle(cx + 1, 144, 2, hx('#f0e0c0')); cv.r(cx - 5, 137, 4, 1, hx('#f09080')); cv.r(cx + 9, 152, 13, 9, INK); cv.r(cx + 10, 153, 11, 7, hx('#e8c040')); words(cv, cx + 12, 154, '14', INK)
    def cabinet(cv):
        x, y, foot = 287, 130, 194; under(cv, x, y, 36, foot); c = hx('#6f8896'); cv.r(x, y, 36, foot - y, INK); cv.r(x + 1, y + 1, 34, foot - y - 2, c); cv.r(x + 1, y + 1, 34, 2, lit(c, .4)); cv.r(x + 32, y + 3, 3, foot - y - 5, drk(c, .22)); [(cv.r(x + 3, yy, 28, 17, INK), cv.r(x + 4, yy + 1, 26, 15, hx('#2e3a40')), books(cv, x + 5, yy + 2, 24, 14, yy)) for yy in (y + 5, y + 24)]; drawers(cv, x + 3, y + 43, 29, 18, 2, '#5f7886')
    return cv, [('prints', 48, prints), ('lamp', 60, lamp), ('board', 128, board), ('console', 128, console), ('pipe_h', 174, pipe), ('valve', 176, valve), ('chair', 176, lambda c: office_chair(c, 112, 179, '#a8583a')), ('cabinet', 192, cabinet)]

# ------------------------------------------------------------------------------------------------ engineering
def engineering():
    cv = Cv(352, 256); walls(cv, 352, '#e6dac2', '#7d9a8c', '#f8ecd0'); planks(cv, 352, 256, '#c39a6a', 4); [tube(cv, x) for x in (146, 215, 328)]; north(cv, 176, 'HALL', '#5f8f68')
    # the lake; the water and the sky are the game's (drawLakeGlass), 56,12 to 124,30
    cv.r(51, 7, 78, 30, INK); cv.r(52, 8, 76, 28, hx('#f6ecd6')); cv.r(52, 8, 76, 1, hx('#ffffff')); cv.r(55, 11, 70, 20, INK); cv.r(56, 12, 68, 18, hx('#a8d4e0')); cv.r(52, 31, 76, 4, hx('#e2cfa4')); cv.r(49, 35, 82, 4, INK); cv.r(50, 36, 80, 2, hx('#f8ecd0'))
    for x, c in ((60, '#5f8f68'), (112, '#c8643c')): cv.r(x, 30, 7, 6, INK); cv.r(x + 1, 31, 5, 4, hx(c)); [cv.r(x + dx, 26 + abs(dx - 3), 2, 5, hx('#4f8a48')) for dx in (0, 3, 5)]
    rug(cv, 76, 158, 92, 48, '#46707a', '#ecdcb6'); lip(cv, 352, 256, '#7d9a8c', []); side_low(cv, 352, 96, 160, 'MAINT', '#4a6a72')
    def poster(cv):                                     # a fuel bundle, taken apart
        frame(cv, 17, 17, 30, 26, '#8a5a34'); [(cv.r(21 + i * 4, 20, 2, 17, hx('#5f86a2')), cv.r(21 + i * 4, 20, 2, 2, hx('#c8503e'))) for i in range(6)]; [cv.r(20, yy, 24, 2, hx('#c9a227')) for yy in (24, 31, 37)];
    def board(cv):
        frame(cv, 239, 15, 66, 34, '#9aa6aa'); cv.r(241, 17, 62, 30, hx('#fbf8ee')); [cv.r(246, 20, 1, 22, INK), cv.r(246, 41, 30, 1, INK)]; pts = [(247, 40), (252, 38), (256, 31), (261, 25), (267, 23), (275, 22)]; cv.d.line(pts, fill=hx('#c8403a')); cv.d.line([(247, 40), (256, 37), (266, 33), (275, 31)], fill=hx('#3f6a86')); words(cv, 281, 20, 'DT', hx('#c8403a')); words(cv, 281, 28, 'Q=M', hx('#3f6a86')); words(cv, 281, 36, 'CP', hx('#3f6a86')); cv.r(290, 36, 9, 1, hx('#3a7a4a')); cv.r(290, 39, 6, 1, hx('#3a7a4a')); cv.r(238, 48, 68, 4, INK); cv.r(239, 49, 66, 2, STEEL); [cv.r(246 + i * 8, 47, 5, 2, hx(c)) for i, c in enumerate(('#c8403a', '#3f6a86', '#3a7a4a'))]; cv.r(290, 46, 9, 3, INK); cv.r(291, 46, 7, 2, hx('#4a3a34'))
    def shelf(cv):
        x, y, foot = 15, 74, 130; under(cv, x, y, 36, foot); cv.r(x, y, 36, foot - y, INK); cv.r(x + 1, y + 1, 34, foot - y - 2, WOOD); cv.r(x + 1, y + 1, 34, 3, WOODL); cv.r(x + 1, y + 1, 34, 1, lit(WOODL, .4)); cv.r(x + 32, y + 4, 3, foot - y - 6, WOODD)
        for i, yy in enumerate((y + 5, y + 22, y + 39)): cv.r(x + 3, yy, 29, 14, hx('#3a2418')); books(cv, x + 4, yy + 1, 27 if i < 2 else 15, 13, i + 11); cv.r(x + 3, yy + 14, 29, 2, WOODL)
        [(cv.circle(x + 23 + (i % 2) * 5, foot - 9 - (i // 2) * 4, 2, PAPER)) for i in range(3)]; [(cv.r(x + 5 + i * 5, y - 7 + i, 3, 9 - i, INK), cv.r(x + 6 + i * 5, y - 6 + i, 1, 7 - i, PAPER)) for i in range(3)]; cv.r(x + 23, y - 8, 9, 9, INK); cv.r(x + 24, y - 7, 7, 7, hx('#c9a227')); cv.r(x + 26, y - 5, 3, 3, hx('#24343c'))
    def desk(cv):
        """The fuel desk: next cycle's core, laid out in card."""
        x, foot = 62, 147; under(cv, x, foot, 70, foot); drawers(cv, x + 3, 118, 18, foot - 118, 3, '#a8703e'); drawers(cv, x + 49, 118, 18, foot - 118, 2, '#a8703e'); cv.r(x + 21, 122, 28, 17, hx('#2e1c12')); cv.r(x + 21, 122, 28, 2, INK); cv.r(x + 24, 130, 14, 12, INK); cv.r(x + 25, 131, 12, 10, hx('#5a7a88')); [cv.r(x + 26 + i * 4, 128, 2, 5, PAPER) for i in range(3)]
        desktop(cv, x, 98, 70, 18, '#c08a50'); cv.r(x + 5, 88, 30, 25, INK); cv.r(x + 6, 89, 28, 23, hx('#efe4c8')); g = ['..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..']; col = ('#c8503e', '#e8c040', '#5f8fa8', '#7fae5a')
        for j, row in enumerate(g):
            for i, ch in enumerate(row):
                if ch == 'x': cv.r(x + 10 + i * 3, 90 + j * 3, 2, 2, hx(col[(abs(i - 3) + abs(j - 3)) % 4]))
        mug(cv, x + 56, 99, '#c8643c'); paper(cv, x + 38, 101, 13, 10); cv.r(x + 40, 108, 9, 1, hx('#c8403a')); [(cv.r(x + 40 + i * 4, 84, 4, 13, INK), cv.r(x + 41 + i * 4, 85, 2, 11, hx(('#9aa6aa', '#c9a227')[i % 2]))) for i in range(5)]; cv.r(x + 38, 95, 24, 4, INK); cv.r(x + 39, 96, 22, 2, STEELD)
        cv.r(x + 63, 91, 2, 13, INK); cv.d.line([(x + 63, 91), (x + 57, 86)], fill=INK, width=2); poly(cv, [(x + 51, 86), (x + 57, 82), (x + 60, 88), (x + 53, 91)], hx('#5f8f68'))
    def bench(cv):
        """The delta T bench: one hot tank, one cold, and the water going round. The screen at 201,99 is the game's."""
        x, foot = 190, 147; under(cv, x, foot, 70, foot); [(cv.r(xx, 116, 6, foot - 116, INK), cv.r(xx + 1, 117, 4, foot - 118, STEEL), cv.r(xx + 1, 117, 1, foot - 118, lit(STEEL, .5))) for xx in (x + 3, x + 61)]; cv.r(x + 8, 132, 54, 5, INK); cv.r(x + 9, 133, 52, 3, STEELD); cv.r(x + 14, 120, 18, 12, INK); cv.r(x + 15, 121, 16, 10, hx('#d8a040')); cv.r(x + 15, 121, 16, 1, hx('#f0c870')); cv.r(x + 20, 125, 6, 2, INK); [cv.r(x + 38 + i * 6, 124 + i % 2, 5, 8 - i % 2, INK) or cv.r(x + 39 + i * 6, 125 + i % 2, 3, 6 - i % 2, hx(c)) for i, c in enumerate(('#c8503e', '#5f8fa8', '#7fae5a'))]
        desktop(cv, x, 104, 70, 11, '#8a9aa0'); monitor(cv, 197, 95, 18, 19, lambda *a: None, '#5a6a72', False); cv.r(199, 113, 14, 3, INK); cv.r(200, 113, 12, 2, STEEL)
        for cx, c, h in ((228, '#d8503e', 24), (248, '#4f8fc0', 24)): cv.r(cx - 6, 110 - h, 13, h + 1, INK); cv.r(cx - 5, 111 - h, 11, h - 1, hx('#d8e4e4')); cv.r(cx - 5, 118 - h, 11, h - 8, hx(c)); cv.r(cx - 5, 118 - h, 11, 1, lit(hx(c), .5)); cv.r(cx - 4, 112 - h, 2, h - 3, lit(hx(c), .55)); cv.r(cx - 7, 108 - h, 15, 4, INK); cv.r(cx - 6, 109 - h, 13, 2, STEEL); cv.r(cx - 7, 109, 15, 3, INK); cv.r(cx - 6, 109, 13, 2, STEELD)
        cv.r(228, 79, 21, 4, INK); cv.r(229, 80, 19, 2, hx('#e8a03c')); cv.r(227, 79, 4, 8, INK); cv.r(228, 80, 2, 7, hx('#e8a03c')); cv.r(247, 79, 4, 8, INK); cv.r(248, 80, 2, 7, hx('#e8a03c')); cv.r(234, 103, 9, 4, INK); cv.r(234, 104, 9, 2, hx('#4f8fc0')); cv.circle(238, 104, 3, hx('#c8503e')); cv.r(236, 74, 6, 6, INK); cv.r(237, 75, 4, 4, PAPER); cv.px(239, 76, hx('#c8403a')); cv.px(240, 75, hx('#c8403a'))
    def drafting(cv):
        """One pin and the water round it, on a drawing board that stands up by itself."""
        x, foot = 286, 193; under(cv, x, foot, 36, foot); [cv.d.line(q, fill=INK, width=3) for q in ([(x + 6, foot - 14), (x + 3, foot - 1)], [(x + 30, foot - 14), (x + 33, foot - 1)])]; cv.r(x + 7, foot - 9, 22, 2, INK); [cv.d.line(q, fill=WOODL) for q in ([(x + 6, foot - 14), (x + 3, foot - 2)], [(x + 30, foot - 14), (x + 33, foot - 2)])]
        poly(cv, [(x + 2, 145), (x + 34, 145), (x + 37, 181), (x - 1, 181)], WOODL); poly(cv, [(x + 5, 148), (x + 31, 148), (x + 33, 177), (x + 3, 177)], PAPER); cx, cy = x + 18, 162; cv.r(cx - 12, cy - 11, 25, 23, hx('#a8d4e8')); cv.circle(cx, cy, 9, hx('#8a949a')); cv.circle(cx, cy, 7, hx('#efe4c8'), False); cv.circle(cx, cy, 5, hx('#e8923c')); cv.r(cx - 2, cy - 3, 2, 2, hx('#ffd898')); cv.r(x, 180, 37, 4, INK); cv.r(x + 1, 181, 35, 2, WOOD); cv.r(x + 8, 179, 8, 2, hx('#e8c040')); cv.r(x + 20, 179, 6, 2, hx('#c8403a'))
    def armchair(cv):
        x, foot = 96, 192; c = hx('#b8643c'); under(cv, x, foot, 34, foot); cv.r(x + 3, foot - 38, 28, 26, INK); cv.r(x + 4, foot - 37, 26, 24, c); cv.r(x + 4, foot - 37, 26, 2, lit(c, .35)); [cv.r(x + 9 + i * 7, foot - 31, 2, 2, drk(c, .35)) for i in range(3)]; cv.r(x + 5, foot - 18, 24, 10, INK); cv.r(x + 6, foot - 18, 22, 8, lit(c, .16)); cv.r(x + 6, foot - 18, 22, 1, lit(c, .45)); [(cv.r(xx, foot - 26, 7, 23, INK), cv.r(xx + 1, foot - 25, 5, 20, drk(c, .06)), cv.r(xx + 1, foot - 25, 5, 2, lit(c, .35))) for xx in (x, x + 27)]; cv.r(x + 6, foot - 9, 22, 6, INK); cv.r(x + 6, foot - 9, 22, 4, drk(c, .2)); [cv.r(xx, foot - 4, 4, 4, INK) for xx in (x + 3, x + 27)]; cv.r(x + 11, foot - 22, 11, 6, INK); cv.r(x + 12, foot - 21, 9, 4, hx('#5f86a2')); cv.r(x + 12, foot - 21, 9, 1, PAPER)
    return cv, [('board', 48, board), ('poster', 48, poster), ('plant', 96, lambda c: fern(c, 320, 97, 42, '#5a7f9c', 5)), ('cabinet', 128, shelf), ('desk', 144, desk), ('bench', 144, bench), ('prints', 192, drafting), ('chair', 192, armchair), ('lamp', 192, lambda c: floor_lamp(c, 83, 190, '#f6e2b4', 50))]
def side_low(cv, w, y0, y1, name, mat):
    """A right-hand door with its sign under it, where something tall stands above."""
    side(cv, w, y0, y1, '', mat, True); n = len(name) * 4 + 5; cv.r(w - n - 1, y1 + 6, n, 11, INK); cv.r(w - n, y1 + 7, n - 2, 9, hx('#2a1c16')); words(cv, w - n + 2, y1 + 9, name, hx('#ffe6a8'))

# ------------------------------------------------------------------------------------------------ the break room
def breakroom():
    cv = Cv(288, 224); walls(cv, 288, '#f4e6c8', '#d98a5c', '#fff4dc'); tiles(cv, 288, 224, 16, '#f2e6cc', '#a9c4b4', .08, 9); [tube(cv, x) for x in (29, 193)]; north(cv, 240, 'CORE', '#5a6a74')
    cv.r(95, 7, 70, 28, INK); cv.r(96, 8, 68, 26, hx('#f6ecd6')); cv.r(99, 11, 62, 18, INK); cv.r(100, 12, 60, 16, hx('#a8d4e0')); cv.r(96, 29, 68, 4, hx('#e2cfa4')); cv.r(93, 33, 74, 4, INK); cv.r(94, 34, 72, 2, hx('#fff4dc')); [(cv.r(xx, 7, 9, 23, INK), cv.r(xx + 1, 8, 7, 21, hx('#c8503e')), [cv.r(xx + 1, yy, 7, 2, hx('#f0d8b0')) for yy in (12, 18, 24)]) for xx in (91, 160)]
    # the fridge, with what's on it: whose lunch is whose
    x = 50; soft(cv, x + 2, 66, 36, 4, .24); cv.r(x, 10, 36, 58, INK); cv.r(x + 1, 11, 34, 55, hx('#e8ecea')); cv.r(x + 1, 11, 34, 2, hx('#ffffff')); cv.r(x + 31, 13, 4, 52, hx('#c0c8c8')); cv.r(x + 1, 30, 34, 2, INK); cv.r(x + 4, 20, 2, 8, INK); cv.r(x + 4, 35, 2, 14, INK); paper(cv, x + 11, 35, 10, 11); cv.r(x + 14, 34, 3, 2, hx('#c8403a')); cv.r(x + 23, 38, 7, 7, hx('#ffe080')); cv.r(x + 24, 40, 5, 1, hx('#8a6a30')); cv.r(x + 12, 16, 9, 8, hx('#a8d4e8')); cv.r(x + 12, 21, 9, 3, hx('#7fae5a')); cv.r(x + 16, 15, 2, 2, hx('#c8403a')); cv.r(x + 24, 17, 5, 5, hx('#e8a0a8')); [cv.r(xx, 66, 4, 2, INK) for xx in (x + 3, x + 28)]
    # the sink, and the microwave with the clock nobody has set
    x = 170; soft(cv, x, 66, 40, 4, .24); cv.r(x, 5, 38, 19, INK); [(cv.r(x + 1 + i * 18, 6, 18, 17, hx('#f8ecd0')), cv.r(x + 3 + i * 18, 8, 14, 13, hx('#ecdcb6')), cv.r(x + (15 if i == 0 else 20), 17, 2, 3, INK)) for i in range(2)]; cv.r(x - 1, 42, 40, 25, INK); cv.r(x, 48, 38, 17, hx('#f8ecd0')); [(cv.r(x + 2 + i * 18, 50, 15, 13, hx('#ecdcb6')), cv.r(x + (14 if i == 0 else 21), 54, 2, 4, INK)) for i in range(2)]; cv.r(x - 2, 41, 42, 7, INK); cv.r(x - 1, 42, 40, 5, hx('#c8d0d0')); cv.r(x - 1, 42, 40, 1, hx('#ffffff')); cv.r(x + 2, 27, 21, 15, INK); cv.r(x + 3, 28, 19, 13, hx('#d8dcd8')); cv.r(x + 4, 30, 12, 9, INK); cv.r(x + 5, 31, 10, 7, hx('#3a4a50')); cv.r(x + 17, 30, 4, 3, INK); cv.r(x + 17, 35, 4, 1, STEELD); cv.r(x + 17, 37, 4, 1, STEELD); cv.r(x + 30, 33, 2, 9, STEELD); cv.r(x + 30, 32, 6, 2, STEELD); cv.r(x + 35, 33, 2, 4, STEELD); cv.r(x + 25, 43, 12, 3, hx('#8a989c'))
    side(cv, 288, 80, 144, 'HALL', '#a8583a'); rug(cv, 150, 146, 82, 46, '#4f7a72', '#f2e0b8'); lip(cv, 288, 224, '#d98a5c', [])
    def kettle(cv):
        """The other coffee: a counter with everything on it but good coffee. Steam's the game's, from 108,84."""
        x, foot = 94, 131; under(cv, x, foot, 54, foot); drawers(cv, x + 2, 112, 26, foot - 112, 1, '#5f8f7a'); drawers(cv, x + 27, 112, 26, foot - 112, 1, '#5f8f7a'); desktop(cv, x, 99, 55, 11, '#d8a468'); k = hx('#c8403a')
        cv.r(x + 7, 91, 17, 15, INK); cv.r(x + 9, 88, 13, 4, INK); cv.r(x + 8, 92, 15, 12, k); cv.r(x + 10, 89, 11, 3, lit(k, .2)); cv.r(x + 9, 93, 3, 9, lit(k, .5)); cv.r(x + 19, 94, 3, 9, drk(k, .25)); cv.r(x + 13, 85, 5, 4, INK); cv.r(x + 14, 86, 3, 2, hx('#e8c450')); cv.r(x + 23, 93, 5, 4, INK); cv.r(x + 23, 94, 4, 2, k); cv.r(x + 3, 92, 5, 2, INK); cv.r(x + 3, 93, 2, 8, INK); cv.r(x + 3, 100, 5, 2, INK)
        mug(cv, x + 30, 98, '#4f8fc0'); cv.r(x + 40, 92, 12, 13, INK); cv.r(x + 41, 93, 10, 11, hx('#e8c040')); cv.r(x + 41, 93, 10, 2, hx('#fff0a8')); cv.r(x + 43, 98, 6, 3, hx('#8a4a2c'))
    def couch(cv):
        x, foot, w = 163, 163, 60; c = hx('#3f7a86'); under(cv, x, foot, w, foot); cv.r(x + 4, foot - 40, w - 8, 28, INK); cv.r(x + 5, foot - 39, w - 10, 26, c); cv.r(x + 5, foot - 39, w - 10, 2, lit(c, .4)); cv.r(x + w // 2, foot - 37, 1, 20, drk(c, .35)); [cv.r(xx, foot - 30, 2, 2, drk(c, .4)) for xx in (x + 16, x + w - 18)]
        [(cv.r(xx, foot - 20, w // 2 - 7, 12, INK), cv.r(xx + 1, foot - 19, w // 2 - 9, 9, lit(c, .14)), cv.r(xx + 1, foot - 19, w // 2 - 9, 1, lit(c, .5))) for xx in (x + 8, x + w // 2)]; [(cv.r(xx, foot - 28, 9, 25, INK), cv.r(xx + 1, foot - 27, 7, 22, drk(c, .05)), cv.r(xx + 1, foot - 27, 7, 2, lit(c, .4))) for xx in (x, x + w - 9)]; cv.r(x + 8, foot - 9, w - 16, 6, INK); cv.r(x + 8, foot - 9, w - 16, 4, drk(c, .22)); [cv.r(xx, foot - 4, 5, 4, INK) for xx in (x + 3, x + w - 8)]
        poly(cv, [(x + 9, foot - 32), (x + 22, foot - 34), (x + 23, foot - 20), (x + 10, foot - 18)], hx('#e8a03c')); cv.d.line([(x + 11, foot - 25), (x + 21, foot - 27)], fill=hx('#f8d890')); cv.r(x + 36, foot - 23, 15, 6, INK); cv.r(x + 37, foot - 22, 13, 4, PAPER); [cv.r(x + 38, yy, 10, 1, hx('#8a7864')) for yy in (foot - 21, foot - 19)]
    def vending(cv):
        x, y, foot = 47, 102, 163; c = hx('#c8503e'); under(cv, x, y, 36, foot); cv.r(x, y, 36, foot - y, INK); cv.r(x + 1, y + 1, 34, foot - y - 3, c); cv.r(x + 1, y + 1, 34, 1, lit(c, .5)); cv.r(x + 1, y + 1, 2, foot - y - 3, lit(c, .25)); cv.r(x + 32, y + 2, 3, foot - y - 4, drk(c, .25)); cv.r(x + 3, y + 3, 28, 9, INK); cv.r(x + 4, y + 4, 26, 7, hx('#ffe6a8')); words(cv, x + 6, y + 5, 'SNACKS', hx('#8a3a22')); cv.r(x + 4, y + 14, 20, 33, INK); cv.r(x + 5, y + 15, 18, 31, hx('#24343c'))
        for j in range(4): [(cv.r(x + 6 + i * 6, y + 17 + j * 8, 4, 5, hx(['#e8c040', '#7fae5a', '#d8784a', '#f0e4c8', '#8a5aa4', '#5f9fc0', '#e88068'][(i * 2 + j * 3) % 7])), cv.r(x + 6 + i * 6, y + 17 + j * 8, 4, 1, PAPER)) for i in range(3)]; cv.r(x + 5, y + 22 + j * 8, 18, 1, hx('#7a8a90'))
        cv.r(x + 26, y + 15, 5, 5, INK); cv.r(x + 27, y + 16, 3, 3, hx('#7fd0a0')); [cv.r(x + 26 + (i % 2) * 3, y + 23 + (i // 2) * 3, 2, 2, PAPER) for i in range(6)]; cv.r(x + 27, y + 35, 3, 1, INK); cv.r(x + 5, y + 49, 25, 8, INK); cv.r(x + 6, y + 50, 23, 6, hx('#1c2a30')); cv.r(x + 6, y + 50, 23, 2, hx('#3a4a50')); [cv.r(xx, foot - 2, 5, 2, INK) for xx in (x + 2, x + 29)]
    def table(cv):
        """Cards, for the ten minutes nobody needs you."""
        cx, foot = 256, 212; cv.ellipse_shadow(cx + 2, foot - 1, 24, 4, .26); cv.r(cx - 3, foot - 16, 7, 15, INK); cv.r(cx - 2, foot - 16, 5, 14, STEEL); cv.r(cx - 11, foot - 4, 23, 4, INK); cv.r(cx - 10, foot - 4, 21, 2, STEELD); t = hx('#d8a468'); cv.d.ellipse([cx - 23, foot - 32, cx + 23, foot - 12], fill=INK); cv.d.ellipse([cx - 22, foot - 31, cx + 22, foot - 15], fill=t); cv.d.ellipse([cx - 22, foot - 32, cx + 22, foot - 17], fill=lit(t, .16))
        [(cv.r(cx + dx - 1, foot - 28 + dy, 6, 7, INK), cv.r(cx + dx, foot - 27 + dy, 4, 5, hx(c))) for dx, dy, c in ((-13, 3, '#fbf8ee'), (-8, 1, '#c8503e'), (-1, 4, '#fbf8ee'))]; mug(cv, cx + 11, foot - 31, '#5f8f7a')
    def stool(cv, cx, foot, c): c = hx(c); cv.ellipse_shadow(cx + 1, foot - 1, 7, 2, .26); [cv.r(cx + dx, foot - 11, 2, 11, INK) for dx in (-6, 4)]; cv.r(cx - 7, foot - 14, 15, 6, INK); cv.r(cx - 6, foot - 13, 13, 3, c); cv.r(cx - 6, foot - 13, 13, 1, lit(c, .5))
    return cv, [('kettle', 128, kettle), ('couch', 160, couch), ('vending', 160, vending), ('stool', 184, lambda c: stool(c, 256, 181, '#c8503e')), ('table', 212, table)]

# ------------------------------------------------------------------------------------------------ the reactor hall
def trefoil(cv, cx, cy, col, r=5):
    """The game's own trefoil (aftermath/rope.ts), and a small one that still reads as one."""
    art = ["..###...###..", ".####...####.", "#####...#####", "#####...#####", ".####.#.####.", "...#.###.#...", ".....###.....", "......#......", "....#####....", "...#######...", "....#####...."] if r > 4 else [".##.##.", "##...##", "##...##", "...#...", "..###..", ".#####.", ".#####."]
    [cv.px(cx - len(q) // 2 + i, cy - len(art) // 2 + n, col) for n, q in enumerate(art) for i, ch in enumerate(q) if ch == '#']
def stripes(cv, x, y, w, h=5):
    cv.r(x, y, w, h, hx('#e8c040')); [cv.d.line([(xx + i, y + h - 1), (xx + i + h - 1, y)], fill=INK) for xx in range(x - 2, x + w - h - 2, 12) for i in range(5) if xx + i >= x]
def handwheel(cv, cx, cy, r=8): cv.circle(cx, cy, r, hx('#d8402e')); cv.circle(cx, cy, r - 3, INK, False); cv.r(cx - r + 1, cy - 1, 2 * r - 1, 3, hx('#d8402e')); cv.r(cx - 1, cy - r + 1, 3, 2 * r - 1, hx('#d8402e')); cv.circle(cx, cy, 2, hx('#f0e0c0')); cv.r(cx - r + 3, cy - r + 2, 4, 1, hx('#f09080'))
def tag14(cv, x, y): cv.r(x, y, 13, 9, INK); cv.r(x + 1, y + 1, 11, 7, hx('#e8c040')); words(cv, x + 3, y + 2, '14', INK)
def rail(cv, x, foot, w, posts):
    """Yellow handrail, with a foot plate so nothing rolls through it."""
    y = hx('#e8c040'); soft(cv, x + 2, foot - 1, w, 3, .24); cv.r(x, foot - 6, w, 5, INK); cv.r(x, foot - 5, w, 3, drk(y, .25))
    for yy in (foot - 22, foot - 14): cv.r(x, yy, w, 4, INK); cv.r(x, yy + 1, w, 2, y); cv.r(x, yy + 1, w, 1, lit(y, .5))
    for px in posts: cv.r(px, foot - 24, 5, 24, INK); cv.r(px + 1, foot - 23, 3, 22, y); cv.r(px + 1, foot - 23, 1, 22, lit(y, .5))
def reactor():
    cv = Cv(352, 256); walls(cv, 352, '#4f7382', '#3a5866', '#e8c040', 'metal'); stripes(cv, 0, 56, 352, 5); cv.r(0, 55, 352, 1, INK); plates(cv, 352, 256, '#6f8f98', ((3, 4), (9, 1), (8, 4), (3, 1)))
    # the lamps up high, and the control room's window: they can see you too
    for cx in (22, 98, 300): cv.r(cx - 1, 0, 3, 6, INK); poly(cv, [(cx - 5, 5), (cx + 5, 5), (cx + 11, 13), (cx - 11, 13)], hx('#c8ccc8')); cv.r(cx - 9, 13, 19, 3, hx('#fff6d4'))
    cv.r(130, 6, 92, 31, INK); cv.r(131, 7, 90, 29, hx('#9aa6aa')); cv.r(133, 9, 86, 24, INK); cv.r(134, 10, 84, 22, hx('#f2d89a')); cv.r(134, 10, 84, 6, hx('#ffe8b4')); [cv.r(xx, 9, 2, 24, hx('#9aa6aa')) for xx in (161, 190)]; [cv.r(xx, 18, 9, 4, hx('#3a5a54')) for xx in (138, 149, 200)]; [cv.r(xx + 1, 19, 3, 1, GREENL) for xx in (138, 149, 200)]
    for cx, c, h in ((174, '#3f6a86', '#4a2c1c'), (208, '#c8503e', '#8a5a34')): cv.r(cx - 5, 24, 11, 8, hx(c)); cv.circle(cx, 20, 4, hx('#e0a878'), False); cv.r(cx - 4, 15, 9, 3, hx(h))
    cv.r(134, 28, 84, 4, hx('#8a7a5c'));
    # where you may walk without asking: two yellow lines, and a pad to step off
    for xx in range(134, 238, 10): cv.r(xx, 172, 6, 3, hx('#e8c040'))
    for xx in (134, 237): [cv.r(xx, yy, 3, 6, hx('#e8c040')) for yy in range(160, 172, 9)]
    cv.r(150, 176, 66, 13, INK); cv.r(151, 177, 64, 11, hx('#e8c040')); words(cv, 165, 180, 'STEP OFF', INK); trefoil(cv, 158, 182, hx('#b01f6e'), 4); trefoil(cv, 208, 182, hx('#b01f6e'), 4)
    side(cv, 352, 96, 160, 'CONTROL', None, False, '#6a7a86'); lip(cv, 352, 256, '#3a5866', [(16, 64, 'BREAK', '#a8583a'), (144, 208, 'MAINT', '#4a6a72')])
    def poster(cv): cv.r(33, 17, 32, 24, INK); cv.r(34, 18, 30, 22, hx('#e8c040')); cv.r(34, 18, 30, 1, hx('#fff0a8')); trefoil(cv, 49, 25, hx('#b01f6e'), 6); words(cv, 39, 33, 'ALARA', INK)
    def crane(cv):
        """The bridge of the polar crane. Its trolley is the game's (drawReactorLife), along y 50."""
        y = hx('#e8b830'); soft(cv, 66, 63, 222, 4, .2); cv.r(62, 44, 228, 18, INK); cv.r(63, 45, 226, 4, lit(y, .25)); cv.r(63, 45, 226, 1, lit(y, .6)); cv.r(63, 57, 226, 4, drk(y, .12)); cv.r(63, 49, 226, 8, hx('#4a3a2c'))
        for i in range(19): xx = 63 + i * 12; cv.d.line([(xx, 56), (xx + 6, 49)], fill=y, width=2); cv.d.line([(xx + 6, 49), (xx + 12, 56)], fill=drk(y, .15), width=2)
        for xx in (58, 280): cv.r(xx, 41, 14, 25, INK); cv.r(xx + 1, 42, 12, 23, hx('#d8503e')); cv.r(xx + 1, 42, 12, 2, hx('#f09080')); cv.r(xx + 3, 61, 8, 3, INK); cv.r(xx + 4, 47, 6, 6, INK); cv.r(xx + 5, 48, 4, 4, hx('#ffe6a8'))
        cv.r(158, 46, 35, 11, INK); cv.r(159, 47, 33, 9, hx('#f6ecd6')); words(cv, 162, 49, '150 TON', INK)
    def valve(cv): soft(cv, 82, 128, 20, 3, .28); cv.r(74, 114, 24, 12, INK); cv.r(75, 115, 22, 10, hx('#efe4d0')); cv.r(75, 115, 22, 2, hx('#ffffff')); cv.r(75, 119, 22, 3, hx('#7fb4cc')); cv.r(82, 110, 14, 19, INK); cv.r(83, 111, 12, 17, hx('#4f7a92')); cv.r(83, 111, 3, 17, hx('#8ab4c8')); cv.r(88, 101, 3, 10, INK); cv.r(89, 101, 1, 10, hx('#c8ccc8')); handwheel(cv, 89, 98, 8); tag14(cv, 98, 101)
    def rack(cv):
        """The rad monitors: what the air's doing, and the meters you check out."""
        x, y, foot = 31, 120, 178; c = hx('#c8c0ac'); under(cv, x, y, 36, foot); cv.r(x, y, 36, foot - y, INK); cv.r(x + 1, y + 1, 34, foot - y - 2, c); cv.r(x + 1, y + 1, 34, 2, lit(c, .5)); cv.r(x + 32, y + 3, 3, foot - y - 5, drk(c, .22)); cv.r(x + 3, y + 5, 28, 13, INK); cv.r(x + 4, y + 6, 26, 11, SCREEN); cv.d.line([(x + 5, y + 14), (x + 11, y + 13), (x + 14, y + 9), (x + 17, y + 13), (x + 22, y + 12), (x + 28, y + 13)], fill=GREENL)
        for i, k in enumerate(('#7fd080', '#e8c040', '#e0483a')): cv.r(x + 4 + i * 6, y + 20, 5, 5, INK); cv.r(x + 5 + i * 6, y + 21, 3, 3, hx(k if i == 0 else drk(hx(k), .35) and k)) if i == 0 else cv.r(x + 5 + i * 6, y + 21, 3, 3, drk(hx(k), .45))
        cv.r(x + 23, y + 20, 8, 5, INK); cv.r(x + 24, y + 21, 6, 3, hx('#ffe080')); cv.r(x + 3, y + 28, 28, 14, INK); cv.r(x + 4, y + 29, 26, 12, hx('#3a4a50')); [(cv.r(x + 6 + i * 8, y + 31, 6, 9, INK), cv.r(x + 7 + i * 8, y + 32, 4, 7, hx('#e8b830')), cv.r(x + 7 + i * 8, y + 32, 4, 2, PAPER)) for i in range(3)]; drawers(cv, x + 3, y + 44, 28, 12, 1, '#aca48e')
    def console(cv):
        """The hall's own panel: flow, pressure, and a phone to the control room."""
        x, foot = 287, 194; c = hx('#7f9c92'); under(cv, x, foot, 38, foot); cv.r(x, 172, 38, foot - 172, INK); cv.r(x + 1, 173, 36, foot - 175, drk(c, .12)); [cv.r(x + 4, yy, 30, 1, drk(c, .4)) for yy in (180, 183, 186)]; cv.r(x, 142, 38, 24, INK); cv.r(x + 1, 143, 36, 22, c); cv.r(x + 1, 143, 36, 2, lit(c, .45)); cv.r(x + 4, 147, 17, 14, INK); cv.r(x + 5, 148, 15, 12, SCREEN); text(cv, x + 5, 148, 15, 12)
        for i, cy in enumerate((150, 159)): cv.circle(x + 29, cy, 4, INK); cv.circle(x + 29, cy, 3, PAPER, False); cv.d.line([(x + 29, cy), (x + 31 - i * 3, cy - 2)], fill=hx('#c8403a'))
        poly(cv, [(x, 165), (x + 37, 165), (x + 40, 176), (x - 3, 176)], lit(c, .18)); [(cv.r(x + 4 + i * 5, 168, 4, 5, INK), cv.r(x + 5 + i * 5, 169, 2, 3, hx(k))) for i, k in enumerate(('#7fd080', '#e8c040', '#e0483a', '#f6ecd6'))]; cv.r(x + 26, 167, 10, 6, INK); cv.r(x + 27, 168, 8, 3, hx('#d8402e'))
    return cv, [('poster', 48, poster), ('crane', 64, crane), ('lamp', 96, lambda c: work_light(c, 264, 97, 40)), ('valve', 128, valve), ('railing', 160, lambda c: rail(c, 142, 160, 100, (142, 166, 190, 214, 237))), ('cabinet', 176, rack), ('console', 192, console)]

# ------------------------------------------------------------------------------------------------ the maintenance wing
def lagged(cv, x, y, w, h, band='#c9753a'):
    """The same lagged pipe the reactor hall has (hallPlant.ts drawLaggedPipe), so it reads as the same water."""
    b = hx(band); cv.r(x, y, w, h, INK); cv.r(x + 1, y + 1, w - 2, h - 2, hx('#e2d2b4'))
    if w >= h: cv.r(x + 1, y + 1, w - 2, 2, hx('#fff8e4')); cv.r(x + 1, y + h - 3, w - 2, 2, hx('#b8a888')); cv.r(x + 1, y + h // 2 - 1, w - 2, 3, b); [(cv.r(i, y - 1, 4, h + 2, INK), cv.r(i + 1, y, 2, h, STEEL), cv.r(i + 1, y, 2, 2, lit(STEEL, .5))) for i in range(x + 14, x + w - 8, 24)]
    else: cv.r(x + 1, y + 1, 2, h - 2, hx('#fff8e4')); cv.r(x + w - 3, y + 1, 2, h - 2, hx('#b8a888')); cv.r(x + w // 2 - 1, y + 1, 3, h - 2, b); [(cv.r(x - 1, i, w + 2, 4, INK), cv.r(x, i + 1, w, 2, STEEL)) for i in range(y + 14, y + h - 8, 24)]
def maintenance():
    cv = Cv(352, 256); walls(cv, 352, '#7c8f96', '#5e727a', '#e8c040', 'metal'); plates(cv, 352, 256, '#a3a8a4', ((2, 2), (7, 0), (8, 4), (6, 3))); north(cv, 176, 'CORE', '#c9a227')
    for cx in (100, 244): cv.r(cx - 1, 0, 3, 5, INK); poly(cv, [(cx - 5, 4), (cx + 5, 4), (cx + 12, 11), (cx - 12, 11)], hx('#c8ccc8')); cv.r(cx - 10, 11, 21, 3, hx('#fff6d4'))
    # every tool has a painted outline to go home to; one hasn't
    cv.r(71, 16, 50, 34, INK); cv.r(72, 17, 48, 32, hx('#d8b888')); [cv.px(xx, yy, hx('#a88858')) for yy in range(20, 48, 4) for xx in range(75, 119, 4)]; m = STEEL
    cv.r(76, 21, 4, 22, INK); cv.r(77, 22, 2, 20, m); cv.r(74, 20, 8, 5, INK); cv.r(75, 21, 6, 3, m); cv.r(86, 20, 9, 6, INK); cv.r(87, 21, 7, 4, m); cv.r(89, 26, 4, 18, INK); cv.r(90, 26, 2, 17, hx('#c8503e')); [(cv.r(99 + i * 5, 21, 3, 10, INK), cv.r(100 + i * 5, 21, 1, 9, m), cv.r(99 + i * 5, 30, 4, 9 - i, INK), cv.r(100 + i * 5, 31, 2, 7 - i, hx(c))) for i, c in enumerate(('#e8c040', '#c8503e'))]; cv.r(110, 22, 7, 20, hx('#c0a070')); cv.r(112, 24, 3, 16, hx('#d8b888'));
    # the pipe along the top, and the board that says what's down for repair
    cv.r(214, 18, 38, 24, INK); cv.r(215, 19, 36, 22, hx('#2e4a40')); words(cv, 218, 21, 'TODAY', hx('#f6ecd6')); [(cv.r(218, yy, 4, 3, hx(c)), cv.r(224, yy + 1, w, 1, hx('#a8c8b4'))) for yy, c, w in ((28, '#7fae5a', 20), (32, '#e8c040', 16), (36, '#e0483a', 22))]
    side(cv, 352, 96, 160, 'ENG', '#5f8f68', False, '#6a7a86'); lip(cv, 352, 256, '#5e727a', [])
    # a bay on the floor for the bench, an oil stain nobody owns up to, and a drain
    [cv.r(xx, yy, w, h, hx('#e8c040')) for xx, yy, w, h in ((38, 182, 12, 2), (38, 182, 2, 12), (114, 182, 12, 2), (124, 182, 2, 12), (38, 234, 12, 2), (38, 224, 2, 12), (114, 234, 12, 2), (124, 224, 2, 12))]; cv.r(166, 208, 20, 20, INK); cv.r(167, 209, 18, 18, hx('#5a6266')); [cv.r(169, yy, 14, 2, INK) for yy in range(212, 225, 4)]
    def poster(cv): cv.r(31, 15, 34, 30, INK); cv.r(32, 16, 32, 28, PAPER); cv.r(32, 16, 32, 7, hx('#c8403a')); words(cv, 40, 17, 'LOCK', PAPER); cv.circle(48, 31, 4, INK, False); cv.circle(48, 31, 2, PAPER, False); cv.r(42, 31, 13, 9, INK); cv.r(43, 32, 11, 7, hx('#d8402e')); cv.r(47, 34, 3, 3, INK);
    def prints(cv): frame(cv, 125, 17, 26, 26, '#6a7a86'); cv.r(127, 19, 22, 22, hx('#2f5a86')); [cv.d.line(q, fill=hx('#c8e0f0')) for q in ([(130, 23), (146, 23)], [(134, 23), (134, 38)], [(134, 34), (146, 34)], [(142, 23), (142, 34)])]; cv.circle(142, 28, 2, hx('#c8e0f0'), False)
    def lamp(cv): x = 312; cv.r(x - 1, 4, 3, 5, INK); cv.r(x, 4, 1, 5, STEEL); poly(cv, [(x - 4, 7), (x + 4, 7), (x + 12, 17), (x - 12, 17)], hx('#e8b830')); cv.r(x - 3, 8, 7, 1, hx('#fff0a8')); cv.r(305, 17, 14, 6, INK); cv.r(306, 18, 12, 4, hx('#fff8e4'))
    def pipe_run(cv): soft(cv, 50, 94, 96, 3, .24); cv.r(44, 79, 7, 18, INK); cv.r(45, 80, 5, 16, STEEL); lagged(cv, 48, 82, 95, 12)
    def pipe_v(cv): soft(cv, 190, 98, 3, 62, .2); lagged(cv, 178, 98, 12, 60); cv.r(175, 154, 18, 7, INK); cv.r(176, 155, 16, 5, STEEL); cv.r(176, 155, 16, 1, lit(STEEL, .5)); cv.r(188, 118, 11, 11, INK); cv.r(189, 119, 9, 9, PAPER); cv.d.line([(193, 124), (195, 121)], fill=hx('#c8403a'))
    def step(cv): x, y = 142, 80; soft(cv, x + 2, 97, 68, 3, .26); cv.r(x, y, 68, 18, INK); cv.r(x + 1, y + 1, 66, 13, hx('#8a969a')); cv.r(x + 1, y + 1, 66, 1, lit(STEEL, .5)); [cv.r(x + 3 + i * 5 + (j % 2) * 2, y + 4 + j * 3, 3, 1, hx('#c0cacc') if (i + j) % 2 else hx('#5a686c')) for j in range(3) for i in range(13)]; stripes(cv, x + 1, y + 14, 66, 3)
    def lototo(cv):
        """Lock, tag, try. Every lock here is somebody who wants to go home."""
        x, y, foot = 254, 76, 131; c = hx('#d8402e'); under(cv, x, y, 38, foot); cv.r(x, y, 38, foot - y, INK); cv.r(x + 1, y + 1, 36, foot - y - 2, c); cv.r(x + 1, y + 1, 36, 2, hx('#f09080')); cv.r(x + 34, y + 3, 3, foot - y - 5, drk(c, .25)); cv.r(x + 4, y + 4, 29, 9, INK); cv.r(x + 5, y + 5, 27, 7, PAPER); words(cv, x + 7, y + 6, 'LOTOTO', hx('#a82e22')); cv.r(x + 3, y + 15, 31, 36, INK); cv.r(x + 4, y + 16, 29, 34, hx('#efe4c8'))
        for j in range(3):
            for i in range(3):
                X, Y = x + 6 + i * 9, y + 18 + j * 11
                if (i, j) == (2, 1): cv.r(X + 2, Y, 2, 2, INK); continue
                k = ['#e8c040', '#4f8fc0', '#d8402e', '#5f8f68'][(i + j * 2) % 4]; cv.r(X + 1, Y, 5, 4, INK); cv.r(X + 2, Y + 1, 3, 3, hx('#efe4c8')); cv.r(X, Y + 3, 7, 6, INK); cv.r(X + 1, Y + 4, 5, 4, hx(k)); cv.px(X + 3, Y + 6, INK)
    def dose(cv):
        """The sticker, on the stand it's supposed to be on."""
        x, foot = 232, 143; cv.ellipse_shadow(x + 1, foot - 1, 8, 2, .28); cv.r(x - 7, foot - 4, 15, 4, INK); cv.r(x - 6, foot - 4, 13, 2, hx('#e8c040')); cv.r(x - 1, foot - 16, 3, 13, INK); cv.r(x, foot - 16, 1, 13, hx('#e8c040')); cv.r(x - 9, foot - 33, 19, 19, INK); cv.r(x - 8, foot - 32, 17, 17, hx('#e8c040')); cv.r(x - 8, foot - 32, 17, 1, hx('#fff0a8')); trefoil(cv, x, foot - 26, hx('#b01f6e'), 5); cv.r(x - 6, foot - 20, 13, 4, PAPER); cv.r(x - 5, foot - 19, 7, 1, INK)
    def valve(cv): cv.r(119, 139, 3, 11, INK); cv.r(120, 139, 1, 11, hx('#c8ccc8')); cv.r(113, 149, 15, 28, INK); cv.r(114, 150, 13, 26, hx('#4f7a92')); cv.r(114, 150, 3, 26, hx('#8ab4c8')); cv.r(114, 156, 13, 1, INK); cv.r(111, 146, 19, 5, INK); cv.r(112, 147, 17, 3, STEEL); handwheel(cv, 120, 134, 9); tag14(cv, 130, 136)
    def pipe_h(cv): soft(cv, 34, 175, 104, 3, .24); lagged(cv, 28, 162, 108, 12, '#5f9fc0'); cv.r(134, 158, 6, 20, INK); cv.r(135, 159, 4, 18, STEEL); cv.r(135, 159, 4, 2, lit(STEEL, .5))
    def railing(cv): rail(cv, 30, 178, 52, (30, 53, 77))
    def locker(cv):
        x, y, foot = 286, 128, 194; c = hx('#5f86a2'); under(cv, x, y, 38, foot); cv.r(x, y, 38, foot - y, INK)
        for i in range(2): X = x + 1 + i * 18; cv.r(X, y + 1, 17, foot - y - 3, c); cv.r(X, y + 1, 17, 2, lit(c, .45)); cv.r(X, y + 1, 1, foot - y - 3, lit(c, .3)); cv.r(X + 17, y + 1, 1, foot - y - 3, INK); [cv.r(X + 4, yy, 9, 1, INK) for yy in (y + 6, y + 9, y + 12)]; cv.r(X + 12, y + 30, 3, 7, INK); cv.r(X + 13, y + 31, 1, 5, STEEL); cv.r(X + 3, y + 18, 11, 6, INK); cv.r(X + 4, y + 19, 9, 4, PAPER); cv.r(X + 5, y + 20, 5 + i * 2, 1, hx('#8a7864'))
        cv.r(x + 8, y - 7, 18, 9, INK); cv.r(x + 9, y - 6, 16, 6, hx('#e8c040')); cv.r(x + 9, y - 6, 16, 1, hx('#fff0a8')); cv.r(x + 6, y, 22, 2, INK); [cv.r(xx, foot - 2, 5, 2, INK) for xx in (x + 2, x + 31)]
    def bench(cv):
        x, foot = 46, 227; under(cv, x, foot, 70, foot); [(cv.r(xx, 206, 7, foot - 206, INK), cv.r(xx + 1, 207, 5, foot - 208, WOOD), cv.r(xx + 1, 207, 1, foot - 208, WOODL)) for xx in (x + 2, x + 61)]; cv.r(x + 9, 218, 52, 4, INK); cv.r(x + 9, 219, 52, 2, WOODL); cv.r(x + 12, 208, 17, 10, INK); cv.r(x + 13, 209, 15, 8, hx('#4f7a92')); cv.r(x + 18, 212, 5, 2, PAPER); cv.r(x + 34, 211, 10, 7, INK); cv.r(x + 35, 212, 8, 5, hx('#c8503e')); cv.circle(x + 52, 213, 4, hx('#e8a03c')); cv.circle(x + 52, 213, 1, INK, False); desktop(cv, x, 190, 70, 14, '#b88450')
        cv.r(x + 4, 180, 16, 6, INK); cv.r(x + 5, 181, 14, 4, STEEL); cv.r(x + 5, 181, 14, 1, lit(STEEL, .5)); cv.r(x + 8, 185, 8, 8, INK); cv.r(x + 9, 185, 6, 7, STEELD); cv.r(x + 11, 179, 2, 7, INK); cv.r(x + 1, 183, 4, 2, INK); paper(cv, x + 25, 192, 15, 9); cv.r(x + 43, 187, 12, 13, INK); cv.r(x + 44, 188, 10, 11, hx('#4f8f9c')); cv.r(x + 44, 188, 10, 2, hx('#a8d4d8')); cv.r(x + 47, 191, 4, 4, INK); mug(cv, x + 59, 193, '#e8c040'); cv.r(x + 26, 187, 9, 3, INK); cv.r(x + 27, 188, 3, 1, hx('#c8503e')); cv.r(x + 30, 188, 4, 1, STEEL)
    def chest(cv):
        x, y, foot = 222, 184, 226; c = '#d8402e'; under(cv, x, y, 38, foot); drawers(cv, x, y + 6, 38, foot - y - 10, 4, c, '#e8ecea'); cv.r(x - 1, y, 40, 8, INK); cv.r(x, y + 1, 38, 5, hx('#4a4a4e')); cv.r(x, y + 1, 38, 1, hx('#8a8a90')); [(cv.circle(xx, foot - 2, 3, INK), cv.px(xx, foot - 2, STEEL)) for xx in (x + 5, x + 32)]; cv.r(x + 5, y - 4, 11, 6, INK); cv.r(x + 6, y - 3, 9, 4, hx('#e8c040')); cv.r(x + 20, y - 2, 13, 3, INK); cv.r(x + 21, y - 1, 11, 1, STEEL)
    return cv, [('poster', 48, poster), ('prints', 48, prints), ('lamp', 60, lamp), ('pipe_run', 96, pipe_run), ('rug', 0, step), ('cab_lototo', 128, lototo), ('dose', 144, dose), ('pipe_v', 160, pipe_v), ('valve', 160, valve), ('pipe_h', 159, pipe_h), ('railing', 176, railing), ('cabinet', 192, locker), ('bench', 224, bench), ('cabinet', 224, chest)]

# ------------------------------------------------------------------------------------------------ Mabel's parlor
CABS = [('cab_catch', 'CATCH', '#e8b830', '#8a4a2c'), ('cab_delay', 'DELAY', '#7fc08a', '#2f6a5a'), ('cab_rods', 'RODS', '#8ab8d0', '#3f5f8a'), ('cab_load', 'LOAD', '#f0985a', '#a8482e'), ('cab_phys', 'PHYS', '#ffe080', '#5a4a8a'), ('cab_pebble', 'PEBBLE', '#f0b088', '#7a3a4a'),
        ('cab_fish', 'FISH', '#a8dcf0', '#2f6a8a'), ('cab_golf', 'GOLF', '#a8d880', '#3a6a3c'), ('cab_bowl', 'BOWL', '#f0d0a0', '#8a5a34'), ('cab_horde', 'HORDE', '#f09080', '#7a2c34'), ('cab_plot', 'PLOT', '#9ad0c8', '#34546a'), ('cab_floor', 'BOARD', '#fff0c8', '#a8703e')]
SCREENS = Image.open(f'{HERE}/cab-screens.png').convert('RGBA')                     # each game's own picture, 30 by 20
def screen(i):
    """What's on it: the games as they are now (tools/roomkit/cabs.py), small. Delay, Rods, Pebble and the board keep the picture they had."""
    cv = Cv(30, 20); word = CABS[i][1]; g = lambda c: hx(c)
    if word == 'CATCH':
        cv.r(0, 0, 30, 20, g('#8aa0a0')); [cv.r(0, y, 30, 1, g('#78908f')) for y in (6, 13)]; cv.r(3, 1, 24, 4, g('#3f7a5c')); cv.r(6, 2, 18, 1, PAPER)
        for x, y in ((4, 8), (12, 8), (20, 8), (4, 15), (12, 14), (20, 15)): cv.r(x - 1, y + 2, 8, 2, g('#5a686c')); cv.r(x, y, 6, 3, g('#d8402e')); cv.r(x + 2, y + 1, 2, 1, g('#ffe6a8'))
    elif word == 'FISH':
        [cv.r(0, y, 30, 2, g(c)) for y, c in ((0, '#7a5684'), (2, '#c8708a'), (4, '#eaa06a'), (6, '#f8cc88'))]; cv.r(0, 8, 30, 12, g('#3f6a84')); cv.r(0, 13, 30, 7, g('#284a66')); cv.r(20, 3, 4, 4, g('#fff0c0')); cv.r(0, 6, 8, 2, WOODL); cv.r(5, 8, 2, 12, WOODD); cv.r(3, 2, 3, 4, g('#4f8f9c')); cv.r(3, 0, 3, 2, g('#8a5a34')); cv.d.line([(6, 3), (12, 0), (17, 8)], fill=PAPER); cv.r(16, 8, 3, 2, g('#e0483a')); cv.r(17, 13, 7, 3, g('#f0b840')); cv.r(24, 12, 2, 5, g('#c86a30')); cv.px(18, 14, INK)
    elif word == 'GOLF':
        cv.r(0, 0, 30, 20, g('#7fb050')); cv.r(2, 3, 26, 14, WOODD); cv.r(3, 4, 24, 12, g('#58a65a')); [cv.d.line([(x, 15), (x + 11, 4)], fill=g('#4f9a52')) for x in (3, 8, 13)]; cv.r(20, 11, 4, 2, g('#17231a')); cv.r(21, 4, 1, 8, PAPER); cv.r(22, 4, 4, 3, g('#e0483a')); cv.r(7, 11, 2, 2, g('#ffffff')); cv.r(12, 13, 6, 2, g('#e8d298'))
    elif word == 'BOWL':
        cv.r(0, 0, 30, 20, g('#3a2230')); cv.r(5, 1, 20, 4, g('#c8605a')); cv.r(5, 3, 20, 2, g('#f4b860')); cv.d.polygon([(11, 8), (18, 8), (25, 19), (4, 19)], fill=g('#e0a860')); cv.d.line([(14, 8), (12, 19)], fill=g('#c8904c')); cv.d.line([(16, 8), (18, 19)], fill=g('#c8904c')); [(cv.r(x, 5, 1, 4, PAPER), cv.px(x, 6, g('#d8402e'))) for x in (11, 13, 15, 17)]; cv.circle(14, 15, 3, g('#7a3a9a'), False); cv.px(13, 14, PAPER)
    elif word == 'HORDE':
        cv.r(0, 0, 30, 20, g('#2c3450')); cv.d.polygon([(8, 12), (29, 3), (29, 19)], fill=g('#6a7894')); cv.r(4, 8, 5, 5, g('#8a5a34')); cv.r(5, 10, 4, 3, g('#f0c8a0')); cv.r(4, 13, 5, 5, g('#b06a34')); cv.r(9, 13, 4, 2, INK)
        for x, y in ((18, 5), (24, 10), (17, 13)): cv.r(x, y, 5, 5, g('#7fa868')); cv.r(x, y, 5, 1, g('#4a4238')); cv.px(x + 1, y + 2, g('#ffe860')); cv.px(x + 3, y + 2, g('#ffe860')); cv.r(x, y + 5, 5, 2, g('#5a6a78'))
    elif word == 'PLOT':
        cv.r(0, 0, 30, 20, g('#d8b888')); cv.r(0, 0, 30, 2, PAPER); [cv.r(x, 0, 1, 2, g('#b8a888')) for x in range(2, 30, 4)]
        for j in range(2):
            for k in range(3): x, y = 1 + k * 10, 5 + j * 8; cv.r(x, y, 8, 6, WOODD); cv.r(x + 1, y + 1, 6, 4, g('#5a3820')); c = ('#e0483a', '#86bc5c', '#f4c840', '#86bc5c', '#f08a34', '#a8d880')[j * 3 + k]; cv.r(x + 2, y - 1, 4, 4, g('#4f8a3e')); cv.r(x + 3, y, 2, 2, g(c))
    elif word == 'LOAD':
        cv.r(0, 0, 30, 20, g('#100c14')); heat = ('#443d49', '#1eff46', '#245cff', '#a032ff')
        for j, row in enumerate(((0, 1, 1, 0), (1, 2, 3, 1), (1, 2, 2, 1), (0, 1, 1, 0))): [cv.r(1 + k * 5, 1 + j * 5, 4, 4, g(heat[v])) for k, v in enumerate(row)]
        [cv.r(22 + k * 2, 19 - h, 2, h, g('#2b2630')) or cv.px(22 + k * 2, 19 - h + 2, g('#ffe080')) for k, h in enumerate((7, 12, 9, 6))]
    elif word == 'PHYS':
        cv.r(0, 0, 30, 20, g('#100c14')); cv.circle(10, 10, 9, g('#16328a'), False); cv.circle(10, 10, 4, g('#b8b0a4'), False); cv.circle(10, 10, 3, g('#7038b0'), False); [cv.px(x, y, g(c)) for x, y, c in ((4, 6, '#1eff46'), (15, 5, '#1eff46'), (6, 15, '#1eff46'), (14, 15, '#1eff46'), (10, 3, '#ffffff'), (17, 11, '#ff1e2d'), (10, 9, '#ffe080'))]
        [cv.r(21 + k, 17 - h, 1, h, g(c)) for k, (h, c) in enumerate(((3, '#1eff46'), (6, '#245cff'), (9, '#a032ff'), (11, '#ff1e2d'), (10, '#a032ff'), (7, '#245cff'), (4, '#1eff46'), (2, '#1eff46')))]
    else: return SCREENS.crop((i * 30, 0, i * 30 + 30, 20))
    return cv.im
def cab(cv, i):
    """An arcade cabinet, not a slab: lit sign, the game behind glass, a deck with a stick, and somewhere for the coin. The coin light's the game's (roomLife.ts)."""
    _, word, sign_, side_ = CABS[i]; x, foot = 13 + (i % 6) * 64, 115 if i < 6 else 195; y = foot - 64; s, m = hx(side_), hx(sign_)
    under(cv, x, y, 38, foot); cv.r(x, y, 38, 64, INK); cv.r(x + 1, y + 1, 36, 61, s); cv.r(x + 1, y + 1, 2, 61, lit(s, .3)); cv.r(x + 35, y + 1, 2, 61, drk(s, .28)); [cv.d.line([(x + 1, yy), (x + 3, yy - 4)], fill=m) for yy in range(y + 18, foot - 3, 7)]
    cv.r(x + 2, y + 1, 34, 12, INK); cv.r(x + 3, y + 2, 32, 10, m); cv.r(x + 3, y + 2, 32, 2, lit(m, .55)); cv.r(x + 3, y + 10, 32, 2, drk(m, .16)); words(cv, x + 19 - (len(word) * 4 - 1) // 2, y + 5, word, INK)
    cv.r(x + 2, y + 14, 34, 24, INK); cv.im.alpha_composite(screen(i), (x + 4, y + 16)); [cv.px(x + 4 + a, y + 16 + b, hx('#100c14')) for a, b in ((0, 0), (29, 0), (0, 19), (29, 19))]
    poly(cv, [(x, y + 38), (x + 37, y + 38), (x + 40, y + 46), (x - 3, y + 46)], lit(s, .16)); cv.r(x, y + 39, 38, 1, lit(s, .5)); cv.r(x - 3, y + 45, 44, 3, INK); cv.r(x - 2, y + 45, 42, 1, drk(s, .1)); cv.r(x + 8, y + 37, 2, 6, INK); cv.circle(x + 8, y + 36, 3, hx('#e0483a')); cv.px(x + 7, y + 35, hx('#f8b0a0')); cv.r(x + 5, y + 43, 8, 1, INK)
    for j, c in enumerate(('#ffe080', '#7fd0a0', '#7fb8e8')): cv.r(x + 18 + j * 6, y + 40 + j % 2, 5, 4, INK); cv.r(x + 19 + j * 6, y + 40 + j % 2, 3, 3, hx(c))
    cv.r(x + 7, y + 49, 24, 12, INK); cv.r(x + 8, y + 50, 22, 10, hx('#4a4650')); cv.r(x + 8, y + 50, 22, 1, hx('#8a8690')); [(cv.r(xx, y + 51, 5, 7, INK), cv.r(xx + 2, y + 54, 1, 3, STEEL)) for xx in (x + 9, x + 24)]; cv.r(x + 25, y + 52, 3, 2, hx('#e8b830')); cv.r(x + 17, y + 54, 4, 3, INK); cv.r(x + 18, y + 55, 2, 1, STEEL); cv.r(x + 1, y + 61, 36, 2, drk(s, .5))
def parlor():
    cv = Cv(384, 256); walls(cv, 384, '#8a5870', '#4a5a7e', '#e8b85a'); r = random.Random(3); base = hx('#3c3252'); cv.r(0, FLOOR, 384, 190, base)
    # carpet: the kind that hides a dropped drink
    for j, y in enumerate(range(FLOOR + 6, 250, 22)):
        for i, x in enumerate(range(10 + (j % 2) * 15, 380, 30)):
            k, c = (i * 2 + j) % 5, mix(hx(('#4f9a94', '#c86a7a', '#d8a848', '#7a70b8')[(i + j * 3) % 4]), base, .42)
            if k == 0: [cv.r(x + q * 2, y + (0, 1, 2, 1, 0, 1, 2)[q], 2, 2, c) for q in range(7)]
            elif k == 1: cv.d.polygon([(x, y + 6), (x + 7, y + 6), (x + 3, y)], outline=c)
            elif k == 2: cv.circle(x + 4, y + 3, 3, c, False); cv.circle(x + 4, y + 3, 1, base, False)
            elif k == 3: cv.d.line([(x, y + 6), (x + 6, y)], fill=c, width=2)
            else: cv.r(x + 2, y, 2, 6, c); cv.r(x, y + 2, 6, 2, c)
    soft(cv, 0, FLOOR, 384, 4, .2); north(cv, 192, 'CAFE', '#c8643c', w=24)
    for a, b in ((4, 158), (226, 380)):                    # a string of bulbs, sagging the way they do
        n = (b - a) // 18; pts = [(a + (b - a) * q / 40, 8 + 5 * abs(math.sin(q / 40 * math.pi * 2))) for q in range(41)]; cv.d.line(pts, fill=INK)
        for q in range(n + 1): xx = round(a + (b - a) * q / n); yy = round(8 + 5 * abs(math.sin(q / n * math.pi * 2))); c = hx(('#ffe080', '#f8a080', '#a0e0c0', '#a8d0f8')[q % 4]); cv.r(xx - 1, yy, 3, 2, INK); cv.r(xx - 2, yy + 2, 5, 5, INK); cv.r(xx - 1, yy + 2, 3, 4, c); cv.px(xx - 1, yy + 2, hx('#ffffff'))
    # prizes. The bear has been on that shelf since the place opened
    cv.r(7, 21, 138, 30, INK); cv.r(8, 22, 136, 28, WOODD); cv.r(10, 24, 132, 21, hx('#4a2c1c')); cv.r(8, 45, 136, 3, WOODL); cv.r(8, 45, 136, 1, lit(WOODL, .4)); cv.r(8, 48, 136, 2, WOOD); [cv.r(xx, 24, 1, 21, WOODD) for xx in (54, 98)]
    b = hx('#c08a50'); cv.r(17, 30, 4, 4, INK); cv.r(26, 30, 4, 4, INK); cv.r(18, 31, 11, 8, INK); cv.r(19, 32, 9, 6, b); cv.r(18, 31, 2, 2, b); cv.r(27, 31, 2, 2, b); cv.r(20, 34, 1, 1, INK); cv.r(26, 34, 1, 1, INK); cv.r(22, 35, 3, 2, hx('#f0d8b0')); cv.r(17, 38, 13, 7, INK); cv.r(18, 38, 11, 7, b); cv.r(21, 39, 5, 5, hx('#f0d8b0')); cv.r(20, 38, 7, 1, hx('#c8403a'))
    cv.circle(40, 40, 5, hx('#e0483a')); cv.r(36, 39, 9, 2, PAPER); cv.px(38, 36, hx('#ffc0b0')); cv.r(48, 34, 4, 11, INK); cv.r(49, 35, 2, 10, hx('#e8c040'))
    cv.r(60, 34, 11, 11, INK); cv.r(61, 35, 9, 9, hx('#8aa0a8')); cv.r(62, 37, 2, 2, hx('#ffe080')); cv.r(67, 37, 2, 2, hx('#ffe080')); cv.r(63, 41, 5, 1, INK); cv.r(65, 31, 1, 3, INK); cv.r(64, 30, 3, 2, hx('#e0483a')); cv.r(76, 39, 12, 6, INK); cv.r(77, 40, 10, 4, hx('#ffe080')); cv.r(83, 35, 6, 6, INK); cv.r(84, 36, 4, 4, hx('#ffe080')); cv.px(86, 37, INK); cv.r(89, 38, 3, 2, hx('#f0985a'))
    cv.r(105, 28, 7, 17, INK); cv.r(106, 31, 5, 11, PAPER); poly(cv, [(105, 31), (111, 31), (108, 26)], hx('#e0483a')); cv.r(107, 34, 3, 3, hx('#7fb8e8')); cv.r(103, 40, 2, 5, hx('#e0483a')); cv.r(112, 40, 2, 5, hx('#e0483a')); [(cv.r(119 + q * 7, 38 - q % 2 * 2, 7, 8 + q % 2 * 2, INK), cv.r(120 + q * 7, 39 - q % 2 * 2, 5, 6 + q % 2 * 2, hx(c)), cv.r(120 + q * 7, 40, 5, 1, PAPER)) for q, c in enumerate(('#7fc08a', '#c86ab0', '#5f9fc0'))]
    # posters for games they never ordered, and the counter where tickets turn into bears
    for x, w, a, c in ((236, 34, '#2f4a7a', '#ffe080'), (276, 34, '#7a2c4a', '#7fd0c0')): frame(cv, x, 19, w, 26, '#8a5a34'); cv.r(x + 2, 21, w - 4, 22, hx(a)); cv.r(x + 2, 35, w - 4, 8, drk(hx(a), .4)); cv.circle(x + 12, 29, 4, hx(c), False); poly(cv, [(x + 18, 36), (x + 28, 36), (x + 23, 25)], lit(hx(a), .4)); cv.r(x + 6, 38, w - 14, 2, hx(c))
    cv.r(318, 20, 58, 14, INK); cv.r(319, 21, 56, 12, hx('#2a1c30')); words(cv, 325, 24, 'MABEL\'S', hx('#ffb0c8')); [cv.r(357 + q * 5, 25, 3, 3, hx(c)) for q, c in enumerate(('#ffe080', '#a0f0e0', '#ffb0c8'))]
    cv.r(318, 46, 60, 21, INK); cv.r(319, 52, 58, 13, hx('#a8482e')); [cv.r(xx, 54, 12, 9, hx('#c8643c')) for xx in (322, 342, 362)]; cv.r(316, 45, 64, 7, INK); cv.r(317, 46, 62, 4, WOODL); cv.r(317, 46, 62, 1, lit(WOODL, .45)); [(cv.r(xx, 36, 9, 10, INK), cv.r(xx + 1, 38, 7, 7, hx(c)), cv.r(xx + 1, 37, 7, 1, PAPER), cv.r(xx + 2, 39, 1, 5, PAPER)) for xx, c in ((324, '#e0483a'), (336, '#7fc08a'))]; cv.r(352, 38, 18, 8, INK); cv.r(353, 39, 16, 6, hx('#c8ccc8')); cv.r(355, 40, 7, 3, hx('#24343c')); cv.r(356, 41, 4, 1, GREENL)
    lip(cv, 384, 256, '#4a5a7e', [])
    def bench(cv): x, foot = 154, 240; c = hx('#d8503e'); under(cv, x, foot, 46, foot); [(cv.r(xx, foot - 10, 5, 10, INK), cv.r(xx + 1, foot - 10, 3, 9, STEEL)) for xx in (x + 4, x + 37)]; cv.r(x, foot - 20, 46, 12, INK); cv.r(x + 1, foot - 19, 44, 6, lit(c, .14)); cv.r(x + 1, foot - 19, 44, 1, lit(c, .5)); cv.r(x + 1, foot - 13, 44, 4, drk(c, .18)); cv.r(x + 1, foot - 13, 44, 1, STEEL); [cv.r(xx, foot - 17, 1, 3, drk(c, .3)) for xx in (x + 12, x + 23, x + 34)]
    def case(cv):
        """Where tokens turn into kettles. A glass counter, low enough to look down into, with the six of them in it."""
        x, foot, w = 250, 241, 82; m = hx('#a8482e'); under(cv, x, foot, w, foot); cv.r(x, foot - 31, w, 31, INK); cv.r(x + 1, foot - 30, w - 2, 9, WOODL); cv.r(x + 1, foot - 30, w - 2, 1, lit(WOODL, .5)); cv.r(x + 3, foot - 28, w - 6, 6, hx('#8fb8b8')); cv.r(x + 3, foot - 28, w - 6, 1, hx('#d8f0ec')); [cv.d.line([(xx, foot - 23), (xx + 5, foot - 28)], fill=hx('#e8fbf6')) for xx in (x + 12, x + 16, x + 58)]
        cv.r(x + 1, foot - 21, w - 2, 20, m); cv.r(x + 3, foot - 21, w - 6, 14, INK); cv.r(x + 4, foot - 20, w - 8, 12, hx('#5a3040')); cv.r(x + 4, foot - 20, w - 8, 2, hx('#ffe6a8')); cv.r(x + 4, foot - 18, w - 8, 2, hx('#8a5048')); cv.r(x + 4, foot - 9, w - 8, 1, hx('#c88a54'))
        cv.r(x + 1, foot - 6, w - 2, 5, m); cv.r(x + 1, foot - 2, w - 2, 1, drk(m, .3)); cv.r(x + 1, foot - 21, 1, 20, lit(m, .4)); cv.r(x + 26, foot - 8, 30, 9, INK); cv.r(x + 27, foot - 7, 28, 7, hx('#ffe080')); words(cv, x + 30, foot - 6, 'PRIZES', INK)
        g = foot - 9; at = lambda i: x + 6 + i * 12
        k = at(0); cv.r(k + 1, g - 5, 6, 5, hx('#a8b8c0')); cv.r(k + 1, g - 3, 6, 1, hx('#d8503e')); cv.r(k + 7, g - 5, 2, 1, hx('#a8b8c0')); cv.r(k + 3, g - 7, 2, 1, hx('#d8503e')); cv.px(k, g - 4, hx('#e8b830'))
        k = at(1); cv.r(k + 3, g - 8, 3, 8, hx('#f0dcb0')); cv.r(k + 2, g - 4, 5, 4, hx('#f0dcb0')); cv.r(k + 3, g - 6, 3, 1, hx('#d8503e')); cv.r(k + 6, g - 4, 1, 4, hx('#c8a878'))
        k = at(2); cv.r(k, g - 6, 10, 5, PAPER); cv.r(k, g - 3, 10, 1, hx('#e8a03c')); [cv.r(xx, g - 5, 2, 2, hx('#7fc8d8')) for xx in (k + 1, k + 4, k + 7)]; cv.r(k + 1, g - 1, 2, 1, INK); cv.r(k + 7, g - 1, 2, 1, INK)
        k = at(3); cv.r(k + 2, g - 5, 6, 5, hx('#e8b830')); cv.r(k + 3, g - 8, 4, 1, hx('#c8d0d4')); cv.r(k + 3, g - 8, 1, 3, hx('#c8d0d4')); cv.r(k + 6, g - 8, 1, 3, hx('#c8d0d4')); cv.r(k + 4, g - 3, 2, 2, INK)
        k = at(4); cv.circle(k + 4, g - 4, 3, hx('#a8b8c8'), False); cv.circle(k + 4, g - 4, 2, PAPER, False); cv.r(k + 3, g - 5, 2, 1, hx('#d8402e')); cv.r(k + 3, g - 1, 3, 1, hx('#e8b830'))
        k = at(5); cv.r(k + 1, g - 6, 3, 6, hx('#4f8f4a')); cv.r(k + 5, g - 8, 3, 7, hx('#5fa055')); cv.r(k + 1, g - 2, 5, 2, hx('#3a6a3a')); cv.r(k + 5, g - 3, 5, 2, hx('#4f8f4a')); cv.r(k + 1, g - 5, 3, 1, hx('#e8c040')); cv.r(k + 5, g - 7, 3, 1, hx('#e8c040'))
        # a bell to ring, and the roll the tickets come off
        cv.r(x + 60, foot - 34, 9, 6, INK); cv.r(x + 61, foot - 33, 7, 3, hx('#e8b830')); cv.r(x + 62, foot - 33, 3, 1, hx('#fff0b0')); cv.r(x + 64, foot - 35, 1, 2, INK); cv.r(x + 8, foot - 35, 9, 8, INK); cv.r(x + 9, foot - 34, 7, 6, PAPER); cv.r(x + 11, foot - 32, 3, 2, hx('#c8503e'))
    return cv, [(CABS[i][0], 112 if i < 6 else 192, lambda c, i=i: cab(c, i)) for i in range(12)] + [('chair', 238, bench), ('prizes', 240, case)]

ROOMS = {'parlor': parlor, 'corridor': corridor, 'control': control, 'engineering': engineering, 'breakroom': breakroom, 'reactor': reactor, 'maintenance': maintenance}
def pieces(name):
    base, things = ROOMS[name](); W, H = base.im.size; out = []
    for kind, foot, draw in things: cv = Cv(W, H); draw(cv); box = cv.im.getbbox(); out.append((kind, foot, box[0], box[1], cv.im.crop(box)))
    return base.im, out
def whole(name):
    im, ps = pieces(name)
    for k, foot, x, y, p in sorted(ps, key=lambda q: q[1]): im.alpha_composite(p, (x, y))
    return im
# ------------------------------------------------------------------------------------------------ the close-ups
def vessel(cv):
    """hallPlant.ts drawHallReactor, standing still: what the game draws in the middle of the hall, for a picture of it."""
    P = {k: hx(v) for k, v in dict(ink='#1a1410', ash='#8a7864', mut='#b5a48c', gold='#c9a227', st='#3d5c66', sl='#5a7a84', sd='#243840').items()}; x, y, w, h = 144, 64, 81, 83; cx, cy = x + 40, y + 37; D = lambda a, b, r, c: cv.circle(a, b, r, c, False)
    lagged(cv, 224, 99, 62, 10); lagged(cv, 275, 104, 10, 72); lagged(cv, 96, 115, 50, 10, '#5f9fc0'); soft(cv, x + 3, y + h - 8, w - 4, 6, .25); cv.r(x, y + 2, w, h - 10, P['ink']); cv.r(x + 1, y + 3, w - 2, h - 12, P['ash']); r = random.Random(9); [cv.px(x + 2 + r.randrange(w - 4), y + 4 + r.randrange(h - 16), P['mut']) for _ in range(40)]
    for i in range(77): c = P['gold'] if (i >> 2) % 2 == 0 else P['ink']; cv.r(x + 2 + i, y + 4, 1, 2, c); cv.r(x + 2 + i, y + 71, 1, 2, c); i < 69 and (cv.r(x + 2, y + 4 + i, 2, 1, c), cv.r(x + 77, y + 4 + i, 2, 1, c))
    D(cx, cy, 31, P['ink']); D(cx, cy, 30, P['sd']); D(cx - 2, cy - 2, 27, P['st']); D(cx - 5, cy - 5, 14, P['sl']); [cv.r(cx + round(math.cos(k / 28 * math.tau) * 28), cy + round(math.sin(k / 28 * math.tau) * 28), 2, 2, P['gold']) for k in range(28)]; D(cx, cy, 21, P['ink']); D(cx, cy, 20, P['sd'])
    [(cv.r(cx + a - 1, cy + b - 1, 3, 3, P['ink']), cv.r(cx + a - 1, cy + b - 1, 2, 2, P['sl'])) for a in range(-18, 19, 5) for b in range(-18, 19, 5) if 64 <= a * a + b * b <= 289]; D(cx, cy, 8, P['ink']); D(cx, cy, 7, P['sl']); D(cx, cy, 6, hx('#2f86e0')); [cv.px(cx + a, cy + b, hx('#8cd2fa')) for a, b in ((-3, 1), (2, -2), (0, 3), (3, 2), (-1, -3), (1, 1), (-4, -1))]; cv.r(cx - 3, cy - 3, 2, 1, PAPER)
def still(n):
    """The room with what the game draws in it, for the Looks and the cards."""
    base, ps = pieces(n); im = base
    def put(f): cv = Cv(*im.size); f(cv); im.alpha_composite(cv.im)
    if n == 'corridor':
        def run(cv, x, y, w, h): cv.r(x, y, w, h, INK); cv.r(x + 1, y + 1, w - 2, h - 2, hx('#f3e6d0')); cv.r(x + 3, y + 3, w - 6, h - 6, hx('#783028'))
        put(lambda c: (run(c, 178, 69, 28, 162), run(c, 8, 114, 368, 28), c.r(181, 117, 22, 22, hx('#783028')), [c.r(192 - i, 125 + i, i * 2 + 1, 1, hx('#f3e6d0')) for i in range(4)], [c.r(190 + i, 129 + i, 5 - i * 2, 1, hx('#f3e6d0')) for i in range(3)], c.r(249, 24, 13, 13, INK), c.r(250, 25, 11, 11, hx('#f3e6d0')), c.r(255, 27, 1, 4, INK), c.r(255, 30, 3, 1, INK)))
    todo = [(foot, i, lambda im=p, x=x, y=y: base.alpha_composite(im, (x, y))) for i, (k, foot, x, y, p) in enumerate(ps)]
    if n == 'reactor': todo.append((144, 99, lambda: put(vessel)))
    if n == 'control': todo.append((129, 99, lambda: put(lambda c: [(c.r(70 + i * 5, 80 + row, 4, 4, hx('#8cb094' if (i + j) % 2 == 0 else '#3d5c44')), c.r(70 + i * 5, 80 + row, 4, 1, hx('#dcc8aa' if (i + j) % 2 == 0 else '#2a221b'))) for j, row in enumerate((12, 22, 32)) for i in range(16) if (i + j) % 3])))
    if n == 'engineering': todo.append((145, 99, lambda: put(lambda c: (c.r(201, 99, 10, 10, hx('#243840')), [c.r(202, 100 + i * 2, 8, 1, hx('#8cb094' if i % 2 else '#c9a227')) for i in range(4)]))))
    [f() for _, _, f in sorted(todo, key=lambda q: q[:2])]; return im
def stills():
    out = {}
    for n in ROOMS:
        im = still(n); W, H = im.size; out[f'glimpse_{n}'] = im.resize((48, 32), Image.BOX).convert('RGB')
        if n in ('reactor', 'maintenance'): out[f'{n}_plate'] = im.crop((0, 8, W, 8 + W * 48 // 80)).resize((80, 48), Image.BOX).convert('RGB')
        if n == 'parlor': continue                         # Mabel's parlor has no Look
        look = Image.new('RGB', (320, 180), hx('#e6c9a0')[:3]); look.paste(im.crop((max(0, (W - 320) // 2), 6, max(0, (W - 320) // 2) + min(W, 320), 186)).convert('RGB'), ((320 - min(W, 320)) // 2, 0)); out[f'look_{n}'] = look
    return out
if __name__ == '__main__':
    if '--look' in sys.argv:
        d = sys.argv[sys.argv.index('--look') + 1]; os.makedirs(d, exist_ok=True)
        for n in ROOMS: im = whole(n); im.convert('RGB').resize((im.width * 3, im.height * 3), Image.NEAREST).save(f'{d}/{n}.png')
        sys.exit(0)
    # The light in the four rooms that have it painted (cafeLife.ts ROOM_LIGHT). The two halls get theirs from render.ts.
    LIGHT = {                                              # tubes on the ceiling, lamps (x, the shade's y, where its light lands), glass to leave alone
        'corridor': ((31, 119, 261, 343), ((80, 148, 190),), ()), 'control': ((32, 330), ((296, 19, 118),), ((62, 78, 100, 40), (186, 2, 94, 36), (130, 10, 50, 28), (232, 72, 24, 20))),
        'engineering': ((146, 215, 328), ((83, 148, 192),), ((56, 12, 68, 18), (201, 99, 10, 10))), 'breakroom': ((29, 193), (), ((100, 12, 60, 16),)), 'parlor': ((48, 112, 272, 336), (), (), tuple(q for i in range(12) for X, Y in [(13 + i % 6 * 64, (51, 131)[i // 6])] for q in ((X + 4, Y + 16, 30, 20, 48), (X + 3, Y + 2, 32, 10, 63))) + ((254, 221, 74, 12, 54),))}
    def lamps(w, h, tubes, lights, glass, glow=()):
        """Soft, and where two meet the brighter one wins, so there's no edge to a pool of light and no notch between two."""
        a = [[0.0] * w for _ in range(h)]
        def pool(cx, cy, rx, ry, top):
            for y in range(max(0, cy - ry), min(h, cy + ry + 1)):
                for x in range(max(0, cx - rx), min(w, cx + rx + 1)): d = math.hypot((x - cx) / rx, (y - cy) / ry); a[y][x] = max(a[y][x], top * (1 - d) ** 1.3) if d < 1 else a[y][x]
        for cx in tubes: pool(cx, 14, 44, 30, 84); pool(cx, 90, 78, 46, 26)
        for cx, sy, fy in lights: pool(cx, fy, 58, 26, 44); pool(cx, sy, 22, 18, 52)
        for x0, y0, gw, gh, v in [(*q, 0) for q in glass] + list(glow):
            for y in range(y0, y0 + gh): a[y][x0:x0 + gw] = [v] * gw
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); im.putdata([(255, 226, 164, round(v / 3) * 3) if v >= 2 else (0, 0, 0, 0) for q in a for v in q]); return im
    def shade(w, h):
        im = Image.new('RGBA', (w, h), (232, 216, 210, 255)); im.paste((246, 238, 234, 255), (3, 3, w - 3, h - 3)); im.paste((255, 255, 255, 255), (7, 7, w - 7, h - 7)); return im
    V, code, ok, t = {'parlor': 'p2', 'control': 'p2', 'maintenance': 'p2', 'engineering': 'p2'}, f'{ROOT}/src/game/roomAtlas.ts', True, open(f'{ROOT}/src/game/roomAtlas.ts').read(); check = '--check' in sys.argv
    for n in ROOMS:
        base, ps = pieces(n); W, H = base.size; x = W; y = wide = 0; place = []; at = {}
        for i, (kind, foot, px, py, im) in sorted(enumerate(ps), key=lambda q: (-q[1][4].width, -q[1][4].height)):
            if y + im.height > H: x, y, wide = x + wide, 0, 0
            place.append((im, x, y)); at[i] = f'    {{ kind: "{kind}", x: {px}, y: {py}, foot: {foot}, sx: {x}, sy: {y}, sw: {im.width}, sh: {im.height} }},'; y += im.height; wide = max(wide, im.width)
        sheet = Image.new('RGBA', (x + wide, H), (0, 0, 0, 0)); sheet.paste(base, (0, 0)); [sheet.alpha_composite(im, (sx, sy)) for im, sx, sy in place]; out = {'plant': sheet}
        if n in LIGHT: out['plant-lamps'] = lamps(W, H, *LIGHT[n]); out['plant-shade'] = shade(W, H)
        a = t.index(f'  {n}: {{'); b = t.index('  ] },', a) + len('  ] },'); lines = f'  {n}: {{ src: "/art/rooms/{n}/plant.png?v={V.get(n, "p1")}", stamps: [\n' + '\n'.join(at[i] for i in sorted(at, key=lambda i: (ps[i][1], i))) + '\n  ] },'
        if check:
            for k, im in out.items(): f = f'{ROOT}/public/art/rooms/{n}/{k}.png'; same = os.path.exists(f) and Image.open(f).convert('RGBA').tobytes() == im.tobytes(); ok &= same; same or print(n, k, 'DIFFERS')
            ok &= t[a:b] == lines; t[a:b] == lines or print(n, 'stamps DIFFER'); continue
        [im.save(f'{ROOT}/public/art/rooms/{n}/{k}.png') for k, im in out.items()]; t = t[:a] + lines + t[b:]; print(n, sheet.size, len(ps), 'stamps', os.path.getsize(f'{ROOT}/public/art/rooms/{n}/plant.png') // 1024, 'KB')
    for k, im in stills().items():
        f = f'{ROOT}/public/art/gen/stills/{k}.png'
        if check: same = os.path.exists(f) and Image.open(f).convert('RGB').tobytes() == im.tobytes(); ok &= same; same or print(k, 'DIFFERS')
        else: im.save(f)
    if check: print('the plant', 'same' if ok else 'DIFFERS'); sys.exit(0 if ok else 1)
    open(code, 'w').write(t)
