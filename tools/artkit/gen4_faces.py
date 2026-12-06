"""The PNGs in public/art/ui/faces-gen4/ are now the source.

This painter drew the first placeholder sheets. The owner rejected them. The
sheets on disk were traced and cleaned by hand (tools/artkit/talk_faces.py
reads the masters and only moves eyes, mouth and blush). Do not repaint the
PNGs from this file. --check is no longer part of the test.


What makes that style, and what this holds to:
  - 80x80 frames, as DS trainer sprites are; each frame at most 15 colours plus transparency (the 16-colour limit),
  - more grown-up proportions than chibi: a waist-up bust, a head about a third of the frame, smaller eyes (4x4, a
    lash row, a dark iris with one white highlight), a nose shadow, a short mouth,
  - hard cel shading in three tones per material, light from the top left, a near-black outline,
  - a confident trainer-card pose with each person's prop.
Our own cast in our own colours (cast.py SPEC); nothing is copied from any game.

Sheets match the anime set's layout so AnimeFace can show either: public/art/ui/faces-gen4/<id>.png, 240x480 =
3 frames (idle, talk, blink) x 6 moods (even, warm, soft, wry, sharp, tired) of 80x80, transparent outside the person.

    python3 tools/artkit/gen4_faces.py           # writes the sheets and /tmp/gen4/sheet.png
    python3 tools/artkit/gen4_faces.py --check   # repaints into a temp dir and fails if a pixel differs
"""
import os, sys, colorsys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageChops

REPO = os.environ.get('CC_REPO', os.getcwd())
OUT = os.environ.get('GEN4_OUT', f'{REPO}/public/art/ui/faces-gen4')
S = 80
MOODS = ['even', 'warm', 'soft', 'wry', 'sharp', 'tired']
FRAMES = ['idle', 'talk', 'blink']
INK = (24, 20, 28)
YY, XX = np.mgrid[0:S, 0:S]

def hx(c):
    if isinstance(c, tuple): return c[:3]
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

def mix(a, b, t):
    a, b = hx(a), hx(b); return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def tri(base):
    """Three tones, DS-style: a shadow that leans cool, the base, a light that leans warm."""
    r, g, b = [v / 255 for v in hx(base)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    tw = (0.70 - h) if abs(0.70 - h) < .5 else 0
    dk = tuple(round(v * 255) for v in colorsys.hls_to_rgb((h + tw * .12) % 1, max(0, l - .17), min(1, s * 1.05)))
    lt = tuple(round(v * 255) for v in colorsys.hls_to_rgb((h - tw * .04) % 1, min(1, l + .12), s * .95))
    return [dk, hx(base), lt]

def ell(cx, cy, rx, ry): return ((XX + .5 - cx) / rx) ** 2 + ((YY + .5 - cy) / ry) ** 2 <= 1
def poly(pts):
    im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).polygon(pts, fill=255); return np.asarray(im) > 0
def rect(x, y, w, h):
    m = np.zeros((S, S), bool); m[max(0, y):y + h, max(0, x):x + w] = True; return m
def n4(m):
    e = np.zeros_like(m); e[1:, :] |= m[:-1, :]; e[:-1, :] |= m[1:, :]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]; return e

class Lay:
    def __init__(s, ol=None):
        s.rgb = np.zeros((S, S, 3), np.uint8); s.m = np.zeros((S, S), bool); s.ol = ol
    def fill(s, mask, col): s.rgb[mask] = hx(col); s.m |= mask; return s
    def cel(s, mask, rp, cx, cy, rx, ry, lo=-.05, hi=.62, light=(-.6, -.65, .5)):
        """Hard three-tone cel shading of a rounded form."""
        nx = np.clip((XX + .5 - cx) / rx, -1, 1); ny = np.clip((YY + .5 - cy) / ry, -1, 1)
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)); lv = np.array(light) / np.linalg.norm(light)
        i = nx * lv[0] + ny * lv[1] + nz * lv[2]
        s.rgb[mask & (i <= lo)] = hx(rp[0]); s.rgb[mask & (i > lo) & (i <= hi)] = hx(rp[1]); s.rgb[mask & (i > hi)] = hx(rp[2])
        s.m |= mask; return s
    def px(s, x, y, col):
        if 0 <= x < S and 0 <= y < S: s.rgb[y, x] = hx(col); s.m[y, x] = True
        return s
    def r(s, x, y, w, h, col): return s.fill(rect(x, y, w, h), col)
    def line(s, pts, col, w=1):
        im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).line(pts, fill=255, width=w); return s.fill(np.asarray(im) > 0, col)

