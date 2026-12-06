"""CONCEPT (28 Nov 2026, for the owner): the cast as colourful, anime-leaning chibi pixel art.

The owner shared a reference sheet of chibi pixel characters and asked for "a more colorful anime esque sheet of
characters". This paints our own nine people in that direction:
  - chibi proportions (head about 45% of the height),
  - big eyes with a coloured iris that darkens at the top, a pupil and two highlights, a heavy lash line,
  - hair with volume, spikes in the fringe, five tones and an anime shine band,
  - saturated, hue-shifted ramps (shadows lean purple, lights lean warm),
  - a near-black outer outline, softer coloured lines inside,
  - a prop each that says who they are.
Nothing here is copied from the reference; it's our cast in a style like it.

    python3 tools/artkit/anime_cast.py        # /tmp/anime/<who>.png (48x64) and /tmp/anime/sheet.png
"""
import os, colorsys
import numpy as np
from PIL import Image, ImageDraw

OUT = os.environ.get('ANIME_OUT', '/tmp/anime')
W, H = 48, 64
INK = (33, 19, 31)

def hx(c):
    if isinstance(c, tuple): return c
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

def mix(a, b, t):
    a, b = hx(a), hx(b); return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def ramp(base, sat=1.0):
    """Five steps from a base colour: shadows lean toward violet and get richer, lights lean toward warm cream."""
    r, g, b = [v / 255 for v in hx(base)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    def mk(dh, dl, ds):
        hh = (h + dh) % 1; ll = min(1, max(0, l + dl)); ss = min(1, max(0, s * sat + ds))
        return tuple(round(v * 255) for v in colorsys.hls_to_rgb(hh, ll, ss))
    toward = lambda d: (0.74 - h) * d if abs(0.74 - h) < .5 else 0
    d2 = mk(toward(.22), -.30, .10); d1 = mk(toward(.10), -.15, .08)
    l1 = mk(-toward(.04), .10, -.02); l2 = mix(mk(-toward(.06), .2, -.05), '#fff6dc', .25)
    return [d2, d1, mk(0, 0, 0), l1, l2]

# ---------------------------------------------------------------------------------------------------------------------
# Shapes and layers
# ---------------------------------------------------------------------------------------------------------------------
YY, XX = np.mgrid[0:H, 0:W]

def ell(cx, cy, rx, ry):
    return ((XX + .5 - cx) / rx) ** 2 + ((YY + .5 - cy) / ry) ** 2 <= 1

def poly(pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon(pts, fill=255)
    return np.asarray(im) > 0

def rect(x, y, w, h):
    m = np.zeros((H, W), bool); m[max(0, y):y + h, max(0, x):x + w] = True; return m

class Lay:
    def __init__(s, ol=None):
        s.rgb = np.zeros((H, W, 3), np.uint8); s.m = np.zeros((H, W), bool); s.ol = ol
    def fill(s, mask, col):
        s.rgb[mask] = hx(col); s.m |= mask; return s
    def form(s, mask, rp, cx, cy, rx, ry, cuts=(-.25, .12, .55, .86), light=(-.6, -.7, .55)):
        """Light a mask as a rounded form, in crisp bands of a ramp (dark to light)."""
        nx = np.clip((XX + .5 - cx) / rx, -1, 1); ny = np.clip((YY + .5 - cy) / ry, -1, 1)
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        lv = np.array(light) / np.linalg.norm(light)
        i = nx * lv[0] + ny * lv[1] + nz * lv[2]
        idx = np.zeros_like(i, int)
        for k, t in enumerate(cuts): idx[i > t] = k + 1
        idx = np.clip(idx, 0, len(rp) - 1)
        for k, c in enumerate(rp): s.rgb[mask & (idx == k)] = hx(c)
        s.m |= mask; return s
    def cyl(s, mask, rp, cx, rx, cuts=(-.55, -.1, .45, .85)):
        """Light a mask as an upright cylinder (sleeves, legs, a torso)."""
        nx = np.clip((XX + .5 - cx) / rx, -1, 1)
        i = -nx * .8 + np.sqrt(np.clip(1 - nx * nx, 0, 1)) * .6
        idx = np.zeros_like(i, int)
        for k, t in enumerate(cuts): idx[i > t] = k + 1
        idx = np.clip(idx, 0, len(rp) - 1)
        for k, c in enumerate(rp): s.rgb[mask & (idx == k)] = hx(c)
        s.m |= mask; return s
    def px(s, x, y, col):
        if 0 <= x < W and 0 <= y < H: s.rgb[y, x] = hx(col); s.m[y, x] = True
        return s
    def r(s, x, y, w, h, col): return s.fill(rect(x, y, w, h), col)
    def line(s, pts, col):
        im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).line(pts, fill=255)
        return s.fill(np.asarray(im) > 0, col)
    def cut(s, mask):
        s.m &= ~mask; return s

def n4(m):
    e = np.zeros_like(m)
    e[1:, :] |= m[:-1, :]; e[:-1, :] |= m[1:, :]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]
    return e

def compose(layers):
    rgb = np.zeros((H, W, 3), np.uint8); m = np.zeros((H, W), bool)
    for L_ in layers:
        if L_.ol is not None:
            ring = n4(L_.m) & ~L_.m & m          # a line where this layer sits over what's already there
            rgb[ring] = hx(L_.ol)
        rgb[L_.m] = L_.rgb[L_.m]; m |= L_.m
    ring = n4(m) & ~m                            # the outer outline
    rgb[ring] = INK; m |= ring
    a = np.dstack([rgb, (m * 255).astype(np.uint8)])
    return Image.fromarray(a, 'RGBA')

