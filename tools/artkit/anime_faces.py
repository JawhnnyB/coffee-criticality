"""Talk faces with feeling (28 Nov 2026): anime-leaning 64x64 busts for the crew, one row per mood, three frames each.

The owner likes the overhead sprites as they are; what was missing was emotion in the talk box. These faces keep each
person's sprite colours (cast.py SPEC: hair, skin, top) and add what anime faces do: big eyes with a dark-topped
iris, two highlights and a heavy lash line; brows and lids that carry the mood; a shine on the hair; blush.

Sheet per person: public/art/ui/faces/<id>.png, 192x384 = 3 columns x 6 rows of 64x64.
    rows    (content.ts Mood, in this order): even, warm, soft, wry, sharp, tired
    columns idle (mouth shut), talk (mouth open), blink
GameApp's talk box (AnimeFace) flips idle/talk while a line types, blinks now and then, and changes row with each
line's mood. Emotes for the moods that have one: public/art/ui/faces/emote-<kind>.png.

    python3 tools/artkit/anime_faces.py              # writes the sheets, the emotes and /tmp/faces/sheet.png
    python3 tools/artkit/anime_faces.py --check      # repaints into a temp dir and fails if a pixel differs
"""
import os, sys, colorsys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageChops

REPO = os.environ.get('CC_REPO', os.getcwd())
OUT = os.environ.get('FACES_OUT', f'{REPO}/public/art/ui/faces')
S = 64
MOODS = ['even', 'warm', 'soft', 'wry', 'sharp', 'tired']
FRAMES = ['idle', 'talk', 'blink']
INK = (40, 22, 30)
YY, XX = np.mgrid[0:S, 0:S]

def hx(c):
    if isinstance(c, tuple): return c[:3]
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

def mix(a, b, t):
    a, b = hx(a), hx(b); return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def ramp(base, sat=1.0):
    """Five steps: shadows lean violet and richer, lights lean warm cream."""
    r, g, b = [v / 255 for v in hx(base)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    def mk(dh, dl, ds):
        return tuple(round(v * 255) for v in colorsys.hls_to_rgb((h + dh) % 1, min(1, max(0, l + dl)), min(1, max(0, s * sat + ds))))
    tw = (0.74 - h) if abs(0.74 - h) < .5 else 0
    return [mk(tw * .2, -.28, .1), mk(tw * .1, -.14, .08), mk(0, 0, 0), mk(-tw * .04, .09, -.02), mix(mk(-tw * .05, .18, -.05), '#fff6dc', .3)]

def ell(cx, cy, rx, ry):
    return ((XX + .5 - cx) / rx) ** 2 + ((YY + .5 - cy) / ry) ** 2 <= 1

def poly(pts):
    im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).polygon(pts, fill=255)
    return np.asarray(im) > 0

def rect(x, y, w, h):
    m = np.zeros((S, S), bool); m[max(0, y):y + h, max(0, x):x + w] = True; return m

def n4(m):
    e = np.zeros_like(m)
    e[1:, :] |= m[:-1, :]; e[:-1, :] |= m[1:, :]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]
    return e

class Lay:
    def __init__(s, ol=None):
        s.rgb = np.zeros((S, S, 3), np.uint8); s.m = np.zeros((S, S), bool); s.ol = ol
    def fill(s, mask, col):
        s.rgb[mask] = hx(col); s.m |= mask; return s
    def form(s, mask, rp, cx, cy, rx, ry, cuts=(-.25, .12, .55, .86), light=(-.6, -.7, .55)):
        nx = np.clip((XX + .5 - cx) / rx, -1, 1); ny = np.clip((YY + .5 - cy) / ry, -1, 1)
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        lv = np.array(light) / np.linalg.norm(light)
        i = nx * lv[0] + ny * lv[1] + nz * lv[2]
        idx = np.zeros_like(i, int)
        for k, t in enumerate(cuts): idx[i > t] = k + 1
        idx = np.clip(idx, 0, len(rp) - 1)
        for k, c in enumerate(rp): s.rgb[mask & (idx == k)] = hx(c)
        s.m |= mask; return s
    def px(s, x, y, col):
        if 0 <= x < S and 0 <= y < S: s.rgb[y, x] = hx(col); s.m[y, x] = True
        return s
    def r(s, x, y, w, h, col): return s.fill(rect(x, y, w, h), col)
    def line(s, pts, col, w=1):
        im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).line(pts, fill=255, width=w)
        return s.fill(np.asarray(im) > 0, col)

