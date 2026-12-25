"""What's on the screens in Mabel's parlor, painted properly (24 December 2026).

The owner asked how the games in the arcade play. They played in rectangles: you were one in Horde, the bowling pins
were ten of them, and golf was two greens. This paints what they're made of now. The after-shift games are the world
(warm pixels, one ink line, light from the top left). The reactor games keep the plant's own dark screen.

    python3 tools/roomkit/cabs.py             # public/art/cabs/*.png and src/game/cabs/art.ts
    python3 tools/roomkit/cabs.py --look DIR  # the sheets, big, to look at
    python3 tools/roomkit/cabs.py --check     # what's in the game is what this paints
"""
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{HERE}/../..'); sys.path[:0] = [HERE, f'{ROOT}/tools/artkit']; os.environ.setdefault('CC_REPO', ROOT)
from PIL import Image, ImageDraw
import chibi
from kit import Cv, OL as INK, drk, hashf, hx, lit, mix
from gate_candy import CREAM, GLYPH, poly, soft, words
STEEL, STEELD, WOOD, WOODL, WOODD, PAPER = [hx(c) for c in ('#9aa6aa', '#6a787e', '#a06a3c', '#c48a50', '#6e4526', '#f6ecd6')]

FIT = {'8': ('111', '101', '111', '101', '111'), 'M': ('10001', '11011', '10101', '10001', '10001'), 'W': ('10001', '10001', '10101', '11011', '10001'), 'N': ('1001', '1101', '1011', '1001', '1001'), '.': ('0', '0', '0', '0', '1')}
def rows(ch): return FIT.get(ch) or [GLYPH.get(ch, GLYPH[' '])[i:i + 3] for i in range(0, 15, 3)]
def wide(t, k=1): return sum((len(rows(c)[0]) + 1) * k for c in t.upper()) - k
def say(cv, x, y, t, col, k=1, mid=False):
    """The same letters the games use, with an M that isn't an N."""
    x -= wide(t, k) // 2 if mid else 0
    for ch in t.upper():
        [cv.r(x + i * k, y + j * k, k, k, col) for j, row in enumerate(rows(ch)) for i, b in enumerate(row) if b == '1']; x += (len(rows(ch)[0]) + 1) * k
def sprite(w, h, draw): cv = Cv(w, h); draw(cv); return cv.im
def cut(im):
    b = im.getbbox(); return im.crop(b) if b else im
class Sheet:
    """Pictures by name, packed in rows."""
    def __init__(s, width=256): s.w, s.items = width, []
    def add(s, name, im): s.items.append((name, im)); return im
    def draw(s, name, w, h, f): return s.add(name, sprite(w, h, f))
    def pack(s):
        x = y = row = 0; at = {}
        for name, im in sorted(s.items, key=lambda q: (-q[1].height, q[0])):
            if x + im.width > s.w: x, y, row = 0, y + row, 0
            at[name] = (x, y, im.width, im.height); x += im.width; row = max(row, im.height)
        out = Image.new('RGBA', (s.w, y + row), (0, 0, 0, 0)); [out.paste(im, at[n][:2]) for n, im in s.items]; return out, {n: at[n] for n, _ in s.items}

# ------------------------------------------------------------------------------------------------ Horde: the other night shift
BALD = {
 'front': (27, ["..................", ".........hh.......", "....hh..hhhH......", "..hhhhhhhh...h....", ".hhhh...h....hh...", ".hh...........hH..", "hh.............H..", "h................."]),
 'side': (27, ["..................", "......hh..h.......", "...hhhhhhhh.......", "..hhhhh..hhh......", ".hhhhhh....h......", ".hhhhh............", "hhhhh.............", "hhhH..............", "hhH...............", ".H................"]),
 'back': (27, ["..................", ".......h..hh......", "....hhhhhhhhhh....", "..hhhhh..hhhhhhH..", ".hhhhhhhhhhh..hhH.", ".hhh..hhhhhhhhhhH.", "hhhhhhhhhhhhhhhhHH", "hhhhhhhh...hhhhhHH", "hhhhhhhhhhhhhhhhHH", ".hhhhhhhhhhhhhhHH.", "..hhh..hhhh..hHH.."])}
HAT = {
 'front': (25, ["......1111111.....", "....ii1111111!....", "...i11111111111!..", "..i111111111111!..", "..i111111111111!..", ".!!!!!!!!!!!!!!!!.", "..................", "h................H"]),
 'side': (25, ["......1111111.....", "....ii1111111!....", "...i11111111111!..", "..i111111111111!..", "..i111111111111!..", "..!!!!!!!!!!!!!!!!", "hhh...............", "hh................", "hh................"]),
 'back': (25, ["......1111111.....", "....ii1111111!....", "...i11111111111!..", "..i111111111111!..", "..i111111111111!..", "..!!!!!!!!!!!!!!..", ".hhhhhhhhhhhhhhhH.", "hhhhhhhhhhhhhhhhHH", "hhhhhhhhhhhhhhhhHH", ".hhhhhhhhhhhhhhHH.", "..hhhhhhhhhhhHHH.."])}
ZEDS = {'a': ('#9ab87a', '#76965e', '#4a4238', '#7a8a96', '#5a4a3c', BALD, False), 'b': ('#a8b48a', '#82906a', '#6a4a30', '#a86a4a', '#3d4a54', BALD, False), 'c': ('#8cb088', '#688c68', '#3a322c', '#d88830', '#3a4a5a', HAT, False), 'd': ('#92a480', '#6e8060', '#5a5048', '#6a5a7a', '#443a34', BALD, True)}
_pal = chibi.pal_for
def zed_pal(who):
    if not who.startswith('zed_'): return _pal(who)
    skin, skinS, hair, top, pants, _, _ = ZEDS[who[-1]]; m = chibi.mix
    return dict(ink=INK_HEX, eye='#ffe860', eyeW='#fffbd0', blush=skinS, mouth='#3a1a22', teeth='#e8e0c0', glass=INK_HEX, shoe='#3a2820', shoeL='#5a4838', skin=skin, skinS=skinS, hair=hair, hairL=m(hair, '#b8c0a0', .3), hairS=m(hair, '#101018', .3), hairD=m(hair, '#101018', .5), brow=m(skinS, '#202818', .5),
                top=top, topL=m(top, '#fff0c8', .22), topS=m(top, '#201828', .32), pants=pants, pantsS=m(pants, '#201828', .3), a1='#e8b830', a1L='#fff070', a1S='#b88818', a2='#e8e8a0', a3='#8a2a3a')
INK_HEX = chibi.OL
def zed_sheet(k):
    who = f'zed_{k}'; chibi.pal_for = zed_pal; chibi.HAIR[who] = ZEDS[k][5]; chibi.LOOK[who] = ('round', 'flat', ZEDS[k][6], set()); r = random.Random(ord(k))
    def make(view, frame):
        f = chibi.build(who, view, frame); up = -1 if frame in (2, chibi.GAIT + 1, chibi.GAIT + 5) else 0
        # torn: a few holes in the shirt, and somebody else's afternoon down the front of it
        holes = [(x, y) for (x, y), q in f.px.items() if q == 'top' and hashf(x, y, ord(k)) % 9 == 0]; [f.put(x, y, 'skinS') for x, y in holes[:5]]
        if view == 'front': [f.put(x, y, 'a3') for x, y in ((14, 46), (15, 47), (14, 48), (17, 49)) if (x, y) in f.px]
        # arms out in front, the way they do
        if view == 'side':
            a = 45 + up + (1 if frame % 4 < 2 else 0); f.rect(16, a, 7, 3, 'top'); f.rect(16, a + 2, 7, 1, 'topS'); f.rect(23, a, 4, 2, 'skin'); f.rect(23, a + 1, 4, 1, 'skinS'); f.put(27, a, 'skin'); f.put(27, a + 1, 'skin')
        elif view == 'front':
            for x, d in ((9, frame % 4 // 2), (19, 1 - frame % 4 // 2)): a = 46 + up + d; f.rect(x, a - 2, 4, 2, 'topL'); f.rect(x, a, 4, 3, 'skin'); f.rect(x, a + 2, 4, 1, 'skinS')
        return f
    pal = zed_pal(who); sh = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); chibi.STRIDE = .7
    for row, view in enumerate(('front', 'side', 'back')):
        for p in range(8): sh.alpha_composite(chibi.render(make(view, chibi.GAIT + p), pal), (p * 32, row * 64))
    for i, view in enumerate(('front', 'side', 'back')): sh.alpha_composite(chibi.render(make(view, 0), pal), (i * 32, 192))
    chibi.STRIDE = 1.0; chibi.pal_for = _pal; return sh
def horde():
    s = Sheet(256); S, D, B = STEEL, hx('#4a5458'), hx('#2e3438')
    def gun(name, w, f): s.draw(f'gun_{name}', w, 12, f)
    gun('pistol', 14, lambda c: (c.r(1, 3, 12, 5, INK), c.r(2, 4, 10, 2, S), c.r(2, 4, 10, 1, lit(S, .5)), c.r(2, 7, 5, 5, INK), c.r(3, 6, 3, 5, WOOD)))
    gun('pump', 26, lambda c: (c.r(0, 4, 8, 6, INK), c.r(1, 5, 6, 4, WOODL), c.r(1, 5, 6, 1, lit(WOODL, .4)), c.r(7, 3, 18, 4, INK), c.r(8, 4, 16, 2, D), c.r(8, 4, 16, 1, S), c.r(14, 6, 7, 4, INK), c.r(15, 7, 5, 2, WOOD)))
    gun('db', 24, lambda c: (c.r(0, 4, 9, 6, INK), c.r(1, 5, 7, 4, hx('#8a4a2c')), c.r(1, 5, 7, 1, hx('#c47840')), c.r(8, 2, 16, 6, INK), c.r(9, 3, 14, 2, S), c.r(9, 5, 14, 2, D), c.r(9, 3, 14, 1, lit(S, .5))))
    gun('ak', 28, lambda c: (c.r(0, 4, 8, 6, INK), c.r(1, 5, 6, 4, WOOD), c.r(7, 3, 12, 6, INK), c.r(8, 4, 10, 3, D), c.r(8, 4, 10, 1, S), c.r(18, 3, 10, 4, INK), c.r(19, 4, 8, 2, D), c.r(18, 4, 4, 2, WOODL), c.r(12, 8, 5, 4, INK), c.r(13, 8, 3, 3, hx('#c46a30'))))
    gun('m16', 28, lambda c: (c.r(0, 4, 8, 6, INK), c.r(1, 5, 6, 4, B), c.r(7, 3, 12, 6, INK), c.r(8, 4, 10, 3, D), c.r(9, 1, 7, 3, INK), c.r(10, 2, 5, 1, S), c.r(18, 3, 10, 4, INK), c.r(19, 4, 8, 2, B), c.r(19, 4, 8, 1, S), c.r(12, 8, 4, 4, INK), c.r(13, 8, 2, 3, S)))
    gun('lmg', 32, lambda c: (c.r(0, 3, 8, 7, INK), c.r(1, 4, 6, 5, hx('#5a6a3c')), c.r(7, 2, 14, 7, INK), c.r(8, 3, 12, 4, D), c.r(8, 3, 12, 1, S), c.r(20, 3, 12, 4, INK), c.r(21, 4, 10, 2, S), c.r(11, 7, 9, 5, INK), c.r(12, 8, 7, 3, hx('#e8b830')), c.r(28, 7, 2, 4, INK)))
    s.draw('heart', 13, 12, lambda c: (c.r(1, 1, 5, 3, INK), c.r(7, 1, 5, 3, INK), c.r(0, 2, 13, 5, INK), c.r(1, 6, 11, 2, INK), c.r(2, 8, 9, 1, INK), c.r(3, 9, 7, 1, INK), c.r(4, 10, 5, 1, INK), c.r(5, 11, 3, 1, INK), c.r(2, 2, 3, 2, hx('#e0483a')), c.r(8, 2, 3, 2, hx('#e0483a')), c.r(1, 3, 11, 3, hx('#e0483a')), c.r(2, 6, 9, 1, hx('#e0483a')), c.r(3, 7, 7, 1, hx('#c03228')), c.r(4, 8, 5, 1, hx('#c03228')), c.r(5, 9, 3, 1, hx('#c03228')), c.r(3, 3, 2, 1, hx('#ffc8b8'))))
    s.draw('heart_off', 13, 12, lambda c: (c.r(1, 1, 5, 3, INK), c.r(7, 1, 5, 3, INK), c.r(0, 2, 13, 5, INK), c.r(1, 6, 11, 2, INK), c.r(2, 8, 9, 1, INK), c.r(3, 9, 7, 1, INK), c.r(4, 10, 5, 1, INK), c.r(5, 11, 3, 1, INK), c.r(2, 2, 3, 2, hx('#5a4a48')), c.r(8, 2, 3, 2, hx('#5a4a48')), c.r(1, 3, 11, 3, hx('#5a4a48')), c.r(2, 6, 9, 1, hx('#5a4a48')), c.r(3, 7, 7, 1, hx('#4a3c3a')), c.r(4, 8, 5, 1, hx('#4a3c3a')), c.r(5, 9, 3, 1, hx('#4a3c3a'))))
    s.draw('coffee', 16, 16, lambda c: (c.r(2, 4, 11, 12, INK), c.r(3, 5, 9, 10, PAPER), c.r(3, 8, 9, 4, hx('#c8503e')), c.r(1, 2, 13, 4, INK), c.r(2, 3, 11, 2, hx('#6a3a20')), c.r(2, 3, 11, 1, hx('#a06a3c')), c.r(4, 5, 1, 9, hx('#ffffff'))))
    s.draw('crate', 26, 24, lambda c: (c.r(0, 0, 26, 24, INK), c.r(1, 1, 24, 9, WOODL), c.r(1, 1, 24, 1, lit(WOODL, .4)), c.r(1, 10, 24, 13, WOOD), c.r(1, 10, 24, 1, INK), c.r(4, 12, 18, 9, INK), c.r(5, 13, 16, 7, hx('#e8b830')), words(c, 8, 14, 'NEW', INK)))
    more_horde(s)
    return s

def zeds():
    out = Image.new('RGBA', (256 * 4, 256), (0, 0, 0, 0)); [out.paste(zed_sheet(k), (i * 256, 0)) for i, k in enumerate(ZEDS)]; return out

# ------------------------------------------------------------------------------------------------ Horde, all of the plant
def inked(im, line=None):
    """One dark line round whatever's been drawn, the way everything in the plant has one."""
    line = tuple(line or INK)[:3] + (255,); W, H = im.size; out = Image.new('RGBA', (W + 2, H + 2), (0, 0, 0, 0)); a = im.getchannel('A').point(lambda v: 255 if v > 100 else 0); ink = Image.new('RGBA', im.size, line)
    for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)): out.paste(ink, (dx, dy), a)
    out.alpha_composite(im, (1, 1)); return out