# ---------------------------------------------------------------------------------------------------------------------
# The shared chibi head and face
# ---------------------------------------------------------------------------------------------------------------------
SKIN = {
    'fair': ['#c8746a', '#eaa48c', '#fac8aa', '#ffdcc2', '#fff0de'],
    'warm': ['#b4685a', '#d8907a', '#eeb494', '#f8caa8', '#ffe2c6'],
    'tan': ['#9a5a4a', '#c07a62', '#dc9e7c', '#ecb894', '#f8d2b0'],
    'brown': ['#6e3a36', '#94584a', '#b87a5c', '#cc9672', '#e4b48e'],
}

def head(sk, y0=0, wide=11.5):
    """Cranium and a small chin; returns the skin layer. y0 shifts it down."""
    h = Lay(ol=sk[0])
    mask = ell(24, 22 + y0, wide, 11) | poly([(13, 24 + y0), (35, 24 + y0), (31, 31 + y0), (26, 34 + y0), (22, 34 + y0), (17, 31 + y0)])
    h.form(mask, [sk[1], sk[2], sk[3], sk[4]], 22, 20 + y0, 12, 13, cuts=(-.2, .2, .8))
    # ears
    for ex in (12, 35):
        h.fill(ell(ex + .5, 25 + y0, 1.8, 2.6), sk[2]); h.px(ex, 25 + y0, sk[1])
    return h

def eyes(f, iris, y=23, style='open', lash=(42, 22, 40), gap=7):
    """Big anime eyes. iris: a base colour; style: open, smile (closed arcs), half (lidded), sharp (narrow), wide."""
    ir = ramp(iris, 1.35)
    lx, rx = 24 - gap // 2 - 5, 24 + gap - gap // 2
    for side, x in ((-1, lx), (1, rx)):
        if style == 'smile':
            f.px(x, y + 4, lash); f.r(x + 1, y + 3, 3, 1, lash); f.px(x + 4, y + 4, lash)
            f.px(x - 1 if side < 0 else x + 5, y + 4, lash)
            continue
        top = y + (1 if style in ('half', 'sharp') else 0)
        hgt = 6 - (top - y) - (1 if style == 'sharp' else 0)
        f.r(x, top + 1, 5, hgt - 1, '#fbf6f4')                                     # whites
        ix = x + (1 if side < 0 else 0)
        f.r(ix, top + 1, 4, hgt - 1, ir[2])                                         # iris
        f.r(ix, top + 1, 4, 2, ir[0]); f.r(ix, top + hgt - 2, 4, 1, ir[3]); f.r(ix + 1, top + hgt - 2, 2, 1, ir[4]) if hgt >= 5 else None
        py = top + 2 if style not in ('half', 'sharp') else top + hgt - 3
        f.r(ix + 1, py, 2, 2, mix(ir[0], INK, .5))                                   # pupil
        if style in ('half', 'sharp'):                                              # a rounder iris under a lowered lid
            f.px(ix, top + hgt - 1, '#fbf6f4'); f.px(ix + 3, top + hgt - 1, '#fbf6f4')
        f.r(ix, top + 1, 2, 2, '#ffffff') if style != 'sharp' else f.px(ix, top + 1, '#ffffff')   # the big highlight
        f.px(ix + 3, top + hgt - 2, '#ffffff')                                      # and the small one
        f.r(x, top, 5, 1, lash); f.px(x - 1 if side < 0 else x + 5, top + (0 if style == 'wide' else 1), lash)   # the lash line
        f.px(x + (0 if side < 0 else 4), top + hgt, mix(lash, '#d08070', .45))                  # a lower lash at the outer corner
        f.px(x + (0 if side < 0 else 4), top - 1, lash) if style in ('open', 'wide') else None
        if style == 'half': f.r(x, top + 1, 5, 1, mix(lash, '#c08070', .4))
    return lx, rx

def brows(f, col, y=20, mood='even', gap=7):
    lx, rx = 24 - gap // 2 - 5, 24 + gap - gap // 2
    if mood == 'stern':
        f.r(lx, y, 4, 1, col); f.px(lx + 4, y + 1, col); f.r(rx + 1, y, 4, 1, col); f.px(rx, y + 1, col)
    elif mood == 'worried':
        f.r(lx, y + 1, 4, 1, col); f.px(lx + 4, y, col); f.r(rx + 1, y + 1, 4, 1, col); f.px(rx, y, col)
    elif mood == 'wry':
        f.r(lx, y + 1, 5, 1, col); f.r(rx, y - 1, 5, 1, col)
    else:
        f.r(lx + 1, y, 4, 1, col); f.r(rx, y, 4, 1, col)

def mouth(f, kind='smile', y=31, col=(122, 50, 52), inside='#e0706a'):
    if kind == 'smile':
        f.px(22, y, col); f.r(23, y + 1, 3, 1, col); f.px(26, y, col)
    elif kind == 'grin':
        f.r(22, y, 5, 1, col); f.r(23, y + 1, 3, 1, inside); f.px(22, y + 1, col); f.px(26, y + 1, col); f.r(23, y + 2, 3, 1, col)
    elif kind == 'flat':
        f.r(23, y + 1, 3, 1, col)
    elif kind == 'smirk':
        f.r(22, y + 1, 3, 1, col); f.px(25, y, col); f.px(26, y - 1, col)
    elif kind == 'cat':
        f.px(22, y, col); f.px(23, y + 1, col); f.px(24, y, col); f.px(25, y + 1, col); f.px(26, y, col)
    elif kind == 'open':
        f.r(23, y, 3, 1, col); f.r(23, y + 1, 3, 1, inside); f.r(23, y + 2, 3, 1, col)

def blush(f, y=29, col='#f4908a'):
    f.r(16, y, 3, 1, col); f.r(30, y, 3, 1, col)

def shine(L_, pts, col):
    """An anime shine band across the hair: short dashes along an arc."""
    for (x, y) in pts: L_.px(x, y, col)

# ---------------------------------------------------------------------------------------------------------------------
# The shared body
# ---------------------------------------------------------------------------------------------------------------------
def neck(sk):
    n = Lay(ol=sk[0]); n.fill(rect(22, 33, 5, 4), sk[2]); n.r(22, 33, 5, 2, sk[1]); return n