def compose(layers, bg):
    rgb = np.zeros((S, S, 3), np.uint8); m = np.zeros((S, S), bool)
    for L_ in layers:
        if L_.ol is not None:
            ring = n4(L_.m) & ~L_.m & m
            rgb[ring] = hx(L_.ol)
        rgb[L_.m] = L_.rgb[L_.m]; m |= L_.m
    ring = n4(m) & ~m
    rgb[ring] = INK; m |= ring
    out = np.array(bg, dtype=np.uint8).copy()
    out[m] = rgb[m]
    return Image.fromarray(out, 'RGB')

def backdrop(col):
    """A soft panel in the person's colour: three bands, a few sparkles of light in the top corner."""
    a = np.zeros((S, S, 3), np.uint8)
    top, bot = mix(col, '#fffaf0', .35), mix(col, '#3a2030', .12)
    for y in range(S):
        k = 0 if y < 22 else 1 if y < 46 else 2
        a[y, :] = mix(top, bot, k / 2)
    for (x, y) in ((6, 6), (10, 9), (54, 7), (58, 11)): a[y, x] = mix(top, '#ffffff', .7)
    return a

# ---------------------------------------------------------------------------------------------------------------------
# The face: eyes, brows, mouth, blush, by mood and frame
# ---------------------------------------------------------------------------------------------------------------------
EYE_L, EYE_R, EYE_Y = 19, 38, 29          # left edges of each 8-wide eye, top of the lash line

def eye(f, x, side, iris, lash, shape):
    """One eye, 8 wide, from (x, EYE_Y). side -1 left, +1 right. shape: open, half, narrow, droop, happy, shut."""
    y = EYE_Y
    ir = ramp(iris, 1.35)
    W_ = '#fffaf6'
    outer = x if side < 0 else x + 7
    inner = x + 7 if side < 0 else x
    if shape == 'happy':                   # ^ ^ : an arc, thick in the middle
        pts = [(x, y + 6), (x + 1, y + 4), (x + 3, y + 3), (x + 4, y + 3), (x + 6, y + 4), (x + 7, y + 6)]
        f.line(pts, lash); f.line([(x + 2, y + 4), (x + 5, y + 4)], lash)
        f.px(outer - side, y + 6, lash)
        return
    if shape == 'shut':                    # a blink: lashes down, a soft curve
        f.line([(x, y + 5), (x + 2, y + 6), (x + 5, y + 6), (x + 7, y + 5)], lash); f.line([(x + 1, y + 6), (x + 6, y + 6)], lash)
        f.px(outer - side, y + 4, lash)
        return
    top = {'open': 0, 'half': 2, 'narrow': 2, 'droop': 3}[shape]
    bot = {'open': 8, 'half': 8, 'narrow': 6, 'droop': 8}[shape]
    f.r(x, y + top + 1, 8, bot - top - 1, W_)                                 # the white
    ix = x + 1 + (1 if side < 0 else 0)
    f.r(ix, y + top + 1, 5, bot - top - 1, ir[2])                             # the iris, dark at the top
    f.r(ix, y + top + 1, 5, 2, ir[0]); f.r(ix, y + bot - 2, 5, 1, ir[3]); f.r(ix + 1, y + bot - 2, 3, 1, ir[4])
    f.r(ix + 1, y + max(top + 2, 3), 3, 3, mix(ir[0], INK, .55))              # the pupil
    if shape == 'open':
        f.r(ix, y + 1, 2, 2, '#ffffff'); f.px(ix + 4, y + bot - 3, '#ffffff')
    else:
        f.px(ix, y + top + 1, '#ffffff'); f.px(ix + 4, y + bot - 3, '#ffffff')
    f.r(x, y + top, 8, 1, lash); f.r(x + 1, y + top - 1, 6, 1, lash)          # the lash line, two thick
    f.px(outer - side, y + top, lash); f.px(outer - 2 * side, y + top - 1 + (0 if shape == 'open' else 1), lash)   # flicked out
    f.px(inner, y + top + 1, mix(lash, '#c08070', .5))
    f.r(x + (0 if side < 0 else 4), y + bot, 4, 1, mix(lash, '#e0a090', .55))  # the lower lash, outer half
    if shape == 'droop':                                                      # tired: bags
        f.r(x + 1, y + bot + 2, 6, 1, '#d89a88')