class Draw:
    """Plain filled shapes, for inked() to go round."""
    def __init__(s, w, h): s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def p(s, pts, c): s.d.polygon([(round(x), round(y)) for x, y in pts], fill=tuple(hx(c)) if isinstance(c, str) else tuple(c)); return s
    def e(s, x, y, rx, ry, c): s.d.ellipse([round(x - rx), round(y - ry), round(x + rx), round(y + ry)], fill=tuple(hx(c)) if isinstance(c, str) else tuple(c)); return s
    def l(s, pts, c, w=2): s.d.line([(round(x), round(y)) for x, y in pts], fill=tuple(hx(c)) if isinstance(c, str) else tuple(c), width=w); return s
    def r(s, x, y, w, h, c): s.d.rectangle([x, y, x + w - 1, y + h - 1], fill=tuple(hx(c)) if isinstance(c, str) else tuple(c)); return s
def crawl_sheet():
    """The ones a grenade didn't quite finish. Four of them, three ways round, eight frames, 40 by 40."""
    out = Image.new('RGBA', (320 * 4, 120), (0, 0, 0, 0))
    for n, k in enumerate(ZEDS):
        sh = zed_sheet(k); skin, skinS, _, top, pants, _, _ = ZEDS[k]; topS = mix(hx(top), hx('#201828'), .32); topL = lit(hx(top), .2)
        head = lambda row: sh.crop((0, row * 64 + 20, 32, row * 64 + 43))
        for f in range(8):
            a, b = math.sin(f / 8 * math.tau), math.sin(f / 8 * math.tau + math.pi); bob = round(abs(a))
            # coming at you: shoulders behind the head, and a hand each side, one reaching while the other drags
            d = Draw(38, 38); d.p([(11, 9), (27, 9), (28, 20), (10, 20)], topS).p([(12, 4), (25, 3), (28, 12), (10, 12)], pants); d.r(13, 1, 4, 4, '#8a2a3a').r(20, 0, 4, 4, '#8a2a3a')
            for x, q in ((6, a), (28, b)): y = 24 + round(q * 5); d.p([(x + 1 if x < 19 else x, 14), (x + 5, 14), (x + 5, y), (x, y)], topL); d.r(x, y, 5, 5, skin).r(x, y + 3, 5, 2, skinS)
            im = inked(d.im); im.alpha_composite(head(0), (4, 14 + bob)); out.alpha_composite(im, (n * 320 + f * 40, 0))
            # side on: flat out, head up, arm over arm
            d = Draw(38, 38); d.p([(4, 27), (16, 22), (24, 24), (24, 34), (14, 35), (4, 34)], topS).p([(6, 27), (16, 23), (23, 25), (22, 28), (8, 30)], topL).p([(0, 29), (6, 27), (6, 34), (1, 34)], pants).r(0, 30, 2, 3, '#8a2a3a')
            im = inked(d.im); im.alpha_composite(head(1), (8, 8 + bob)); d = Draw(38, 38)
            for q, c in ((b, topS), (a, topL)): x = 27 + round(q * 5); d.p([(20, 29), (x, 30), (x, 34), (20, 34)], c); d.r(x, 30, 5, 4, skin).r(x, 33, 5, 1, skinS)
            im.alpha_composite(inked(d.im), (0, 0)); out.alpha_composite(im, (n * 320 + f * 40, 40))
            # going away: the head's further off, and the rest of it follows
            d = Draw(38, 38); d.p([(11, 20), (27, 20), (28, 30), (22, 34), (18, 31), (14, 35), (10, 30)], topS).p([(12, 20), (26, 20), (26, 25), (12, 25)], topL).r(14, 31, 4, 4, '#8a2a3a').r(21, 31, 4, 4, '#8a2a3a')
            for x, q in ((5, a), (29, b)): y = 12 - round(q * 5); d.p([(x, y), (x + 5, y), (x + 5, 24), (x + 1, 24)], topL); d.r(x, y - 3, 5, 4, skin)
            im = inked(d.im); im.alpha_composite(head(2), (4, bob)); out.alpha_composite(im, (n * 320 + f * 40, 80))
    return out
def dogs():
    """The lot's dogs, after. Three ways round, six frames of a run, 56 by 40."""
    B, L, D, T, R = '#4a3c44', '#6e5a60', '#33282e', '#c8584a', '#e8dcc0'; out = Image.new('RGBA', (56 * 6, 120), (0, 0, 0, 0))
    for f in range(6):
        q = f / 6 * math.tau; s, c = math.sin(q), math.cos(q); up = round(-abs(math.sin(q)) * 3)
        d = Draw(54, 38); y = 16 + up      # side on. A gallop: gathered, then stretched
        def leg(x, reach, col, hind):
            kx, ky = x + reach * 5 + (3 if hind else -1), y + 13; fx, fy = x + reach * 11, min(36, y + 21 - max(0, -reach) * 3); d.l([(x, y + 7), (kx, ky), (fx, fy)], col, 4); d.r(round(fx) - 1, round(fy) - 1, 5, 3, col)
        leg(14, s * .8 - .2, D, True); leg(35, -s * .9 + .1, D, False)
        d.l([(9, y + 3), (3, y - 2 + round(c * 2)), (0, y - 1 + round(c * 3))], B, 3)
        d.p([(8, y), (16, y - 3), (30, y - 4), (40, y - 3), (42, y + 6), (36, y + 11), (26, y + 7), (16, y + 9), (8, y + 7)], B); d.p([(11, y), (17, y - 2), (30, y - 3), (39, y - 2), (37, y + 1), (18, y + 2)], L)
        [d.l([(x, y + 1), (x - 1, y + 6)], R, 1) for x in (24, 28, 32)]; d.p([(18, y + 2), (22, y + 1), (22, y + 6), (18, y + 7)], T)
        leg(12, s, B, True); leg(38, -s, B, False)
        d.p([(37, y - 3), (43, y - 11), (48, y - 10), (53, y - 5), (53, y - 2), (47, y), (43, y + 4)], B); d.p([(42, y - 9), (41, y - 15), (46, y - 11)], D); d.p([(47, y - 2), (53, y - 1), (52, y + 2), (47, y + 1)], T); [d.r(x, y - 2, 1, 2, R) for x in (49, 51)]
        im = inked(d.im); im.putpixel((48, y - 7), (255, 208, 80, 255)); im.putpixel((49, y - 7), (255, 208, 80, 255)); out.alpha_composite(im, (f * 56, 0))
        for row, back in ((1, False), (2, True)):      # head on, and going away
            d = Draw(54, 38); y = 12 + up
            for x, r_ in ((19, s), (32, -s)): d.l([(x + 1, y + 8), (x, y + 15), (x, y + 21 + round(r_ * 3))], D if back else B, 4)
            d.e(27, y + 6, 9, 9, B); d.e(27, y + 3, 7, 5, L if back else B)
            for x, r_ in ((21, -s), (30, s)): d.l([(x + 1, y + 10), (x + 1, y + 17), (x + 1, y + 23 + round(r_ * 3))], B if back else D, 4)
            if back: d.l([(27, y - 1), (27 + round(c * 3), y - 7), (27 + round(c * 6), y - 10)], B, 3); d.e(27, y - 3, 6, 4, D); d.p([(21, y - 4), (21, y - 10), (25, y - 6)], D); d.p([(33, y - 4), (33, y - 10), (29, y - 6)], D)
            else: d.e(27, y + 3, 7, 7, B); d.p([(20, y), (18, y - 8), (24, y - 3)], D); d.p([(34, y), (36, y - 8), (30, y - 3)], D); d.p([(23, y + 5), (31, y + 5), (30, y + 11), (24, y + 11)], T); d.e(27, y + 4, 4, 2, L); d.r(26, y + 3, 3, 2, D); [d.r(x, y + 6, 1, 2, R) for x in (24, 26, 28, 30)]
            im = inked(d.im)
            if not back: [im.putpixel((x, y + 2), (255, 208, 80, 255)) for x in (24, 25, 31, 32)]
            out.alpha_composite(im, (f * 56, row * 40))
    return out