def legs(col, y0=50, y1=59, gap=1, w=5):
    rp = ramp(col)
    L_ = Lay(ol=rp[0])
    L_.cyl(rect(24 - gap // 2 - w - 0, y0, w, y1 - y0), rp, 24 - gap // 2 - w / 2 - 1, w / 2 + .5)
    L_.cyl(rect(24 + gap - gap // 2, y0, w, y1 - y0), rp, 24 + gap - gap // 2 + w / 2 + 1, w / 2 + .5)
    return L_

def shoes(col, y=58, w=6):
    rp = ramp(col)
    L_ = Lay(ol=rp[0])
    for x in (17, 25):
        L_.fill(rect(x, y, w, 3) | rect(x + (0 if x < 24 else 1), y + 3, w - 1, 1), rp[2]); L_.r(x, y, w, 1, rp[3]); L_.r(x + 1, y + 3, w - 2, 1, rp[1])
    return L_

def torso(col, top=35, bottom=50, sh=9, waist=7, cx=24):
    rp = ramp(col)
    L_ = Lay(ol=rp[0])
    m = poly([(cx - sh, top + 2), (cx - sh + 2, top), (cx + sh - 2, top), (cx + sh, top + 2), (cx + waist, bottom), (cx - waist, bottom)])
    return L_.cyl(m, rp, cx - 1, sh + 1), rp

def arm(col, side, top=36, length=11, hand=None, sk=None, x=None):
    rp = ramp(col)
    L_ = Lay(ol=rp[0])
    ax = x if x is not None else (13 if side < 0 else 32)
    m = poly([(ax + 1, top), (ax + 3, top), (ax + 4, top + length), (ax, top + length)])
    L_.cyl(m, rp, ax + 2, 2.5)
    if sk is not None:
        L_.fill(ell(ax + 2, top + length + 1.5, 2.2, 2), sk[2]); L_.px(ax + 1, top + length + 1, sk[3])
    return L_

def ground_shadow(img):
    base = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(base); d.ellipse([12, 59, 36, 64], fill=(60, 40, 60, 70))
    base.alpha_composite(img); return base

# ---------------------------------------------------------------------------------------------------------------------
# The cast
# ---------------------------------------------------------------------------------------------------------------------
def mabel():
    """Seventy-odd, forty years on the floor, runs the cafe. Silver-lilac bun, smiling eyes, a rust cardigan, the cafe
    apron, the dented copper kettle in both hands."""
    sk = SKIN['fair']; hr = ['#8a849c', '#b0aac4', '#d4d0e2', '#ecebf4', '#ffffff']; cardi = '#d2603a'
    back = Lay(ol=hr[0])
    back.form(ell(24, 19, 13.5, 13), hr, 22, 16, 14, 14)
    back.form(ell(24, 6, 6.5, 5.5), hr, 23, 4, 7, 6)                                    # the bun
    back.line([(19, 6), (29, 5)], hr[1]); back.px(30, 3, '#c84040'); back.px(31, 4, '#c84040')   # a hairpin, red
    body = []
    lg = legs('#3a8a86', 50, 58)
    sh = shoes('#7a4a30', 57)
    skirt = Lay(ol=ramp('#2e7a78')[0]).cyl(poly([(17, 46), (31, 46), (34, 58), (14, 58)]), ramp('#2e8a86'), 23, 10)
    t, trp = torso(cardi, 35, 48, 9, 8)
    blouse = Lay(ol=ramp('#fff0dc')[0]).fill(poly([(21, 35), (27, 35), (25, 41), (23, 41)]), '#fff4e4'); blouse.r(22, 35, 5, 1, '#e8d4bc')
    apron = Lay(ol=ramp('#fff4e4')[0]).cyl(poly([(18, 43), (30, 43), (32, 57), (16, 57)]), ramp('#fff6ea'), 23, 9)
    for x in range(17, 32, 2): apron.px(x, 57, '#f0dcc8')                               # a ruffle
    apron.r(21, 49, 6, 4, ramp('#fff6ea')[1]); apron.r(21, 49, 6, 1, ramp('#fff6ea')[0])  # the pocket
    a1 = arm(cardi, -1, 36, 8, x=13); a2 = arm(cardi, 1, 36, 8, x=31)
    hands = Lay(ol=sk[0]); hands.fill(ell(19, 45.5, 2, 2), sk[2]); hands.fill(ell(29, 45.5, 2, 2), sk[2])
    sleeves = Lay(ol=trp[0]); sleeves.cyl(poly([(14, 40), (18, 43), (20, 46), (16, 46), (13, 42)]), trp, 16, 3); sleeves.cyl(poly([(34, 40), (30, 43), (28, 46), (32, 46), (35, 42)]), trp, 32, 3)
    # the kettle: copper, dented lid, a wooden knob
    kp = ['#8a3a24', '#c0603a', '#e8884a', '#f8b070', '#fff0c0']
    kettle = Lay(ol=kp[0])
    kettle.form(ell(24, 47, 7, 5), kp, 22, 45, 7, 5)                                    # the body
    kettle.form(ell(24, 42.5, 4, 1.6), kp, 23, 42, 4, 2)                                # the lid...
    kettle.px(26, 42, kp[0]); kettle.px(27, 42, kp[1])                                  # ...with its dent
    kettle.r(23, 40, 3, 2, '#5a3020'); kettle.px(23, 40, '#8a5030')                     # the knob
    kettle.line([(30, 47), (33, 44), (35, 42)], kp[1]); kettle.line([(30, 46), (33, 43), (34, 41)], kp[3])   # the spout
    kettle.r(20, 49, 8, 1, kp[1])
    handle = Lay(ol=INK); handle.line([(18, 45), (18, 41), (21, 38), (27, 38), (30, 41), (30, 44)], '#4a2a1c')
    hd = head(sk)
    f = Lay()
    eyes(f, '#4a8ad8', style='smile', lash=(70, 36, 40))
    brows(f, hr[1], 20)
    mouth(f, 'smile'); blush(f, 28)
    f.px(17, 27, sk[1]); f.px(31, 27, sk[1])                                            # laugh lines
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 24), (12, 15), (16, 10), (24, 8), (32, 10), (36, 15), (36, 24), (33, 18), (30, 15), (27, 18), (24, 14), (21, 18), (18, 15), (15, 19)]), hr, 21, 12, 14, 8, cuts=(-.3, .05, .4, .75))
    fr.form(poly([(11, 18), (14, 20), (14, 30), (12, 31), (11, 26)]), hr, 12, 22, 3, 8)   # side locks
    fr.form(poly([(37, 18), (34, 20), (34, 30), (36, 31), (37, 26)]), hr, 36, 22, 3, 8)
    for pts in (((18, 15), (17, 19)), ((24, 11), (24, 15)), ((30, 15), (31, 19))): fr.line(list(pts), hr[1])
    shine(fr, [(16, 13), (17, 12), (18, 12), (20, 11), (21, 11), (27, 11), (28, 11), (30, 12)], hr[4])
    gl = Lay(ol=INK)                                                                    # reading glasses on a chain
    for (x, y) in ((16, 34), (17, 36), (18, 38), (31, 34), (30, 36), (29, 38)): gl.px(x, y, '#e8c060')
    return ground_shadow(compose([back, lg, sh, skirt, t, blouse, apron, a1, a2, sleeves, hands, handle, kettle, gl, neck(sk), hd, f, fr]))