def brow(f, x, side, col, kind):
    """2px brows. kind: even, up (raised), worry (inner up), cross (inner down), droop (outer down), high."""
    y = EYE_Y - 4
    if side < 0: a, b = (x, y), (x + 7, y)
    else: a, b = (x, y), (x + 7, y)
    inner_is_b = side < 0
    lift = {'even': (0, 0), 'up': (-1, -1), 'worry': (1, -2), 'cross': (-2, 2), 'droop': (2, 0), 'high': (-3, -3)}[kind]
    o, i_ = lift                                                               # (outer dy, inner dy)
    ya = y + (o if inner_is_b else i_); yb = y + (i_ if inner_is_b else o)
    f.line([(a[0], ya + 1), (a[0] + 2, ya), (b[0] - 2, yb), (b[0], yb + (1 if kind == 'even' else 0))], col)
    f.line([(a[0] + 1, ya + 1), (b[0] - 1, yb + 1)], col)

def mouth(f, kind, lip, inside='#9a2a3e', tongue='#f07a7a'):
    cx, y = 32, 42
    if kind == 'smile':
        f.line([(cx - 3, y), (cx - 2, y + 1), (cx + 2, y + 1), (cx + 3, y)], lip)
    elif kind == 'flat':
        f.line([(cx - 2, y + 1), (cx + 2, y + 1)], lip)
    elif kind == 'smirk':
        f.line([(cx - 3, y + 1), (cx + 1, y + 1), (cx + 3, y - 1)], lip)
    elif kind == 'frown':
        f.line([(cx - 3, y + 1), (cx - 2, y), (cx + 2, y), (cx + 3, y + 1)], lip)
    elif kind == 'o':                                                          # talking, small
        f.r(cx - 2, y - 1, 4, 4, lip); f.r(cx - 1, y, 2, 2, inside); f.px(cx - 1, y + 1, tongue)
    elif kind == 'wide':                                                       # a happy open smile
        f.r(cx - 4, y - 1, 9, 1, lip); f.r(cx - 3, y, 7, 2, inside); f.r(cx - 2, y + 2, 5, 1, inside)
        f.r(cx - 1, y + 1, 3, 2, tongue); f.px(cx - 4, y, lip); f.px(cx + 4, y, lip); f.r(cx - 2, y + 3, 5, 1, lip)
    elif kind == 'wider':                                                      # laughing, talking
        f.r(cx - 4, y - 1, 9, 1, lip); f.r(cx - 3, y, 7, 3, inside); f.r(cx - 2, y + 3, 5, 1, inside)
        f.r(cx - 1, y + 2, 3, 2, tongue); f.px(cx - 4, y, lip); f.px(cx + 4, y, lip); f.r(cx - 2, y + 4, 5, 1, lip)
    elif kind == 'side':                                                       # talking out of one side
        f.r(cx - 1, y - 1, 5, 3, lip); f.r(cx, y, 3, 1, inside); f.line([(cx - 3, y + 1), (cx - 1, y + 1)], lip)
    elif kind == 'sigh':
        f.r(cx - 2, y, 4, 3, lip); f.r(cx - 1, y + 1, 2, 1, inside)

def blush(f, kind):
    if kind == 'hatch':                                                        # /// anime blush
        for bx in (19, 40):
            for k in range(3): f.line([(bx + k * 2, 40), (bx + k * 2 + 1, 38)], '#f27a8a')
    elif kind == 'soft':
        f.r(19, 39, 5, 1, '#f4a0a0'); f.r(40, 39, 5, 1, '#f4a0a0')

# What each mood does with the face. (eyes L, eyes R, brows L, brows R, idle mouth, talk mouth, blush)
FACE = {
    'even':  ('open', 'open', 'even', 'even', 'smile', 'o', 'soft'),
    'warm':  ('happy', 'happy', 'up', 'up', 'wide', 'wider', 'hatch'),
    'soft':  ('half', 'half', 'worry', 'worry', 'smile', 'o', 'hatch'),
    'wry':   ('open', 'half', 'even', 'high', 'smirk', 'side', 'none'),
    'sharp': ('narrow', 'narrow', 'cross', 'cross', 'frown', 'o', 'none'),
    'tired': ('droop', 'droop', 'droop', 'droop', 'flat', 'sigh', 'none'),
}

