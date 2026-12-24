"""The five go-karts at the fairground (out-track), seen from every part of the track.

Each is a handful of boxes and wheels in feet, turned to the way it's heading at that point of the lap and drawn at the
size it would be there. No two are the same shape. Writes the sheet the motion uses (public/art/scenes/karts.png, one
row a kart, one column a place on the lap) and where those places are (src/game/motion/karts.json).

    python3 tools/roomkit/karts.py
"""
import json, math, os
import numpy as np
import cairocffi as cairo
from PIL import Image

CELL = (44, 32)                         # the wheels meet the ground at (22, 26) of a cell
FOOT = (22, 26)
PITCH = .42                             # how squashed the ground is: a circle on it is this much as deep as it's wide
UP = math.sqrt(1 - PITCH ** 2)
EVERY, STEP = 3, 1 / 12                 # a new drawing every third picture, a place for every one
FAST, BEND = 17.0, 12.0                 # feet a second on the straights and round the bend

# the track's two edges (tools/roomkit/outings.py draws the same ones)
def edge(t, cx, cy, rx, ry):            # 0 to 1 the far straight, 1 to 2 the turn, 2 to 3 back along the near one
    if t < 1: return -12 + (cx + 12) * t, cy - ry
    if t < 2: a = (t - 1.5) * math.pi; return cx + math.cos(a) * rx, cy + math.sin(a) * ry
    return cx - (cx + 12) * (t - 2), cy + ry
outer = lambda t: edge(t, 208, 134, 92, 33)
inside = lambda t: edge(t, 196, 126, 50, 14)
def on(t, q=.5): (x0, y0), (x1, y1) = outer(t), inside(t); return x0 + (x1 - x0) * q, y0 + (y1 - y0) * q
def foot(y): return (7 + (y - 100) * .17) / 3          # pixels to a foot, this far down the picture (a bale is three feet)

def lap():
    """Where a kart is at every twelfth of a second, from coming in at the left to going out at the left."""
    t, out = 3.1, []
    while t > -.1:
        x, y = on(t); a, b = on(t + .004), on(t - .004); k = foot(y)
        u, v = (b[0] - a[0]) / k, (b[1] - a[1]) / k / PITCH; feet = math.hypot(u, v) / .008
        o, i = outer(t), inside(t)
        out.append((x, y, i[0] - o[0], i[1] - o[1], math.atan2(v, u)))
        t -= (BEND if 1 < t < 2 else FAST) * STEP / feet
    return out

def shade(c, k):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [min(1, x * k) for x in v]