def clipboard(L_, x, y, w=9, h=11, paper='#f6f2e8', board='#a86a3a', lines='#7a8aa0'):
    bp = ramp(board)
    L_.r(x, y, w, h, bp[2]); L_.r(x, y, w, 1, bp[3]); L_.r(x + 1, y + 1, w - 2, h - 2, paper)
    for k in range(3, h - 2, 2): L_.r(x + 2, y + k, w - 4 - (k % 3), 1, lines)
    L_.r(x + w // 2 - 2, y - 1, 4, 2, '#c8ccd0'); L_.px(x + w // 2 - 1, y - 1, '#f0f2f4')

def holt():
    """Mid-fifties, runs the site, stands up when people come in. A careful side part going grey at the temples, a
    steady look, the grey-blue suit and maroon tie, the agenda on a clipboard."""
    sk = SKIN['fair']; hr = ['#3e2a22', '#5e3e2e', '#7e5640', '#9e7252', '#c09470']; suit = '#4a5a80'
    back = Lay(ol=hr[0]); back.form(ell(24, 18, 13, 12), hr, 22, 15, 14, 13)
    lg = legs('#3a4462', 50, 59, gap=1); sh = shoes('#2a2a34', 58)
    t, trp = torso(suit, 35, 51, 10, 8)
    shirt = Lay(ol='#b8bcc8').fill(poly([(21, 35), (27, 35), (25, 44), (23, 44)]), '#f4f6fa')
    tie = Lay(ol='#4a1622').cyl(poly([(23, 36), (25, 36), (26, 44), (24, 46), (22, 44)]), ['#5a1a28', '#7a2434', '#9a3040', '#b84a58', '#d87080'], 24, 2)
    lap = Lay(); lap.line([(20, 35), (23, 42)], trp[0]); lap.line([(28, 35), (25, 42)], trp[0]); lap.px(19, 40, '#e0b030')   # lapels, a pin
    a1 = arm(suit, -1, 36, 11, sk=sk, x=12); a2 = arm(suit, 1, 36, 9, x=32)
    cb = Lay(ol=INK); clipboard(cb, 33, 40, 8, 11)
    hand2 = Lay(ol=sk[0]).fill(ell(34.5, 46, 2, 2), sk[2])
    hd = head(sk, wide=11)
    f = Lay()
    eyes(f, '#3e9a72', style='sharp', lash=(40, 24, 30))
    brows(f, hr[0], 20, 'stern')
    f.r(17, 22, 4, 1, sk[1]); f.r(28, 22, 4, 1, sk[1])                                  # deep-set
    mouth(f, 'flat'); f.px(24, 29, sk[1])
    f.r(21, 16, 6, 1, sk[1])                                                            # a line on the forehead
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 22), (12, 14), (17, 9), (25, 8), (32, 9), (36, 14), (36, 21), (33, 16), (27, 13), (21, 14), (16, 17)]), hr, 21, 11, 14, 8, cuts=(-.3, .05, .4, .75))
    fr.line([(19, 10), (17, 15)], hr[0])                                                # the part
    for (x, y) in ((12, 19), (12, 21), (13, 20), (35, 18), (36, 20), (35, 21)): fr.px(x, y, '#c8c4cc')   # grey at the temples
    shine(fr, [(22, 10), (23, 10), (24, 10), (26, 10), (27, 11), (29, 11)], hr[4])
    return ground_shadow(compose([back, lg, sh, t, shirt, tie, lap, a1, a2, cb, hand2, neck(sk), hd, f, fr]))