def features(P, mood, frame):
    f = Lay()
    el, er, bl, br, mi, mt, bh = FACE[mood]
    if frame == 'blink' and el != 'happy': el = er = 'shut'
    blush(f, bh)
    eye(f, EYE_L, -1, P['iris'], P['lash'], el); eye(f, EYE_R, 1, P['iris'], P['lash'], er)
    brow(f, EYE_L, -1, P['brow'], bl); brow(f, EYE_R, 1, P['brow'], br)
    f.px(32, 38, P['skin'][1]); f.px(33, 38, P['skin'][1]) if False else None   # the nose: one shadow pixel
    mouth(f, mt if frame == 'talk' else mi, P['lip'])
    return f

# ---------------------------------------------------------------------------------------------------------------------
# Shared bust: head, ears, neck, shoulders
# ---------------------------------------------------------------------------------------------------------------------
def head(sk, jaw=0):
    h = Lay(ol=sk[0])
    m = ell(32, 30, 15.5, 14.5) | poly([(17, 32), (47, 32), (43, 41 + jaw), (36, 46 + jaw), (28, 46 + jaw), (21, 41 + jaw)])
    h.form(m, [sk[1], sk[2], sk[3], sk[4]], 29, 27, 16, 17, cuts=(-.5, -.05, .9), light=(-.45, -.5, .8))
    for ex in (16, 48):
        h.fill(ell(ex, 35, 2, 3.2), sk[2]); h.px(ex, 35, sk[1])
    return h

def neck(sk):
    n = Lay(ol=sk[0]); n.fill(rect(27, 44, 10, 9), sk[2]); n.r(27, 44, 10, 3, sk[1]); return n

def shoulders(col, collar=None):
    rp = ramp(col)
    b = Lay(ol=rp[0])
    b.form(ell(32, 68, 30, 19), rp, 28, 60, 30, 19, cuts=(-.25, .1, .45, .78))
    return b, rp

# ---------------------------------------------------------------------------------------------------------------------
# The cast, in their sprite colours (cast.py SPEC)
# ---------------------------------------------------------------------------------------------------------------------
SKINS = {
    'fair': ['#c8746a', '#e8a08a', '#f8c6a6', '#ffdabe', '#fff0dc'],
    'tan': ['#a8604e', '#cc8a66', '#e4a87e', '#f2c09a', '#fcdcbc'],
}
LIP = (150, 60, 70)

def mabel(mood, frame):
    P = dict(skin=SKINS['fair'], iris='#4a86c8', lash=(70, 40, 48), brow=(150, 140, 150), lip=LIP)
    hr = ['#8a8494', '#aaa2ac', '#cfc8c4', '#e8e2da', '#ffffff']; sk = P['skin']
    body, rp = shoulders('#c8643c')
    blouse = Lay(ol='#c8b090').fill(poly([(25, 50), (39, 50), (35, 64), (29, 64)]), '#fff4e4')
    apron = Lay(ol='#d8c8b0'); apron.line([(22, 52), (26, 64)], '#fff6ec', 2); apron.line([(42, 52), (38, 64)], '#fff6ec', 2)
    chain = Lay()
    for i, (x, y) in enumerate(((20, 48), (21, 51), (22, 54), (24, 57), (44, 48), (43, 51), (42, 54), (40, 57))): chain.px(x, y, '#e8c060' if i % 2 else '#c8a040')
    for gx in (26, 33): chain.r(gx, 58, 6, 4, '#3a2a2c'); chain.r(gx + 1, 59, 4, 2, '#d8eef8'); chain.px(gx + 1, 59, '#ffffff')
    back = Lay(ol=hr[0]); back.form(ell(32, 27, 19, 18), hr, 29, 22, 19, 18)
    back.form(ell(32, 7, 9, 7), hr, 30, 5, 9, 7)                                      # the bun
    back.line([(25, 7), (39, 6)], hr[1]); back.px(40, 3, '#d84a48'); back.px(41, 4, '#d84a48'); back.px(42, 5, '#d84a48')   # red hairpin
    fr = Lay(ol=hr[0])
    fr.form(poly([(14, 34), (14, 20), (19, 13), (28, 10), (38, 11), (46, 16), (50, 24), (50, 34), (46, 25), (41, 21), (36, 24), (32, 19), (27, 23), (21, 21), (17, 27)]), hr, 29, 18, 19, 11, cuts=(-.3, .05, .4, .75))
    for (a, b) in (((22, 15), (20, 21)), ((32, 12), (32, 18)), ((41, 15), (43, 21))): fr.line([a, b], hr[1])
    for (x, y) in ((19, 16), (20, 15), (21, 14), (23, 13), (24, 13), (34, 12), (35, 12), (37, 13), (39, 14)): fr.px(x, y, hr[4])   # shine
    f = features(P, mood, frame)
    f.px(17, 31, P['skin'][1]); f.px(17, 33, P['skin'][1]); f.px(47, 31, P['skin'][1]); f.px(47, 33, P['skin'][1])   # laugh lines
    return [back, body, blouse, apron, neck(sk), head(sk), f, fr, chain]