def more_horde(s):
    S, D, B, BR = STEEL, hx('#4a5458'), hx('#2e3438'), hx('#c8a040')
    def gun(name, w, f): s.draw(f'gun_{name}', w, 12, f)
    gun('bolt', 34, lambda c: (c.r(0, 4, 11, 7, INK), c.r(1, 5, 9, 5, WOODL), c.r(1, 5, 9, 1, lit(WOODL, .4)), c.r(9, 4, 14, 5, INK), c.r(10, 5, 12, 3, WOOD), c.r(12, 3, 22, 3, INK), c.r(13, 4, 20, 1, S), c.r(15, 1, 9, 3, INK), c.r(16, 2, 7, 1, hx('#8fd0e0')), c.r(12, 6, 3, 4, INK), c.r(13, 7, 1, 2, S)))
    gun('carbine', 30, lambda c: (c.r(0, 4, 10, 6, INK), c.r(1, 5, 8, 4, WOODL), c.r(1, 5, 8, 1, lit(WOODL, .4)), c.r(9, 3, 12, 5, INK), c.r(10, 5, 10, 2, WOOD), c.r(10, 4, 11, 1, S), c.r(20, 3, 10, 3, INK), c.r(21, 4, 8, 1, S), c.r(12, 7, 4, 5, INK), c.r(13, 8, 2, 3, D), c.r(27, 1, 2, 3, INK)))
    gun('mp40', 26, lambda c: (c.r(0, 4, 8, 2, INK), c.r(0, 6, 2, 4, INK), c.r(1, 8, 7, 2, INK), c.r(6, 3, 12, 5, INK), c.r(7, 4, 10, 2, D), c.r(7, 4, 10, 1, S), c.r(17, 3, 9, 3, INK), c.r(18, 4, 7, 1, S), c.r(13, 7, 4, 5, INK), c.r(14, 7, 2, 4, D), c.r(8, 7, 3, 5, INK), c.r(9, 8, 1, 3, WOOD)))
    gun('steam', 28, lambda c: (c.r(0, 3, 9, 7, INK), c.r(1, 4, 7, 5, hx('#c8503e')), c.r(1, 4, 7, 1, hx('#ff9a88')), c.r(8, 4, 12, 5, INK), c.r(9, 5, 10, 3, BR), c.r(9, 5, 10, 1, lit(BR, .5)), c.r(19, 2, 9, 8, INK), c.r(20, 3, 7, 6, BR), c.r(20, 3, 7, 1, lit(BR, .5)), c.r(26, 4, 2, 4, hx('#c8e8f0')), c.r(12, 8, 3, 4, INK), c.r(11, 1, 5, 4, INK), c.circle(13, 2, 1, hx('#e0483a'), False)))
    s.draw('bomb', 11, 13, lambda c: (c.r(4, 0, 4, 4, INK), c.r(5, 1, 2, 2, S), c.r(8, 1, 3, 5, INK), c.r(9, 2, 1, 3, S), c.circle(5, 8, 4, hx('#5a6a3c')), c.r(3, 6, 2, 1, hx('#a8b878')), c.r(2, 8, 7, 1, hx('#3e4a2a')), c.r(5, 5, 1, 7, hx('#3e4a2a'))))
    for i, (w, t) in enumerate(((36, -1), (34, 2), (37, 1), (33, -2))):
        def plank(c, w=w, t=t): poly(c, [(0, 3 + max(0, -t)), (w - 1, 3 + max(0, t) - (0 if t > 0 else 0)), (w - 1, 9 + max(0, t)), (0, 9 + max(0, -t))], [WOODL, WOOD, lit(WOODL, .08), mix(WOOD, WOODL, .5)][i]); c.d.line([(3, 6 + max(0, -t)), (w - 5, 6 + max(0, t))], fill=tuple(WOODD)); [c.r(x, 5 + (max(0, -t) if x < 9 else max(0, t)), 2, 2, S) for x in (3, w - 6)]
        s.draw(f'plank{i}', 38, 13, plank)
    s.draw('gap_h', 44, 20, lambda c: (poly(c, [(0, 5), (6, 0), (13, 3), (22, 0), (33, 2), (40, 0), (43, 6), (43, 19), (0, 19)], hx('#120c10')), [c.r(x, y, w, 3, hx('#8a7a6a')) or c.r(x, y, w, 1, hx('#b8a894')) for x, y, w in ((1, 3, 5), (11, 1, 4), (24, 0, 6), (37, 2, 5))]))
    s.draw('gap_v', 20, 48, lambda c: (poly(c, [(4, 0), (17, 4), (14, 12), (19, 22), (15, 33), (18, 42), (4, 47), (0, 47), (0, 0)], hx('#120c10')), [c.r(x, y, 3, h, hx('#8a7a6a')) or c.r(x, y, 1, h, hx('#b8a894')) for x, y, h in ((15, 3, 5), (15, 15, 6), (14, 28, 5), (15, 39, 4))]))
    # what's in the way: everything somebody could drag there
    def crate(c, x, y, w, h, col): c.r(x, y, w, h, INK); c.r(x + 1, y + 1, w - 2, 5, lit(hx(col), .28)); c.r(x + 1, y + 6, w - 2, h - 7, hx(col)); c.r(x + 1, y + 6, w - 2, 1, INK); c.d.line([(x + 2, y + 8), (x + w - 3, y + h - 3)], fill=tuple(drk(hx(col), .3))); c.d.line([(x + w - 3, y + 8), (x + 2, y + h - 3)], fill=tuple(drk(hx(col), .3)))
    def cabinet(c, x, y, w, h): k = hx('#7f949c'); c.r(x, y, w, h, INK); c.r(x + 1, y + 1, w - 2, h - 2, k); c.r(x + 1, y + 1, w - 2, 3, lit(k, .35)); [(c.r(x + 2, yy, w - 4, 1, INK), c.r(x + w // 2 - 2, yy + 3, 5, 2, INK)) for yy in range(y + 5, y + h - 5, 8)]
    def chair(c, x, y): r_ = hx('#c8503e'); c.r(x, y, 13, 9, INK); c.r(x + 1, y + 1, 11, 7, r_); c.r(x + 1, y + 1, 11, 1, lit(r_, .4)); [c.d.line([(x + a, y + 9), (x + a + b, y + 16)], fill=tuple(INK), width=2) for a, b in ((2, -2), (10, 3))]
    def tape(c, pts): c.d.line(pts, fill=tuple(INK), width=6); c.d.line(pts, fill=tuple(hx('#e8b830')), width=4); (x0, y0), (x1, y1) = pts; n = int(math.hypot(x1 - x0, y1 - y0) // 7); [c.r(round(x0 + (x1 - x0) * (i + .5) / n) - 1, round(y0 + (y1 - y0) * (i + .5) / n) - 2, 3, 4, INK) for i in range(n)]
    s.draw('pile_h', 72, 46, lambda c: (c.ellipse_shadow(36, 42, 34, 4, .3), cabinet(c, 4, 6, 18, 36), crate(c, 20, 20, 24, 22, '#b07a42'), chair(c, 25, 5), crate(c, 43, 10, 20, 32, '#96683a'), c.r(58, 26, 12, 16, INK), c.r(59, 27, 10, 14, hx('#5f8fa8')), c.r(59, 27, 10, 2, hx('#a8d0e0')), tape(c, [(1, 34), (70, 26)])))
    s.draw('pile_v', 34, 84, lambda c: (c.ellipse_shadow(17, 80, 16, 4, .3), cabinet(c, 5, 2, 20, 34), crate(c, 9, 26, 22, 24, '#96683a'), chair(c, 3, 34), crate(c, 3, 48, 26, 26, '#b07a42'), c.r(16, 62, 16, 18, INK), c.r(17, 63, 14, 16, hx('#5f8fa8')), c.r(17, 63, 14, 2, hx('#a8d0e0')), tape(c, [(1, 60), (32, 44)])))
    # four coffees, and each machine's lit once there's power to light it
    for name, col, cup in (('espresso', '#c8503e', '#3a2018'), ('redeye', '#8a3a6a', '#c83a3a'), ('dark', '#5a3a28', '#1e120c'), ('coldbrew', '#3f7aa8', '#a8d8f0')):
        for on in (0, 1):
            def machine(c, col=col, cup=cup, on=on):
                k = hx(col); c.ellipse_shadow(15, 49, 14, 3, .3); c.r(2, 8, 26, 42, INK); c.r(3, 9, 24, 40, k); c.r(3, 9, 2, 40, lit(k, .35)); c.r(25, 9, 2, 40, drk(k, .3)); c.r(0, 0, 30, 11, INK); c.r(1, 1, 28, 9, hx('#ffe6a8') if on else hx('#6a5a50')); c.circle(15, 5, 3, hx(cup), False); c.r(12, 2, 7, 2, hx(cup)); c.r(18, 3, 3, 3, INK); c.r(19, 4, 1, 1, hx('#ffe6a8') if on else hx('#6a5a50'))
                c.r(6, 14, 18, 18, INK); c.r(7, 15, 16, 16, hx('#2a2024') if not on else hx('#4a3038')); c.r(12, 15, 6, 5, STEELD); c.r(14, 20, 2, 3, STEEL); c.r(11, 25, 8, 6, PAPER if on else hx('#8a8078')); c.r(11, 25, 8, 1, hx(cup)); on and [c.r(x, 22, 1, 2, hx('#ffffff')) for x in (13, 17)]; c.r(5, 35, 20, 9, INK); c.r(6, 36, 18, 7, drk(k, .3)); [c.r(8 + i * 5, 38, 3, 3, (hx(('#7fd0a0', '#ffe080', '#ff9a88')[i]) if on else hx('#4a4044'))) for i in range(3)]
            s.draw(f'{name}{on}', 31, 53, machine)
    def raffle(c):
        c.ellipse_shadow(23, 49, 22, 3, .3); c.r(1, 34, 44, 16, INK); c.r(2, 35, 42, 14, hx('#a8482e')); c.r(2, 35, 42, 2, hx('#e08a5a')); c.r(7, 39, 32, 8, INK); c.r(8, 40, 30, 6, hx('#ffe080')); say(c, 23, 40, 'RAFFLE', INK, 1, True); [c.r(x, 14, 3, 21, INK) or c.r(x + 1, 15, 1, 19, WOODL) for x in (5, 39)]
        c.circle(23, 20, 15, hx('#c8a040')); c.circle(23, 20, 12, hx('#5a3040')); [c.r(round(23 + math.cos(a) * 8 * (.5 + a % .6)) - 1, round(21 + math.sin(a) * 7) - 1, 4, 3, hx(q)) for a, q in ((.3, '#ffffff'), (1.2, '#ffe080'), (2.1, '#ff9a88'), (3, '#a8d8f0'), (4, '#ffffff'), (5.2, '#a8e0a0'))]; [c.d.line([(23, 20), (round(23 + math.cos(a) * 14), round(20 + math.sin(a) * 14))], fill=tuple(hx('#e8c870'))) for a in (.8, 2.4, 3.9, 5.5)]; c.circle(23, 20, 3, hx('#e8c870')); c.r(42, 18, 5, 4, INK); c.r(44, 12, 3, 8, INK); c.circle(45, 11, 2, hx('#e0483a'))
    s.draw('raffle', 48, 53, raffle)
    def bench(c, on):
        g = hx('#8fd0ff') if on else hx('#4a5a68'); c.ellipse_shadow(29, 47, 28, 3, .3); c.r(1, 22, 56, 10, INK); c.r(2, 23, 54, 7, hx('#8a9aa0')); c.r(2, 23, 54, 1, hx('#d8e4e8')); c.r(3, 31, 52, 17, INK); c.r(4, 32, 50, 15, hx('#4a5a60')); [c.r(x, 34, 11, 11, INK) or c.r(x + 1, 35, 9, 9, hx('#5f7278')) or c.r(x + 4, 39, 3, 1, INK) for x in (6, 41)]; c.r(20, 34, 18, 11, INK); c.r(21, 35, 16, 9, hx('#0e2a4a') if on else hx('#22303a')); [c.r(23 + i * 4, 37, 2, 6, g) for i in range(4)]
        c.r(11, 4, 5, 20, INK); c.r(12, 5, 3, 18, STEEL); c.r(42, 4, 5, 20, INK); c.r(43, 5, 3, 18, STEEL); c.r(8, 0, 42, 7, INK); c.r(9, 1, 40, 5, hx('#e8b830')); [c.r(x, 1, 3, 5, INK) for x in range(12, 48, 8)]; c.r(26, 6, 6, 6, INK); c.r(27, 7, 4, 4, g); on and (c.blend(16, 12, 26, 11, (143, 208, 255), .28), c.blend(24, 12, 10, 11, (220, 240, 255), .5)); c.r(17, 20, 24, 3, INK); c.r(18, 20, 22, 2, hx('#c8d4d8'))
    s.draw('bench0', 58, 50, lambda c: bench(c, 0)); s.draw('bench1', 58, 50, lambda c: bench(c, 1))
    def coin(col): return lambda c: (c.circle(10, 10, 9, hx(col)), c.circle(9, 9, 6, lit(hx(col), .2), False), c.r(5, 4, 4, 1, hx('#ffffff')), c.r(4, 5, 1, 2, hx('#ffffff')))
    def token_(name, col, f): s.draw(f'd_{name}', 21, 21, lambda c: (coin(col)(c), f(c)))
    token_('mags', '#5f9a48', lambda c: [(c.r(5 + i * 4, 6, 4, 9, INK), c.r(6 + i * 4, 8, 2, 6, hx('#e8c450')), c.r(6 + i * 4, 6, 2, 2, hx('#f0a060'))) for i in range(3)])
    token_('oneshot', '#c8403a', lambda c: (c.circle(10, 9, 4, hx('#f8edd6')), c.r(8, 12, 5, 3, INK), c.r(9, 12, 3, 2, hx('#f8edd6')), c.r(8, 8, 2, 2, INK), c.r(11, 8, 2, 2, INK)))
    token_('double', '#d89a30', lambda c: say(c, 10, 5, 'X2', INK, 2, True))
    token_('scram', '#3a7ac8', lambda c: (c.r(6, 9, 9, 6, INK), c.r(7, 10, 7, 4, hx('#8a9aa0')), c.r(7, 5, 7, 5, INK), c.r(8, 5, 5, 4, hx('#ff5a4a')), c.r(8, 5, 5, 1, hx('#ffc0b0'))))
    token_('boards', '#a0703c', lambda c: (c.r(9, 6, 3, 10, INK), c.r(10, 8, 1, 7, WOODL), c.r(5, 4, 11, 5, INK), c.r(6, 5, 9, 3, STEEL)))
WAYS = {'gallery': (232, 112), 'tunnel': (232, 112), 'stair': (64, 340), 'way_n': (64, 100), 'way_break': (54, 104), 'way_e': (36, 82)}
def ways():
    """The bits between the rooms, which nobody had drawn because nobody could go in them."""
    s = Sheet(560); P1, P2 = hx('#5a6468'), hx('#646e72')
    def plate(c, x0, y0, w, h, seed=1):
        c.r(x0, y0, w, h, P1)
        for y in range(y0, y0 + h, 16):
            for x in range(x0, x0 + w, 24): q = P2 if ((x - x0) // 24 + (y - y0) // 16) % 2 else P1; c.r(x, y, min(24, x0 + w - x), min(16, y0 + h - y), q)
        [c.d.line([(x0 + (i * 13) % w, y0 + 2 + (i * 7) % max(1, h - 4)), (min(x0 + w - 1, x0 + (i * 13) % w + 2), y0 + 1 + (i * 7) % max(1, h - 4))], fill=tuple(lit(P2, .2))) for i in range(w * h // 60)]
        [c.r(x, y0, 1, h, drk(P1, .22)) for x in range(x0 + 24, x0 + w, 24)]; [c.r(x0, y, w, 1, drk(P1, .22)) for y in range(y0 + 16, y0 + h, 16)]
    def sill(c, x, y, w, h): c.r(x, y, w, h, INK); c.r(x + (1 if w < h else 0), y + (0 if w < h else 1), w - (2 if w < h else 0), h - (0 if w < h else 2), hx('#e8b830')); [c.r(x + (1 if w < h else i), y + (i if w < h else 1), 4 if w < h else 4, 4 if w < h else 4, INK) for i in range(2, max(w, h) - 3, 9)]
    def hall(c, W, H, wall, pipe, sign_):
        # y 0-46 the wall you can see, 46-102 the floor, then the lip
        k = hx(wall); c.r(0, 0, W, H, INK); c.r(0, 1, W, 44, k); [c.r(x, 1, 1, 44, drk(k, .14)) for x in range(0, W, 29)]; c.r(0, 32, W, 13, drk(k, .24)); c.r(0, 31, W, 2, INK); c.r(0, 31, W, 1, lit(k, .5))
        for y, col in ((6, pipe), (17, '#c8d0d0')): q = hx(col); c.r(0, y, W, 8, INK); c.r(0, y + 1, W, 6, q); c.r(0, y + 1, W, 2, lit(q, .4)); c.r(0, y + 5, W, 2, drk(q, .25)); [(c.r(x, y - 2, 6, 12, INK), c.r(x + 1, y - 1, 4, 10, STEEL), c.r(x + 1, y - 1, 1, 10, hx('#ffffff'))) for x in range(18 if y < 10 else 44, W, 58)]
        plate(c, 0, 46, W, 58); soft(c, 0, 46, W, 5, .28); c.r(0, 103, W, 3, INK); c.r(0, 105, W, 7, drk(k, .4)); c.r(0, 105, W, 1, lit(k, .2)); c.r(W // 2 - 30, 33, 60, 10, INK); c.r(W // 2 - 29, 34, 58, 8, hx('#2a1c30')); say(c, W // 2, 35, sign_, hx('#ffe6a8'), 1, True)
        [(c.r(x, 1, 22, 4, INK), c.r(x + 1, 1, 20, 3, hx('#fff0c0'))) for x in (30, W - 52)]; sill(c, 0, 46, 5, 57); sill(c, W - 5, 46, 5, 57)
    s.draw('gallery', *WAYS['gallery'], lambda c: hall(c, *WAYS['gallery'], '#4a6a84', '#5f9a78', 'REACTOR HALL')); s.draw('tunnel', *WAYS['tunnel'], lambda c: hall(c, *WAYS['tunnel'], '#8a6a4a', '#c86a4a', 'MAINTENANCE'))
    def shaft(c, W, H, wall, sills=True):
        k = hx(wall); c.r(0, 0, W, H, INK); c.r(1, 0, 6, H, k); c.r(W - 7, 0, 6, H, k); c.r(5, 0, 2, H, drk(k, .3)); c.r(W - 7, 0, 2, H, lit(k, .2)); plate(c, 7, 0, W - 14, H); soft(c, 7, 0, 4, H, .22); sills and (sill(c, 7, 0, W - 14, 5), sill(c, 7, H - 5, W - 14, 5))
    s.draw('stair', *WAYS['stair'], lambda c: (shaft(c, *WAYS['stair'], '#5a6a72'), [(c.r(7, y, 50, 2, drk(P1, .4)), c.r(7, y + 2, 50, 1, lit(P2, .3))) for y in range(70, 270, 9)], [(c.r(1, y, 6, 14, INK), c.r(2, y + 1, 4, 12, hx('#e0483a')), c.r(2, y + 1, 4, 2, hx('#ffb0a0'))) for y in (40, 170, 290)]))
    s.draw('way_n', *WAYS['way_n'], lambda c: shaft(c, *WAYS['way_n'], '#7a6a5a')); s.draw('way_break', *WAYS['way_break'], lambda c: shaft(c, *WAYS['way_break'], '#7a6a5a'))
    s.draw('way_e', *WAYS['way_e'], lambda c: (c.r(0, 0, 36, 82, INK), c.r(0, 1, 36, 18, hx('#7a6a5a')), c.r(0, 1, 36, 3, hx('#a8947c')), plate(c, 0, 20, 36, 60), soft(c, 0, 20, 36, 5, .28), sill(c, 0, 20, 5, 60), sill(c, 31, 20, 5, 60)))
    return s

# ------------------------------------------------------------------------------------------------ golf
HOLES = json.load(open(f'{ROOT}/src/game/cabs/golf-holes.json'))
def grass(cv, w, h, seed, cols=('#7fb050', '#78a84a', '#88b858')):
    r = random.Random(seed); g = [hx(c) for c in cols]; waves = [(r.uniform(.01, .05), r.uniform(.01, .05), r.uniform(0, 6)) for _ in range(5)]
    for y in range(0, h, 4):
        for x in range(0, w, 4): v = sum(math.sin(x * a + y * b + p) for a, b, p in waves); cv.r(x, y, 4, 4, g[1] if v < -1 else g[2] if v > 1.2 else g[0])
    for _ in range(w * h // 260): x, y = r.randrange(w - 3), r.randrange(h - 3); c = lit(g[0], .22) if r.random() < .5 else drk(g[0], .16); cv.r(x, y, 1, 3, c); cv.r(x + 2, y + 1, 1, 2, c)
def flowers(cv, r, x, y, n=5):
    for _ in range(n): a, b = x + r.randrange(-9, 10), y + r.randrange(-5, 6); c = hx(r.choice(['#ffffff', '#ffe080', '#f0a0b0', '#c8a8f0'])); cv.r(a - 1, b, 3, 1, c); cv.r(a, b - 1, 1, 3, c); cv.px(a, b, hx('#e8a030')); cv.r(a, b + 2, 1, 2, hx('#4f7a34'))
def bush(cv, x, y, r=8, c='#4f8a3e'): b = hx(c); cv.ellipse_shadow(x + 2, y + r - 2, r, 3, .25); cv.circle(x, y, r, b); cv.circle(x - 2, y - 2, max(1, r - 4), lit(b, .18), False); cv.r(x - r // 2, y - r // 2, 2, 1, lit(b, .5))
def green(n):
    """The rough, then the felt cut out of it, a timber rail all round, and whatever that hole's about."""
    h = HOLES[n]; W, H = 320, 180; cv = Cv(W, H); r = random.Random(40 + n); grass(cv, W, H, 70 + n)
    solid = Image.new('L', (W, H), 0); d = ImageDraw.Draw(solid); [d.rectangle([x, y, x + w - 1, y + k - 1], fill=255) for x, y, w, k in h['walls']]; S = solid.load(); at = lambda x, y: S[x, y] if 0 <= x < W and 0 <= y < H else 255
    felt = [hx('#4f9a52'), hx('#58a65a')]; P = cv.im.load(); D = lambda x, y, k: min((q for q in range(1, k + 1) if at(x - q, y) == 0 or at(x + q, y) == 0 or at(x, y - q) == 0 or at(x, y + q) == 0 or at(x - q, y - q) == 0 or at(x + q, y + q) == 0 or at(x + q, y - q) == 0 or at(x - q, y + q) == 0), default=0)
    for y in range(H):
        for x in range(W):
            if S[x, y] == 0:
                c = felt[((x + y) // 18) % 2]; v = hashf(x, y, n) % 23; c = lit(c, .1) if v == 1 else drk(c, .07) if v == 2 else c
                if at(x, y - 1) or at(x, y - 2) or at(x, y - 3): c = drk(c, .3)
                elif at(x, y - 5) or at(x - 3, y): c = drk(c, .14)
                P[x, y] = c
            else:
                k = D(x, y, 7)
                if k: P[x, y] = tuple(INK if isinstance(INK, tuple) else hx(INK)) if k in (1, 7) else tuple(lit(WOODL, .3)) if k == 6 else tuple(WOODL) if k in (4, 5) and (x * 3 + y * 5) % 41 > 2 else tuple(WOOD) if k in (2, 3) else tuple(WOODD)
    for x, y, rx, ry in h.get('sand', []):
        c = hx('#e8d298')
        cv.d.ellipse([x - rx - 1, y - ry - 1, x + rx + 1, y + ry + 1], fill=drk(c, .32)); cv.d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c); cv.d.ellipse([x - rx + 2, y - ry + 3, x + rx - 1, y + ry], fill=lit(c, .22)); [cv.r(x + q - 12, y - 1 + (q // 6) % 3 * 2, 4, 1, drk(c, .12)) for q in range(0, 24, 6) if rx > 14]
    for x, y, w, k in h.get('water', []):
        b = hx('#4f9ab8'); cv.r(x, y, w, k, INK); cv.r(x + 1, y, w - 2, k - (0 if y > 90 else 1), b); cv.r(x + 1, y + (0 if y < 90 else 1), w - 2, 4 if y > 90 else 2, drk(b, .3)); [cv.r(x + 5 + (q * 23) % (w - 16), y + 8 + (q * 13) % (k - 14), 7, 1, lit(b, .3)) for q in range(9)]; cv.r(x + 1, y, 2, k, drk(b, .2))
        for a, c in ((x + 16, y + k // 2 + 8), (x + w - 24, y + k // 2 - 8)): cv.circle(a, c, 5, hx('#5f9a48')); cv.circle(a - 1, c - 1, 3, hx('#86bc5c'), False); cv.r(a, c - 1, 6, 2, b)
    if h.get('water'):                                  # the bridge between them
        cv.r(112, 74, 96, 4, INK); cv.r(112, 102, 96, 4, INK); cv.r(113, 78, 94, 24, WOOD); [(cv.r(x, 78, 7, 24, [WOODL, lit(WOODL, .1), WOOD][x // 8 % 3]), cv.r(x + 7, 78, 1, 24, WOODD), cv.px(x + 3, 81, WOODD), cv.px(x + 3, 98, WOODD)) for x in range(113, 206, 8)]; [(cv.r(112, y, 96, 3, INK), cv.r(113, y + 1, 94, 1, lit(WOODL, .4))) for y in (74, 103)]; [(cv.r(x, y - 5, 5, 9, INK), cv.r(x + 1, y - 4, 3, 7, WOODL)) for x in (112, 158, 203) for y in (76, 105)]
    # the tee: a rubber mat
    x, y = h['tee']; cv.r(x - 12, y - 9, 24, 18, INK); cv.r(x - 11, y - 8, 22, 16, hx('#3a5a44')); cv.r(x - 11, y - 8, 22, 1, hx('#6a8a70')); [cv.r(x - 9, yy, 18, 1, hx('#33503c')) for yy in range(y - 5, y + 8, 3)]; cv.r(x - 1, y - 1, 3, 3, PAPER)
    if n == 0:                                          # Mabel's, and the tables outside it
        cv.r(20, 0, 118, 34, INK); cv.r(21, 0, 116, 33, hx('#c8705a')); [cv.r(21, yy, 116, 1, drk(hx('#c8705a'), .16)) for yy in range(3, 24, 6)]; cv.r(20, 23, 118, 8, INK); [cv.r(21 + i * 8, 24, 8, 6, hx('#f6ecd6' if i % 2 else '#d8503e')) for i in range(14)]; [cv.r(24 + i * 8, 30, 6, 2, hx('#e8dcc4' if i % 2 else '#b83c30')) for i in range(14)]; cv.r(44, 6, 70, 13, INK); cv.r(45, 7, 68, 11, hx('#2e4a40')); words(cv, 57, 10, 'CRITICALITY', hx('#ffe6a8'))
        for x, y in ((176, 30), (228, 26)): cv.ellipse_shadow(x + 2, y + 9, 15, 4, .25); cv.circle(x, y, 13, hx('#f6ecd6')); [cv.d.pieslice([x - 12, y - 12, x + 12, y + 12], a, a + 45, fill=hx('#d8503e')) for a in range(0, 360, 90)]; cv.circle(x, y, 2, INK)
        for x, y in ((262, 30), (290, 26), (30, 150), (120, 158), (214, 152), (284, 154)): bush(cv, x, y, 9 + (x % 3))
        [flowers(cv, r, x, y) for x, y in ((74, 150), (168, 158), (250, 150))]
    if n == 1: [bush(cv, x, y, 6) for x, y in ((110, 34), (110, 62), (110, 86), (210, 98), (210, 122), (210, 148))]
    if n == 2:
        cv.r(98, 22, 124, 56, INK); cv.r(99, 23, 122, 54, hx('#77707a')); [cv.r(x, 24, 1, 36, hx('#f6ecd6')) for x in (118, 146, 174, 202)]; soft(cv, 99, 23, 122, 3, .2); words(cv, 126, 65, 'NO GOLF IN THE LOT', hx('#f6ecd6'))
        for x, c in ((123, '#c8705a'), (179, '#5f8fa8')): b = hx(c); cv.r(x, 28, 18, 29, INK); cv.r(x + 1, 29, 16, 27, b); cv.r(x + 1, 29, 16, 2, lit(b, .3)); cv.r(x + 2, 34, 14, 6, INK); cv.r(x + 3, 35, 12, 4, hx('#a8d0dc')); cv.r(x + 2, 48, 14, 5, INK); cv.r(x + 3, 49, 12, 3, hx('#7fa8b8'))
    if n == 4:
        for y0 in (18, 136): cv.r(130, y0, 68, 26, INK); cv.r(131, y0 + 1, 66, 24, hx('#c8c4b4')); [cv.r(x, y0 + 1, 1, 24, hx('#b0aa98')) for x in range(142, 197, 11)]; cv.r(131, y0 + 1, 66, 2, hx('#e8e4d4')); [cv.r(136 + i * 22, y0 + 8, 14, 10, INK) or cv.r(137 + i * 22, y0 + 9, 12, 8, hx('#4a5a62')) or [cv.r(137 + i * 22, yy, 12, 1, hx('#7a8a92')) for yy in range(y0 + 10, y0 + 17, 2)] for i in range(3)]
    return cv.im.convert('RGB').quantize(128, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
def golf():
    s = Sheet(192)
    s.draw('cup', 15, 11, lambda c: (c.d.ellipse([0, 0, 14, 10], fill=hx('#2f6a38')), c.d.ellipse([1, 1, 13, 9], fill=hx('#17231a')), c.d.ellipse([3, 4, 11, 9], fill=hx('#0c1410')), c.d.arc([0, 0, 14, 10], 20, 160, fill=hx('#a8dca0'))))
    for f in range(4):
        def fl(c, f=f):
            for x in range(16): y = round(math.sin((x / 16 * 1.1 - f / 4) * math.tau) * (x / 16) * 1.8) + 3; k = max(1, round(9 - x * .46)); c.r(x, y - 1 + (9 - k) // 2, 1, k + 2, INK); c.r(x, y + (9 - k) // 2, 1, k, lit(hx('#e0483a'), .16) if (x + f * 4) % 16 < 6 else hx('#e0483a')) if x < 15 else None
        s.draw(f'flag{f}', 16, 14, fl)
    def kettle(c): k = hx('#8aa8b0'); c.circle(15, 16, 11, k); c.circle(13, 14, 7, lit(k, .2), False); c.circle(15, 16, 6, INK, False); c.circle(15, 16, 5, k, False); c.circle(14, 15, 3, lit(k, .35), False); c.circle(15, 16, 1, INK, False); c.r(24, 10, 5, 5, INK); c.r(24, 11, 4, 3, k); c.r(1, 12, 5, 9, INK); c.r(2, 14, 3, 5, hx('#4a2c1c')); c.r(10, 8, 3, 1, hx('#ffffff'))
    s.draw('kettle', 30, 30, kettle)
    for f in range(2):
        def van(c, f=f):
            G, C = hx('#3f7a5c'), hx('#f6ecd6'); c.r(3, 3, 46, 29, INK); c.r(4, 4, 44, 13, C); c.r(4, 4, 44, 1, hx('#ffffff')); c.r(4, 17, 44, 13, G); c.r(4, 17, 44, 2, hx('#e8b830')); c.r(4, 19, 44, 1, lit(G, .3)); [(c.r(x, 7, w, 9, INK), c.r(x + 1, 8, w - 2, 7, hx('#a8d4dc')), c.r(x + 1, 8, w - 2, 2, hx('#d8f0f0'))) for x, w in ((7, 11), (20, 11), (35, 13))]; c.r(47, 14, 7, 18, INK); c.r(47, 16, 6, 14, G); c.r(50, 21, 3, 4, hx('#ffe6a8')); c.r(33, 5, 1, 25, INK); c.r(12, 0, 26, 4, INK); c.r(13, 1, 24, 2, hx('#c48a50')); c.r(2, 28, 52, 4, INK); c.r(3, 29, 50, 2, hx('#c8d0d0'))
            for x in (12, 41): c.circle(x, 31, 6, INK, False); c.circle(x, 31, 3, hx('#c8d0d0'), False); c.r(x - 2 + f * 2, 29, 2, 2, INK) if f else c.r(x - 2, 31, 2, 2, INK)
        s.draw(f'van{f}', 54, 38, van)
    s.draw('fanbase', 26, 26, lambda c: (c.circle(13, 13, 12, hx('#c8c4b4')), c.circle(13, 13, 9, hx('#a8a290'), False)))
    s.draw('blade', 34, 10, lambda c: (poly(c, [(0, 3), (30, 0), (33, 2), (33, 7), (30, 9), (0, 6)], hx('#e8e4d4')), c.r(3, 4, 27, 1, hx('#ffffff')), c.r(26, 1, 4, 8, hx('#e0483a'))))
    s.draw('hub', 16, 16, lambda c: (c.circle(8, 8, 7, STEEL), c.circle(7, 7, 4, lit(STEEL, .4), False), c.circle(8, 8, 2, INK, False)))
    return s

# ------------------------------------------------------------------------------------------------ bowling
def bowl():
    s = Sheet(192)
    def pin(c):
        P, w = c.im.load(), [2, 3, 3, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 4, 4, 4, 4, 4, 3]
        for y, r in enumerate(w):
            c.r(8 - r, y, r * 2, 1, INK)
            if 0 < y < 42 and r > 1:
                red = y in (11, 12, 14, 15); base = hx('#d8402e') if red else hx('#fbf4e4'); c.r(8 - r + 1, y, r * 2 - 2, 1, base); c.r(8 + r - 3 if r > 3 else 8 + r - 2, y, 2 if r > 3 else 1, 1, drk(base, .2)); r > 3 and c.r(8 - r + 2, y, 1, 1, hx('#ffffff') if not red else lit(base, .4))
        c.r(5, 42, 6, 1, INK); c.r(4, 0, 0, 0, INK)
    s.draw('pin', 16, 44, pin)
    for f in range(8):
        def ball(c, f=f):
            b = hx('#7a3a9a'); c.circle(20, 20, 18, b); P = c.im.load()
            for y in range(40):
                for x in range(40):
                    if P[x, y][3] and (x - 20) ** 2 + (y - 20) ** 2 < 17 ** 2:
                        d = ((x - 13) ** 2 + (y - 12) ** 2) ** .5; m = math.sin(x * .42 + f * .8) + math.sin(y * .37 - f * .8 + x * .13); q = lit(b, .16) if m > .9 else drk(b, .12) if m < -1 else b; P[x, y] = tuple(lit(q, .3) if d < 8 else drk(q, .32) if d > 22 else drk(q, .14) if d > 16 else q)
            a = f / 8 * math.tau; hy = 20 - math.cos(a) * 13
            if math.sin(a) > -.2: [c.circle(round(20 + dx), round(hy + dy), 2, INK, False) for dx, dy in ((-4, 0), (3, -1), (0, 6)) if (dx * dx + (hy + dy - 20) ** 2) < 200]
            c.r(11, 9, 5, 2, hx('#ffffff')); c.r(10, 11, 2, 3, hx('#ffffff'))
        s.draw(f'ball{f}', 40, 40, ball)
    return s
def bowl_back():
    """Over the pins: a painted lake at sundown, the lane numbers, and bulbs."""
    cv = Cv(320, 72); cv.r(0, 0, 320, 72, hx('#3a2230')); [cv.r(0, y, 320, 1, drk(hx('#3a2230'), .2)) for y in range(4, 22, 6)]
    cv.r(0, 10, 320, 50, INK); bands = ['#5a3a6a', '#8a4a6e', '#c8605a', '#e88a4c', '#f4b860']; [cv.r(1, 11 + i * 6, 318, 6, hx(c)) for i, c in enumerate(bands)]; cv.r(1, 41, 318, 18, hx('#8a4a5a')); cv.circle(160, 41, 15, hx('#ffe6a8'), False); cv.r(1, 41, 318, 18, hx('#7a4460'))
    r = random.Random(4); [cv.r(160 - w // 2 + r.randrange(-3, 4), y, w, 1, hx('#ffd890')) for y, w in ((42, 26), (44, 20), (46, 30), (49, 14), (52, 22), (55, 10))]; [cv.r(r.randrange(4, 310), r.randrange(42, 58), r.randrange(4, 14), 1, hx('#b8688a')) for _ in range(36)]
    for x in range(1, 319): h = round(5 + 3 * math.sin(x * .05) + 2 * math.sin(x * .13 + 1)); cv.r(x, 41 - h, 1, h, hx('#4a2a4a'))
    poly(cv, [(60, 41), (64, 24), (62, 14), (82, 14), (80, 24), (84, 41)], hx('#6a3a56')); [cv.circle(74 + i * 7, 10 - i * 2, 4 + i, hx('#f4d8c0'), False) for i in range(3)]; cv.r(0, 10, 320, 1, INK)
    for x, n in ((58, '1'), (160, '2'), (262, '3')): cv.r(x - 11, 54, 22, 17, INK); cv.r(x - 10, 55, 20, 15, hx('#ffe6a8') if n == '2' else hx('#b89868')); words(cv, x - 4, 57, n, INK, 2)
    cv.r(0, 60, 320, 3, INK); cv.r(0, 61, 320, 1, hx('#c4783a')); [(cv.r(x, 3, 5, 6, INK), cv.r(x + 1, 4, 3, 4, hx(['#ffe080', '#f8a080', '#a0e0c0'][x // 16 % 3]))) for x in range(6, 316, 16)]
    return cv.im
# ------------------------------------------------------------------------------------------------ fishing
FISH = {  # length, height, back, belly, fin, pattern, tail
 'sun': (26, 17, '#5f8a58', '#f0b840', '#c86a30', 'spots', 'fan'), 'blue': (27, 17, '#3f6a8a', '#e8a860', '#34567a', 'bars', 'fan'), 'perch': (32, 14, '#8a9a3c', '#f0d880', '#e07030', 'bars', 'fork'), 'crappie': (31, 17, '#6a7a78', '#e8ecdc', '#54625e', 'spots', 'fork'), 'carp': (42, 19, '#a87838', '#f0d090', '#c06a34', 'scales', 'fork'),
 'bass': (42, 18, '#4f7a4a', '#e8ecc8', '#3f6440', 'line', 'fan'), 'cat': (46, 17, '#5a5a6a', '#d8d0c4', '#4a4a58', 'whisk', 'fork'), 'trout': (44, 15, '#6a8a6a', '#f0b0a0', '#c8705a', 'spots', 'fan'), 'pike': (54, 13, '#5a7a48', '#e8e4b8', '#b8703a', 'dash', 'fork'), 'bow': (48, 15, '#6a6a40', '#d8d0a0', '#3f7a5a', 'eye', 'round')}
def fishy(c, spec, f, W, H):
    L, D, back, belly, fin, pat, tail = spec; b, w, n = hx(back), hx(belly), hx(fin); cy = H // 2; tl = max(7, L // 5); x0, x1 = 4 + tl, 4 + L; sway = -1 if f else 1; P = {}
    prof = lambda u: (math.sin(math.pi * min(1, u * .92 + .04)) ** .62) * D / 2
    # the tail first, swinging
    pts = {'fan': [(x0 + 3, cy), (4, cy - D * .42 + sway), (6, cy + sway), (4, cy + D * .42 + sway)], 'fork': [(x0 + 3, cy), (3, cy - D * .5 + sway), (8, cy + sway), (3, cy + D * .5 + sway)], 'round': [(x0 + 3, cy - 2), (6, cy - D * .36 + sway), (3, cy + sway), (6, cy + D * .36 + sway), (x0 + 3, cy + 2)]}[tail]; poly(c, pts, n); cv = c
    a, z = x0 + (x1 - x0) * .32, x0 + (x1 - x0) * .72; long = pat == 'eye'; a = x0 + 3 if long else a
    poly(cv, [(a, cy - prof(.35) + 2), (a + 3, cy - prof(.45) - (3 if long else 5)), (z, cy - prof(.7) - 2), (z + 2, cy - prof(.75) + 2)], n); poly(cv, [(a + 3, cy + prof(.35) - 2), (a + 1, cy + prof(.35) + 4), (a + 9, cy + prof(.5) - 1)], n)
    for x in range(x0, x1):
        u = (x1 - x) / (x1 - x0); u = 1 - u; h = max(1, round(prof(1 - u if False else u))); y0 = cy - h + (sway if u < .18 else 0)
        cv.r(x, y0 - 1, 1, 2 * h + 2, INK)
        for y in range(2 * h):
            v = y / max(1, 2 * h); q = lit(b, .24) if v < .14 else b if v < .5 else mix(b, w, .5) if v < .6 else w if v < .88 else drk(w, .14)
            if pat == 'bars' and int((x - x0) / 4) % 2 == 0 and .1 < v < .62: q = drk(q, .24)
            if pat == 'spots' and hashf(x // 2, y // 2, 3) % 6 == 0 and v < .62: q = drk(q, .32)
            if pat == 'dash' and (x + (y // 3) * 3) % 7 < 3 and y % 3 == 0 and v < .62: q = lit(q, .45)
            if pat == 'scales' and (x + (y // 2) * 2) % 4 == 0 and .12 < v < .8: q = drk(q, .14)
            if pat == 'line' and .4 < v < .54 and x % 5 != 0: q = drk(q, .38)
            cv.r(x, y0 + y, 1, 1, q)
    ex = x1 - max(5, L // 8); cv.circle(ex, cy - max(1, D // 9), 2, hx('#fff6dc')); cv.r(ex, cy - max(1, D // 9), 2, 2, INK); cv.r(ex - 6, cy - D // 6, 1, max(3, D // 3), drk(b, .3)); cv.r(x1 - 3, cy + 2, 3, 1, INK)
    poly(cv, [(ex - 9, cy + 2), (ex - 15, cy + 5 + (1 if f else 0)), (ex - 9, cy + 5)], n)
    if pat == 'whisk': [cv.d.line([(x1 - 2, cy + 2), (x1 + 3 - i * 6, cy + 7 + i)], fill=INK) for i in range(2)]
    if pat == 'eye': cv.circle(x0 + 3, cy - 2, 2, hx('#e8c040')); cv.r(x0 + 3, cy - 2, 1, 1, INK)
def fish():
    s = Sheet(256)
    for k, sp in FISH.items():
        W, H = sp[0] + 12, sp[1] + 12; [s.draw(f'{k}{f}', W, H, lambda c, f=f: fishy(c, sp, f, W, H)) for f in range(2)]
    for i, (L, D) in enumerate(((20, 8), (30, 11), (42, 13))):
        def dim(c, L=L, D=D): q = hx('#1c3a4a'); [c.r(6 + x, 9 - max(1, round(math.sin(math.pi * (x + 1) / (L + 2)) ** .6 * D / 2)), 1, 2 * max(1, round(math.sin(math.pi * (x + 1) / (L + 2)) ** .6 * D / 2)), q) for x in range(L)]; c.d.polygon([(8, 9), (1, 9 - D // 2), (3, 9), (1, 9 + D // 2)], fill=q)
        s.draw(f'dim{i}', L + 8, 18, dim)
    s.draw('float', 8, 13, lambda c: (c.r(3, 0, 2, 4, INK), c.circle(4, 7, 4, hx('#fff6dc')), c.r(1, 4, 6, 3, hx('#e0483a')), c.r(0, 5, 1, 3, INK), c.r(7, 5, 1, 3, INK), c.r(2, 4, 2, 1, hx('#ffb0a0')), c.r(0, 7, 8, 1, INK)))
    return s
def fish_back():
    """Evening off the dock: the plant across the water, and under it, what's there."""
    cv = Cv(320, 180); r = random.Random(12); sky = ['#5a4a7a', '#7a5684', '#a8648a', '#d07a78', '#eaa06a', '#f8cc88']
    for y in range(78): k = y / 78 * 5; i = min(4, int(k)); cv.r(0, y, 320, 1, mix(sky[i], sky[i + 1], round((k - i) * 4) / 4))
    cv.circle(236, 60, 13, hx('#fff0c0'), False); [cv.r(x, y, w, 2, hx('#e8a090')) for x, y, w in ((120, 18, 40), (134, 15, 22), (196, 30, 34), (270, 22, 30), (282, 19, 14))]
    for x in range(320): h = round(9 + 4 * math.sin(x * .031) + 2 * math.sin(x * .11 + 2)); cv.r(x, 76 - h, 1, h, hx('#5a4068'))
    poly(cv, [(166, 75), (171, 52), (168, 38), (190, 38), (187, 52), (192, 75)], hx('#8a6480'), hx('#4a3458')); [cv.circle(180 + i * 8, 32 - i * 5, 5 + i * 2, hx('#f4dcc8'), False) for i in range(4)]; cv.r(196, 64, 34, 11, hx('#4a3458')); [cv.r(200 + i * 6, 67, 3, 2, hx('#ffe6a8')) for i in range(5)]
    for x in range(320): h = round(5 + 2 * math.sin(x * .17) + 2 * math.sin(x * .43)); cv.r(x, 77 - h, 1, h, hx('#3f3050'))
    cv.r(0, 76, 320, 3, hx('#f0b888')); water = ['#4f7a90', '#3f6a84', '#325a76', '#284a66', '#203c56', '#1a3048']
    for y in range(79, 180): k = (y - 79) / 101 * 5; i = min(4, int(k)); cv.r(0, y, 320, 1, mix(water[i], water[i + 1], round((k - i) * 5) / 5))
    [cv.r(r.randrange(90, 312), 79 + r.randrange(9), r.randrange(5, 15), 1, hx('#8ab0b8')) for _ in range(16)]
    for x in range(320): h = round(9 + 4 * math.sin(x * .04 + 1) + 2 * math.sin(x * .15)); cv.r(x, 180 - h, 1, h, hx('#3a3a3c')); cv.r(x, 180 - h, 1, 2, hx('#565450'))
    for x, k in ((104, 5), (150, 7), (206, 6), (262, 8), (300, 5)): b = hx('#5a5a5c'); cv.circle(x, 174, k, b); cv.circle(x - 2, 172, max(1, k - 3), lit(b, .2), False)
    for x in (92, 126, 132, 176, 182, 228, 236, 284, 290, 312):
        px = x; h = 20 + (x * 7) % 22
        for y in range(h): cv.r(round(px + math.sin(y * .28 + x) * 2.2), 174 - y, 3 if y < h * .6 else 2, 1, hx(['#3a6a4a', '#4a7c54', '#5a8c5c'][y // 7 % 3]))
    # the dock, end on, with a lantern and Elena's cool box
    cv.r(0, 71, 88, 9, INK); cv.r(0, 72, 87, 4, WOODL); cv.r(0, 72, 87, 1, lit(WOODL, .4)); cv.r(0, 77, 87, 2, WOODD); [cv.r(x, 72, 1, 6, WOODD) for x in range(9, 87, 11)]
    for x in (6, 40, 76): cv.r(x, 80, 8, 98, INK); cv.r(x + 1, 80, 6, 97, WOODD); cv.r(x + 1, 80, 2, 97, WOOD); [cv.r(x + 1, y, 6, 2, drk(WOODD, .3)) for y in range(92, 176, 21)]; cv.r(x - 1, 86, 10, 2, hx('#7a9a8a'))
    soft(cv, 0, 80, 88, 14, .3)
    cv.r(0, 50, 5, 22, INK); cv.r(0, 51, 4, 20, WOOD); cv.r(0, 34, 13, 17, INK); cv.r(1, 35, 11, 15, hx('#ffe08a')); cv.r(4, 38, 5, 9, hx('#fffbe0')); cv.r(0, 31, 13, 4, INK); cv.r(1, 32, 11, 2, hx('#8a4a2c'))
    return cv.im.convert('RGB').quantize(120, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')

# ------------------------------------------------------------------------------------------------ the garden
SOIL, LEAF, LEAFL = hx('#7a4e2c'), hx('#4f8a3e'), hx('#86bc5c')
def plot():
    s = Sheet(256)
    def bed(wet):
        def f(c):
            b = drk(SOIL, .34) if wet else SOIL; c.r(0, 0, 45, 31, INK); c.r(1, 1, 43, 29, WOODL); c.r(1, 1, 43, 1, lit(WOODL, .4)); c.r(1, 27, 43, 3, WOOD); c.r(3, 3, 39, 23, INK); c.r(4, 4, 37, 22, b); c.r(4, 4, 37, 3, drk(b, .3))
            for y in (9, 15, 21): c.r(5, y, 35, 2, drk(b, .2)); c.r(5, y + 2, 35, 1, lit(b, .16))
            [c.r(5 + (i * 11) % 34, 7 + (i * 7) % 18, 2, 1, lit(b, .3) if i % 3 else hx('#c8b088')) for i in range(9)]
            if wet: [c.r(8 + i * 11, 11 + (i % 2) * 7, 4, 1, hx('#7a9aa8')) for i in range(3)]
        return f
    s.draw('bed', 45, 31, bed(False)); s.draw('wet', 45, 31, bed(True))
    s.draw('seed', 17, 11, lambda c: [(c.r(x, y, 4, 3, INK), c.r(x + 1, y, 2, 2, hx('#e8d298'))) for x, y in ((0, 5), (6, 1), (12, 5), (7, 8))])
    def leaf(c, x, y, dx, dy, col=LEAF):   # a pointed leaf from x, y
        m = (x + dx * .5 - dy * .3, y + dy * .5 + dx * .3); n = (x + dx * .5 + dy * .3, y + dy * .5 - dx * .3); poly(c, [(x, y), m, (x + dx, y + dy), n], col); c.d.line([(x, y), (round(x + dx * .8), round(y + dy * .8))], fill=tuple(lit(col, .35)))
    s.draw('sprout', 17, 16, lambda c: (c.r(7, 6, 3, 10, INK), c.r(8, 6, 1, 9, LEAFL), leaf(c, 8, 8, -7, -5), leaf(c, 8, 8, 7, -6)))
    def carrot(k):
        def f(c):
            n = (3, 5, 6)[k - 1]; h = (13, 19, 24)[k - 1]; W, H = 29, 33
            if k == 3: c.r(9, 24, 11, 8, INK); c.r(10, 25, 9, 6, hx('#f08a34')); c.r(10, 25, 9, 1, hx('#ffc078')); c.r(11, 28, 3, 1, hx('#c8641e')); c.r(15, 30, 3, 1, hx('#c8641e'))
            base = 25 if k == 3 else 32
            for i in range(n):
                a = (i / (n - 1) - .5) * 1.5; x = 14 + math.sin(a) * h * .72; y = base - math.cos(a) * h * .92; c.d.line([(14, base), (round(x), round(y))], fill=tuple(INK), width=3); c.d.line([(14, base), (round(x), round(y))], fill=tuple(LEAF), width=1)
                for q in (.45, .7, .95): X, Y = 14 + (x - 14) * q, base + (y - base) * q; c.r(round(X) - 3, round(Y) - 1, 7, 3, INK); c.r(round(X) - 2, round(Y) - 1, 5, 1, LEAFL); c.r(round(X) - 2, round(Y), 5, 1, LEAF)
        return f
    def tomato(k):
        def f(c):
            h = (15, 24, 32)[k - 1]
            if k > 1: c.r(13, 33 - h, 3, h, INK); c.r(14, 33 - h, 1, h, WOODL)
            for i in range((2, 4, 5)[k - 1]): y = 31 - i * 6; w = (7, 9, 11)[k - 1] - (i // 2) * 2; leaf(c, 14, y, -w, -4 - i % 2 * 2); leaf(c, 15, y - 2, w, -4 - (i + 1) % 2 * 2, lit(LEAF, .12))
            if k == 2: [(c.circle(x, y, 2, hx('#a8c860'))) for x, y in ((8, 22), (20, 17))]
            if k == 3: [(c.circle(x, y, 4, hx('#e0483a')), c.r(x - 2, y - 2, 2, 1, hx('#ffb0a0')), c.r(x - 1, y - 4, 3, 1, LEAF)) for x, y in ((7, 24), (21, 21), (11, 13), (18, 29))]
        return f
    def cabbage(k):
        def f(c):
            r = (5, 9, 13)[k - 1]; g = hx('#6a9a58'); cy = 32 - r + 1; [c.circle(14 + dx, cy + dy, max(3, r - 4), drk(g, .1)) for dx, dy in ((-r * 2 // 5 - 1, 1), (r * 2 // 5 + 1, 1))] if k > 1 else None
            c.circle(14, cy, r - 1, g); c.circle(13, cy - 1, max(2, r - 4), lit(g, .3), k > 1); k == 3 and c.circle(13, cy - 2, 5, lit(g, .55))
            for a in range(0, 360, 60): c.d.line([(14, cy), (round(14 + math.cos(math.radians(a)) * (r - 2)), round(cy + math.sin(math.radians(a)) * (r - 2)))], fill=tuple(lit(g, .7) if k == 3 else lit(g, .4)))
        return f
    def corn(k):
        def f(c):
            h = (17, 26, 33)[k - 1]; c.r(13, 33 - h, 4, h, INK); c.r(14, 34 - h, 2, h - 1, hx('#7aa848'))
            for i in range((3, 4, 5)[k - 1]): y = 30 - i * 5; d = -1 if i % 2 else 1; w = (8, 11, 12)[k - 1] - i; poly(c, [(14, y), (14 + d * w * .6, y - 8), (14 + d * w, y - 5), (14 + d * w * .5, y - 4)], lit(LEAF, .06 * i))
            if k == 3:
                for x, y in ((7, 13), (17, 8)): c.r(x, y, 6, 13, INK); c.r(x + 1, y + 1, 4, 10, hx('#f4c840')); [c.r(x + 1 + (j % 2) * 2, y + 2 + j, 1, 1, hx('#ffe890')) for j in range(0, 8)]; c.r(x + 1, y + 8, 4, 4, LEAFL)
                [c.r(12 + i * 2, 0 + (i % 2), 1, 4, hx('#e8c070')) for i in range(4)]
        return f
    for n, f in (('carrot', carrot), ('tomato', tomato), ('cabbage', cabbage), ('corn', corn)):
        for k in (1, 2, 3): s.draw(f'{n}{k}', 29, 34, f(k))
    def wilt(c):
        q = hx('#8a7a4a'); [c.d.line([(14, 32), (14 + a, 24), (14 + a * 2, 29)], fill=tuple(INK), width=3) or c.d.line([(14, 32), (14 + a, 24), (14 + a * 2, 29)], fill=tuple(q), width=1) for a in (-6, -3, 4, 6)]; c.r(5, 29, 5, 4, INK); c.r(6, 30, 3, 2, drk(q, .2)); c.r(19, 28, 5, 4, INK); c.r(20, 29, 3, 2, lit(q, .1))
    s.draw('wilt', 29, 34, wilt)
    s.draw('drop', 9, 12, lambda c: (poly(c, [(4, 0), (8, 6), (8, 9), (6, 11), (2, 11), (0, 9), (0, 6)], hx('#7ac0e0')), c.r(2, 6, 2, 3, hx('#e8f8fc'))))
    for f in range(2):
        def beetle(c, f=f):
            b = hx('#f0c048'); [c.r(x + (f if i % 2 else 0), 10, 1, 4, INK) for i, x in enumerate((4, 8, 12))]; c.d.ellipse([1, 1, 14, 11], fill=tuple(INK)); c.d.ellipse([2, 2, 13, 10], fill=tuple(b)); [c.r(x, 2 + abs(x - 7) // 3, 1, 9 - abs(x - 7) // 2, INK) for x in (4, 7, 10)]; c.r(3, 3, 1, 3, lit(b, .6)); c.r(12, 3, 5, 7, INK); c.r(13, 4, 3, 5, hx('#d87a34')); c.r(15, 5, 1, 1, INK); c.r(17, 3 + f, 2, 1, INK); c.r(18, 1 + f, 1, 2, INK)
        s.draw(f'beetle{f}', 19, 14, beetle)
    s.draw('pick0', 13, 13, lambda c: (poly(c, [(2, 3), (7, 1), (12, 12), (8, 10)], hx('#f08a34')), c.r(1, 0, 5, 4, INK), c.r(2, 0, 3, 3, LEAFL)))
    s.draw('pick1', 13, 13, lambda c: (c.circle(6, 7, 5, hx('#e0483a')), c.r(4, 4, 2, 2, hx('#ffb0a0')), c.r(4, 1, 5, 2, LEAF)))
    s.draw('pick2', 13, 13, lambda c: (c.circle(6, 6, 6, hx('#86b46c')), c.circle(5, 5, 2, hx('#c8e0a0'), False), c.d.line([(6, 6), (11, 9)], fill=tuple(hx('#e8f0c8')))))
    s.draw('pick3', 13, 13, lambda c: (c.r(3, 0, 7, 12, INK), c.r(4, 1, 5, 8, hx('#f4c840')), [c.r(4 + (j % 2) * 2, 2 + j, 1, 1, hx('#ffe890')) for j in range(6)], c.r(4, 8, 5, 3, LEAFL)))
    def basket(c):
        c.r(0, 0, 44, 5, INK); c.r(1, 1, 42, 3, WOODL); c.r(1, 1, 42, 1, lit(WOODL, .4)); poly(c, [(2, 5), (41, 5), (37, 24), (6, 24)], WOOD)
        P, q = c.im.load(), tuple(c.im.getpixel((21, 14)))
        for y in range(6, 24):
            for x in range(44):
                if P[x, y] == q: P[x, y] = (*(WOODD if y % 5 == 0 else WOODL if ((x + 1) // 5 + y // 5) % 2 else WOOD)[:3], 255)
    s.draw('basket', 44, 26, basket)
    def can(c):
        k = hx('#5f8fa8'); c.d.arc([7, 0, 23, 14], 180, 360, fill=tuple(INK), width=3); c.d.arc([8, 1, 22, 13], 180, 360, fill=tuple(k), width=1); poly(c, [(8, 13), (1, 6), (0, 9), (8, 19)], k); c.r(0, 4, 4, 6, INK); c.r(1, 5, 2, 4, hx('#c8d8dc')); c.r(7, 7, 17, 16, INK); c.r(8, 8, 15, 14, k); c.r(8, 8, 15, 2, lit(k, .35)); c.r(8, 18, 15, 4, drk(k, .2)); c.r(10, 11, 2, 7, lit(k, .5)); c.d.arc([19, 8, 29, 20], 270, 90, fill=tuple(INK), width=2)
    s.draw('can', 30, 24, can)
    s.draw('shears', 20, 24, lambda c: (poly(c, [(8, 13), (3, 1), (7, 2), (11, 12)], hx('#d0dadc')), poly(c, [(11, 13), (16, 1), (12, 2), (8, 12)], hx('#a8b4b8')), c.r(4, 13, 5, 10, INK), c.r(5, 14, 3, 8, hx('#e0483a')), c.r(11, 13, 5, 10, INK), c.r(12, 14, 3, 8, hx('#e0483a')), c.r(5, 14, 1, 8, hx('#ff9a88'))))
    s.draw('trowel', 16, 24, lambda c: (poly(c, [(3, 11), (12, 11), (12, 18), (8, 23), (3, 18)], hx('#b8c4c8')), c.r(5, 13, 2, 6, hx('#ffffff')), c.r(6, 8, 4, 4, INK), c.r(7, 8, 2, 4, STEELD), c.r(5, 0, 6, 9, INK), c.r(6, 1, 4, 7, hx('#c8503e')), c.r(6, 1, 1, 7, hx('#ff9a88'))))
    def glove(c):
        g = hx('#e8b04c'); [(c.r(x, y, 5, 9, INK), c.r(x + 1, y + 1, 3, 9, g)) for x, y in ((3, 13), (7, 15), (11, 13))]; c.r(1, 6, 16, 11, INK); c.r(2, 7, 14, 10, g); c.r(15, 8, 5, 7, INK); c.r(16, 9, 3, 5, g); c.r(2, 7, 14, 1, lit(g, .5)); c.r(2, 0, 14, 7, INK); c.r(3, 1, 12, 5, hx('#5f8fa8')); c.r(3, 1, 12, 1, hx('#a8c8d8'))
    s.draw('glove', 20, 25, glove)
    return s
def plot_back():
    """Behind the diner: her fence, her barrel, and the nine beds' worth of path."""
    cv = Cv(320, 180); r = random.Random(23); grass(cv, 320, 180, 91)
    p = hx('#d8b888'); cv.r(76, 28, 176, 136, drk(p, .3)); cv.r(77, 29, 174, 134, p)
    for _ in range(260): x, y = r.randrange(78, 246), r.randrange(30, 160); cv.r(x, y, r.choice([2, 3]), 1, r.choice([lit(p, .3), drk(p, .14)]))
    [cv.r(74 + (i * 13) % 180, y, 5, 3, hx('#7fb050')) for i in range(30) for y in (27, 162)]; [cv.r(x, 26 + (i * 11) % 136, 3, 4, hx('#78a84a')) for i in range(26) for x in (75, 249)]
    # the fence along the top
    cv.r(0, 6, 320, 3, INK); cv.r(0, 7, 320, 1, hx('#e8dcc0')); cv.r(0, 16, 320, 3, INK); cv.r(0, 17, 320, 1, hx('#e8dcc0'))
    for x in range(2, 320, 11): cv.r(x, 1, 8, 23, INK); cv.r(x + 1, 3, 6, 20, hx('#f6ecd6')); cv.r(x + 2, 1, 4, 2, hx('#f6ecd6')); cv.r(x + 5, 3, 2, 20, hx('#d8c8a8')); cv.r(x + 1, 22, 6, 1, hx('#b8a888'))
    soft(cv, 0, 24, 320, 3, .22)
    # the barrel, with a tap, a downpipe and a drip tray
    cv.r(39, 24, 7, 62, INK); cv.r(40, 24, 5, 61, hx('#9ab0b4')); cv.r(40, 24, 2, 61, hx('#d0dcdc')); cv.ellipse_shadow(44, 136, 25, 6, .3); b = hx('#4f7a92')
    cv.r(22, 88, 40, 46, INK); cv.r(20, 94, 44, 34, INK); cv.r(23, 90, 38, 43, b); cv.r(21, 95, 42, 32, b); cv.r(24, 91, 6, 41, lit(b, .3)); cv.r(54, 91, 7, 41, drk(b, .24)); [(cv.r(20, y, 44, 4, INK), cv.r(21, y + 1, 42, 2, hx('#b8c4c4'))) for y in (98, 122)]
    cv.d.ellipse([22, 82, 61, 95], fill=tuple(INK)); cv.d.ellipse([24, 84, 59, 93], fill=tuple(hx('#8fc8dc'))); cv.r(32, 87, 12, 1, hx('#e8f8fc')); cv.r(44, 90, 8, 1, hx('#c8e8f0')); cv.r(39, 114, 8, 5, INK); cv.r(40, 115, 6, 3, hx('#e8b830')); cv.r(41, 111, 4, 3, INK)
    # her table with the basket's place on it, and a sign
    cv.ellipse_shadow(282, 148, 30, 6, .28); cv.r(252, 128, 60, 9, INK); cv.r(253, 129, 58, 7, WOODL); cv.r(253, 129, 58, 1, lit(WOODL, .4)); [cv.r(x, 129, 1, 7, WOODD) for x in (272, 292)]; [(cv.r(x, 137, 6, 13, INK), cv.r(x + 1, 137, 4, 12, WOOD)) for x in (256, 302)]
    cv.r(280, 40, 5, 34, INK); cv.r(281, 41, 3, 33, WOOD); cv.r(260, 34, 46, 20, INK); cv.r(261, 35, 44, 18, hx('#f6ecd6')); cv.r(261, 35, 44, 1, hx('#ffffff')); say(cv, 283, 37, 'MABEL', hx('#c8503e'), 1, True); say(cv, 283, 45, 'HANDS OFF', INK, 1, True)
    [bush(cv, x, y, k) for x, y, k in ((14, 40, 9), (66, 44, 6), (12, 162, 10), (34, 170, 7), (64, 160, 6), (300, 166, 10), (268, 172, 7), (308, 88, 7))]; [flowers(cv, r, x, y, 6) for x, y in ((20, 62), (60, 66), (52, 152), (264, 92), (296, 112), (262, 160), (120, 172), (200, 173))]
    return cv.im.convert('RGB').quantize(128, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')

# ------------------------------------------------------------------------------------------------ Catch: five boards of ordinary plant
def catch():
    s = Sheet(320); G, RED, PLATE = hx('#5a9a50'), hx('#d8402e'), hx('#e8dcc0')
    s.draw('panel', 276, 24, lambda c: (c.r(0, 0, 276, 24, INK), c.r(1, 1, 274, 22, hx('#3f7a5c')), c.r(1, 1, 274, 1, hx('#7ab090')), c.r(1, 20, 274, 3, hx('#2f5f48')), [(c.circle(x, 12, 2, STEEL)) for x in (5, 270)]))
    def body(c, y=30):   # a run of pipe across the bottom, and a bonnet on it
        c.r(0, y, 48, 14, INK); c.r(0, y + 1, 48, 12, STEEL); c.r(0, y + 1, 48, 3, lit(STEEL, .45)); c.r(0, y + 9, 48, 4, STEELD); [(c.r(x, y - 2, 6, 18, INK), c.r(x + 1, y - 1, 4, 16, hx('#b8c4c6')), c.r(x + 1, y - 1, 1, 16, hx('#ffffff'))) for x in (7, 35)]; c.r(17, y - 7, 14, 22, INK); c.r(18, y - 6, 12, 20, STEEL); c.r(18, y - 6, 4, 20, lit(STEEL, .4))
    def wheel(c, cx, cy, k, col):   # a handwheel, from in front
        c.d.ellipse([cx - 14, cy - k, cx + 14, cy + k], fill=tuple(INK)); c.d.ellipse([cx - 13, cy - k + 1, cx + 13, cy + k - 1], fill=tuple(col)); c.d.ellipse([cx - 9, cy - k + 4, cx + 9, cy + k - 4], fill=tuple(INK)); c.d.ellipse([cx - 8, cy - k + 5, cx + 8, cy + k - 5], fill=(0, 0, 0, 0)); [c.d.line([(cx, cy), (round(cx + math.cos(a) * 9), round(cy + math.sin(a) * (k - 4)))], fill=tuple(INK), width=4) for a in (-1.57, .52, 2.62)]; [c.d.line([(cx, cy), (round(cx + math.cos(a) * 9), round(cy + math.sin(a) * (k - 4)))], fill=tuple(col), width=2) for a in (-1.57, .52, 2.62)]; c.circle(cx, cy, 3, hx('#ffe6a8')); c.d.arc([cx - 12, cy - k + 2, cx + 12, cy + k - 2], 190, 290, fill=tuple(lit(col, .5)))
    def valve(open_):
        def f(c):
            body(c)
            if open_: c.r(21, 10, 6, 15, INK); c.r(22, 11, 4, 14, hx('#e8ecec')); [c.r(22, y, 4, 1, STEELD) for y in range(12, 24, 2)]; wheel(c, 24, 10, 9, RED)   # stem up, wheel off its seat
            else: wheel(c, 24, 20, 11, RED)
        return f
    s.draw('valve', 48, 48, valve(False)); s.draw('valve_open', 48, 48, valve(True))
    names = ['HALE', 'PECK', 'REYES']
    def tag(n):
        def f(c):
            y = hx('#f4c840'); c.d.line([(17, 9), (13, 0)], fill=tuple(INK), width=2); poly(c, [(8, 6), (26, 6), (33, 13), (33, 49), (1, 49), (1, 13)], y); c.r(2, 13, 31, 1, lit(y, .5)); c.circle(17, 10, 2, hx('#8a5a2c')); c.r(3, 16, 29, 9, INK); c.r(4, 17, 27, 7, RED); say(c, 18, 18, 'DANGER', hx('#fff6dc'), 1, True); say(c, 5, 28, 'BY', INK); c.r(5, 41, 25, 1, hx('#a07a20'))
            if n is None: c.r(5, 45, 14, 1, hx('#a07a20'))
            else: say(c, 17, 35, names[n], hx('#2f5a86'), 1, True); c.r(5, 45, 14, 1, hx('#a07a20'))
        return f
    [s.draw(f'tag{i}', 35, 50, tag(i)) for i in range(3)]; s.draw('tag_no', 35, 50, tag(None))
    def dose(t, hot):
        def f(c):
            b = hx('#5f8fa8'); c.r(13, 0, 10, 8, INK); c.r(14, 1, 8, 6, STEEL); c.r(1, 6, 34, 43, INK); c.r(2, 7, 32, 41, b); c.r(2, 7, 32, 2, lit(b, .45)); c.r(2, 43, 32, 5, drk(b, .22)); c.r(4, 12, 28, 17, INK); c.r(5, 13, 26, 15, hx('#c8dcb0')); say(c, 18, 16, t[1:], hx('#243a24'), 2, True); say(c, 14, 33, 'MSV', hx('#e8f4f8'), 1, True); c.circle(28, 36, 2, hot); c.r(5, 40, 14, 1, lit(b, .3))
        return f
    s.draw('dose', 36, 50, dose('0.04', hx('#5a9a50'))); s.draw('dose_hot', 36, 50, dose('0.41', hx('#5a9a50')))
    s.draw('line', 246, 18, lambda c: (c.r(0, 0, 246, 18, INK), c.r(1, 1, 244, 16, PAPER), c.r(1, 1, 244, 1, hx('#ffffff')), c.r(1, 15, 244, 1, hx('#a8c0d0')), c.r(60, 1, 1, 16, hx('#e0a0a0')), c.r(206, 1, 1, 16, hx('#d8c8a8'))))
    def gauge(c):
        c.circle(23, 23, 22, hx('#c8b070')); c.circle(23, 23, 19, hx('#fbf4e4')); P = c.im.load()
        for y in range(46):
            for x in range(46):
                dx, dy = x - 23, y - 26; d = math.hypot(dx, dy); a = math.atan2(dx, -dy)
                if 12.5 <= d <= 16.5 and abs(a) < 1.35 and P[x, y][3]: P[x, y] = tuple(G if a < .3 else hx('#e8b830') if a < .45 else RED)
        c.d.arc([3, 3, 43, 43], 190, 280, fill=tuple(hx('#fff0c0'))); say(c, 23, 34, 'BAR', hx('#6a5a48'), 1, True)
    s.draw('gauge', 47, 47, gauge); s.draw('hub', 7, 7, lambda c: (c.circle(3, 3, 3, hx('#4a3828')),))
    def breaker(on):
        def f(c):
            c.r(0, 0, 32, 50, INK); c.r(1, 1, 30, 48, hx('#8a9698')); c.r(1, 1, 30, 1, hx('#d8e0e0')); c.r(3, 3, 26, 9, INK); c.r(4, 4, 24, 7, PLATE); say(c, 16, 5, 'MCC', INK, 1, True); c.r(8, 15, 16, 31, INK); c.r(9, 16, 14, 29, hx('#3a3638'))
            y = 17 if on else 32; c.r(10, y, 12, 12, INK); c.r(11, y + 1, 10, 10, hx('#e8dcc0')); c.r(11, y + 1, 10, 2, hx('#ffffff')); c.r(11, y + 8, 10, 3, hx('#b8a888')); say(c, 16, 37, 'ON', hx('#a8f090'), 1, True) if on else say(c, 16, 20, 'OFF', hx('#c8a8a0'), 1, True)
        return f
    s.draw('breaker', 32, 50, breaker(False)); s.draw('breaker_on', 32, 50, breaker(True))
    def seal(cut_):
        def f(c):
            c.r(4, 0, 36, 18, INK); c.r(5, 1, 34, 16, STEEL); c.r(5, 1, 34, 3, lit(STEEL, .4)); c.r(20, 0, 4, 18, INK); c.r(11, 7, 5, 5, INK); c.r(28, 7, 5, 5, INK); w = hx('#e8b830')
            if cut_: c.d.line([(13, 10), (10, 22), (13, 29)], fill=tuple(INK), width=3); c.d.line([(13, 10), (10, 22), (13, 29)], fill=tuple(w), width=1); c.d.line([(30, 10), (31, 24), (24, 31)], fill=tuple(INK), width=3); c.d.line([(30, 10), (31, 24), (24, 31)], fill=tuple(w), width=1)
            else: c.d.line([(13, 10), (13, 24), (22, 31), (30, 24), (30, 10)], fill=tuple(INK), width=3); c.d.line([(13, 10), (13, 24), (22, 31), (30, 24), (30, 10)], fill=tuple(w), width=1)
            c.circle(23, 38, 9, RED); c.circle(22, 37, 6, lit(RED, .16), False); say(c, 23, 36, '291', hx('#fff6dc'), 1, True)
        return f
    s.draw('seal', 44, 48, seal(False)); s.draw('seal_cut', 44, 48, seal(True))
    def lamp(t, on):
        def f(c):
            b = {0: hx('#8a8478'), 1: hx('#f06a4a'), 2: hx('#b8604c')}[on]; c.r(0, 0, 54, 31, INK); c.r(1, 1, 52, 29, hx('#4a4440')); c.r(3, 3, 48, 25, INK); c.r(4, 4, 46, 23, b); c.r(4, 4, 46, 2, lit(b, .4)); c.r(4, 24, 46, 3, drk(b, .2)); say(c, 27, 9, t[0], INK, 1, True); say(c, 27, 17, t[1], INK, 1, True)
        return f
    [s.draw(f'lamp{i}', 54, 31, lamp(t, 0)) for i, t in enumerate((('SG 2', 'LEVEL'), ('CCW', 'FLOW'), ('RAD', 'MON')))]; s.draw('lamp_on', 54, 31, lamp(('CCW', 'FLOW'), 1)); s.draw('lamp_dim', 54, 31, lamp(('CCW', 'FLOW'), 2))
    return s
def catch_back():
    """A plant wall: block, a run of pipe at the top, a kick strip, and two lamps over the work."""
    cv = Cv(320, 180); w = hx('#8aa0a0'); r = random.Random(8); cv.r(0, 0, 320, 180, w)
    for y in range(0, 164, 14):
        cv.r(0, y, 320, 1, drk(w, .16)); cv.r(0, y + 1, 320, 1, lit(w, .1)); [cv.r(x, y, 1, 14, drk(w, .16)) for x in range((y // 14 % 2) * 18 + 4, 320, 36)]
    for _ in range(170): x, y = r.randrange(318), r.randrange(160); cv.r(x, y, 2, 1, r.choice([lit(w, .1), drk(w, .08)]))
    cv.r(0, 4, 320, 10, INK); cv.r(0, 5, 320, 8, hx('#5a9a78')); cv.r(0, 5, 320, 2, hx('#a8d0b0')); cv.r(0, 10, 320, 3, hx('#3f7a5c')); [(cv.r(x, 2, 7, 14, INK), cv.r(x + 1, 3, 5, 12, STEEL), cv.r(x + 1, 3, 1, 12, hx('#ffffff'))) for x in (8, 104, 208, 304)]
    soft(cv, 0, 14, 320, 4, .2); cv.r(0, 164, 320, 16, INK); cv.r(0, 165, 320, 15, hx('#5a5450')); [poly(cv, [(x, 179), (x + 8, 166), (x + 16, 166), (x + 8, 179)], hx('#e8b830'), None) for x in range(-8, 320, 20)]; cv.r(0, 164, 320, 1, INK)
    return cv.im.convert('RGB').quantize(96, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')

def token():
    g = hx('#d8a030'); cv = Cv(24, 24); cv.circle(12, 12, 11, INK, False); cv.circle(12, 12, 10, drk(g, .2), False); cv.circle(11, 11, 9, g, False); cv.circle(11, 11, 7, drk(g, .16), False); cv.circle(11, 11, 6, lit(g, .12), False);
    [cv.r(8 + x * 1, 8 + y, 1, 1, drk(g, .6)) for y, q in enumerate(('#.....#', '##...##', '#.#.#.#', '#..#..#', '#.....#', '#.....#')) for x, ch in enumerate(q) if ch == '#']; cv.r(5, 4, 5, 1, lit(g, .7)); cv.r(4, 5, 2, 2, lit(g, .7)); return cv.im
def card(i):
    """The cabinet out of the parlor (furnish.py), on its own, for the list of them."""
    import furnish; cv = Cv(384, 256); furnish.cab(cv, i); return cut(cv.im)
CARDS = ('catch', 'delay', 'rods', 'load', 'phys', 'pebble', 'fish', 'golf', 'bowl', 'horde', 'plot')
SHEETS = {'horde': horde, 'ways': ways, 'golf': golf, 'bowl': bowl, 'fish': fish, 'plot': plot, 'catch': catch}
PLAIN = {'bowl-back': bowl_back, 'fish-back': fish_back, 'plot-back': plot_back, 'catch-back': catch_back, 'zeds': zeds, 'crawl': crawl_sheet, 'dogs': dogs, 'token': token, **{f'card-{n}': (lambda i=i: card(i)) for i, n in enumerate(CARDS)}, **{f'golf-{i + 1}': (lambda i=i: green(i)) for i in range(5)}}                                  # pictures the game cuts up for itself
def everything():
    files, frames = {}, {}
    for n, f in SHEETS.items(): files[n], frames[n] = f().pack()
    for n, f in PLAIN.items(): files[n] = f()
    lines = ['/** Written by tools/roomkit/cabs.py. Where each picture is on its sheet: x, y, width, height. */', 'import type { Frames } from "./kit";', '', 'export const V = "?v=cabs2";', 'export const SRC = (name: string) => `/art/cabs/${name}.png${V}`;', '']
    for n, fr in frames.items(): lines.append(f'export const {n.upper()}: Frames = {{'); lines += [f'  {k}: [{", ".join(map(str, v))}],' for k, v in fr.items()]; lines += ['};', '']
    return files, '\n'.join(lines[:-1]) + '\n'
if __name__ == '__main__':
    files, code = everything(); art, ts = f'{ROOT}/public/art/cabs', f'{ROOT}/src/game/cabs/art.ts'
    if '--look' in sys.argv:
        d = sys.argv[sys.argv.index('--look') + 1]; os.makedirs(d, exist_ok=True)
        for n, im in files.items(): k = 1 if im.width >= 1000 else 4 if im.width <= 256 else 3; bg = Image.new('RGB', im.size, (96, 110, 104)); bg.paste(im, (0, 0), im if im.mode == 'RGBA' else None); bg.resize((im.width * k, im.height * k), Image.NEAREST).save(f'{d}/{n}.png')
        sys.exit(0)
    if '--check' in sys.argv:
        bad = [n for n, im in files.items() if not os.path.exists(f'{art}/{n}.png') or Image.open(f'{art}/{n}.png').convert('RGBA').tobytes() != im.convert('RGBA').tobytes()]; same = os.path.exists(ts) and open(ts).read() == code; print('pictures', 'same' if not bad else 'DIFFER: ' + ', '.join(bad), '- places', 'same' if same else 'DIFFER'); sys.exit(0 if same and not bad else 1)
    os.makedirs(art, exist_ok=True); [im.save(f'{art}/{n}.png') for n, im in files.items()]; open(ts, 'w').write(code); print(len(files), 'files', sum(os.path.getsize(f'{art}/{n}.png') for n in files) // 1024, 'KB')