def elena():
    """Late thirties, shift supervisor, always first in. A dark ponytail with a red scrunchie, warm amber eyes, the
    mustard jacket with reflective bands, the lineup card on her clipboard, a torch on her belt."""
    sk = SKIN['tan']; hr = ['#2a1612', '#462418', '#643826', '#845036', '#a86e4c']; jk = '#e0a832'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 13, 12.5), hr, 22, 16, 14, 13)
    pony = Lay(ol=hr[0]); pony.form(poly([(34, 14), (40, 16), (42, 24), (40, 34), (37, 38), (38, 30), (36, 22)]), hr, 37, 20, 5, 12)
    pony.r(34, 13, 4, 3, '#d83a40'); pony.px(35, 13, '#f07a78')
    lg = legs('#2e3a5a', 50, 59); sh = shoes('#4a2e24', 58)
    t, trp = torso(jk, 35, 50, 9, 8)
    bands = Lay(); bands.r(15, 44, 18, 2, '#e8eef4'); bands.r(15, 44, 18, 1, '#ffffff')
    zip_ = Lay(); zip_.line([(24, 36), (24, 49)], trp[0]); zip_.r(21, 35, 6, 2, '#2e3a5a')
    belt = Lay(ol=INK).r(16, 49, 16, 2, '#3a2a24'); belt.r(23, 49, 2, 2, '#e0b030')
    torch = Lay(ol=INK).r(29, 47, 3, 6, '#3a3e48'); torch.r(29, 47, 3, 1, '#9aa4ac'); torch.px(30, 53, '#fff4b0')
    a1 = arm(jk, -1, 36, 11, sk=sk, x=12); a2 = arm(jk, 1, 36, 7, x=31)
    cb = Lay(ol=INK); clipboard(cb, 26, 38, 9, 11, lines='#c84040')
    hand2 = Lay(ol=sk[0]).fill(ell(33, 43, 2, 2), sk[2])
    hd = head(sk)
    f = Lay()
    eyes(f, '#d08a2a', style='open', lash=(42, 22, 30))
    brows(f, hr[1], 20, 'even')
    mouth(f, 'smile'); blush(f, 29, '#e8806a')
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 24), (12, 15), (16, 10), (24, 8), (33, 10), (36, 15), (36, 22), (34, 17), (30, 14), (28, 18), (25, 14), (22, 19), (19, 14), (15, 20)]), hr, 21, 12, 14, 8, cuts=(-.3, .05, .4, .75))
    fr.form(poly([(11, 18), (14, 19), (14, 31), (12, 32), (11, 26)]), hr, 12, 22, 3, 8)
    for pts in (((19, 13), (18, 18)), ((25, 11), (25, 15)), ((30, 13), (31, 17))): fr.line(list(pts), hr[1])
    shine(fr, [(16, 13), (17, 12), (19, 11), (20, 11), (26, 10), (27, 10), (29, 11)], hr[4])
    return ground_shadow(compose([pony, back, lg, sh, t, bands, zip_, belt, torch, a1, a2, cb, hand2, neck(sk), hd, f, fr]))

def tommy():
    """Twenty-eight years in maintenance. The yellow hard hat, stubble, a dry half-lidded look, a cream work shirt
    under navy overalls, a tool belt, the big wrench, and a little brass padlock on his belt."""
    sk = SKIN['warm']; hr = ['#2a1810', '#3e2618', '#5a3a24', '#7a5236', '#9a6e4a']
    back = Lay(ol=hr[0]); back.form(ell(24, 20, 12.5, 11), hr, 22, 17, 13, 12)
    lg = legs('#2e4a80', 50, 59, gap=1, w=6); sh = shoes('#5a3420', 58, 7)
    t, trp = torso('#f0e2c0', 35, 50, 10, 9)
    ov = Lay(ol=ramp('#2e4a80')[0]).cyl(poly([(17, 41), (31, 41), (32, 51), (16, 51)]), ramp('#36589a'), 23, 9)
    ov.line([(18, 35), (19, 41)], '#36589a'); ov.line([(30, 35), (29, 41)], '#36589a'); ov.px(19, 41, '#e0b030'); ov.px(29, 41, '#e0b030')
    ov.r(21, 43, 6, 4, ramp('#36589a')[1])
    belt = Lay(ol=INK).r(15, 48, 18, 3, '#7a4a28'); belt.r(15, 48, 18, 1, '#9a6a3e')
    belt.r(15, 51, 3, 4, '#c84040'); belt.r(30, 51, 3, 3, '#5a6068')
    lock = Lay(ol=INK); lock.r(26, 51, 4, 3, '#e8b830'); lock.px(27, 50, '#c8ccd0'); lock.px(28, 50, '#c8ccd0'); lock.px(27, 52, '#8a6010')
    a1 = arm('#f0e2c0', -1, 36, 11, sk=sk, x=11); a2 = arm('#f0e2c0', 1, 36, 11, sk=sk, x=33)
    wr = Lay(ol=INK); wr.line([(36, 40), (40, 51)], '#9aa4b0'); wr.line([(37, 40), (41, 51)], '#c8d0d8')
    wr.r(35, 37, 5, 4, '#9aa4b0'); wr.r(36, 37, 3, 2, '#2a2a30'); wr.r(39, 50, 4, 3, '#9aa4b0')
    hd = head(sk)
    f = Lay()
    eyes(f, '#8a5a2a', style='half', lash=(40, 24, 22))
    brows(f, hr[0], 20, 'even')
    mouth(f, 'smirk')
    for (x, y) in ((19, 30), (21, 32), (23, 33), (25, 33), (27, 32), (29, 30), (20, 31), (28, 31)): f.px(x, y, sk[1])   # stubble
    hat = Lay(ol=ramp('#f4c020')[0])
    hp = ['#a86a10', '#d89a18', '#f4c420', '#ffe060', '#fff6c0']
    hat.form(ell(24, 15, 13, 9) & (YY < 20), hp, 21, 11, 13, 9)
    hat.fill(rect(9, 18, 30, 3), hp[2]); hat.r(9, 18, 30, 1, hp[3]); hat.r(9, 20, 30, 1, hp[1])
    hat.r(23, 7, 3, 11, hp[3]); hat.r(25, 7, 1, 11, hp[1])
    shine(hat, [(17, 10), (18, 9), (19, 9), (20, 8)], hp[4])
    fr = Lay(ol=hr[0]); fr.form(poly([(12, 21), (16, 21), (14, 27), (12, 28)]), hr, 13, 23, 3, 5); fr.form(poly([(36, 21), (32, 21), (34, 27), (36, 28)]), hr, 35, 23, 3, 5)
    return ground_shadow(compose([back, lg, sh, t, ov, belt, lock, a1, a2, wr, neck(sk), hd, f, fr, hat]))