def holt(mood, frame, silver=False):
    P = dict(skin=SKINS['fair'], iris='#4a8a6a', lash=(50, 30, 30), brow=(110, 80, 50), lip=(140, 70, 70))
    hr = ['#806040', '#a08050', '#c8a878', '#e0c498', '#f8e8c8'] if not silver else ['#7a7884', '#a09ea8', '#c8c0b4', '#e4ded2', '#ffffff']
    if silver: P['brow'] = (140, 136, 140); P['iris'] = '#5a88b0'
    sk = P['skin']
    body, rp = shoulders('#a8764a' if not silver else '#6b8f71')
    shirt = Lay(ol='#b0b4c0').fill(poly([(25, 50), (39, 50), (36, 64), (28, 64)]), '#f6f2e8')
    lay = [body, shirt]
    if not silver:
        tie = Lay(ol='#5a1622'); tie.form(poly([(30, 51), (34, 51), (35, 61), (32, 64), (29, 61)]), ['#5a1a28', '#8a2434', '#a82a3a', '#c84a58', '#e07080'], 31, 56, 4, 8)
        lap = Lay(); lap.line([(24, 50), (29, 60)], rp[0]); lap.line([(40, 50), (35, 60)], rp[0])
        lay += [tie, lap]
    else:
        zp = Lay(); zp.line([(32, 54), (32, 64)], rp[0]); zp.r(26, 50, 12, 3, rp[3]); lay += [zp]
    back = Lay(ol=hr[0]); back.form(ell(32, 25, 18, 16), hr, 29, 21, 18, 16)
    fr = Lay(ol=hr[0])
    fr.form(poly([(15, 30), (15, 18), (21, 12), (31, 9), (41, 10), (48, 16), (49, 28), (45, 21), (37, 17), (28, 18), (21, 22), (18, 27)]), hr, 29, 15, 18, 10, cuts=(-.3, .05, .4, .75))
    fr.line([(24, 11), (21, 18)], hr[0])                                               # the side part
    for (x, y) in ((28, 12), (29, 12), (31, 11), (32, 11), (34, 11), (36, 12), (38, 12)): fr.px(x, y, hr[4])
    for (x, y) in ((15, 26), (15, 28), (16, 27), (48, 25), (48, 27), (49, 26)): fr.px(x, y, '#d8d4dc' if not silver else '#ffffff')   # grey at the temples
    f = features(P, mood, frame)
    f.r(29, 21, 6, 1, sk[2])                                                            # a line on his forehead
    out = [back] + lay + [neck(sk), head(sk, jaw=1), f]
    if silver:
        beard = Lay(ol=hr[0]); beard.form(poly([(18, 36), (22, 41), (28, 46), (36, 46), (42, 41), (46, 36), (46, 40), (40, 47), (32, 50), (24, 47), (18, 40)]), hr, 31, 42, 14, 7)
        out.append(beard); f2 = Lay(); mouth(f2, FACE[mood][5] if frame == 'talk' else FACE[mood][4], P['lip']); out.append(f2)
    out.append(fr)
    return out

def colt(mood, frame): return holt(mood, frame, silver=True)

