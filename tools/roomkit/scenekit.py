"""The scene painter: small painted places for the crew's flashbacks, their close scenes and their homes.

Mabel's cafe (cafe_candy.py) is the baseline, and this kit is built out of it: the same canvas class, colours,
1px #3b2318 outline round objects, light from the top-left, flat colour in steps, and the same way of lighting a
room (a shade multiplied over it, warm light screened on top). What's new is a light buffer so one painted room can
be shown at 3 a.m., at dusk or at closing time, and a memory grade for flashbacks.

A scene is 320x180 native (the game shows it at 4x on a 1280x720 screen), seen from the same 3/4 top-down angle as
the rooms: a wall strip across the top, the floor below, people at their in-game size.

    python3 tools/roomkit/social_scenes.py          # paints every scene into public/art/scenes
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cafe_candy import hx, mix, lit, shd, OL, C, text3, chair as armchair, monstera, fern, floor_lamp, pendant, counter as cafe_counter, bistro_table

REPO = os.environ.get('CC_REPO', os.getcwd())
SPR = os.environ.get('CC_SPRITES', f'{REPO}/public/art/gen/sprites')
W, H = 320, 180
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=float) / 16.0

def rgb(c): return hx(c) if isinstance(c, str) else tuple(c[:3])

GLYPH = {
    'A': "010101111101101", 'B': "110101110101110", 'C': "011100100100011", 'D': "110101101101110", 'E': "111100110100111",
    'F': "111100110100100", 'G': "011100101101011", 'H': "101101111101101", 'I': "111010010010111", 'J': "001001001101010",
    'K': "101110100110101", 'L': "100100100100111", 'M': "101111111101101", 'N': "101111111111101", 'O': "010101101101010",
    'P': "110101110100100", 'Q': "010101101110011", 'R': "110101110101101", 'S': "011100010001110", 'T': "111010010010010",
    'U': "101101101101111", 'V': "101101101101010", 'W': "101101111111101", 'X': "101101010101101", 'Y': "101101010010010",
    'Z': "111001010100111", '0': "010101101101010", '1': "010110010010111", '2': "110001010100111", '3': "110001010001110",
    '4': "101101111001001", '5': "111100110001110", '6': "011100110101010", '7': "111001010010010", '8': "010101010101010",
    '9': "010101011001110", '.': "000000000000010", ',': "000000000010100", '-': "000000111000000", '%': "101001010100101",
    ':': "000010000010000", '/': "001001010100100", "'": "010010000000000", '!': "010010010000010", '?': "110001010000010",
    '+': "000010111010000", '=': "000111000111000", '&': "010101010101011", '#': "101111101111101", ' ': "000000000000000",
}

def txt(c, x, y, s, col):
    """3x5 caps with every letter (cafe_candy's text3 has only the ones the cafe needed)."""
    for ch in s.upper():
        g = GLYPH.get(ch, GLYPH[' '])
        for i, b in enumerate(g):
            if b == '1': c.px(x + i % 3, y + i // 3, col)
        x += 4

# =====================================================================================================================
# The room: a base canvas, an emissive canvas (screens, bulbs, lit windows: not darkened), stamps sorted by their
# feet, and a light buffer.
# =====================================================================================================================
class Room:
    def __init__(s, wall=60, seed=0):
        s.c = C(W, H); s.e = C(W, H); s.wall = wall
        s.items = []; s.lights = []; s.shafts = []; s.late = []
        s.amb = (1.0, 1.0, 1.0)
        s.rnd = random.Random(seed)
    # --- things on the floor, drawn back to front by the y of their feet
    def add(s, st, x, y, foot=None, glow=None):
        s.items.append((foot if foot is not None else y + st.h, len(s.items), 'stamp', (st, x, y, glow)))
    def person(s, who, facing, cx, feet, **kw):
        s.items.append((feet, len(s.items), 'person', (who, facing, cx, feet, kw)))
    def child(s, cx, feet, shirt='#e0b030'):
        s.items.append((feet, len(s.items), 'stamp', (kid(shirt), cx - 6, feet - 27, None)))
    # --- light
    def ambient(s, col, k=1.0):
        c = rgb(col); s.amb = tuple(v / 255 * k for v in c)
    def light(s, x, y, r, col='#ffd890', k=1.0, squash=1.6):
        s.lights.append((x, y, r, rgb(col), k, squash))
    def shaft(s, poly, col='#fff0c8', k=.35):
        s.shafts.append((poly, rgb(col), k))
    def glow(s, x, y, w, h, col, a=255, top=False):
        """Something that gives its own light. Painted over later (a stamp in front of it, a window frame), it stops
        glowing there; top=True waits until the stamps are down, for a lit window in a van or candles on a table."""
        if top: s.late.append((x, y, w, h, col, a)); return
        s.e.r(x, y, w, h, col, a); s.c.r(x, y, w, h, col, a)
    def glowpx(s, x, y, col, top=False):
        s.glow(x, y, 1, 1, col, top=top)

    def compose(s):
        for foot, _, kind, it in sorted(s.items, key=lambda t: (t[0], t[1])):
            if kind == 'stamp':
                st, x, y, glow = it
                s.c.paste(st, x, y)
                if glow is not None: s.e.paste(glow, x, y)
            else:
                who, facing, cx, feet, kw = it
                im = sprite(who, facing, **kw)
                shadow(s.c, cx, feet - 1, 6, 2)
                s.c.im.alpha_composite(im, (cx - im.width // 2, feet - im.height)); s.c.p = s.c.im.load()
        s.items = []
        for (x, y, w, h, col, a) in s.late:
            s.e.r(x, y, w, h, col, a); s.c.r(x, y, w, h, col, a)
        s.late = []

    def render(s):
        s.compose()
        base = np.asarray(s.c.im.convert('RGB')).astype(float) / 255
        L = np.zeros((H, W, 3)) + np.array(s.amb)
        yy, xx = np.mgrid[0:H, 0:W]
        dith = BAYER[yy % 4, xx % 4] - .5
        for (x, y, r, col, k, sq) in s.lights:
            d = np.sqrt((xx - x) ** 2 + ((yy - y) * sq) ** 2) / r + dith * .09
            band = np.where(d < .38, 1.0, np.where(d < .66, .62, np.where(d < 1.0, .28, 0.0)))
            L += band[..., None] * (np.array(col) / 255 * k)
        for (poly, col, k) in s.shafts:
            m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(poly, fill=255)
            mk = np.asarray(m).astype(float) / 255
            L += mk[..., None] * (np.array(col) / 255 * k) * (1 + dith[..., None] * .5)
        out = np.clip(base * np.minimum(L, 1.25), 0, 1)
        em = np.asarray(s.e.im).astype(float) / 255
        # Only where the glow is still what's on top: anything painted over it since is lit like the rest.
        a = em[..., 3:4] * (np.abs(base - em[..., :3]).max(axis=-1, keepdims=True) < 1.5 / 255)
        out = out * (1 - a) + em[..., :3] * a
        return Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGB')

def shadow(c, cx, cy, rx, ry, a=80):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if ((x - cx) / (rx + .01)) ** 2 + ((y - cy) / (ry + .01)) ** 2 <= 1: c.px(x, y, '#2a1830', a)

# =====================================================================================================================
# People: the in-game sprite sheets, the player in the default look, and a few memory recolours.
# =====================================================================================================================
_spr = {}
def sprite(who, facing='down', recolor=None, flip=False):
    k = (who, facing, tuple(sorted((recolor or {}).items())), flip)
    if k in _spr: return _spr[k]
    if facing == 'down': im = Image.open(f'{SPR}/{who}_idle_32.png').convert('RGBA')
    elif facing == 'sit': im = Image.open(f'{SPR}/{who}_sit.png').convert('RGBA')
    else:
        sh = Image.open(f'{SPR}/{who}_walk4.png').convert('RGBA')
        row = 2 if facing == 'up' else 1
        col = 0 if facing in ('up', 'leftstill', 'rightstill') else 1
        im = sh.crop((col * 32, row * 64, col * 32 + 32, row * 64 + 64))
        if facing.startswith('left'): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if who == 'player': im = tint_player(im)
    if recolor:
        px_ = im.load(); m = {rgb(a): rgb(b) for a, b in recolor.items()}
        for y in range(im.height):
            for x in range(im.width):
                p = px_[x, y]
                if p[3] >= 8 and p[:3] in m: px_[x, y] = m[p[:3]] + (p[3],)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.crop(im.getbbox()); _spr[k] = im
    return im

def tint_player(im):
    """The player in the default look: scenes.tint_player, which mirrors pixel.ts recolorA6 key for key."""
    os.environ.setdefault('UI_OUT', '/tmp/cc-ui-out')
    os.environ.setdefault('ROOMS_OUT', '/tmp/cc-rooms-out')
    sys.path.insert(0, f'{REPO}/tools/artkit')
    import scenes
    return scenes.tint_player(im)

# Mabel at thirty: chestnut hair where the silver is now.
YOUNG_MABEL = {'#d6d0c6': '#8a5232', '#aaa2b0': '#5e3420', '#f6f2ea': '#b07446'}

def kid(shirt='#e0b030'):
    """A small child, about seven, facing you. Same outline and skin ramp as the crew."""
    c = C(12, 27)
    skin, sk2 = '#f5c9a0', '#dba37a'
    c.r(2, 0, 8, 3, '#5a3420'); c.r(1, 2, 10, 4, '#5a3420')                       # hair
    c.r(2, 4, 8, 7, skin); c.r(2, 4, 8, 1, '#5a3420'); c.r(9, 5, 1, 6, sk2)
    c.px(4, 7, '#2a1810'); c.px(7, 7, '#2a1810'); c.px(3, 9, '#f08878'); c.px(8, 9, '#f08878')   # eyes, cheeks
    c.r(5, 9, 2, 1, '#9a3a30')
    c.r(2, 11, 8, 7, shirt); c.r(2, 11, 8, 1, lit(shirt, .35)); c.r(8, 12, 2, 6, shd(shirt, .3))
    c.r(0, 12, 2, 5, shirt); c.r(10, 12, 2, 5, shd(shirt, .3)); c.px(0, 17, skin); c.px(11, 17, skin)
    c.r(3, 18, 6, 3, '#3e5a7a'); c.r(3, 21, 2, 3, skin); c.r(7, 21, 2, 3, skin)
    c.r(2, 24, 3, 2, '#c84040'); c.r(7, 24, 3, 2, '#c84040')
    c.outline()
    return c

# =====================================================================================================================
# Walls. Everything above `wall` is the back wall, seen face on; the trim at its foot is where the floor starts.
# =====================================================================================================================
def crown(c, wood='#6a3c24', under='#3e6f6b'):
    c.r(0, 0, W, 2, wood); c.r(0, 2, W, 1, lit(wood, .35)); c.r(0, 3, W, 1, under)

def skirting(c, wall, col='#5a321e'):
    c.r(0, wall - 3, W, 1, lit(col, .3)); c.r(0, wall - 2, W, 1, col); c.r(0, wall - 1, W, 1, '#3b2318')

def wall_paper(c, wall, a='#558f8a', b='#4c8480', sprig=True, rail=None):
    """The cafe's striped paper, with a honey wainscot under the rail (rail: y of the chair rail)."""
    rail = rail if rail is not None else wall - 16
    for x in range(W):
        col = a if (x // 5) % 2 else b
        c.r(x, 0, 1, rail, col)
    if sprig:
        for x0 in range(2, W, 10):
            for y0 in range(8 + (x0 // 10) % 2 * 6, rail - 2, 12):
                c.px(x0 + 1, y0, '#e8dcc0'); c.px(x0, y0 + 1, '#c8d8b8'); c.px(x0 + 2, y0 + 1, '#c8d8b8'); c.px(x0 + 1, y0 + 2, '#7aa890')
    crown(c)
    wainscot(c, rail, wall)

def wainscot(c, rail, wall, wood='#b06a3c'):
    c.r(0, rail, W, 1, '#fff2dc'); c.r(0, rail + 1, W, 2, '#f0dcb8'); c.r(0, rail + 3, W, 1, '#c8a878')
    c.r(0, rail + 4, W, wall - rail - 6, wood)
    ph = wall - rail - 10
    for x0 in range(4, W, 26):
        c.r(x0, rail + 6, 22, ph, shd(wood, .18)); c.r(x0, rail + 6, 22, 1, shd(wood, .35)); c.r(x0, rail + 6, 1, ph, shd(wood, .35))
        c.r(x0 + 1, rail + 5 + ph, 21, 1, lit(wood, .2)); c.r(x0 + 21, rail + 7, 1, ph - 1, lit(wood, .2))
    skirting(c, wall)

def wall_paint(c, wall, col, rail=None, lower=None, texture=0):
    """Plain painted plaster; an optional rail with a darker band under it."""
    c.r(0, 0, W, wall, col)
    rnd = random.Random(11)
    for _ in range(texture):
        x, y = rnd.randrange(W), rnd.randrange(4, wall - 4); c.px(x, y, shd(col, .06))
    if rail is not None:
        c.r(0, rail, W, wall - rail, lower or shd(col, .18))
        c.r(0, rail - 1, W, 1, lit(col, .4)); c.r(0, rail, W, 1, shd(col, .35))
    crown(c, '#5a4a3e', shd(col, .25))
    skirting(c, wall, '#4a3a30')

def wall_wood(c, wall, wood='#8a5030', board=8):
    """Vertical tongue-and-groove panelling (board room, cottage)."""
    for x in range(W):
        k = x % board
        col = lit(wood, .12) if k == 1 else shd(wood, .3) if k == 0 else wood
        c.r(x, 0, 1, wall, col)
    rnd = random.Random(5)
    for _ in range(W * wall // 60):
        x, y = rnd.randrange(W), rnd.randrange(wall); c.px(x, y, shd(wood, .12))
    crown(c, shd(wood, .4), shd(wood, .5)); skirting(c, wall, shd(wood, .45))

def wall_block(c, wall, col='#a8b4b8', courses=6):
    """Painted cinder block, the plant's walls."""
    c.r(0, 0, W, wall, col)
    for y in range(4, wall - 3, courses):
        c.r(0, y, W, 1, shd(col, .2))
        off = (y // courses) % 2 * 8
        for x in range(off, W, 16): c.r(x, y, 1, courses, shd(col, .2))
        c.r(0, y + 1, W, 1, lit(col, .15))
    crown(c, shd(col, .5), shd(col, .35)); skirting(c, wall, shd(col, .55))

def wall_brick(c, wall, col='#a85a40', mortar='#d8c0a8'):
    c.r(0, 0, W, wall, mortar)
    rnd = random.Random(9)
    for row, y in enumerate(range(3, wall - 3, 5)):
        off = (row % 2) * 6
        for x in range(-12 + off, W, 12):
            k = rnd.random()
            bc = col if k < .6 else lit(col, .12) if k < .8 else shd(col, .15)
            c.r(x + 1, y + 1, 10, 4, bc); c.r(x + 1, y + 1, 10, 1, lit(bc, .18))
    crown(c, '#4a3026', shd(col, .4)); skirting(c, wall, '#3e2a20')

def tiles(c, x, y, w, h, a='#e8e0d0', b='#d8ccb8', size=6, grout=None):
    grout = grout or shd(a, .25)
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            gx, gy = (xx - x) % size, (yy - y) % size
            if gx == 0 or gy == 0: c.px(xx, yy, grout)
            else: c.px(xx, yy, a if (((xx - x) // size) + ((yy - y) // size)) % 2 else b)
            if gx == 1 and gy == 1: c.px(xx, yy, lit(a, .4))

# =====================================================================================================================
# Floors, from `wall` down.
# =====================================================================================================================
def floor_planks(c, y0, base='#c88a50', seed=3, plank=7):
    """The cafe's warm planks, staggered seams, a nail at each end."""
    rnd = random.Random(seed)
    for row, y in enumerate(range(y0, H, plank)):
        tone = [base, lit(base, .08), shd(base, .08), mix(base, '#d8a060', .25)]
        x = -rnd.randrange(30)
        while x < W:
            ln = rnd.randrange(34, 70); col = tone[rnd.randrange(4)]
            c.r(x, y, ln, plank - 1, col)
            c.r(x, y, ln, 1, lit(col, .15))
            c.r(x, y, 1, plank - 1, shd(col, .45))
            for g in range(rnd.randrange(0, 3)):
                gx = x + rnd.randrange(4, max(5, ln - 4)); c.r(gx, y + 2 + g % 3, rnd.randrange(3, 8), 1, shd(col, .12))
            c.px(x + 2, y + 2, shd(col, .5)); c.px(x + ln - 3, y + 2, shd(col, .5))
            x += ln
        c.r(0, y + plank - 1, W, 1, shd(base, .45))

def floor_check(c, y0, a='#e8e0cc', b='#8a9488', size=12):
    for y in range(y0, H):
        for x in range(W):
            col = a if ((x // size) + ((y - y0) // size)) % 2 == 0 else b
            if (x % size == 0) or ((y - y0) % size == 0): col = shd(col, .12)
            c.px(x, y, col)
    rnd = random.Random(2)
    for _ in range(140): c.px(rnd.randrange(W), rnd.randrange(y0, H), lit(a, .3))

def floor_concrete(c, y0, base='#a8a49c', stains=8, seed=4):
    rnd = random.Random(seed)
    c.r(0, y0, W, H - y0, base)
    for _ in range(W * (H - y0) // 9):
        x, y = rnd.randrange(W), rnd.randrange(y0, H)
        c.px(x, y, lit(base, .1) if rnd.random() < .5 else shd(base, .1))
    for y in range(y0 + 40, H, 44): c.r(0, y, W, 1, shd(base, .3))
    for x in range(64, W, 96): c.r(x, y0, 1, H - y0, shd(base, .3))
    for _ in range(stains):
        x, y = rnd.randrange(20, W - 20), rnd.randrange(y0 + 10, H - 6)
        for k in range(rnd.randrange(10, 30)):
            c.px(x + rnd.randrange(-6, 7), y + rnd.randrange(-3, 4), shd(base, .2))

def floor_carpet(c, y0, col='#5a6a8a', pat=None, seed=6):
    rnd = random.Random(seed)
    c.r(0, y0, W, H - y0, col)
    for _ in range(W * (H - y0) // 5):
        c.px(rnd.randrange(W), rnd.randrange(y0, H), lit(col, .07) if rnd.random() < .5 else shd(col, .07))
    if pat:
        for y in range(y0 + 4, H, 10):
            for x in range((y // 10) % 2 * 8, W, 16):
                c.px(x, y, pat); c.px(x + 1, y, pat); c.px(x, y + 1, pat)

def floor_vinyl(c, y0, base='#c8c4b4', size=16, seed=8):
    rnd = random.Random(seed)
    c.r(0, y0, W, H - y0, base)
    for _ in range(W * (H - y0) // 6):
        c.px(rnd.randrange(W), rnd.randrange(y0, H), mix(base, rnd.choice(['#8a8478', '#e8e4d8', '#9aa098']), .5))
    for y in range(y0, H, size): c.r(0, y, W, 1, shd(base, .15))
    for x in range(0, W, size): c.r(x, y0, 1, H - y0, shd(base, .15))

def rug(c, x, y, w, h, base='#a03a40', border='#f0e0c0', motif='#e0b030', fringe=True):
    c.r(x, y, w, h, '#3b2318'); c.r(x + 1, y + 1, w - 2, h - 2, border); c.r(x + 3, y + 3, w - 6, h - 6, base)
    for yy in range(y + 7, y + h - 6, 10):
        for xx in range(x + 8 + ((yy - y) // 10) % 2 * 9, x + w - 8, 18):
            c.px(xx, yy, motif); c.px(xx - 1, yy + 1, motif); c.px(xx + 1, yy + 1, motif); c.px(xx, yy + 2, motif); c.px(xx, yy + 1, lit(base, .4))
    for xx in range(x + 2, x + w - 2, 3): c.px(xx, y + 2, shd(border, .2)); c.px(xx, y + h - 3, shd(border, .2))
    if fringe:
        for yy in range(y + 1, y + h - 1, 2): c.px(x - 1, yy, border); c.px(x + w, yy, border)

# =====================================================================================================================
# On the wall (painted straight onto the wall, not depth sorted).
# =====================================================================================================================
SKIES = {
    'night': ['#1a2040', '#1e2648', '#222c50', '#283258', '#2e3860', '#344068'],
    'predawn': ['#1e2448', '#2a2e58', '#3a3a68', '#5a4a78', '#8a6080', '#b07a80'],
    'dusk': ['#3a3a78', '#5a4a88', '#8a5a88', '#c86a70', '#e88a60', '#f4b870'],
    'evening': ['#24305a', '#2e3a66', '#3e4a74', '#5a5a80', '#7a6a88', '#9a7a8a'],
    'day': ['#a8d8ea', '#b4def0', '#c2e4f2', '#d0eaf2', '#dceee8', '#e6f0dc'],
}

def window(room, x, y, w, h, sky='night', frame='#f6e8d0', panes=2, curtains=None, sill=True, horizon='hills', glow=None):
    """A window with what's outside. Day and dusk skies glow (they light the room); night is dark glass."""
    c = room.c
    c.r(x - 3, y - 2, w + 6, h + 5, '#3b2318'); c.r(x - 2, y - 1, w + 4, h + 3, frame)
    sk = SKIES[sky]
    em = sky in ('day', 'dusk', 'predawn') if glow is None else glow
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            t = (yy - y) / max(1, h - 1) * 5 + (BAYER[yy % 4, xx % 4] - .5) * .9
            col = sk[max(0, min(5, round(t)))]
            (room.glowpx if em else c.px)(xx, yy, col)
    rnd = random.Random(x * 7 + y)
    if sky in ('night', 'evening', 'predawn'):
        for _ in range(w * h // 40):
            room.glowpx(x + rnd.randrange(w), y + rnd.randrange(max(1, h * 2 // 3)), '#e8e8f8' if rnd.random() < .6 else '#a8b0d8')
    if horizon == 'hills':
        for xx in range(x, x + w):
            hh = 2 + int(1.5 * math.sin(xx * .11) + math.sin(xx * .27 + 1))
            col = '#2a3448' if sky in ('night', 'evening') else '#4a4a6a' if sky in ('dusk', 'predawn') else '#86b09a'
            c.r(xx, y + h - hh, 1, hh, col)
    elif horizon == 'plant':
        dome(room, x + w // 2 - 4, y + h, min(16, w // 4), sky)
    elif horizon == 'street':
        for k, xx in enumerate(range(x, x + w, 9)):
            bh = 5 + (k * 7) % 9
            col = '#1a2030' if sky in ('night', 'evening') else '#6a6a80'
            c.r(xx, y + h - bh, 8, bh, col)
            if sky in ('night', 'evening'):
                for wy in range(y + h - bh + 2, y + h - 1, 3):
                    if rnd.random() < .5: room.glowpx(xx + 2 + rnd.randrange(4), wy, '#f4d080')
    for k in range(1, panes):
        c.r(x + w * k // panes, y, 1, h, frame)
    if h > 18: c.r(x, y + h // 2, w, 1, frame)
    if sill:
        c.r(x - 4, y + h + 2, w + 8, 2, lit(frame, .2)); c.r(x - 4, y + h + 4, w + 8, 1, shd(frame, .4))
    if curtains:
        for cx_ in (x - 6, x + w - 2):
            c.r(cx_, y - 3, 8, h + 4, curtains); c.r(cx_ + 2, y - 3, 1, h + 4, shd(curtains, .25)); c.r(cx_ + 5, y - 3, 1, h + 4, shd(curtains, .25))
            c.r(cx_, y - 3, 8, 1, lit(curtains, .3)); c.r(cx_ + 1, y + h * 2 // 3, 6, 2, '#e0b030')
        c.r(x - 8, y - 4, w + 16, 2, '#6a3c24')
    return em

def dome(room, cx, base, r, sky):
    """A containment dome and its little sisters on the horizon: the plant, seen from far off."""
    c = room.c
    col = '#141a2c' if sky in ('night', 'evening') else '#3a3450' if sky in ('dusk', 'predawn') else '#8a9aa8'
    c.r(cx - r - 10, base - 6, 2 * r + 26, 6, col)
    for yy in range(r):
        hw = int(math.sqrt(max(0, r * r - yy * yy)))
        c.r(cx - hw, base - 6 - yy, 2 * hw, 1, col)
    c.r(cx + r + 4, base - 16, 4, 10, col)
    if sky in ('night', 'evening', 'dusk'):
        room.glowpx(cx + r + 5, base - 17, '#f05040'); room.glowpx(cx - 6, base - 4, '#f4d080'); room.glowpx(cx + 3, base - 3, '#f4d080')

def frame_pic(c, x, y, w, h, wood='#7e4628', mat='#f6ead2', paint=None):
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, wood); c.r(x, y, w, 1, lit(wood, .3))
    c.r(x + 2, y + 2, w - 4, h - 4, mat)
    if paint: paint(c, x + 2, y + 2, w - 4, h - 4)

def photo_people(c, x, y, w, h, n=4, sky='#a8c8d8', ground='#8a9a6a', seed=1):
    """A group photo: sky, ground, a row of little people."""
    rnd = random.Random(seed)
    c.r(x, y, w, h * 2 // 3, sky); c.r(x, y + h * 2 // 3, w, h - h * 2 // 3, ground)
    for k in range(n):
        px_ = x + 1 + k * (w - 2) // n + 1
        col = rnd.choice(['#c84040', '#3e6a9a', '#e0b030', '#5a8a5a', '#f4ecd8', '#c4783a'])
        c.r(px_, y + h // 2, 2, h // 2 - 1, col); c.px(px_, y + h // 2 - 2, '#f5c9a0'); c.px(px_ + 1, y + h // 2 - 2, '#f5c9a0')
        c.px(px_, y + h // 2 - 3, rnd.choice(['#5a3420', '#2a1810', '#c8a060', '#d6d0c6']))

def clock(room, x, y, r=6, hh=3, mm=0, face='#fff8ec', rim='#c88a50', glow=False):
    c = room.c
    c.ellipse(x, y, r + 1, r + 1, '#3b2318'); c.ellipse(x, y, r, r, rim); c.ellipse(x, y, r - 1, r - 1, face)
    for a in range(0, 360, 90):
        c.px(round(x + (r - 2) * math.cos(math.radians(a))), round(y + (r - 2) * math.sin(math.radians(a))), '#6a4a32')
    am = math.radians(mm * 6 - 90); ah = math.radians((hh % 12) * 30 + mm * .5 - 90)
    c.line([(x, y), (round(x + (r - 2) * math.cos(am)), round(y + (r - 2) * math.sin(am)))], '#3b2318')
    c.line([(x, y), (round(x + (r - 3.5) * math.cos(ah)), round(y + (r - 3.5) * math.sin(ah)))], '#3b2318')
    if glow:
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                p = c.get(xx, yy)
                if p[3] and ((xx - x) ** 2 + (yy - y) ** 2) <= (r + 1) ** 2: room.e.px(xx, yy, p[:3])

def fluoro(room, x, y, w, col='#f4f8f0'):
    """A caged strip light: the plant's light."""
    c = room.c
    c.r(x - 1, y - 1, w + 2, 5, '#3b2318'); c.r(x, y, w, 3, '#8a9098')
    room.glow(x + 1, y + 1, w - 2, 1, col)
    for k in range(x + 3, x + w - 2, 5): c.r(k, y, 1, 3, '#5a6068')

def chalkboard(c, x, y, w, h, tallies=0, title=None, seed=2):
    """Mabel's wall: a mark for every catch said out loud, in fives."""
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, '#8a5a38'); c.r(x + 2, y + 2, w - 4, h - 4, '#2e3a34')
    c.r(x + 2, y + 2, w - 4, 1, '#3e4a44')
    rnd = random.Random(seed)
    for _ in range((w * h) // 30): c.px(x + 3 + rnd.randrange(w - 6), y + 3 + rnd.randrange(h - 6), '#3a4a42')   # old smudges
    ty = y + 4
    if title:
        txt(c, x + 4, ty, title, '#f4ecd8'); c.r(x + 4, ty + 6, len(title) * 4 - 1, 1, '#e8a0a8'); ty += 9
    gx, gy, n = x + 4, ty, 0
    while n < tallies and gy + 6 < y + h - 2:
        k = min(5, tallies - n)
        col = '#f4ecd8' if rnd.random() < .8 else rnd.choice(['#f8e08a', '#a8e0c8', '#e8a0a8'])
        for i in range(min(4, k)): c.r(gx + i * 2, gy + (rnd.random() < .3), 1, 5, col)
        if k == 5: c.line([(gx - 1, gy + 4), (gx + 7, gy + 1)], col)
        n += k; gx += 11
        if gx + 9 > x + w - 2: gx = x + 4; gy += 8
    c.r(x, y + h, w, 2, '#6a3c24'); c.r(x, y + h, w, 1, '#a86a3a')        # chalk ledge
    for k in range(4): c.r(x + 6 + k * 7, y + h - 1, 4, 1, ['#f4ecd8', '#f8e08a', '#f4ecd8', '#a8e0c8'][k])

def whiteboard(c, x, y, w, h, scribble=(), seed=3):
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, '#c8ccd0'); c.r(x + 1, y + 1, w - 2, h - 2, '#f6f8f6')
    c.r(x + 1, y + 1, w - 2, 1, '#ffffff')
    rnd = random.Random(seed)
    for item in scribble:
        kind = item[0]
        if kind == 'text': _, tx, ty, s, col = item; txt(c, x + tx, y + ty, s, col)
        elif kind == 'line':
            _, pts, col = item; c.line([(x + a, y + b) for a, b in pts], col)
        elif kind == 'scrawl':
            _, tx, ty, ln, col = item
            for k in range(ln): c.px(x + tx + k, y + ty + (rnd.random() < .35), col)
    c.r(x + 2, y + h + 1, w - 4, 2, '#a8acb0'); c.r(x + 6, y + h, 5, 1, '#3e6a9a'); c.r(x + 13, y + h, 5, 1, '#c84040')

def pipe_h(c, x, y, w, col='#c4643a', d=4, flanges=40):
    c.r(x, y - 1, w, d + 2, '#3b2318'); c.r(x, y, w, d, col); c.r(x, y, w, 1, lit(col, .35)); c.r(x, y + d - 1, w, 1, shd(col, .35))
    for fx in range(x + 10, x + w - 4, flanges):
        c.r(fx, y - 2, 3, d + 4, '#3b2318'); c.r(fx, y - 1, 2, d + 2, '#9aa4ac'); c.px(fx, y - 1, '#eef0f0')

def pipe_v(c, x, y, h, col='#c4643a', d=4):
    c.r(x - 1, y, d + 2, h, '#3b2318'); c.r(x, y, d, h, col); c.r(x, y, 1, h, lit(col, .35)); c.r(x + d - 1, y, 1, h, shd(col, .35))

def handwheel(c, cx, cy, r=5, col='#c84040', tag=None, tagcol='#f4ecd8', painted=False):
    """A valve handwheel face on, with its brass tag hanging off it."""
    c.ellipse(cx, cy, r + 1, r + 1, '#3b2318'); c.ellipse(cx, cy, r, r, col); c.ellipse(cx, cy, r - 2, r - 2, '#3b2318')
    c.r(cx - r + 1, cy, 2 * r - 1, 1, col); c.r(cx, cy - r + 1, 1, 2 * r - 1, col); c.ellipse(cx, cy, 1, 1, lit(col, .3))
    c.px(cx - r + 1, cy - 2, lit(col, .4)); c.px(cx - 2, cy - r + 1, lit(col, .4))
    if painted:
        for k in range(-r, r + 1, 2): c.px(cx + k, cy + r - 1, '#a8b4b8')
    if tag:
        tx, ty = cx + r - 1, cy + 2
        c.line([(tx, ty), (tx + 2, ty + 3)], '#a87a20')
        c.r(tx, ty + 3, len(tag) * 4 + 3, 8, '#3b2318'); c.r(tx + 1, ty + 4, len(tag) * 4 + 1, 6, '#e0b030')
        txt(c, tx + 2, ty + 4, tag, '#3b2318')

def pegboard(c, x, y, w, h, seed=4):
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, '#c8a070')
    for yy in range(y + 2, y + h - 1, 3):
        for xx in range(x + 2, x + w - 1, 3): c.px(xx, yy, '#9a7448')
    rnd = random.Random(seed)
    xx = x + 3
    while xx < x + w - 6:
        k = rnd.randrange(5); top = y + 3 + rnd.randrange(3)
        if k == 0:   # wrench
            c.r(xx, top + 2, 2, 12, '#9aa4ac'); c.r(xx - 1, top, 4, 3, '#9aa4ac'); c.px(xx, top, '#c8a070'); xx += 6
        elif k == 1:  # hammer
            c.r(xx + 2, top + 3, 2, 11, '#8a5030'); c.r(xx, top + 1, 6, 3, '#5a6068'); xx += 8
        elif k == 2:  # screwdriver
            c.r(xx, top + 1, 3, 6, rnd.choice(['#c84040', '#e0b030', '#3e6a9a'])); c.r(xx + 1, top + 7, 1, 7, '#c8ccd0'); xx += 5
        elif k == 3:  # pliers
            c.line([(xx, top + 1), (xx + 2, top + 7), (xx + 1, top + 13)], '#c84040'); c.line([(xx + 4, top + 1), (xx + 2, top + 7), (xx + 3, top + 13)], '#c84040'); xx += 7
        else:         # tape roll
            c.ellipse(xx + 3, top + 6, 3, 3, '#3a3a3a'); c.ellipse(xx + 3, top + 6, 1, 1, '#c8a070'); xx += 8

def lockboard(room, x, y, w, h, rows=3, cols=7, mine=None, heading=True):
    """The lockout board: a lock and a tag on every peg. mine: (row, col) left empty for yours."""
    c = room.c
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, '#f4ecd8'); c.r(x, y, w, 4, '#c04a38')
    if heading: txt(c, x + 3, y + 0, 'LOCKOUT', '#f4ecd8')
    rnd = random.Random(12)
    for r_ in range(rows):
        for k in range(cols):
            lx = x + 4 + k * (w - 8) // cols; ly = y + 7 + r_ * (h - 9) // rows
            c.r(lx + 1, ly, 2, 1, '#5a6068')
            if mine == (r_, k): continue
            col = '#c84040' if rnd.random() < .8 else rnd.choice(['#e0b030', '#3e6a9a', '#5a9a5a'])
            c.r(lx, ly + 1, 1, 2, '#9aa4ac'); c.r(lx + 3, ly + 1, 1, 2, '#9aa4ac'); c.r(lx, ly + 1, 4, 1, '#9aa4ac')
            c.r(lx - 1, ly + 3, 6, 5, '#3b2318'); c.r(lx, ly + 3, 4, 4, col); c.r(lx, ly + 3, 4, 1, lit(col, .4))
            c.r(lx + 5, ly + 4, 3, 5, '#f4ecd8'); c.px(lx + 5, ly + 4, '#c04a38')

def panel_board(room, x, y, w, h, seed=7, lit_tiles=3, color='#8aa898'):
    """The old analog boards: round meters, a strip chart, a mimic line, J-handle switches, annunciator tiles."""
    c = room.c; rnd = random.Random(seed)
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, color); c.r(x, y, w, 1, lit(color, .3))
    for sx in range(x + 40, x + w - 4, 40): c.r(sx, y, 1, h, shd(color, .3))      # section seams
    tiles_lit = set(rnd.sample(range(24), lit_tiles))
    for k in range(24):                                                          # annunciator grid, top band
        tx = x + 3 + (k % 12) * (min(w - 6, 120) // 12); ty = y + 3 + (k // 12) * 5
        if k in tiles_lit: room.glow(tx, ty, 6, 4, '#f4c060'); room.light(tx + 3, ty + 2, 14, '#f4c060', .35, 1)
        else: c.r(tx, ty, 6, 4, '#e8e4d0'); c.r(tx, ty + 3, 6, 1, '#c8c4b0')
        c.r(tx + 6, ty, 1, 4, '#3b2318')
    for mx in range(x + 132 if w > 160 else x + 6, x + w - 10, 15):              # round meters
        if w <= 160 and mx < x + 6: continue
        my = y + 7
        c.ellipse(mx + 5, my + 4, 5, 5, '#3b2318'); c.ellipse(mx + 5, my + 4, 4, 4, '#f6f2e4')
        a = math.radians(-150 + rnd.randrange(60, 120)); c.line([(mx + 5, my + 5), (round(mx + 5 + 3 * math.cos(a)), round(my + 5 + 3 * math.sin(a)))], '#c84040')
    my = y + 18
    c.r(x + 2, my, w - 4, 2, '#e0b030'); c.r(x + 2, my, w - 4, 1, '#f4d060')        # the mimic bus
    for bx in range(x + 10, x + w - 6, 22):
        c.r(bx, my - 3, 1, 8, '#e0b030'); c.r(bx - 2, my + 4, 5, 3, '#3b2318'); c.r(bx - 1, my + 5, 3, 1, '#c84040' if rnd.random() < .5 else '#5a9a5a')
    c.r(x + 6, y + h - 14, 26, 10, '#3b2318'); c.r(x + 7, y + h - 13, 24, 8, '#f6f2e4')   # strip chart
    for k in range(24): c.px(x + 7 + k, y + h - 9 + round(math.sin(k * .5 + seed) * 2), '#3e6a9a')
    for sx in range(x + 40, x + w - 8, 12):                                       # J handles
        sy = y + h - 12
        c.r(sx, sy, 6, 8, '#3b2318'); c.r(sx + 1, sy + 1, 4, 6, '#5a6068'); c.r(sx + 2, sy - 2 + rnd.randrange(2) * 6, 2, 4, '#2a2a2a')

def projector_screen(room, x, y, w, h, slide=None, glow=True):
    c = room.c
    c.r(x - 2, y - 3, w + 4, 3, '#5a6068'); c.r(x - 2, y - 3, w + 4, 1, '#9aa4ac')
    col = '#f6f8f8'
    if glow: room.glow(x, y, w, h, col)
    else: c.r(x, y, w, h, col)
    c.r(x, y + h, w, 1, '#3b2318')
    if slide: slide(room, x, y, w, h)

def fridge_drawings(c, x, y, seed=1):
    """A child's drawings, stuck on with magnets."""
    rnd = random.Random(seed)
    for k, (dx, dy) in enumerate(((0, 0), (9, 2), (2, 11), (11, 13))):
        px_, py_ = x + dx, y + dy
        c.r(px_, py_, 8, 9, '#fffaf0'); c.r(px_, py_, 8, 1, '#ffffff'); c.px(px_ + 3, py_, rnd.choice(['#c84040', '#e0b030', '#3e6a9a']))
        if k == 0:   # a van with a fishing rod
            c.r(px_ + 1, py_ + 4, 6, 3, '#e8a060'); c.px(px_ + 2, py_ + 7, '#3b2318'); c.px(px_ + 5, py_ + 7, '#3b2318'); c.line([(px_ + 2, py_ + 3), (px_ + 6, py_ + 1)], '#6a3c24')
        elif k == 1:  # a sun and a fish
            c.r(px_ + 5, py_ + 1, 2, 2, '#e0b030'); c.r(px_ + 1, py_ + 5, 4, 2, '#5a9ac8'); c.px(px_ + 5, py_ + 6, '#5a9ac8')
        elif k == 2:  # two people holding hands
            c.r(px_ + 2, py_ + 3, 1, 4, '#c84040'); c.r(px_ + 5, py_ + 4, 1, 3, '#3e6a9a'); c.r(px_ + 2, py_ + 4, 4, 1, '#3b2318')
        else:         # a house
            c.r(px_ + 2, py_ + 4, 5, 4, '#c84040'); c.line([(px_ + 1, py_ + 4), (px_ + 4, py_ + 1), (px_ + 7, py_ + 4)], '#6a3c24')

# =====================================================================================================================
# Stamps: furniture and things, each its own little canvas, outlined.
# =====================================================================================================================
def table(w, d=14, wood='#a86a3a', h=10, cloth=None):
    """A table seen from above and in front: the top, its front edge, the legs."""
    c = C(w, d + h + 2)
    top = cloth or wood
    c.r(0, 0, w, d, top); c.r(0, 0, w, 1, lit(top, .3)); c.r(0, d - 1, w, 1, shd(top, .2))
    if not cloth:
        for x in range(5, w - 2, 11): c.r(x, 1, 1, d - 2, shd(wood, .1))
    c.r(0, d, w, 2, shd(wood, .3))
    if cloth:
        c.r(0, d, w, 4, shd(cloth, .12))
        for x in range(1, w, 3): c.px(x, d + 4, shd(cloth, .25))
    c.r(1, d + 2, 2, h, shd(wood, .4)); c.r(w - 3, d + 2, 2, h, shd(wood, .4))
    c.outline()
    return c

def dchair(col='#8a5030', cushion=None):
    """A wooden chair facing you (back behind whoever sits on it), in two parts like the cafe's armchairs."""
    back = C(16, 22)
    back.r(1, 0, 14, 3, col); back.r(1, 0, 14, 1, lit(col, .35))
    for x in (2, 6, 9, 13): back.r(x, 3, 1, 8, shd(col, .15))
    back.r(1, 3, 1, 9, col); back.r(14, 3, 1, 9, shd(col, .25))
    seatc = cushion or lit(col, .1)
    back.r(1, 11, 14, 9, seatc); back.r(1, 11, 14, 1, lit(seatc, .2))
    back.outline()
    seat = C(16, 9)
    seat.r(0, 0, 16, 3, seatc); seat.r(0, 0, 16, 1, lit(seatc, .3)); seat.r(0, 3, 16, 1, shd(col, .3))
    seat.r(1, 4, 2, 5, shd(col, .35)); seat.r(13, 4, 2, 5, shd(col, .35))
    seat.outline()
    return back, seat

def chair_back(col='#8a5030'):
    """A chair seen from behind (pushed in at the near side of a table)."""
    c = C(16, 18)
    c.r(1, 0, 14, 12, col); c.r(1, 0, 14, 2, lit(col, .3)); c.r(3, 3, 10, 7, shd(col, .15)); c.r(13, 2, 2, 10, shd(col, .3))
    c.r(2, 12, 2, 6, shd(col, .4)); c.r(12, 12, 2, 6, shd(col, .4))
    c.outline()
    return c

def office_chair(col='#3a4a5a'):
    c = C(16, 24)
    c.r(2, 0, 12, 11, col); c.r(2, 0, 12, 1, lit(col, .3)); c.r(12, 1, 2, 10, shd(col, .3))
    c.r(1, 11, 14, 5, lit(col, .08)); c.r(1, 11, 14, 1, lit(col, .3))
    c.r(7, 16, 2, 4, '#5a6068'); c.r(2, 20, 12, 1, '#5a6068')
    for x in (1, 7, 13): c.r(x, 21, 2, 2, '#2a2a2a')
    c.outline()
    return c

def sofa(w=64, col='#5a7a9a', cushions=2):
    """A sofa facing you, in two parts: the back (behind whoever sits) and the seat front."""
    base, L, D = rgb(col), lit(col, .3), shd(col, .35)
    back = C(w, 24)
    back.r(4, 0, w - 8, 12, base); back.r(4, 0, w - 8, 2, L)
    for k in range(cushions):
        cx = 6 + k * (w - 12) // cushions
        back.r(cx, 3, (w - 12) // cushions - 2, 8, lit(col, .08)); back.r(cx + (w - 12) // cushions - 3, 3, 1, 8, D)
    back.r(4, 12, w - 8, 12, mix(base, '#fff0c8', .08)); back.r(4, 12, w - 8, 2, D)
    back.r(0, 6, 5, 18, base); back.r(w - 5, 6, 5, 18, D); back.r(0, 6, 5, 2, L); back.r(w - 5, 6, 5, 2, base)
    back.outline()
    seat = C(w, 11)
    seat.r(0, 0, w, 5, base); seat.r(0, 0, w, 1, L); seat.r(0, 5, w, 3, D)
    seat.r(2, 8, 3, 3, '#4a2c1a'); seat.r(w - 5, 8, 3, 3, '#4a2c1a')
    seat.outline()
    return back, seat

def bookshelf(w=40, h=52, wood='#7e4628', seed=1, full=1.0):
    c = C(w, h)
    rnd = random.Random(seed)
    c.r(0, 0, w, h, wood); c.r(0, 0, w, 2, lit(wood, .3)); c.r(w - 2, 0, 2, h, shd(wood, .3))
    shelves = list(range(3, h - 6, 12))
    for sy in shelves:
        c.r(2, sy, w - 4, 10, shd(wood, .45))
        x = 3
        while x < w - 4:
            if rnd.random() > full: x += rnd.randrange(3, 7); continue
            bw = rnd.randrange(2, 4); bh = rnd.randrange(6, 10)
            col = rnd.choice(['#c84040', '#3e6a9a', '#e0b030', '#5a8a5a', '#f4ecd8', '#8a4a7a', '#c4783a', '#4a5a6a'])
            if rnd.random() < .12 and x + 9 < w - 4:      # a little stack lying down
                for k in range(3): c.r(x, sy + 9 - (k + 1) * 2, 8, 2, rnd.choice(['#c84040', '#3e6a9a', '#e0b030', '#f4ecd8']));
                x += 9; continue
            c.r(x, sy + 10 - bh, bw, bh, col); c.r(x, sy + 10 - bh, 1, bh, lit(col, .3))
            x += bw
        c.r(2, sy + 10, w - 4, 2, wood); c.r(2, sy + 10, w - 4, 1, lit(wood, .2))
    c.outline()
    return c

def cabinet(w=30, h=30, col='#7e4628', drawers=3, top=None):
    c = C(w, h)
    c.r(0, 0, w, 6, top or lit(col, .15)); c.r(0, 0, w, 1, lit(top or col, .35))
    c.r(0, 6, w, h - 6, col)
    dh = (h - 8) // drawers
    for k in range(drawers):
        y = 7 + k * dh
        c.r(2, y, w - 4, dh - 1, shd(col, .12)); c.r(2, y, w - 4, 1, lit(col, .2)); c.r(w // 2 - 2, y + dh // 2 - 1, 4, 1, '#e0b030')
    c.outline()
    return c

def fridge(col='#e8e4dc', drawings=False):
    c = C(26, 54)
    c.r(0, 0, 26, 54, col); c.r(0, 0, 26, 2, lit(col, .4)); c.r(23, 0, 3, 54, shd(col, .2))
    c.r(0, 18, 26, 1, shd(col, .35)); c.r(3, 6, 1, 9, '#9aa4ac'); c.r(3, 22, 1, 14, '#9aa4ac')
    if drawings: fridge_drawings(c, 7, 22)
    c.r(2, 52, 3, 2, '#3a3a3a'); c.r(21, 52, 3, 2, '#3a3a3a')
    c.outline()
    return c

def stove(kettle='#c4783a', col='#e8dcc0', aga=False):
    c = C(36, 40)
    c.r(0, 8, 36, 8, col); c.r(0, 8, 36, 1, lit(col, .3))
    for bx in (8, 26):
        c.ellipse(bx, 12, 5, 2, '#3a3a3a'); c.ellipse(bx, 12, 3, 1, '#5a5a5a')
    c.r(0, 16, 36, 24, shd(col, .08))
    if aga:
        c.r(3, 19, 13, 9, shd(col, .25)); c.r(20, 19, 13, 9, shd(col, .25)); c.r(3, 30, 13, 8, shd(col, .25)); c.r(20, 30, 13, 8, shd(col, .25))
        for x in (5, 22): c.r(x, 22, 9, 1, '#c8ccd0'); c.r(x, 33, 9, 1, '#c8ccd0')
    else:
        c.r(3, 20, 30, 16, '#3a3a3a'); c.r(4, 21, 28, 14, '#5a5048'); c.r(4, 21, 28, 1, '#7a7068'); c.r(6, 18, 24, 1, '#c8ccd0')
    if kettle:
        kx, ky = 2, 0
        c.ellipse(kx + 6, ky + 7, 6, 5, kettle); c.ellipse(kx + 5, ky + 5, 3, 2, lit(kettle, .4)); c.r(kx + 4, ky, 4, 2, shd(kettle, .4))
        for i, (dx, dy) in enumerate(((12, 6), (13, 5), (14, 4))): c.px(kx + dx, ky + dy, kettle)
    c.outline()
    return c

def kcounter(w=60, col='#e8dcc0', top='#c8a070', sink=False, items=()):
    c = C(w, 34)
    c.r(0, 6, w, 7, top); c.r(0, 6, w, 1, lit(top, .35))
    if sink: c.r(w // 2 - 9, 7, 18, 5, '#9aa4ac'); c.r(w // 2 - 8, 8, 16, 3, '#6a7480'); c.r(w // 2 - 1, 3, 2, 5, '#c8ccd0')
    c.r(0, 13, w, 21, col)
    for x0 in range(2, w - 8, 15):
        c.r(x0, 15, 13, 17, shd(col, .08)); c.r(x0, 15, 13, 1, lit(col, .2)); c.r(x0 + 10, 21, 1, 4, '#9aa4ac')
    c.r(0, 31, w, 3, shd(col, .35))
    for it in items: it(c)
    c.outline()
    return c

def lockers(n=6, open_i=None, col='#6a8aa0', names=True, seed=3):
    """A bank of lockers face on (they stand against the back wall)."""
    lw = 13
    c = C(n * lw + 1, 58)
    rnd = random.Random(seed)
    c.r(0, 0, n * lw + 1, 3, shd(col, .2)); c.r(0, 0, n * lw + 1, 1, lit(col, .2))
    for k in range(n):
        x = k * lw
        if k == open_i:
            c.r(x + 1, 3, lw - 1, 53, '#2a2a34'); c.r(x + 2, 6, lw - 3, 1, '#4a4a54'); c.r(x + 3, 7, 1, 3, '#7a7a84')
            c.r(x + 2, 30, lw - 3, 1, '#4a4a54')
            continue
        c.r(x + 1, 3, lw - 1, 53, col); c.r(x + 1, 3, 1, 53, lit(col, .25)); c.r(x + lw - 1, 3, 1, 53, shd(col, .3))
        for vy in (6, 8, 10): c.r(x + 3, vy, lw - 5, 1, shd(col, .35))
        c.r(x + lw - 4, 24, 2, 5, '#c8ccd0')
        if names: c.r(x + 3, 14, lw - 5, 3, '#f4ecd8'); c.r(x + 4, 15, rnd.randrange(3, lw - 6), 1, '#6a5a4a')
    c.r(0, 56, n * lw + 1, 2, shd(col, .5))
    c.outline()
    return c

def locker_door(col='#6a8aa0'):
    """The open door, swung toward you."""
    c = C(8, 54)
    c.r(0, 0, 8, 54, shd(col, .1)); c.r(0, 0, 8, 1, lit(col, .2)); c.r(7, 0, 1, 54, shd(col, .35))
    for vy in (4, 6, 8): c.r(2, vy, 4, 1, shd(col, .35))
    c.outline()
    return c

def bench(w=60, wood='#c88a50', legs='#5a6068'):
    c = C(w, 14)
    for k, y in enumerate((0, 3)):
        c.r(0, y, w, 3, wood if k == 0 else shd(wood, .08)); c.r(0, y, w, 1, lit(wood, .3))
    c.r(0, 6, w, 1, shd(wood, .4))
    c.r(3, 7, 2, 7, legs); c.r(w - 5, 7, 2, 7, legs)
    c.outline()
    return c

def paper_bag(items=('#f4ecd8', '#3e6a9a')):
    c = C(14, 18)
    for k, col in enumerate(items): c.r(2 + k * 5, 0 + k, 4, 6, col); c.r(2 + k * 5, 0 + k, 4, 1, lit(col, .3))
    c.r(0, 4, 14, 14, '#c8a070'); c.r(0, 4, 14, 1, '#e8c898'); c.r(11, 5, 3, 13, '#a88050'); c.r(0, 6, 14, 1, '#a88050')
    c.outline()
    return c

def workbench(w=70, wood='#a86a3a', vice=True, items=()):
    c = C(w, 34)
    c.r(0, 8, w, 9, wood); c.r(0, 8, w, 1, lit(wood, .35))
    for x in range(4, w, 9): c.r(x, 9, 1, 8, shd(wood, .1))
    c.r(0, 17, w, 3, shd(wood, .3))
    c.r(2, 20, 3, 14, shd(wood, .45)); c.r(w - 5, 20, 3, 14, shd(wood, .45)); c.r(2, 28, w - 4, 2, shd(wood, .35))
    if vice: c.r(w - 16, 2, 12, 7, '#3e6a9a'); c.r(w - 16, 2, 12, 1, '#6a9ac8'); c.r(w - 19, 5, 4, 1, '#c8ccd0')
    for it in items: it(c)
    c.outline()
    return c

def stool(col='#c84040'):
    c = C(12, 18)
    c.ellipse(6, 3, 6, 3, col); c.ellipse(5, 2, 3, 1, lit(col, .3))
    c.r(2, 6, 1, 12, '#9aa4ac'); c.r(9, 6, 1, 12, '#9aa4ac'); c.r(2, 12, 8, 1, '#9aa4ac')
    c.outline()
    return c

def desk(w=70, wood='#c8a070', drawers=True):
    c = C(w, 30)
    c.r(0, 0, w, 12, wood); c.r(0, 0, w, 1, lit(wood, .35)); c.r(0, 12, w, 3, shd(wood, .3))
    if drawers:
        c.r(w - 22, 15, 20, 15, shd(wood, .1)); c.r(w - 22, 15, 20, 1, lit(wood, .15))
        for y in (20, 25): c.r(w - 22, y, 20, 1, shd(wood, .3))
        for y in (17, 22, 27): c.r(w - 13, y, 3, 1, '#9aa4ac')
    c.r(2, 15, 3, 15, shd(wood, .4))
    c.outline()
    return c

def monitor(room, x, y, w=22, h=14, screen=None, col='#2a2e34'):
    """A monitor standing on a desk, its screen lit (emissive)."""
    c = room.c
    c.r(x - 1, y - 1, w + 2, h + 2, '#3b2318'); c.r(x, y, w, h, col)
    room.glow(x + 1, y + 1, w - 2, h - 2, '#1a2a3a')
    if screen: screen(room, x + 1, y + 1, w - 2, h - 2)
    c.r(x + w // 2 - 2, y + h + 1, 4, 3, col); c.r(x + w // 2 - 5, y + h + 4, 10, 1, col)

def core_map(room, x, y, w, h, seed=2):
    """A quarter-core loading map on a screen: an octagon of coloured assemblies."""
    rnd = random.Random(seed)
    n = 7; cs = min(w, h) // n
    pal = ['#5a9ac8', '#7ab88a', '#e0b030', '#e88a60', '#c84040']
    for j in range(n):
        for i in range(n):
            if (i + j < 2) or (i + (n - 1 - j) < 2) or ((n - 1 - i) + j < 2) or ((n - 1 - i) + (n - 1 - j) < 2): continue
            room.glow(x + 1 + i * cs, y + 1 + j * cs, cs - 1, cs - 1, pal[rnd.randrange(5)])

def lamp_desk(room, x, y, on=True):
    """A desk lamp; its bulb glows and throws a pool (the pool is the caller's room.light)."""
    c = room.c
    c.r(x, y + 14, 8, 2, '#2a2a2a'); c.r(x + 3, y + 5, 1, 9, '#3a3a3a'); c.line([(x + 3, y + 5), (x + 7, y + 1)], '#3a3a3a')
    c.r(x + 5, y - 2, 8, 4, '#3e6a5a'); c.r(x + 5, y - 2, 8, 1, '#6a9a8a')
    if on: room.glow(x + 6, y + 2, 6, 1, '#fff0c0')

def mug(c, x, y, col='#f4ecd8', steam=False):
    c.r(x, y, 4, 4, '#3b2318'); c.r(x + 1, y + 1, 2, 3, col); c.r(x + 1, y + 1, 2, 1, '#5a3420'); c.px(x + 4, y + 1, '#3b2318'); c.px(x + 4, y + 2, '#3b2318')
    if steam:
        for k in range(4): c.px(x + 1 + (k % 2), y - 2 - k, '#fff8ec', 120)

def long_table(w=150, d=26, wood='#6a3c24', polish=True):
    c = C(w, d + 12)
    c.r(0, 0, w, d, wood); c.r(0, 0, w, 1, lit(wood, .35))
    if polish:
        for x in range(10, w - 10, 37): c.r(x, 3, 14, 1, lit(wood, .22)); c.r(x + 4, 5, 6, 1, lit(wood, .15))
    c.r(0, d, w, 3, shd(wood, .35))
    for x in (4, w // 2 - 2, w - 8): c.r(x, d + 3, 4, 9, shd(wood, .5))
    c.outline()
    return c

def nameplate(c, x, y, txt=''):
    c.r(x, y, 14, 4, '#3b2318'); c.r(x + 1, y, 12, 3, '#e0b030'); c.r(x + 1, y, 12, 1, '#f4d060')
    if txt: c.r(x + 3, y + 1, len(txt), 1, '#6a4a20')

def carafe(c, x, y):
    c.r(x, y, 5, 8, '#3b2318'); c.r(x + 1, y + 1, 3, 6, '#c8e8f0'); c.px(x + 1, y + 2, '#ffffff'); c.r(x + 1, y + 4, 3, 3, '#a8d0e0')

def console_old(w=150, col='#8aa898'):
    """The old control room's benchboard, face on: a sloped top crowded with switches and lamps, a writing shelf,
    the front panels."""
    c = C(w, 36)
    top = lit(col, .12)
    c.r(0, 0, w, 15, top); c.r(0, 0, w, 1, lit(col, .4)); c.r(0, 14, w, 1, shd(col, .2))
    rnd = random.Random(8)
    for x0 in range(4, w - 8, 34):                                            # groups of controls
        c.r(x0, 2, 30, 11, shd(col, .08)); c.r(x0, 2, 30, 1, shd(col, .25))
        for k in range(6):
            x = x0 + 2 + k * 5
            c.r(x, 4, 3, 3, '#3b2318'); c.r(x + 1, 4 + rnd.randrange(2), 1, 2, rnd.choice(['#c84040', '#5a9a5a', '#e8e4d0', '#2a2a2a']))
            c.px(x + 1, 9, rnd.choice(['#c84040', '#5a9a5a', '#f4d060', '#e8e4d0'])); c.px(x + 1, 11, '#3b2318')
    c.r(0, 15, w, 4, '#e0d8c0'); c.r(0, 15, w, 1, '#f6f0e0'); c.r(0, 18, w, 1, '#a8a088')   # the writing shelf
    front = shd(col, .22)
    c.r(0, 19, w, 17, front)
    for x0 in range(4, w - 10, 30):
        c.r(x0, 21, 24, 12, shd(col, .3)); c.r(x0, 21, 24, 1, shd(col, .4)); c.r(x0 + 1, 32, 23, 1, lit(front, .15))
    c.r(0, 34, w, 2, shd(col, .5))
    c.outline()
    return c

def phone_old(c, x, y, col='#2a2a2a'):
    c.r(x, y + 2, 10, 5, col); c.r(x - 1, y, 12, 3, col); c.r(x, y, 10, 1, '#5a5a5a'); c.ellipse(x + 5, y + 4, 2, 2, '#e8e4d0')
    c.line([(x + 10, y + 5), (x + 13, y + 8), (x + 16, y + 6)], '#3a3a3a')

def logbook(c, x, y, open_=True):
    c.r(x, y, 16, 7, '#3b2318'); c.r(x + 1, y + 1, 14, 5, '#f6f2e4'); c.r(x + 8, y + 1, 1, 5, '#c8c4b0')
    for k in range(3): c.r(x + 2, y + 2 + k, 5, 1, '#8a8478'); c.r(x + 10, y + 2 + k, 4, 1, '#8a8478')

def kettle_dented(c, x, y, col='#c4783a', steam=True):
    """The control room kettle, on its hot plate, with the dent in the lid."""
    c.r(x - 2, y + 11, 18, 3, '#3b2318'); c.r(x - 1, y + 11, 16, 2, '#5a5a5a'); c.r(x + 3, y + 13, 1, 1, '#c84040')
    c.ellipse(x + 7, y + 7, 7, 5, '#3b2318'); c.ellipse(x + 7, y + 7, 6, 4, col); c.ellipse(x + 5, y + 5, 3, 2, lit(col, .4)); c.px(x + 4, y + 4, '#fff0c8')
    c.r(x + 5, y, 5, 2, shd(col, .4)); c.r(x + 6, y - 1, 3, 1, '#2a1c14'); c.px(x + 8, y, lit(col, .3)); c.px(x + 9, y + 1, '#3b2318')   # the dent
    for (dx, dy) in ((13, 6), (14, 5), (15, 4), (16, 3)): c.px(x + dx, y + dy, col); c.px(x + dx, y + dy + 1, shd(col, .4))
    c.line([(x + 1, y + 3), (x + 2, y - 3), (x + 7, y - 5), (x + 12, y - 3), (x + 13, y + 3)], '#2a1c14')
    if steam:
        for k, (dx, dy) in enumerate(((17, 1), (18, -1), (17, -3), (18, -5), (19, -7), (18, -9))):
            c.px(x + dx, y + dy, '#fff8ec', 200 - k * 25)

def van(col='#f6e2c4', stripe='#3a6460'):
    """Elena's van, side on and a little from above: the roof, the side, the wheels, windows to see into."""
    w, h = 104, 54
    c = C(w, h)
    c.r(6, 0, w - 18, 10, lit(col, .12)); c.r(6, 0, w - 18, 1, lit(col, .35))            # the roof
    for x in range(14, w - 18, 14): c.r(x, 2, 8, 6, shd(col, .08))
    c.r(2, 10, w - 6, 32, col); c.r(2, 10, w - 6, 1, lit(col, .3))
    c.r(w - 18, 4, 14, 6, col); c.line([(w - 18, 4), (w - 4, 12)], shd(col, .3))           # the cab slopes
    c.r(2, 34, w - 6, 3, stripe); c.r(2, 37, w - 6, 5, shd(col, .15))
    c.r(8, 14, 20, 12, '#3b2318'); c.r(54, 14, 18, 12, '#3b2318'); c.r(w - 24, 12, 18, 14, '#3b2318')   # windows (dark)
    c.r(36, 12, 1, 26, shd(col, .35)); c.r(76, 12, 1, 26, shd(col, .35))
    for wx in (14, w - 30):
        c.ellipse(wx + 7, 45, 8, 8, '#3b2318'); c.ellipse(wx + 7, 45, 6, 6, '#2a2a2a'); c.ellipse(wx + 7, 45, 3, 3, '#8a8a8a')
    c.r(w - 5, 30, 3, 3, '#e0c860')
    c.outline()
    return c

def lamp_post(h=70):
    c = C(18, h)
    c.r(8, 6, 2, h - 8, '#4a5058'); c.r(8, 6, 1, h - 8, '#6a7078'); c.r(4, h - 3, 10, 3, '#4a5058')
    c.r(2, 2, 14, 4, '#4a5058'); c.r(4, 0, 10, 2, '#4a5058')
    c.outline()
    return c

def boots(big=True, col='#5a4030', mud=True):
    w = 18 if big else 8
    c = C(w + 2, 14 if big else 7)
    for k in range(2):
        x = k * (w // 2 + 1)
        bw = w // 2 - 1
        hh = 12 if big else 6
        c.r(x, 0, bw - 2, hh - 3, col); c.r(x, hh - 3, bw, 3, shd(col, .2)); c.r(x, 0, bw - 2, 1, lit(col, .3))
        if mud: c.r(x, hh - 2, bw, 1, '#7a6a4a'); c.px(x + 1, hh - 4, '#7a6a4a')
    c.outline()
    return c

def moving_box(w=22, h=16, label=None, taped=True):
    c = C(w, h)
    c.r(0, 0, w, 5, '#d8b080'); c.r(0, 0, w, 1, '#ecc898'); c.r(0, 5, w, h - 5, '#c89a68'); c.r(w - 3, 5, 3, h - 5, '#a87a48')
    if taped: c.r(w // 2 - 1, 0, 3, 5, '#e8dcc0'); c.r(w // 2 - 1, 5, 3, 3, '#e8dcc0')
    if label: txt(c, 2, 8, label, '#3b2318')
    c.outline()
    return c

def tv(w=34, on=False):
    c = C(w, 30)
    c.r(0, 0, w, 20, '#2a2a2e'); c.r(1, 1, w - 2, 18, '#1a1e24'); c.r(2, 2, 6, 1, '#3a4048')
    c.r(w // 2 - 1, 20, 2, 3, '#2a2a2e')
    c.r(0, 23, w, 7, '#8a5030'); c.r(0, 23, w, 1, '#b07a4c'); c.r(2, 25, w - 4, 4, '#6a3c24')
    c.outline()
    return c

def bowling_ball(c, x, y, col='#3e6a9a'):
    c.ellipse(x + 3, y + 3, 3, 3, col); c.px(x + 2, y + 2, lit(col, .5)); c.px(x + 3, y + 1, '#2a1810'); c.px(x + 4, y + 2, '#2a1810')

def pins(n=10):
    """A rack of pins from above-front: four rows."""
    c = C(34, 22)
    rows = [4, 3, 2, 1]
    for r_, k in enumerate(rows):
        for i in range(k):
            x = 17 - k * 4 + i * 8; y = r_ * 4
            c.r(x, y, 4, 9, '#f6f2ea'); c.r(x, y + 2, 4, 1, '#c84040'); c.r(x + 3, y, 1, 9, '#d8d0c6')
    c.outline()
    return c

def bike_upside(col='#3e8ac8'):
    """A kid's bike, upside down on the bench, being fixed."""
    c = C(40, 24)
    for wx in (2, 26):
        c.ellipse(wx + 6, 7, 7, 7, '#2a2a2a'); c.ellipse(wx + 6, 7, 5, 5, '#c8a070', 0); c.ellipse(wx + 6, 7, 1, 1, '#9aa4ac')
        for a in range(0, 360, 45): c.px(round(wx + 6 + 4 * math.cos(math.radians(a))), round(7 + 4 * math.sin(math.radians(a))), '#9aa4ac')
    c.line([(8, 7), (20, 16), (32, 7)], col); c.line([(8, 7), (22, 7)], col); c.line([(20, 16), (22, 7)], col)
    c.r(18, 17, 6, 3, '#2a2a2a'); c.r(30, 14, 2, 6, col); c.r(27, 20, 8, 2, '#c84040')
    c.outline()
    return c

def plant_small(col='#c4643a', seed=1):
    c = C(16, 20)
    rnd = random.Random(seed)
    for _ in range(14):
        a = rnd.uniform(-2.6, -.5); ln = rnd.randrange(4, 9)
        for j in range(ln): c.px(round(8 + math.cos(a) * j), round(10 + math.sin(a) * j), '#58a05a' if j < ln - 2 else '#8cc870')
    c.r(3, 10, 10, 9, col); c.r(3, 10, 10, 2, lit(col, .3)); c.r(10, 12, 3, 7, shd(col, .3))
    c.outline()
    return c

def binders(w=34, h=40, seed=5):
    """Procedure binders on a steel shelf: fat spines, white labels."""
    c = C(w, h)
    rnd = random.Random(seed)
    c.r(0, 0, w, h, '#7a8288'); c.r(0, 0, w, 1, '#a8b0b4'); c.r(w - 2, 0, 2, h, '#5a6268')
    for sy in range(2, h - 8, 13):
        c.r(2, sy, w - 4, 11, '#3a4046')
        x = 3
        while x < w - 6:
            bw = rnd.randrange(4, 6); col = rnd.choice(['#2e4a7a', '#7a2e2e', '#2e5a3a', '#e8e4d0', '#2e4a7a'])
            c.r(x, sy + 1, bw, 10, col); c.r(x, sy + 1, 1, 10, lit(col, .25)); c.r(x + 1, sy + 3, bw - 2, 2, '#f4f0e4')
            x += bw + (1 if rnd.random() < .3 else 0)
        c.r(2, sy + 11, w - 4, 2, '#9aa2a8')
    c.outline()
    return c

def coat_rack(coat='#3e5a7a'):
    c = C(16, 56)
    c.r(7, 4, 2, 50, '#6a3c24'); c.r(3, 53, 10, 3, '#6a3c24'); c.r(4, 2, 8, 2, '#6a3c24')
    c.r(2, 6, 12, 24, coat); c.r(2, 6, 12, 2, lit(coat, .3)); c.r(11, 8, 3, 22, shd(coat, .3)); c.r(7, 8, 1, 18, shd(coat, .4))
    c.outline()
    return c

# =====================================================================================================================
# Grades.
# =====================================================================================================================
SEPIA = ['#1c120c', '#281a12', '#362318', '#462e1f', '#583a27', '#6c4830', '#82583a', '#986a46', '#ae7e54', '#c49464', '#d6aa78', '#e4c08e', '#f0d4a6', '#f8e6c4']

def grade_memory(img, warmth=.16, vig=.5, dither=.0):
    """A memory: the scene's light kept, its colour pressed into warm sepia steps (dithered), a faint trace of the
    real colour, darker at the edges like an old print."""
    a = np.asarray(img.convert('RGB')).astype(float) / 255
    lum = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
    yy, xx = np.mgrid[0:H, 0:W]
    dx, dy = (xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)
    rr = np.sqrt(dx * dx * .8 + dy * dy)
    lum = lum * (1 - vig * np.clip(rr - .55, 0, 1) ** 1.3)
    n = len(SEPIA)
    idx = np.clip(np.round(lum * 1.08 * (n - 1) + (BAYER[yy % 4, xx % 4] - .5) * dither), 0, n - 1).astype(int)
    pal = np.array([hx(c) for c in SEPIA], dtype=float) / 255
    out = pal[idx] * (1 - warmth) + a * warmth * (pal[idx].mean(axis=-1, keepdims=True) / np.maximum(a.mean(axis=-1, keepdims=True), .05)).clip(0, 1.2)
    # A thin worn border, like a photo's edge.
    out[0, :] = out[-1, :] = out[:, 0] = out[:, -1] = pal[1]
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGB')

def grade_evening(img, k=.0):
    return img

def save(img, path, scale_preview=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    if scale_preview:
        img.resize((W * scale_preview, H * scale_preview), Image.NEAREST).save(path.replace('.png', f'-{scale_preview}x.png'))