def marcus():
    """Mid-thirties, the youngest senior engineer, prickly and hardest on himself. Copper hair and a trimmed beard,
    sharp green eyes, one brow up, a rust sweater over a collared shirt, a tablet with a graph on it."""
    sk = SKIN['fair']; hr = ['#6a2414', '#943a1e', '#c0582a', '#e07a3a', '#f8a860']; sw = '#c85a34'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 12.5, 11.5), hr, 22, 16, 13, 12)
    lg = legs('#5a4a3e', 50, 59); sh = shoes('#3a2a24', 58)
    t, trp = torso(sw, 35, 50, 9, 8)
    collar = Lay(ol='#a8b0b8').fill(poly([(20, 35), (24, 38), (28, 35), (27, 37), (24, 40), (21, 37)]), '#e8f0f4')
    knit = Lay()
    for y in range(41, 50, 3): knit.r(16, y, 16, 1, trp[1])
    a1 = arm(sw, -1, 36, 9, x=13); a2 = arm(sw, 1, 36, 9, x=31)
    tab = Lay(ol=INK); tab.r(18, 42, 12, 8, '#2a2e38'); tab.r(19, 43, 10, 6, '#1e3a4a')
    for k, hh in enumerate((1, 2, 4, 3, 5)): tab.r(20 + k * 2, 48 - hh, 1, hh, '#5ae0a0')
    tab.px(28, 44, '#f05050')
    hands = Lay(ol=sk[0]); hands.fill(ell(17.5, 46, 2, 2), sk[2]); hands.fill(ell(30.5, 46, 2, 2), sk[2])
    hd = head(sk)
    f = Lay()
    eyes(f, '#2aa86a', style='sharp', lash=(50, 20, 20))
    brows(f, hr[0], 20, 'wry')
    mouth(f, 'smirk', 31)
    beard = Lay(ol=hr[0]); beard.form(poly([(14, 27), (17, 31), (21, 34), (27, 34), (31, 31), (34, 27), (34, 30), (30, 35), (24, 37), (18, 35), (14, 30)]), hr, 23, 30, 11, 6)
    beard.r(22, 33, 5, 1, hr[1])
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 22), (11, 14), (15, 8), (21, 6), (26, 8), (31, 6), (36, 11), (37, 20), (34, 16), (31, 12), (27, 16), (24, 12), (20, 16), (16, 13), (14, 18)]), hr, 21, 10, 14, 8, cuts=(-.3, .05, .4, .75))
    for pts in (((20, 9), (19, 14)), ((28, 9), (29, 13))): fr.line(list(pts), hr[1])
    shine(fr, [(16, 11), (17, 10), (18, 10), (22, 8), (23, 8), (29, 8), (30, 9)], hr[4])
    return ground_shadow(compose([back, lg, sh, t, collar, knit, a1, a2, tab, hands, neck(sk), hd, beard, f, fr]))

def priya():
    """Early forties, core physics, spotless desk, scuffed boots. Dark hair in a low bun with a side part, a bindi,
    a teal earring, a green sweater, the big scuffed boots, a rolled blueprint and a torch."""
    sk = SKIN['brown']; hr = ['#160e14', '#2a1a22', '#3e2830', '#5a3a42', '#7a5660']; sw = '#3e9a58'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 13, 12.5), hr, 22, 16, 14, 13)
    back.form(ell(33, 31, 5, 4), hr, 32, 30, 5, 4)                                      # the low bun
    lg = legs('#4a4458', 50, 57); sh = Lay(ol=INK)
    bp = ['#3a2418', '#5a3a26', '#7a5236', '#9a6e4a', '#c0946a']
    for x in (16, 25):
        sh.fill(rect(x, 54, 7, 6) | rect(x - (1 if x < 24 else 0), 60, 8, 2), bp[2]); sh.r(x, 54, 7, 1, bp[3]); sh.r(x, 60, 7, 1, bp[1]); sh.px(x + 2, 57, bp[1]); sh.px(x + 4, 56, bp[0])
    t, trp = torso(sw, 35, 50, 9, 8)
    for y in range(40, 50, 2): t.r(16, y, 16, 1, trp[1]) if y % 4 == 0 else None
    a1 = arm(sw, -1, 36, 10, sk=sk, x=12); a2 = arm(sw, 1, 36, 8, x=31)
    roll = Lay(ol=ramp('#3e6ac8')[0]); roll.cyl(poly([(29, 36), (33, 34), (41, 48), (37, 50)]), ['#2a4a98', '#3e6ac8', '#5a8ae0', '#8ab4f0', '#c0dcff'], 35, 4)
    roll.fill(ell(31, 35, 2, 1.5), '#e8f0ff'); roll.px(31, 35, '#3e6ac8')
    hand2 = Lay(ol=sk[0]).fill(ell(34, 44, 2, 2), sk[2])
    torch = Lay(ol=INK).r(11, 47, 3, 6, '#e0b030'); torch.r(11, 52, 3, 1, '#fff4b0')
    hd = head(sk)
    f = Lay()
    eyes(f, '#b0662a', style='open', lash=(30, 14, 20))
    brows(f, hr[0], 20, 'even')
    mouth(f, 'smile', 31, col=(90, 30, 40)); blush(f, 29, '#d86a6a')
    f.r(23, 19, 2, 2, '#e03a40'); f.px(23, 19, '#ff7a70')                                # bindi
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 26), (12, 15), (17, 9), (25, 8), (33, 10), (36, 15), (36, 23), (33, 16), (27, 12), (20, 13), (16, 18), (14, 24)]), hr, 21, 11, 14, 8, cuts=(-.3, .05, .4, .75))
    fr.line([(19, 10), (21, 13)], hr[0])
    shine(fr, [(22, 10), (23, 10), (25, 9), (26, 9), (28, 10), (29, 10), (31, 11)], hr[4])
    ear = Lay(ol=INK); ear.r(35, 28, 2, 3, '#3ac0b0'); ear.px(35, 28, '#a0f0e0')
    return ground_shadow(compose([back, lg, sh, t, a1, a2, torch, roll, hand2, neck(sk), hd, f, fr, ear]))