def elena(mood, frame):
    P = dict(skin=SKINS['tan'], iris='#c8822a', lash=(46, 24, 26), brow=(80, 44, 32), lip=(150, 56, 60))
    hr = ['#3a1c14', '#5a3022', '#6a4030', '#8a5a40', '#b0805c']; sk = P['skin']
    body, rp = shoulders('#d8a63a')
    band = Lay(); band.r(4, 58, 56, 2, '#eef2f6'); band.r(4, 58, 56, 1, '#ffffff')
    collar = Lay(ol=rp[0]).fill(poly([(24, 50), (32, 55), (40, 50), (40, 53), (32, 58), (24, 53)]), rp[3])
    pony = Lay(ol=hr[0]); pony.form(poly([(44, 14), (54, 18), (58, 30), (56, 44), (52, 52), (53, 40), (50, 26)]), hr, 52, 26, 7, 16)
    pony.r(44, 13, 5, 4, '#d83a40'); pony.px(45, 13, '#f08080')
    back = Lay(ol=hr[0]); back.form(ell(32, 26, 18.5, 17.5), hr, 29, 22, 19, 18)
    fr = Lay(ol=hr[0])
    fr.form(poly([(14, 38), (14, 20), (20, 12), (31, 9), (42, 11), (49, 18), (50, 30), (46, 23), (40, 19), (37, 25), (33, 19), (28, 25), (24, 19), (19, 26), (17, 33)]), hr, 29, 17, 19, 11, cuts=(-.3, .05, .4, .75))
    for (a, b) in (((24, 13), (23, 19)), ((33, 11), (33, 18)), ((41, 14), (42, 19))): fr.line([a, b], hr[1])
    for (x, y) in ((19, 17), (20, 16), (21, 15), (23, 14), (24, 13), (35, 12), (36, 12), (38, 13)): fr.px(x, y, hr[4])
    f = features(P, mood, frame)
    return [pony, back, body, band, collar, neck(sk), head(sk), f, fr]

def tommy(mood, frame):
    P = dict(skin=SKINS['tan'], iris='#8a5a2a', lash=(40, 26, 22), brow=(58, 42, 34), lip=(140, 64, 60))
    hr = ['#2a1810', '#3a2a22', '#4a3a2e', '#5a4a3a', '#7a6650']; sk = P['skin']
    body, rp = shoulders('#efe2c4')
    straps = Lay(); straps.line([(22, 52), (24, 64)], '#36589a', 3); straps.line([(42, 52), (40, 64)], '#36589a', 3)
    straps.px(23, 56, '#e0b030'); straps.px(41, 56, '#e0b030')
    side = Lay(ol=hr[0]); side.form(poly([(15, 26), (20, 26), (19, 38), (16, 39)]), hr, 17, 30, 3, 7); side.form(poly([(49, 26), (44, 26), (45, 38), (48, 39)]), hr, 47, 30, 3, 7)
    hp = ['#a86a10', '#d89a18', '#f4c420', '#ffe060', '#fff6c0']
    hat = Lay(ol='#8a5a10')
    hat.form(ell(32, 18, 19, 14) & (YY < 21), hp, 28, 11, 19, 14)
    hat.fill(rect(10, 19, 44, 4), hp[2]); hat.r(10, 19, 44, 1, hp[3]); hat.r(10, 22, 44, 1, hp[1])
    hat.r(30, 4, 4, 15, hp[3]); hat.r(33, 4, 1, 15, hp[1])
    for (x, y) in ((20, 11), (21, 10), (22, 9), (24, 8)): hat.px(x, y, hp[4])
    fringe = Lay(ol=hr[0]); fringe.form(poly([(16, 23), (48, 23), (46, 26), (40, 25), (35, 27), (29, 25), (23, 27), (18, 25)]), hr, 30, 23, 16, 4)
    f = features(P, mood, frame)
    for (x, y) in ((22, 43), (24, 45), (27, 46), (30, 47), (34, 47), (37, 46), (40, 45), (42, 43), (25, 44), (39, 44)): f.px(x, y, sk[1])   # stubble
    return [body, straps, neck(sk), head(sk), side, f, fringe, hat]