def compose(layers):
    rgb = np.zeros((S, S, 3), np.uint8); m = np.zeros((S, S), bool)
    for L_ in layers:
        if L_.ol is not None:
            ring = n4(L_.m) & ~L_.m & m; rgb[ring] = hx(L_.ol)
        rgb[L_.m] = L_.rgb[L_.m]; m |= L_.m
    ring = n4(m) & ~m; rgb[ring] = INK; m |= ring
    a = np.dstack([rgb, (m * 255).astype(np.uint8)])
    return limit(Image.fromarray(a, 'RGBA'))

def limit(im, n=15):
    """Hold a frame to n colours plus transparency, as a DS sprite is: fold the rarest colours into their nearest."""
    a = np.asarray(im).copy(); op = a[..., 3] > 0
    cols, counts = np.unique(a[op][:, :3], axis=0, return_counts=True)
    if len(cols) <= n: return im
    keep = cols[np.argsort(-counts)[:n]].astype(int)
    flat = a[..., :3].reshape(-1, 3).astype(int); mask = op.reshape(-1)
    d = ((flat[:, None, :] - keep[None, :, :]) ** 2).sum(-1)
    flat[mask] = keep[d[mask].argmin(1)]
    a[..., :3] = flat.reshape(S, S, 3).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')

# ---------------------------------------------------------------------------------------------------------------------
# The face, by mood and frame. Features sit 2px left of centre: a slight three-quarter turn.
# ---------------------------------------------------------------------------------------------------------------------
EL, ER, EY = 31, 42, 29          # left x of each 4-wide eye, the lash row

def eye(f, x, side, iris, lash, shape):
    y = EY
    if shape == 'happy':
        f.line([(x, y + 3), (x + 1, y + 2), (x + 2, y + 2), (x + 3, y + 3)], lash); return
    if shape == 'shut':
        f.line([(x, y + 3), (x + 3, y + 3)], lash); f.px(x + (0 if side < 0 else 3), y + 2, lash); return
    top = {'open': 0, 'half': 1, 'narrow': 1, 'droop': 2}[shape]
    bot = {'open': 4, 'half': 4, 'narrow': 3, 'droop': 4}[shape]
    ir = tri(iris)
    f.r(x, y + top + 1, 4, bot - top, '#f8f4f0')
    ix = x + (1 if side < 0 else 0)
    f.r(ix, y + top + 1, 3, bot - top, ir[0]); f.r(ix, y + bot, 3, 1, ir[1])
    f.px(ix, y + top + 1, '#ffffff')
    f.r(x, y + top, 4, 1, lash); f.px(x - 1 if side < 0 else x + 4, y + top + (0 if shape == 'open' else 1), lash)
    if shape == 'droop': f.r(x, y + bot + 2, 4, 1, None if False else '#c88a78')