def jordan():
    """Late twenties, floor tech, bowling captain, finder of the good coffee. Messy dark hair with a stray tuft, a big
    grin, an orange bowling shirt with a teal stripe and the lane-two pin, two coffees."""
    sk = SKIN['tan']; hr = ['#1e1218', '#3a2228', '#56343a', '#764a50', '#9a6a6a']; shirt = '#ee8a2a'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 13.5, 12.5), hr, 22, 16, 14, 13)
    lg = legs('#3a4a6a', 50, 59); sh = shoes('#e8e4dc', 58)
    sh.r(17, 60, 6, 1, '#c84040'); sh.r(25, 60, 6, 1, '#c84040')
    t, trp = torso(shirt, 35, 50, 10, 9)
    stripe = Lay(); stripe.r(15, 40, 19, 3, '#2ab0a8'); stripe.r(15, 40, 19, 1, '#7ae8e0')
    collar = Lay(ol=trp[0]).fill(poly([(19, 35), (24, 39), (29, 35), (29, 37), (24, 41), (19, 37)]), trp[3])
    pin = Lay(ol=INK); pin.r(18, 44, 3, 4, '#f6f2ea'); pin.r(18, 45, 3, 1, '#c84040')
    a1 = arm(shirt, -1, 36, 8, x=12); a2 = arm(shirt, 1, 36, 8, x=32)
    cups = Lay(ol=INK)
    for cx in (13, 34):
        cups.r(cx, 44, 5, 6, '#f6f0e4'); cups.r(cx, 46, 5, 2, '#8a5a3a'); cups.r(cx, 43, 5, 1, '#3a2a24')
    steam = Lay()
    for (x, y) in ((15, 41), (16, 40), (15, 39), (36, 41), (35, 40), (36, 39)): steam.px(x, y, '#ffffff')
    hd = head(sk)
    f = Lay()
    eyes(f, '#e0942a', style='wide', lash=(36, 18, 24))
    brows(f, hr[1], 19, 'even')
    mouth(f, 'grin', 30); blush(f, 28, '#f08a6a')
    fr = Lay(ol=hr[0])
    fr.form(poly([(11, 24), (10, 14), (14, 8), (19, 6), (23, 8), (27, 4), (31, 7), (36, 9), (38, 16), (37, 24), (34, 17), (31, 13), (28, 18), (25, 13), (22, 18), (19, 13), (16, 19), (14, 15)]), hr, 21, 10, 15, 9, cuts=(-.3, .05, .4, .75))
    fr.line([(27, 4), (30, 0)], hr[2]); fr.px(31, 0, hr[2]); fr.px(30, 1, hr[1])        # the tuft
    shine(fr, [(15, 11), (16, 10), (17, 10), (21, 9), (22, 9), (29, 8), (30, 8), (32, 9)], hr[4])
    return ground_shadow(compose([back, lg, sh, t, stripe, collar, pin, a1, a2, cups, steam, neck(sk), hd, f, fr]))

def colt():
    """The second plant's director: Holt's build, silver hair and a short grey beard, an easy half smile, a sage
    zip-up with an open collar, a hard hat under his arm."""
    sk = SKIN['warm']; hr = ['#6a6878', '#8e8c9c', '#b4b2c0', '#d4d2dc', '#f0f0f4']; top = '#6b9a74'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 12.5, 11.5), hr, 22, 16, 13, 12)
    lg = legs('#4a4a52', 50, 59); sh = shoes('#3a2a24', 58)
    t, trp = torso(top, 35, 50, 10, 8)
    z = Lay(); z.line([(24, 37), (24, 49)], trp[0]); z.r(21, 35, 7, 2, '#f4f0e4'); z.px(24, 40, '#c8ccd0')
    a1 = arm(top, -1, 36, 11, sk=sk, x=12); a2 = arm(top, 1, 36, 8, x=31)
    hp = ['#8a92a8', '#b8c0d0', '#e4e8f0', '#f8faff', '#ffffff']
    hat = Lay(ol='#5a6278'); hat.form(ell(36, 45, 6, 5) & (YY < 46), hp, 34, 42, 6, 5); hat.r(29, 45, 14, 2, hp[2]); hat.r(29, 46, 14, 1, hp[1])
    hat.r(36, 40, 1, 5, hp[1]); hat.r(32, 42, 3, 2, '#3e8ac8')
    hand2 = Lay(ol=sk[0]).fill(ell(33, 46, 2, 2), sk[2])
    hd = head(sk)
    f = Lay()
    eyes(f, '#5a8ab0', style='half', lash=(46, 32, 40))
    brows(f, hr[0], 20, 'even')
    beard = Lay(ol=hr[0]); beard.form(poly([(15, 28), (18, 32), (22, 34), (26, 34), (30, 32), (33, 28), (33, 31), (29, 35), (24, 36), (19, 35), (15, 31)]), hr, 23, 31, 10, 5)
    mouth(f, 'smile', 30, col=(110, 60, 64))
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 22), (12, 14), (17, 9), (25, 8), (32, 9), (36, 14), (36, 21), (33, 16), (27, 13), (21, 14), (16, 17)]), hr, 21, 11, 14, 8, cuts=(-.3, .05, .4, .75))
    fr.line([(29, 10), (31, 15)], hr[1])
    shine(fr, [(19, 10), (20, 10), (22, 9), (23, 9), (25, 10)], hr[4])
    return ground_shadow(compose([back, lg, sh, t, z, a1, a2, hat, hand2, neck(sk), hd, beard, f, fr]))