def marcus(mood, frame):
    P = dict(skin=SKINS['fair'], iris='#2aa06a', lash=(60, 24, 20), brow=(130, 50, 26), lip=(150, 60, 60))
    hr = ['#5a2410', '#7a3418', '#9e4a2a', '#c0643a', '#e8905a']; sk = P['skin']
    body, rp = shoulders('#c4603a')
    collar = Lay(ol='#a8b0b8').fill(poly([(24, 50), (32, 56), (40, 50), (39, 54), (32, 59), (25, 54)]), '#e8f0f4')
    knit = Lay()
    for y in (58, 61): knit.r(6, y, 52, 1, rp[1])
    back = Lay(ol=hr[0]); back.form(ell(32, 25, 18, 16), hr, 29, 21, 18, 16)
    fr = Lay(ol=hr[0])
    fr.form(poly([(15, 30), (14, 18), (19, 11), (26, 7), (32, 10), (38, 6), (45, 11), (50, 20), (49, 29), (45, 22), (41, 17), (36, 22), (32, 16), (27, 22), (22, 18), (18, 25)]), hr, 29, 15, 18, 10, cuts=(-.3, .05, .4, .75))
    for (x, y) in ((20, 14), (21, 13), (22, 12), (28, 10), (29, 10), (39, 10), (40, 11)): fr.px(x, y, hr[4])
    beard = Lay(ol=hr[0])
    beard.form(poly([(17, 34), (21, 40), (27, 45), (37, 45), (43, 40), (47, 34), (47, 39), (41, 47), (32, 51), (23, 47), (17, 39)]), hr, 31, 41, 15, 8)
    f = features(P, mood, frame)
    m2 = Lay(); mouth(m2, FACE[mood][5] if frame == 'talk' else FACE[mood][4], P['lip'])
    return [back, body, collar, knit, neck(sk), head(sk), beard, f, m2, fr]

def priya(mood, frame):
    P = dict(skin=['#6e3a36', '#94584a', '#b87a5c', '#cc9672', '#e4b48e'], iris='#b0662a', lash=(30, 14, 20), brow=(36, 22, 26), lip=(110, 40, 50))
    hr = ['#160e14', '#2a1a22', '#3e2830', '#5a3a48', '#8a6a90']; sk = P['skin']
    body, rp = shoulders('#5aa04a')
    knit = Lay()
    for y in (57, 60, 63): knit.r(4, y, 56, 1, rp[1])
    back = Lay(ol=hr[0]); back.form(ell(32, 26, 19, 18), hr, 29, 22, 19, 18)
    back.form(ell(47, 44, 7, 6), hr, 46, 42, 7, 6)                                      # the low bun
    fr = Lay(ol=hr[0])
    fr.form(poly([(14, 40), (14, 20), (20, 12), (31, 9), (42, 11), (49, 18), (50, 34), (45, 22), (36, 17), (27, 17), (21, 22), (17, 30)]), hr, 29, 16, 19, 11, cuts=(-.3, .05, .4, .75))
    fr.line([(24, 11), (27, 17)], hr[0])
    for (x, y) in ((30, 12), (31, 12), (33, 11), (34, 11), (36, 12), (38, 12), (40, 13)): fr.px(x, y, hr[4])
    f = features(P, mood, frame)
    f.r(31, 24, 2, 2, '#e8303a'); f.px(31, 24, '#ff8a80')                               # bindi
    ear = Lay(ol=INK); ear.r(48, 38, 2, 4, '#3ac0b0'); ear.px(48, 38, '#a0f0e0')
    return [back, body, knit, neck(sk), head(sk), f, fr, ear]

def jordan(mood, frame):
    P = dict(skin=SKINS['tan'], iris='#e0942a', lash=(40, 20, 26), brow=(60, 36, 30), lip=(150, 56, 56))
    hr = ['#2a1810', '#3a2420', '#4a3028', '#6a4a3a', '#8a6a5a']; sk = P['skin']
    body, rp = shoulders('#d08c30')
    stripe = Lay(); stripe.r(4, 57, 56, 3, '#2ab0a8'); stripe.r(4, 57, 56, 1, '#7ae8e0')
    collar = Lay(ol=rp[0]).fill(poly([(23, 50), (32, 56), (41, 50), (41, 53), (32, 59), (23, 53)]), rp[3])
    pin = Lay(ol=INK); pin.r(17, 60, 4, 4, '#f6f2ea'); pin.r(17, 61, 4, 1, '#c84040')
    back = Lay(ol=hr[0]); back.form(ell(32, 25, 20, 18), hr, 29, 21, 20, 18)
    fr = Lay(ol=hr[0])
    fr.form(poly([(13, 34), (12, 18), (18, 10), (25, 7), (30, 9), (35, 3), (40, 8), (47, 10), (52, 20), (51, 34), (47, 24), (42, 19), (38, 26), (34, 18), (29, 25), (25, 18), (20, 26), (17, 21)]), hr, 29, 14, 20, 12, cuts=(-.3, .05, .4, .75))
    fr.line([(35, 3), (38, 0)], hr[2]); fr.px(39, 0, hr[2])                               # the tuft
    for (x, y) in ((18, 14), (19, 13), (20, 12), (26, 10), (27, 10), (41, 11), (42, 12)): fr.px(x, y, hr[4])
    f = features(P, mood, frame)
    return [back, body, stripe, collar, pin, neck(sk), head(sk), f, fr]