def brow(f, x, side, col, kind):
    y = EY - 3
    lift = {'even': (0, 0), 'up': (-1, -1), 'worry': (1, -1), 'cross': (-1, 1), 'droop': (1, 0), 'high': (-2, -2)}[kind]
    o, i_ = lift
    if side < 0: f.line([(x - 1, y + o), (x + 1, y + (o + i_) // 2), (x + 4, y + i_)], col)
    else: f.line([(x, y + i_), (x + 2, y + (o + i_) // 2), (x + 5, y + o)], col)

def mouth(f, kind, lip, inside='#7a2a3a'):
    cx, y = 38, 40
    if kind == 'smile': f.line([(cx - 2, y), (cx - 1, y + 1), (cx + 1, y + 1), (cx + 2, y)], lip)
    elif kind == 'flat': f.line([(cx - 1, y + 1), (cx + 1, y + 1)], lip)
    elif kind == 'smirk': f.line([(cx - 2, y + 1), (cx, y + 1), (cx + 2, y - 1)], lip)
    elif kind == 'frown': f.line([(cx - 2, y + 1), (cx - 1, y), (cx + 1, y), (cx + 2, y + 1)], lip)
    elif kind == 'o': f.r(cx - 1, y, 3, 2, inside); f.r(cx - 1, y - 1, 3, 1, lip)
    elif kind == 'wide': f.r(cx - 2, y, 5, 2, inside); f.r(cx - 2, y - 1, 5, 1, lip); f.r(cx - 1, y + 1, 3, 1, '#e07070')
    elif kind == 'wider': f.r(cx - 2, y, 5, 3, inside); f.r(cx - 2, y - 1, 5, 1, lip); f.r(cx - 1, y + 2, 3, 1, '#e07070')
    elif kind == 'side': f.r(cx, y - 1, 3, 2, inside); f.line([(cx - 2, y + 1), (cx - 1, y + 1)], lip)
    elif kind == 'sigh': f.r(cx - 1, y, 2, 2, inside)

FACE = {
    'even':  ('open', 'open', 'even', 'even', 'smile', 'o', False),
    'warm':  ('happy', 'happy', 'up', 'up', 'wide', 'wider', True),
    'soft':  ('half', 'half', 'worry', 'worry', 'smile', 'o', True),
    'wry':   ('open', 'half', 'even', 'high', 'smirk', 'side', False),
    'sharp': ('narrow', 'narrow', 'cross', 'cross', 'frown', 'o', False),
    'tired': ('droop', 'droop', 'droop', 'droop', 'flat', 'sigh', False),
}

def features(P, mood, frame):
    f = Lay()
    el, er, bl, br, mi, mt, blush = FACE[mood]
    if frame == 'blink' and el != 'happy': el = er = 'shut'
    if blush: f.r(29, 35, 3, 1, '#f09088'); f.r(44, 35, 3, 1, '#f09088')
    eye(f, EL, -1, P['iris'], P['lash'], el); eye(f, ER, 1, P['iris'], P['lash'], er)
    brow(f, EL, -1, P['brow'], bl); brow(f, ER, 1, P['brow'], br)
    f.px(37, 35, P['skin'][0]); f.px(37, 36, P['skin'][0])                      # the nose: a shadow on the far side
    mouth(f, mt if frame == 'talk' else mi, P['lip'])
    return f

# ---------------------------------------------------------------------------------------------------------------------
# The shared bust
# ---------------------------------------------------------------------------------------------------------------------
def head(sk, jaw=0):
    h = Lay(ol=INK)
    m = ell(39, 29, 12.5, 13.5) | poly([(27, 31), (51, 31), (48, 39 + jaw), (42, 45 + jaw), (36, 45 + jaw), (30, 40 + jaw)])
    h.cel(m, sk, 36, 26, 13, 15, lo=-.5, hi=1.1, light=(-.5, -.55, .7))
    for ex in (26, 52): h.fill(ell(ex, 33, 1.6, 2.8), sk[1]); h.px(ex, 33, sk[0])
    return h

def neck(sk):
    n = Lay(ol=INK); n.fill(rect(34, 43, 10, 8), sk[1]); n.r(34, 43, 10, 3, sk[0]); return n

def torso(col, sh=27):
    rp = tri(col)
    b = Lay(ol=INK)
    m = poly([(39 - sh, 80), (39 - sh, 64), (39 - sh + 3, 57), (39 - sh + 10, 52), (33, 48), (45, 48), (39 + sh - 10, 52), (39 + sh - 3, 57), (39 + sh, 64), (39 + sh, 80)])
    b.cel(m, rp, 34, 60, 30, 24, lo=-.2, hi=.6)
    b.line([(39 - sh + 8, 60), (39 - sh + 7, 80)], rp[0]); b.line([(39 + sh - 8, 60), (39 + sh - 7, 80)], rp[0])   # where the arms meet the body
    return b, rp

def arm_hold(col, sk, x0, y0, w=8):
    """A forearm across the body, hand at its end."""
    rp = tri(col)
    a = Lay(ol=INK)
    a.cel(poly([(x0, y0), (x0 + w, y0 - 2), (x0 + w + 2, y0 + 5), (x0 + 1, y0 + 7)]), rp, x0 + 4, y0 + 1, 6, 5, lo=-.1, hi=.5)
    return a

# ---------------------------------------------------------------------------------------------------------------------
# The cast (cast.py SPEC colours)
# ---------------------------------------------------------------------------------------------------------------------
FAIR = ['#d88c74', '#f4c09c', '#ffdcbc']
TAN = ['#b87650', '#dca47a', '#f0c49c']
DEEP = ['#7e4a3a', '#a8704e', '#c89068']

def mabel(mood, frame):
    P = dict(skin=FAIR, iris='#3e72b0', lash=INK, brow=(130, 122, 122), lip=(170, 80, 76))
    hr = tri('#c8c2bc'); sk = P['skin']
    back = Lay(ol=INK); back.cel(ell(39, 25, 16, 15), hr, 36, 20, 16, 15); back.cel(ell(40, 8, 7.5, 6), hr, 38, 6, 8, 6)
    back.line([(34, 8), (46, 7)], hr[0])
    body, rp = torso('#c8643c')
    blouse = Lay(ol=INK).fill(poly([(33, 49), (45, 49), (42, 66), (36, 66)]), '#f8f0e0'); blouse.line([(39, 50), (39, 66)], '#d8c8b0')
    apron = Lay(); apron.line([(28, 54), (31, 80)], '#f8f0e0', 3); apron.line([(50, 54), (47, 80)], '#f8f0e0', 3)
    chain = Lay()
    for i, (x, y) in enumerate(((29, 46), (30, 50), (31, 54), (33, 58), (49, 46), (48, 50), (47, 54), (45, 58))): chain.px(x, y, '#d8a838')
    kp = tri('#d27a3a')
    kettle = Lay(ol=INK); kettle.cel(ell(39, 72, 10, 7), kp, 36, 69, 10, 7); kettle.r(36, 63, 7, 3, kp[0]); kettle.r(38, 61, 3, 2, '#5a3020')
    kettle.line([(48, 71), (54, 66)], kp[1], 2); kettle.px(37, 64, kp[2])
    hands = Lay(ol=INK); hands.cel(ell(29, 71, 3, 3), sk, 28, 70, 3, 3); hands.cel(ell(49, 71, 3, 3), sk, 48, 70, 3, 3)
    fr = Lay(ol=INK)
    fr.cel(poly([(25, 33), (25, 21), (30, 15), (39, 12), (48, 14), (53, 20), (54, 31), (50, 23), (44, 20), (39, 24), (34, 20), (29, 25)]), hr, 36, 17, 16, 9, lo=-.35, hi=.5)
    fr.line([(33, 15), (31, 21)], hr[0]); fr.line([(45, 16), (47, 21)], hr[0])
    f = features(P, mood, frame)
    f.px(28, 30, sk[0]); f.px(50, 30, sk[0])                                     # lines at her eyes
    return [back, body, blouse, apron, chain, neck(sk), head(sk), f, fr, kettle, hands]

def holt(mood, frame, silver=False):
    P = dict(skin=FAIR, iris='#3e7a5a' if not silver else '#4a78a0', lash=INK, brow=(120, 90, 56) if not silver else (150, 146, 150), lip=(160, 86, 80))
    hr = tri('#c8a878') if not silver else tri('#c8c2bc'); sk = P['skin']
    back = Lay(ol=INK); back.cel(ell(39, 24, 15, 13), hr, 36, 20, 15, 13)
    body, rp = torso('#a8764a' if not silver else '#6b8f71', sh=29)
    shirt = Lay(ol=INK).fill(poly([(34, 49), (44, 49), (42, 68), (36, 68)]), '#f4f2ec')
    lay = [body, shirt]
    if not silver:
        tie = Lay(ol=INK); tie.cel(poly([(37, 50), (41, 50), (42, 64), (39, 67), (36, 64)]), tri('#a82a3a'), 38, 56, 4, 9)
        lap = Lay(); lap.line([(32, 49), (36, 62)], rp[0]); lap.line([(46, 49), (42, 62)], rp[0])
        cb = Lay(ol=INK); cb.r(52, 58, 12, 16, '#8a5a34'); cb.r(53, 60, 10, 13, '#f4f2ec')
        for y in (63, 66, 69): cb.r(55, y, 6, 1, '#7a8aa0')
        cb.r(56, 57, 4, 2, '#c8ccd0')
        lay += [tie, lap, cb]
    else:
        zp = Lay(); zp.line([(39, 52), (39, 80)], rp[0]); zp.r(33, 48, 12, 3, rp[2])
        hat = Lay(ol=INK); hat.cel(ell(58, 70, 9, 6) & (YY < 72), tri('#e8ecf0'), 56, 66, 9, 6); hat.r(48, 70, 20, 2, '#c8ccd4')
        lay += [zp, hat]
    fr = Lay(ol=INK)
    fr.cel(poly([(26, 29), (26, 19), (31, 13), (39, 11), (48, 12), (53, 18), (53, 27), (49, 20), (42, 17), (35, 18), (30, 22)]), hr, 36, 15, 15, 8, lo=-.35, hi=.5)
    fr.line([(34, 12), (31, 19)], hr[0])
    for (x, y) in ((26, 24), (26, 26), (53, 23), (53, 25)): fr.px(x, y, '#e8e6ec')     # grey at the temples
    f = features(P, mood, frame)
    f.r(36, 21, 5, 1, sk[0]) if not silver else None
    out = [back] + lay + [neck(sk), head(sk, jaw=1), f]
    if silver:
        beard = Lay(ol=INK); beard.cel(poly([(28, 34), (31, 40), (36, 45), (42, 45), (47, 40), (50, 34), (50, 39), (45, 46), (39, 48), (33, 46), (28, 39)]), hr, 38, 40, 12, 6)
        m2 = Lay(); mouth(m2, FACE[mood][5] if frame == 'talk' else FACE[mood][4], P['lip'])
        out += [beard, m2]
    out.append(fr)
    return out

def colt(mood, frame): return holt(mood, frame, silver=True)

def elena(mood, frame):
    P = dict(skin=TAN, iris='#a0601e', lash=INK, brow=(74, 42, 30), lip=(160, 70, 66))
    hr = tri('#6a4030'); sk = P['skin']
    pony = Lay(ol=INK); pony.cel(poly([(50, 16), (60, 20), (64, 32), (61, 46), (57, 52), (58, 40), (55, 28)]), hr, 58, 30, 6, 16); pony.r(50, 15, 5, 4, '#d83a40')
    back = Lay(ol=INK); back.cel(ell(39, 25, 15.5, 15), hr, 36, 21, 16, 15)
    body, rp = torso('#d8a63a')
    band = Lay(); band.r(12, 68, 56, 2, '#eef2f4')
    collar = Lay(ol=INK).fill(poly([(33, 49), (39, 54), (45, 49), (45, 52), (39, 57), (33, 52)]), rp[2])
    cb = Lay(ol=INK); cb.r(15, 58, 13, 17, '#8a5a34'); cb.r(16, 60, 11, 14, '#f4f2ec')
    for y in (63, 66, 69): cb.r(18, y, 7, 1, '#c84040')
    cb.r(19, 57, 5, 2, '#c8ccd0')
    hand = Lay(ol=INK); hand.cel(ell(27, 67, 3, 3), sk, 26, 66, 3, 3)
    fr = Lay(ol=INK)
    fr.cel(poly([(25, 35), (25, 21), (30, 15), (39, 12), (48, 14), (53, 20), (54, 29), (50, 23), (46, 21), (43, 26), (39, 21), (35, 26), (31, 22), (28, 29)]), hr, 36, 17, 16, 9, lo=-.35, hi=.5)
    f = features(P, mood, frame)
    return [pony, back, body, band, collar, neck(sk), head(sk), f, fr, cb, hand]

def tommy(mood, frame):
    P = dict(skin=TAN, iris='#6a4a2a', lash=INK, brow=(58, 42, 34), lip=(150, 70, 64))
    hr = tri('#3a2a22'); sk = P['skin']
    body, rp = torso('#efe2c4', sh=29)
    straps = Lay(ol=INK); straps.line([(30, 50), (32, 80)], '#36589a', 4); straps.line([(48, 50), (46, 80)], '#36589a', 4)
    straps.r(29, 60, 3, 3, '#e0b030'); straps.r(46, 60, 3, 3, '#e0b030')
    side = Lay(ol=INK); side.cel(poly([(26, 23), (30, 23), (30, 35), (27, 36)]), hr, 28, 28, 3, 7); side.cel(poly([(52, 23), (48, 23), (48, 35), (51, 36)]), hr, 50, 28, 3, 7)
    hp = tri('#f0be20')
    hat = Lay(ol=INK); hat.cel(ell(39, 17, 16, 12) & (YY < 20), hp, 35, 12, 16, 12); hat.fill(rect(20, 18, 38, 4), hp[1]); hat.r(20, 18, 38, 1, hp[2]); hat.r(20, 21, 38, 1, hp[0])
    hat.r(37, 6, 4, 12, hp[2]); hat.r(40, 6, 1, 12, hp[0])
    wr = Lay(ol=INK); wr.line([(58, 76), (66, 52)], '#9aa4b0', 3); wr.r(62, 47, 8, 6, '#9aa4b0'); wr.r(64, 47, 4, 3, INK)
    hand = Lay(ol=INK); hand.cel(ell(58, 72, 3.5, 3.5), sk, 57, 71, 4, 4)
    f = features(P, mood, frame)
    for (x, y) in ((31, 41), (33, 43), (36, 44), (40, 44), (43, 43), (45, 41)): f.px(x, y, sk[0])      # stubble
    return [body, straps, neck(sk), head(sk), side, f, hat, wr, hand]

def marcus(mood, frame):
    P = dict(skin=FAIR, iris='#2a8a5a', lash=INK, brow=(126, 56, 30), lip=(160, 80, 74))
    hr = tri('#a8502a'); sk = P['skin']
    back = Lay(ol=INK); back.cel(ell(39, 24, 15, 13), hr, 36, 20, 15, 13)
    body, rp = torso('#c4603a')
    collar = Lay(ol=INK).fill(poly([(33, 49), (39, 55), (45, 49), (44, 53), (39, 58), (34, 53)]), '#e8f0f4')
    tab = Lay(ol=INK); tab.r(28, 62, 22, 15, '#2a2e38'); tab.r(30, 64, 18, 11, '#1e3a4a')
    for k, hh in enumerate((2, 3, 5, 4, 7, 6)): tab.r(32 + k * 3, 74 - hh, 2, hh, '#5ae0a0')
    tab.r(45, 66, 2, 1, '#f05050')
    hands = Lay(ol=INK); hands.cel(ell(27, 70, 3, 3), sk, 26, 69, 3, 3); hands.cel(ell(51, 70, 3, 3), sk, 50, 69, 3, 3)
    fr = Lay(ol=INK)
    fr.cel(poly([(26, 29), (26, 18), (30, 12), (36, 9), (40, 12), (45, 8), (51, 13), (54, 22), (53, 28), (49, 21), (45, 18), (41, 23), (38, 18), (34, 23), (30, 20)]), hr, 36, 15, 15, 9, lo=-.35, hi=.5)
    beard = Lay(ol=INK); beard.cel(poly([(28, 33), (31, 39), (36, 44), (42, 44), (47, 39), (50, 33), (50, 38), (45, 46), (39, 49), (33, 46), (28, 38)]), hr, 38, 40, 12, 7)
    f = features(P, mood, frame)
    m2 = Lay(); mouth(m2, FACE[mood][5] if frame == 'talk' else FACE[mood][4], P['lip'])
    return [back, body, collar, neck(sk), head(sk), beard, f, m2, fr, tab, hands]

def priya(mood, frame):
    P = dict(skin=DEEP, iris='#8a5a2a', lash=INK, brow=(40, 26, 30), lip=(120, 50, 56))
    hr = tri('#2e2028'); sk = P['skin']
    back = Lay(ol=INK); back.cel(ell(39, 25, 16, 15), hr, 36, 21, 16, 15); back.cel(ell(53, 42, 6, 5), hr, 52, 40, 6, 5)
    body, rp = torso('#5aa04a')
    knit = Lay()
    for y in (64, 70, 76): knit.r(14, y, 50, 1, rp[0])
    roll = Lay(ol=INK); roll.cel(poly([(46, 56), (51, 54), (64, 74), (59, 77)]), tri('#3e6ac8'), 55, 65, 6, 12); roll.fill(ell(48.5, 55, 2.5, 2), '#e8f0ff')
    hand = Lay(ol=INK); hand.cel(ell(55, 68, 3, 3), sk, 54, 67, 3, 3)
    fr = Lay(ol=INK)
    fr.cel(poly([(25, 37), (25, 21), (30, 15), (39, 12), (48, 14), (53, 20), (54, 31), (50, 22), (43, 18), (35, 18), (30, 23), (28, 30)]), hr, 36, 17, 16, 9, lo=-.35, hi=.5)
    fr.line([(34, 13), (37, 18)], hr[0])
    f = features(P, mood, frame)
    f.r(38, 23, 2, 2, '#e8303a')                                                     # bindi
    ear = Lay(ol=INK); ear.r(52, 36, 2, 3, '#3ac0b0')
    return [back, body, knit, neck(sk), head(sk), f, fr, ear, roll, hand]

def jordan(mood, frame):
    P = dict(skin=TAN, iris='#b8741e', lash=INK, brow=(58, 36, 30), lip=(160, 70, 64))
    hr = tri('#4a3028'); sk = P['skin']
    back = Lay(ol=INK); back.cel(ell(39, 24, 16.5, 15), hr, 36, 20, 17, 15)
    body, rp = torso('#d08c30')
    stripe = Lay(); stripe.r(12, 64, 56, 3, '#2ab0a8')
    collar = Lay(ol=INK).fill(poly([(32, 49), (39, 54), (46, 49), (46, 52), (39, 57), (32, 52)]), rp[2])
    pin = Lay(ol=INK); pin.r(26, 70, 4, 5, '#f6f2ea'); pin.r(26, 71, 4, 1, '#c84040')
    cup = Lay(ol=INK); cup.r(56, 56, 7, 9, '#f6f0e4'); cup.r(56, 59, 7, 3, '#8a5a3a'); cup.r(56, 55, 7, 1, '#3a2a24')
    hand = Lay(ol=INK); hand.cel(ell(58, 66, 3.5, 3), sk, 57, 65, 4, 3)
    fr = Lay(ol=INK)
    fr.cel(poly([(24, 31), (23, 18), (28, 11), (34, 9), (38, 11), (42, 4), (46, 10), (52, 12), (56, 21), (55, 31), (51, 23), (47, 19), (44, 25), (40, 19), (36, 25), (32, 19), (28, 24)]), hr, 36, 15, 17, 10, lo=-.35, hi=.5)
    fr.line([(42, 4), (45, 0)], hr[1])
    f = features(P, mood, frame)
    return [back, body, stripe, collar, pin, neck(sk), head(sk), f, fr, cup, hand]

CAST = {'mabel': mabel, 'holt': holt, 'colt': colt, 'elena': elena, 'tommy': tommy, 'marcus': marcus, 'priya': priya, 'jordan': jordan}

def frame_img(who, mood, frame): return compose(CAST[who](mood, frame))

def sheet_for(who):
    im = Image.new('RGBA', (S * 3, S * 6), (0, 0, 0, 0))
    for r, mood in enumerate(MOODS):
        for c, fr in enumerate(FRAMES):
            im.alpha_composite(frame_img(who, mood, fr), (c * S, r * S))
    return im

def write(out):
    os.makedirs(out, exist_ok=True)
    for who in CAST: sheet_for(who).save(f'{out}/{who}.png', optimize=True)

def preview(path='/tmp/gen4/sheet.png', z=3):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    order = ['mabel', 'holt', 'elena', 'tommy', 'marcus', 'priya', 'jordan', 'colt']
    pad = 8; cs = S * z
    im = Image.new('RGB', (pad + len(MOODS) * (cs + pad), pad + len(order) * (cs + pad)), (232, 232, 240))
    for r, who in enumerate(order):
        for c, mood in enumerate(MOODS):
            x, y = pad + c * (cs + pad), pad + r * (cs + pad)
            ImageDraw.Draw(im).rectangle([x, y, x + cs - 1, y + cs - 1], fill=(248, 248, 252), outline=(120, 140, 170))
            fr = frame_img(who, mood, 'idle').resize((cs, cs), Image.NEAREST); im.paste(fr, (x, y), fr)
    im.save(path)

if __name__ == '__main__':
    if '--check' in sys.argv:
        with tempfile.TemporaryDirectory() as td:
            write(td)
            bad = [f for f in os.listdir(td) if not os.path.exists(f'{OUT}/{f}') or ImageChops.difference(Image.open(f'{OUT}/{f}').convert('RGBA'), Image.open(f'{td}/{f}').convert('RGBA')).getbbox()]
            if bad: print('differs:', ' '.join(bad)); sys.exit(1)
            print('ok', len(os.listdir(td)))
    else:
        write(OUT); preview(); print('wrote', OUT)