def player():
    """You: new on the floor. Brown hair, round glasses, the copper hoodie, a satchel across you, coffee in hand."""
    sk = SKIN['fair']; hr = ['#3e2216', '#5a321e', '#7a4a2a', '#9a6238', '#c08a58']; hood = '#d07a3a'
    back = Lay(ol=hr[0]); back.form(ell(24, 19, 13, 12), hr, 22, 16, 14, 13)
    hoodb = Lay(ol=ramp(hood)[0]).cyl(poly([(14, 33), (34, 33), (32, 38), (16, 38)]), ramp(hood), 23, 11)
    lg = legs('#3a4a62', 50, 59); sh = shoes('#c84040', 58); sh.r(17, 60, 6, 1, '#f4f0e8'); sh.r(25, 60, 6, 1, '#f4f0e8')
    t, trp = torso(hood, 35, 50, 10, 9)
    pocket = Lay(); pocket.r(18, 44, 12, 4, trp[1]); pocket.r(18, 44, 12, 1, trp[0])
    strings = Lay(); strings.line([(22, 36), (22, 41)], '#f4ecd8'); strings.line([(26, 36), (26, 41)], '#f4ecd8')
    strap = Lay(ol=INK); strap.line([(16, 35), (31, 50)], '#6a3e24'); strap.line([(17, 35), (32, 50)], '#8a5634')
    bag = Lay(ol=INK); bag.r(28, 48, 9, 7, '#8a5634'); bag.r(28, 48, 9, 2, '#a86e44'); bag.px(32, 50, '#e0b030')
    a1 = arm(hood, -1, 36, 10, x=12); a2 = arm(hood, 1, 36, 10, sk=sk, x=33)
    cup = Lay(ol=INK); cup.r(12, 44, 5, 6, '#f6f0e4'); cup.r(12, 46, 5, 2, '#2a8a86'); cup.r(12, 43, 5, 1, '#3a2a24')
    steam = Lay(); steam.px(14, 41, '#ffffff'); steam.px(15, 40, '#ffffff'); steam.px(14, 39, '#ffffff')
    hd = head(sk)
    f = Lay()
    eyes(f, '#5a9a4a', style='open', lash=(40, 22, 24))
    brows(f, hr[1], 19, 'even')
    mouth(f, 'smile'); blush(f, 29)
    gl = Lay()
    for x in (16, 27):
        gl.r(x, 22, 7, 1, '#3a2a2c'); gl.r(x, 29, 7, 1, '#3a2a2c'); gl.r(x, 22, 1, 8, '#3a2a2c'); gl.r(x + 6, 22, 1, 8, '#3a2a2c')
    gl.r(23, 24, 4, 1, '#3a2a2c'); gl.px(17, 23, '#ffffff'); gl.px(28, 23, '#ffffff')
    fr = Lay(ol=hr[0])
    fr.form(poly([(12, 23), (12, 14), (16, 9), (24, 7), (32, 9), (36, 14), (36, 23), (33, 17), (30, 14), (27, 19), (24, 14), (21, 19), (18, 14), (15, 19)]), hr, 21, 11, 14, 8, cuts=(-.3, .05, .4, .75))
    for pts in (((18, 11), (18, 14)), ((24, 9), (24, 13)), ((30, 11), (30, 14))): fr.line(list(pts), hr[1])
    shine(fr, [(15, 12), (16, 11), (17, 11), (21, 10), (22, 10), (27, 10), (28, 10), (31, 11)], hr[4])
    return ground_shadow(compose([back, hoodb, lg, sh, t, pocket, strings, strap, bag, a1, a2, cup, steam, neck(sk), hd, f, gl, fr]))

CAST = [('Mabel', mabel), ('Holt', holt), ('Elena', elena), ('Tommy', tommy), ('Marcus', marcus), ('Priya', priya), ('Jordan', jordan), ('Colt', colt), ('You', player)]


def bust(im):
    """The talk-box face, cut from the same art: head and shoulders."""
    return im.crop((6, 0, 42, 40))

def sheet(cast, z=5, bz=6):
    pad = 20
    cw, ch = W * z, H * z
    bw, bh = 36 * bz, 40 * bz
    col = max(cw, bw)
    sw = len(cast) * (col + pad) + pad
    sh = pad + ch + 34 + pad + bh + 30
    img = Image.new('RGB', (sw, sh), (250, 244, 236))
    d = ImageDraw.Draw(img)
    for y in range(sh):                                     # a soft two-tone ground
        if y > pad + ch + 30: d.line([(0, y), (sw, y)], fill=(240, 228, 216))
    for i, (name, fn) in enumerate(cast):
        im = fn(); os.makedirs(OUT, exist_ok=True); im.save(f'{OUT}/{name.lower()}.png')
        x = pad + i * (col + pad)
        big = im.resize((cw, ch), Image.NEAREST); img.paste(big, (x + (col - cw) // 2, pad), big)
        d.text((x + col // 2 - len(name) * 3, pad + ch + 8), name, fill=(60, 40, 50))
        b = bust(im); bb = b.resize((bw, bh), Image.NEAREST)
        by = pad + ch + 34 + pad
        frame = Image.new('RGB', (bw + 8, bh + 8), (59, 35, 24)); img.paste(frame, (x + (col - bw) // 2 - 4, by - 4))
        bgc = Image.new('RGB', (bw, bh), (243, 230, 208)); img.paste(bgc, (x + (col - bw) // 2, by))
        img.paste(bb, (x + (col - bw) // 2, by), bb)
    d.text((pad, sh - 20), "Top: in the rooms (48x64, shown 5x). Bottom: the talk-box face, cut from the same art (shown 6x).", fill=(110, 80, 70))
    return img

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    sheet(CAST).save(f'{OUT}/sheet.png')
    print('wrote', OUT)