CAST = {'mabel': mabel, 'holt': holt, 'colt': colt, 'elena': elena, 'tommy': tommy, 'marcus': marcus, 'priya': priya, 'jordan': jordan}
BG = {'priya': '#f0d8b8', 'mabel': '#f0d0b0', 'elena': '#f0d890', 'tommy': '#c8d8e8', 'marcus': '#e8c8b0', 'jordan': '#e8d0a0', 'holt': '#d8c8b0', 'colt': '#d4dcc4'}

def frame_img(who, mood, frame):
    return compose(CAST[who](mood, frame), backdrop(BG[who]))

def sheet_for(who):
    im = Image.new('RGB', (S * len(FRAMES), S * len(MOODS)))
    for r, mood in enumerate(MOODS):
        for c, fr in enumerate(FRAMES):
            im.paste(frame_img(who, mood, fr), (c * S, r * S))
    return im

# ---------------------------------------------------------------------------------------------------------------------
# Emotes, 16x16: the little anime marks that pop up beside a face
# ---------------------------------------------------------------------------------------------------------------------
def emotes():
    out = {}
    e = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(e)                       # warm: sparkles
    for (cx, cy, r) in ((5, 6, 4), (12, 11, 2)):
        d.line([(cx, cy - r), (cx, cy + r)], fill=(255, 236, 120, 255)); d.line([(cx - r, cy), (cx + r, cy)], fill=(255, 236, 120, 255))
        d.point([(cx, cy)], fill=(255, 255, 255, 255))
    out['sparkle'] = e
    e = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(e)                       # sharp: the cross-popping vein
    red = (226, 48, 60, 255)
    for (a, b) in (((3, 6), (6, 3)), ((9, 3), (12, 6)), ((3, 9), (6, 12)), ((9, 12), (12, 9))):
        d.line([a, b], fill=red, width=2)
    out['vein'] = e
    e = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(e)                       # tired: a sweat drop
    d.polygon([(8, 1), (12, 9), (11, 12), (8, 14), (5, 12), (4, 9)], fill=(120, 190, 240, 255), outline=(40, 70, 120, 255))
    d.point([(7, 8), (7, 9)], fill=(255, 255, 255, 255))
    out['sweat'] = e
    e = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(e)                       # soft: a little heart
    d.polygon([(8, 13), (2, 7), (2, 4), (4, 2), (6, 2), (8, 4), (10, 2), (12, 2), (14, 4), (14, 7)], fill=(244, 120, 140, 255), outline=(150, 40, 70, 255))
    d.point([(5, 4)], fill=(255, 220, 230, 255))
    out['heart'] = e
    return out

def write(out):
    os.makedirs(out, exist_ok=True)
    for who in CAST: sheet_for(who).save(f'{out}/{who}.png', optimize=True)
    for k, im in emotes().items(): im.save(f'{out}/emote-{k}.png', optimize=True)

def preview(path='/tmp/faces/sheet.png', z=3):
    """Every person in every mood, idle frame, for review."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    order = ['mabel', 'holt', 'elena', 'tommy', 'marcus', 'priya', 'jordan', 'colt']
    pad = 8
    im = Image.new('RGB', (pad + len(MOODS) * (S * z + pad), pad + len(order) * (S * z + pad)), (40, 28, 24))
    for r, who in enumerate(order):
        for c, mood in enumerate(MOODS):
            im.paste(frame_img(who, mood, 'idle').resize((S * z, S * z), Image.NEAREST), (pad + c * (S * z + pad), pad + r * (S * z + pad)))
    im.save(path)

if __name__ == '__main__':
    if '--check' in sys.argv:
        with tempfile.TemporaryDirectory() as td:
            write(td)
            bad = [f for f in os.listdir(td) if not os.path.exists(f'{OUT}/{f}') or ImageChops.difference(Image.open(f'{OUT}/{f}').convert('RGBA'), Image.open(f'{td}/{f}').convert('RGBA')).getbbox()]
            if bad: print('differs:', ' '.join(bad)); sys.exit(1)
            print('ok', len(os.listdir(td)))
    else:
        write(OUT)
        preview()
        print('wrote', OUT)