class Model:
    def __init__(s, way, k):
        s.f = (math.cos(way), math.sin(way)); s.k = k; s.bits = []
    def at(s, x, y, z):                 # feet: forward, to the driver's right, up
        u, v = x * s.f[0] - y * s.f[1], x * s.f[1] + y * s.f[0]
        return FOOT[0] + u * s.k, FOOT[1] + (v * PITCH - z * UP) * s.k, v * UP + z * PITCH
    def face(s, pts, col, light, line=True):
        q = [s.at(*p) for p in pts]; s.bits.append((sum(p[2] for p in q) / len(q), 'f', [(a, b) for a, b, _ in q], shade(col, light), line))
    def box(s, x0, x1, y0, y1, z0, z1, col, nose=0.0, top=None):
        """`nose` pulls the front of the top down toward the ground, for a wedge."""
        zf = z1 - nose * (z1 - z0); c = lambda x, y, z: (x, y, z)
        s.face([c(x0, y0, z1), c(x1, y0, zf), c(x1, y1, zf), c(x0, y1, z1)], top or col, 1.16)
        for pts, n in (([c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, zf), c(x1, y0, zf)], (1, 0)), ([c(x0, y0, z0), c(x0, y1, z0), c(x0, y1, z1), c(x0, y0, z1)], (-1, 0)), ([c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, zf), c(x0, y1, z1)], (0, 1)), ([c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, zf), c(x0, y0, z1)], (0, -1))):
            u, v = n[0] * s.f[0] - n[1] * s.f[1], n[0] * s.f[1] + n[1] * s.f[0]
            if v > 0: s.face(pts, col, .84 - .16 * u)
    def wheel(s, x, y, r=.5, w=.42):
        side = 1 if s.f[0] > 0 else -1
        for yy, col, l in ((y - side * w / 2, '#1a1614', .8), (y + side * w / 2, '#2a2422', 1)):
            s.face([(x + math.cos(a) * r, yy, r + math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], col, l, False)
        s.face([(x - r * .8, y - w / 2, r * 1.6), (x + r * .8, y - w / 2, r * 1.6), (x + r * .8, y + w / 2, r * 1.6), (x - r * .8, y + w / 2, r * 1.6)], '#3a3230', 1, False)
        if s.f[1] < -.2: s.face([(x - r * .8, y - w / 2, .06), (x - r * .8, y + w / 2, .06), (x - r * .8, y + w / 2, r * 1.8), (x - r * .8, y - w / 2, r * 1.8)], '#2a2422', 1, False)
        s.face([(x + math.cos(a) * r * .42, y + side * (w / 2 + .02), r + math.sin(a) * r * .42) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], '#b8b4a8', 1, False)
    def ball(s, x, y, z, r, col, visor=None):
        a, b, d = s.at(x, y, z); s.bits.append((d, 'o', (a, b, r * s.k), shade(col, 1.08), visor))
    def draw(s, g):
        for d, kind, p, c, extra in sorted(s.bits, key=lambda q: q[0]):
            if kind == 'f':
                g.move_to(*p[0]); [g.line_to(*q) for q in p[1:]]; g.close_path(); g.set_source_rgb(*c); g.fill_preserve(); g.set_source_rgb(*(shade('#2a1a14', 1) if extra else c)); g.set_line_width(.28 if extra else .1); g.stroke()
            else:
                a, b, r = p; g.arc(a, b, r, 0, 7); g.set_source_rgb(*c); g.fill_preserve(); g.set_source_rgb(*shade('#2a1a14', 1)); g.set_line_width(.3); g.stroke()
                g.arc(a - r * .3, b - r * .4, r * .3, 0, 7); g.set_source_rgba(1, 1, 1, .5); g.fill()
                if s.f[1] > -.5:            # the visor, unless all you can see is the back of a head
                    u = s.f[0]; g.save(); g.arc(a, b, r, 0, 7); g.clip(); g.rectangle(a + u * r * .55 - r * .62, b - r * .3, r * 1.24, r * .6); g.set_source_rgb(*shade('#2a2a34', 1)); g.fill(); g.restore()

def driver(m, x, shirt, hat, lean=.0):
    m.box(x - .42, x + .38, -.52, .52, .7, 2.0, shirt); m.box(x + .3, x + 1.2, -.62, -.36, 1.35, 1.62, shirt); m.box(x + .3, x + 1.2, .36, .62, 1.35, 1.62, shirt); m.ball(x + .06 + lean, 0, 2.52, .62, hat)
def wheels(m, front, back, wide, r=.5): [m.wheel(x, y, r) for x in (front, back) for y in (-wide, wide)]

def blue(m, who=True):                  # long and low, with a pointed nose
    wheels(m, 1.9, -1.9, 1.5); m.box(-2.3, 1.2, -.95, .95, .35, .95, '#3e6a9a'); m.box(1.2, 3.1, -.6, .6, .35, .95, '#3e6a9a', .8); m.box(-2.7, -1.5, -.7, .7, .9, 1.6, '#4a4a52'); m.box(-1.5, -1.2, -.7, .7, .9, 2.1, '#2a4a70')
    if who: driver(m, -.6, '#d8d4c8', '#f0e8d8')
def red(m, who=True):                   # the smallest one: a seat, a roll bar and a number
    wheels(m, 1.2, -1.2, 1.2, .46); m.box(-1.5, 1.6, -.8, .8, .35, .75, '#c84040'); m.box(1.5, 1.7, -.7, .7, .5, 1.5, '#f0e8d8'); m.box(-1.6, -1.3, -.8, .8, .75, 2.7, '#8a9094', top='#c8ccc8')
    if who: driver(m, -.4, '#3e6f6b', '#e0b030')
def green(m, who=True):                 # a plywood box
    wheels(m, 1.7, -1.6, 1.5, .55); m.box(-2.1, 2.3, -1.05, 1.05, .4, 1.35, '#4f8a4a', .1); m.box(-2.0, -1.7, -.8, .8, 1.3, 2.3, '#c89a60')
    if who: driver(m, -.5, '#c8a060', '#c85848')
def yellow(m, who=True):                # thin, with a wing on the back
    wheels(m, 2.0, -1.7, 1.45); m.box(-1.9, 2.5, -.55, .55, .35, .85, '#e0b030', .3); m.box(-.9, .7, -1.2, 1.2, .35, .75, '#e0b030'); m.box(-2.6, -1.9, -1.4, 1.4, 1.9, 2.1, '#c84040'); m.box(-2.3, -2.1, -.1, .1, .8, 1.9, '#4a4a50')
    if who: driver(m, -.4, '#4a4e6a', '#f0f0e4')
def white(m, who=True):                 # half a bathtub
    wheels(m, 1.5, -1.5, 1.45, .55); m.box(-2.0, 1.9, -1.0, 1.0, .5, 1.6, '#f0e8d8', .25, '#c8b8a0'); m.box(1.9, 2.2, -.5, .5, .6, 1.0, '#8a9094')
    if who: driver(m, -.5, '#a04a40', '#3e6a9a')
KARTS = [blue, red, green, yellow, white]

def paint(kart, way, k, pal, near, who=True):
    n = 8; surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, CELL[0] * n, CELL[1] * n); g = cairo.Context(surf); g.scale(n, n); g.set_line_join(cairo.LINE_JOIN_ROUND)
    m = Model(way, k); kart(m, who); m.draw(g)
    a = np.frombuffer(bytes(surf.get_data()), np.uint8).reshape(CELL[1] * n, surf.get_stride(), 1)[:, :CELL[0] * n * 4].reshape(CELL[1], n, CELL[0], n, 4).astype(np.float32).mean((1, 3))
    al = a[..., 3:] / 255; rgb = np.where(al > 0, a[..., 2::-1] / np.maximum(al, 1e-3), 0)
    out = np.zeros((CELL[1], CELL[0], 4), np.uint8); hit = al[..., 0] > .45; out[hit, :3] = near(rgb[hit]); out[hit, 3] = 255
    return Image.fromarray(out, 'RGBA')

def nearest():
    import outings
    pal = np.array(outings.colours(), np.float32); q = outings.lab(pal)
    return lambda px: pal[((outings.lab(np.clip(px, 0, 255))[:, None] - q[None]) ** 2).sum(-1).argmin(-1)].astype(np.uint8)

def one(name, x, y, way, who=True, near=None):
    """A kart standing somewhere, for the still pictures: what to paste, and where."""
    near = near or nearest(); i = [k.__name__ for k in KARTS].index(name)
    return paint(KARTS[i], way, foot(y), None, near, who), (round(x) - FOOT[0], round(y) - FOOT[1])

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(f'{here}/../..'); near = nearest(); way = lap(); cols = way[::EVERY]
    sheet = Image.new('RGBA', (CELL[0] * len(cols), CELL[1] * len(KARTS)))
    for r, k in enumerate(KARTS):
        for c, (x, y, _, _, w) in enumerate(cols): sheet.paste(paint(k, w, foot(y), None, near), (c * CELL[0], r * CELL[1]))
    sheet.save(f'{root}/public/art/scenes/karts.png')
    with open(f'{root}/src/game/motion/karts.json', 'w') as f:
        json.dump({'cell': CELL, 'foot': FOOT, 'every': EVERY, 'columns': len(cols), 'lap': [[round(v, 2) for v in p[:4]] for p in way]}, f, separators=(',', ':')); f.write('\n')
    print('karts', sheet.size, len(way), 'places,', round(len(way) * STEP, 1), 'seconds in sight')
