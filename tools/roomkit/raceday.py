"""Race day, close up: the grid, the crash, pulling over, and going back (out-track-grid, -crash, -over, -help).

outings.py paints the whole track and karts.py drives round it. This is the camera walked in close, so there are
people to look at. Everything stands in one world measured in feet and is seen through one camera a shot, so a kart, a
bale and a person are always the right size for each other and for how far off they are.

A shot is a painting with nobody in it (`-m`), and people and things that are played over it, a picture every twelfth
of a second: once from the start, and then a part that repeats (src/game/motion/engine.ts `played`). This writes both,
and the still picture, which is how the shot looks when it has settled.

    python3 tools/roomkit/raceday.py                 # public/art/scenes/ and src/game/motion/raceday.json
    python3 tools/roomkit/raceday.py --look DIR      # the same, somewhere else, to look at first
"""
import json, math, os, random, sys
import numpy as np
import cairocffi as cairo
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import outings
from outings import Art, W, H, INK, rgb, tone, mixc

FPS = 12
INKC = rgb(INK)

# ------------------------------------------------------------------------------------------------ the camera
class Cam:
    """Standing `hc` feet up, looking level; `hy` is where the horizon is. X is right, Y is up, Z is away, in feet."""
    def __init__(s, f, hc, hy, cx=160): s.f, s.hc, s.hy, s.cx = f, hc, hy, cx
    def at(s, X, Y, Z): k = s.f / Z; return s.cx + X * k, s.hy + (s.hc - Y) * k
    def k(s, Z): return s.f / Z
    def row(s, Z): return s.hy + s.hc * s.f / Z
    def ground(s, x, y): Z = s.hc * s.f / (y - s.hy); return (x - s.cx) * Z / s.f, Z

def hexc(c, k=1.0): return [min(1, max(0, v * k)) for v in rgb(c)]
SUN = np.array([.42, .78, .46]); SUN = SUN / np.linalg.norm(SUN)      # over your right shoulder: right, up, toward you

class Thing:
    """Something with a front, standing somewhere: its own feet are forward, to its right, and up."""
    def __init__(s, cam, X, Z, way, pitch=0.0, up=0.0, roll=0.0):
        s.cam, s.X, s.Z, s.way, s.up = cam, X, Z, way, up; s.c, s.s = math.cos(way), math.sin(way); s.p = (math.cos(pitch), math.sin(pitch)); s.r = (math.cos(roll), math.sin(roll)); s.parts = []
    def turn(s, v):
        x, y, z = v; y, z = y * s.r[0] - z * s.r[1], z * s.r[0] + y * s.r[1]; x, z = x * s.p[0] - z * s.p[1], z * s.p[0] + x * s.p[1]
        return np.array([x * s.c - y * s.s, z, x * s.s + y * s.c])               # right, up, toward you
    def world(s, v): a = s.turn(v); return np.array([s.X + a[0], s.up + a[1], s.Z - a[2]])
    def px(s, v): return s.cam.at(*s.world(v))
    def k(s): return s.cam.k(s.Z)
    def far(s, v): w = s.world(v); return math.dist(w, (0, s.cam.hc, 0))
    def add(s, v, draw, near=0.0): s.parts.append((s.far(v) - near, len(s.parts), draw))
    def draw(s, g): [d(g) for *_, d in sorted(s.parts, key=lambda q: (-q[0], q[1]))]
    # ---- shapes
    def loft(s, xa, a, xb, b, col, near=0.0, marks=(), top=None, line=.62):
        """A box between two ends: each end is (left, right, bottom, top)."""
        c = [(xa, a[0], a[2]), (xa, a[1], a[2]), (xa, a[1], a[3]), (xa, a[0], a[3]), (xb, b[0], b[2]), (xb, b[1], b[2]), (xb, b[1], b[3]), (xb, b[0], b[3])]
        mid = np.mean(c, 0); faces = {'back': (0, 1, 2, 3), 'front': (4, 5, 6, 7), 'left': (0, 3, 7, 4), 'right': (1, 2, 6, 5), 'top': (3, 2, 6, 7), 'under': (0, 1, 5, 4)}
        def draw(g):
            for name, f in faces.items():
                p = [np.array(c[i], float) for i in f]; n = np.cross(p[1] - p[0], p[2] - p[0]); ln = np.linalg.norm(n)
                if ln < 1e-6: continue
                n = n / ln
                if np.dot(n, np.mean(p, 0) - mid) < 0: n = -n
                w = s.turn(n); m = s.world(np.mean(p, 0))
                if w[0] * (0 - m[0]) + w[1] * (s.cam.hc - m[1]) + w[2] * m[2] <= 0: continue
                lit = .66 + .5 * max(0, float(np.dot(w, SUN))); q = [s.px(v) for v in p]
                g.move_to(*q[0]); [g.line_to(*v) for v in q[1:]]; g.close_path(); g.set_source_rgb(*hexc(top if name == 'top' and top else col, lit)); g.fill_preserve(); g.set_source_rgba(*INKC, .92); g.set_line_width(line); g.stroke()
                for side, pts, mc, mw in marks:
                    if side == name: v = [s.px(q) for q in pts]; g.move_to(*v[0]); [g.line_to(*q) for q in v[1:]]; g.set_source_rgb(*hexc(mc, lit)); g.set_line_width(mw * s.k()); g.stroke()
        s.add(mid, draw, near)
    def box(s, x0, x1, y0, y1, z0, z1, col, **kw): s.loft(x0, (y0, y1, z0, z1), x1, (y0, y1, z0, z1), col, **kw)
    def bar(s, a, b, r, col, near=0.0, ink=True):
        def draw(g):
            p, q = s.px(a), s.px(b); w = max(.7, 2 * r * s.k())
            if ink: g.move_to(*p); g.line_to(*q); g.set_source_rgba(*INKC, .92); g.set_line_width(w + .9); g.stroke()
            g.move_to(*p); g.line_to(*q); g.set_source_rgb(*hexc(col)); g.set_line_width(w); g.stroke()
        s.add(np.mean([a, b], 0), draw, near)
    def wheel(s, x, y, r=.5, w=.42, spin=0.0, hub='#b8b4a8'):
        side = 1 if s.turn((0, 1, 0))[2] * s.Z + s.turn((0, 1, 0))[0] * -s.X > 0 else -1
        def draw(g):
            ring = lambda yy, rr: [s.px((x + math.cos(a) * rr, yy, r + math.sin(a) * rr)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]]
            far, near = ring(y - side * w / 2, r), ring(y + side * w / 2, r)
            for pts, c, l in ((far, '#1a1614', 1.0), *(([far[i], far[(i + 1) % 24], near[(i + 1) % 24], near[i]], '#2a2422', 0) for i in range(24)), (near, '#332c2a', .5)):
                g.move_to(*pts[0]); [g.line_to(*v) for v in pts[1:]]; g.close_path(); g.set_source_rgb(*hexc(c)); g.fill_preserve(); g.set_source_rgba(*INKC, .9); g.set_line_width(l or .3); g.stroke()
            pts = ring(y + side * (w / 2 + .01), r * .56); g.move_to(*pts[0]); [g.line_to(*v) for v in pts[1:]]; g.close_path(); g.set_source_rgb(*hexc(hub)); g.fill()
            for i in range(3): a = spin + i * 2.094; q = s.px((x + math.cos(a) * r * .5, y + side * (w / 2 + .02), r + math.sin(a) * r * .5)); o = s.px((x, y + side * (w / 2 + .02), r)); g.move_to(*o); g.line_to(*q); g.set_source_rgb(*hexc('#4a4648')); g.set_line_width(.11 * s.k()); g.stroke()
        s.add((x, y, r), draw)

# ------------------------------------------------------------------------------------------------ people
def capsule(g, p, q, w0, w1, col, lit=1.0):
    d = math.atan2(q[1] - p[1], q[0] - p[0]); g.new_path()
    g.arc(q[0], q[1], w1 / 2, d - math.pi / 2, d + math.pi / 2); g.arc(p[0], p[1], w0 / 2, d + math.pi / 2, d + math.pi * 1.5); g.close_path()
    g.set_source_rgb(*hexc(col, lit)); g.fill_preserve(); g.set_source_rgba(*INKC, .92); g.set_line_width(.62); g.stroke()
def blob(g, cx, cy, rx, ry, col, ol=.62):
    g.save(); g.translate(cx, cy); g.scale(rx, ry); g.arc(0, 0, 1, 0, 7); g.restore(); g.set_source_rgb(*hexc(col))
    if ol: g.fill_preserve(); g.set_source_rgba(*INKC, .92); g.set_line_width(ol); g.stroke()
    else: g.fill()

def helmet(g, cx, cy, r, psi, col, stripe, skin, nod=0.0, straw=0):
    """A crash helmet with an open front. `psi`: 0 looks right, a quarter turn looks at you, a half looks left."""
    blob(g, cx, cy, r, r, col); u, v = math.cos(psi), math.sin(psi)
    g.save(); g.arc(cx, cy, r - .2, 0, 7); g.clip()
    g.save(); g.translate(cx - r * .25, cy - r * .45); g.scale(r * .5, r * .3); g.arc(0, 0, 1, 0, 7); g.restore(); g.set_source_rgba(1, 1, 1, .38); g.fill()
    g.rectangle(cx - r, cy + r * .52, r * 2, r); g.set_source_rgba(*INKC, .22); g.fill()
    sx = cx - v * r * .16 * (1 if u >= 0 else -1); g.set_source_rgb(*hexc(stripe)); g.set_line_width(r * .3)
    if v > .35: g.move_to(cx + u * r * .5, cy - r); g.line_to(cx + u * r * .62, cy - r * .3); g.stroke()
    if v > -.45:                                       # the face, as much of it as you can see
        fx, fy = cx + u * r * .56, cy + r * (.2 + nod); wide = r * (.36 + .3 * max(0, v)); tall = r * .52
        g.save(); g.translate(fx, fy); g.scale(wide, tall); g.arc(0, 0, 1, 0, 7); g.restore(); g.set_source_rgb(*hexc(skin)); g.fill_preserve(); g.set_source_rgba(*INKC, .85); g.set_line_width(.5); g.stroke()
        g.rectangle(fx - wide, fy - tall, wide * 2, tall * .42); g.set_source_rgba(*INKC, .3); g.fill()
    g.restore()
    if v > -.45:
        for e in (-.5, .5):
            if math.sin(psi + e) > -.02: g.rectangle(cx + math.cos(psi + e) * r * .8 - r * .1, cy + r * (.06 + nod), r * .2, r * .3); g.set_source_rgb(*hexc('#2a1a14')); g.fill()
    rn = random.Random(5)
    for i in range(straw): a = -math.pi * rn.uniform(.08, .95); x, y = cx + math.cos(a) * r * .86, cy + math.sin(a) * r * .86; b = a + rn.uniform(-.7, .7); g.move_to(x, y); g.line_to(x + math.cos(b) * r * rn.uniform(.45, .95), y + math.sin(b) * r * rn.uniform(.45, .95)); g.set_source_rgb(*hexc(rn.choice(['#f0d488', '#d8ac50', '#f8e4a0']))); g.set_line_width(.85); g.stroke()

def head(g, cx, cy, r, psi, skin, hair, nod=0.0, beard=None):
    """A bare head, for the grown-ups."""
    u, v = math.cos(psi), math.sin(psi); blob(g, cx, cy, r * .92, r, skin)
    g.save(); g.save(); g.translate(cx, cy); g.scale(r * .92, r); g.arc(0, 0, 1, 0, 7); g.restore(); g.clip(); g.set_source_rgb(*hexc(hair))
    g.move_to(cx - r * 1.1, cy - r * 1.1); g.line_to(cx + r * 1.1, cy - r * 1.1); g.line_to(cx + r * (1.1 if u < 0 else .95), cy - r * (.05 if u < 0 else .42)); g.line_to(cx + u * r * .35 + r * .5, cy - r * .36); g.line_to(cx + u * r * .35 - r * .5, cy - r * .36); g.line_to(cx - r * (1.1 if u > 0 else .95), cy - r * (.05 if u > 0 else .42)); g.close_path(); g.fill()
    bx = cx - u * r * .72; g.rectangle(bx - r * .42, cy - r * .6, r * .84, r * 1.15); g.fill()                  # the back of it
    if beard: g.move_to(cx + u * r * .1, cy + r * .42); g.line_to(cx + u * r * 1.1, cy + r * .3); g.line_to(cx + u * r * .9, cy + r * 1.1); g.line_to(cx - u * r * .1, cy + r * 1.1); g.close_path(); g.set_source_rgba(*rgb(beard), .55); g.fill()
    g.restore(); blob(g, cx - u * r * .22, cy + r * .1, r * .16, r * .24, tone(skin, -.1), .3)
    if abs(u) > .3: blob(g, cx + u * r * .98, cy + r * (.24 + nod), r * .17, r * .15, skin, .3)
    for e in (-.5, .5):
        if math.sin(psi + e) > -.02: g.rectangle(cx + math.cos(psi + e) * r * .74 - r * .1, cy + r * (-.06 + nod), r * .2, r * .3); g.set_source_rgb(*hexc('#2a1a14')); g.fill()

def bend(a, b, l0, l1, side):
    """Where a knee or an elbow is, given both ends."""
    dx, dy = b[0] - a[0], b[1] - a[1]; d = max(1e-3, min(math.hypot(dx, dy), (l0 + l1) * .999)); c = max(-1, min(1, (l0 * l0 + d * d - l1 * l1) / (2 * l0 * d))); t = math.atan2(dy, dx) + side * math.acos(c)
    return a[0] + math.cos(t) * l0, a[1] + math.sin(t) * l0

GROWN = dict(thigh=1.45, shin=1.5, body=1.75, neck=.18, head=.6, arm=1.08, fore=1.05, tw=(1.05, .92), lw=(.62, .5), aw=(.46, .38))
KID = dict(thigh=.82, shin=.86, body=1.12, neck=.12, head=.62, arm=.68, fore=.66, tw=(.82, .74), lw=(.46, .4), aw=(.36, .3))

def person(g, x, y, k, look, pose, face=1):
    """Somebody on their feet or on one knee, seen from the side. The pose is in feet from where they stand, going the way they face."""
    b = look['build']; P = lambda q: (x + q[0] * k * face, y - q[1] * k); hip = pose['hip']; ln = pose.get('lean', 0.0)
    neck = (hip[0] + math.sin(ln) * b['body'], hip[1] + math.cos(ln) * b['body']); sh = (hip[0] + math.sin(ln) * b['body'] * .86, hip[1] + math.cos(ln) * b['body'] * .86)
    def leg(foot, col, knee=None):
        an = (foot[0], foot[1] + .22 * b['shin']); kn = knee or bend(hip, an, b['thigh'], b['shin'], 1)
        toe = foot[2] if len(foot) > 2 else 0.0; h = (an[0] + math.cos(toe) * .34 * b['shin'], an[1] - .1 * b['shin'] + math.sin(toe) * .34 * b['shin'])
        capsule(g, P((an[0], an[1] - .08 * b['shin'])), P(h), .3 * b['shin'] * k, .24 * b['shin'] * k, look['boots']); capsule(g, P(kn), P(an), b['lw'][1] * k, b['lw'][1] * .8 * k, look['legs'], col); capsule(g, P(hip), P(kn), b['lw'][0] * k, b['lw'][1] * k, look['legs'], col)
    def arm(hand, col, side=-1):
        el = bend(sh, hand, b['arm'], b['fore'], side); bare = look.get('rolled')
        capsule(g, P(el), P(hand), b['aw'][1] * k, b['aw'][1] * .85 * k, look['skin'] if bare else look['shirt'], col); capsule(g, P(sh), P(el), b['aw'][0] * k, b['aw'][1] * k, look['shirt'], col); blob(g, *P(hand), .17 * k * b['head'] / .55, .17 * k * b['head'] / .55, look.get('gloves', look['skin']))
    arm(pose['far'], .78, pose.get('elbow', -1)); leg(pose['back'], .78, pose.get('backknee'))
    leg(pose['front'], 1.0, pose.get('knee'))
    capsule(g, P(hip), P((neck[0], neck[1] - .12)), b['tw'][1] * k, b['tw'][0] * k, look['shirt'])
    if look.get('bib'):
        mid = lambda t, o: (hip[0] + math.sin(ln) * b['body'] * t + math.cos(ln) * o, hip[1] + math.cos(ln) * b['body'] * t - math.sin(ln) * o); w = b['tw'][1] / 2
        q = [P(mid(-.22, -w * .96)), P(mid(-.22, w * .96)), P(mid(.62, w * 1.02)), P(mid(.62, w * .12)), P(mid(.3, -w * .98))]; g.move_to(*q[0]); [g.line_to(*v) for v in q[1:]]; g.close_path(); g.set_source_rgb(*hexc(look['bib'])); g.fill()
        g.move_to(*P(mid(.6, w * .5))); g.line_to(*P(mid(.98, -w * .1))); g.line_to(*P(mid(.3, -w * .9))); g.set_source_rgb(*hexc(look['bib'])); g.set_line_width(.17 * k); g.stroke()
    hx, hy = P((neck[0] + math.sin(ln) * b['head'] * .9 + .05, neck[1] + b['neck'] + b['head'] * .86)); psi = pose.get('look', 0.0); psi = psi if face > 0 else math.pi - psi
    if 'helmet' in look: helmet(g, hx, hy, b['head'] * k, psi, look['helmet'], look['stripe'], look['skin'], pose.get('nod', 0.0))
    else: head(g, hx, hy, b['head'] * k, psi, look['skin'], look['hair'], pose.get('nod', 0.0), look.get('beard'))
    arm(pose['near'], 1.0, pose.get('elbow', -1))

TOMMY = dict(build=GROWN, shirt='#e8dcc0', legs='#2a4a70', bib='#2a4a70', boots='#4a2e22', skin='#d8a880', hair='#5a3622', beard='#5a3622', rolled=True)
HIS = dict(build=KID, shirt='#3e6f6b', legs='#4a4e6a', boots='#c85848', skin='#d8a880', helmet='#e0b030', stripe='#c85848', gloves='#4a3428')

# ------------------------------------------------------------------------------------------------ the karts
def driver(m, x, look, yaw=0.0, nod=0.0, lean=0.0, near='wheel', far='wheel', straw=0, sink=0.0, wheel=(.95, 1.55), turn=0.0):
    """`yaw` is how far they've turned their head from straight on: + is to their right."""
    z0 = .72 - sink; sh = z0 + 1.02; skin, shirt = look['skin'], look['shirt']; wx, wz = x + wheel[0], wheel[1]
    m.loft(x - .36 + lean * .2, (-.4, .4, z0, z0 + .5), x + 1.0, (-.38, .38, z0 - .08, z0 + .22), look['legs'], near=-.1)
    m.loft(x - .34 + lean * .5, (-.44, .44, z0, sh + .1), x + .3 + lean * .5, (-.42, .42, z0, sh), shirt)
    ringp = [(wx - math.cos(a) * .12, math.sin(a) * .42, wz + math.cos(a) * .36) for a in np.linspace(0, 2 * math.pi, 17)]
    def rim(g): q = [m.px(p) for p in ringp]; g.move_to(*q[0]); [g.line_to(*v) for v in q[1:]]; g.set_source_rgb(*hexc('#2a2422')); g.set_line_width(max(.9, .11 * m.k())); g.stroke()
    m.add((wx, 0, wz), rim); m.bar((wx, 0, wz), (wx + .7, 0, .6), .05, '#4a4a50', ink=False)
    for side, how in ((-1, near if m.turn((0, -1, 0))[2] > 0 else far), (1, near if m.turn((0, 1, 0))[2] > 0 else far)):
        s0 = (x + .02 + lean * .5, side * .5, sh - .06); hand = {'wheel': (wx - .02, side * .4, wz + .05 + side * turn), 'up': (x + .1, side * .85, sh + 1.15), 'wave': (x + .1, side * 1.15, sh + .95), 'down': (x + .75, side * .62, z0 + .34), 'point': (x + 1.35, side * .75, sh + .1), 'chin': (x + .55, side * .28, sh + .3)}[how]
        el = ((s0[0] + hand[0]) / 2 - .06, (s0[1] + hand[1]) / 2 + side * .16, (s0[2] + hand[2]) / 2 - (.22 if how in ('wheel', 'down', 'chin') else 0)); n = .5 if (m.turn((0, side, 0))[2] > 0) else -.3
        m.bar(s0, el, .17, shirt, near=n); m.bar(el, hand, .15, shirt, near=n + .05)
        def glove(g, hand=hand): blob(g, *m.px(hand), .17 * m.k(), .17 * m.k(), look['gloves'])
        m.add(hand, glove, n + .1)
    def top(g):
        c = m.px((x + .06 + lean * .8, 0, sh + .68)); f = m.turn((math.cos(yaw), math.sin(yaw), 0)); helmet(g, *c, .62 * m.k(), math.atan2(f[2], f[0]), look['helmet'], look['stripe'], skin, nod, straw)
    m.add((x + .06, 0, sh + .68), top, .55)

def tag(m, x, y, z, n, col='#f0e8d8'):
    """The number on its side, if that's the side you can see."""
    side = 1 if y > 0 else -1; w = m.turn((0, side, 0)); c = m.world((x, y, z))
    if w[0] * -c[0] + w[2] * c[2] > .4 * c[2]: m.tags.append((m.px((x, y, z)), n))

def running(m, front, back, wide, r=.5, spin=0.0, w=.42, hub='#b8b4a8'):
    for x in (front, back): m.bar((x, -wide, r), (x, wide, r), .07, '#4a4a50'); [m.wheel(x, y, r, w, spin + (.4 if y > 0 else 0) + x, hub) for y in (-wide, wide)]
def engine(m, x, z=.8, y=0.0):
    m.box(x - .42, x + .3, y - .42, y + .42, z, z + .42, '#4a4a52'); [m.box(x - .3 + i * .2, x - .2 + i * .2, y - .34, y + .34, z + .42, z + .74, '#9aa0a0', line=.35) for i in range(3)]; m.bar((x - .4, y + .3, z + .2), (x - .95, y + .4, z + .34), .09, '#8a8f94')

def blue(m, who, spin=0.0):                  # long and low, with a pointed nose
    running(m, 1.95, -1.85, 1.3, .5, spin); m.box(-2.2, 1.15, -.74, .74, .34, .96, '#3e6a9a', marks=[('right', [(-2.1, .74, .52), (1.1, .74, .52)], '#f0e8d8', .1), ('left', [(-2.1, -.74, .52), (1.1, -.74, .52)], '#f0e8d8', .1)])
    m.loft(1.15, (-.74, .74, .34, .96), 3.2, (-.16, .16, .36, .56), '#3e6a9a', marks=[('top', [(1.15, 0, .96), (3.1, 0, .57)], '#f0e8d8', .26)]); m.loft(-1.5, (-.55, .55, .9, 2.15), -1.22, (-.55, .55, .9, 1.95), '#2a4a70'); engine(m, -2.0, .92)
    if who: driver(m, -.7, **who)
    [tag(m, -.62, s * .76, .72, '4') for s in (-1, 1)]
def red(m, who, spin=0.0):                   # the smallest one: a seat, a roll bar and a number
    running(m, 1.25, -1.15, 1.05, .46, spin, .38); m.box(-1.5, 1.6, -.6, .6, .36, .62, '#c84040'); m.loft(1.55, (-.55, .55, .4, 1.4), 1.68, (-.5, .5, .4, 1.36), '#f0e8d8'); m.loft(-.95, (-.46, .46, .62, 1.7), -.75, (-.46, .46, .62, 1.55), '#4a3428'); engine(m, -1.3, .62)
    for y in (-.6, .6): m.bar((-1.05, y, .5), (-1.12, y * .9, 2.75), .07, '#b8b4a8')
    m.bar((-1.12, -.54, 2.75), (-1.12, .54, 2.75), .07, '#c8ccc8')
    if who: driver(m, -.36, wheel=(.9, 1.45), **who)
    m.plates.append(((1.7, 0, .92), '7'))
def green(m, who, spin=0.0):                 # a plywood box
    planks = lambda y, n: [(n, [(-2.05, y, z), (2.2, y, z)], '#3a6a38', .06) for z in (.72, 1.04)]
    running(m, 1.7, -1.6, 1.4, .55, spin); m.box(-2.1, 2.25, -.95, .95, .4, 1.34, '#4f8a4a', top='#4a3428', marks=planks(.95, 'right') + planks(-.95, 'left')); m.box(-2.1, 2.25, .86, .98, 1.32, 1.42, '#c89a60', line=.4); m.box(-2.1, 2.25, -.98, -.86, 1.32, 1.42, '#c89a60', line=.4)
    m.box(-2.0, -1.8, -.75, .75, 1.35, 2.25, '#c89a60', near=-.3)
    if who: driver(m, -.65, sink=-.25, wheel=(1.0, 1.8), **who)
    [tag(m, -1.15, s * .97, .88, '2') for s in (-1, 1)]
def yellow(m, who, spin=0.0):                # thin, with a wing on the back
    running(m, 2.0, -1.65, 1.35, .5, spin); m.box(-1.9, .7, -.5, .5, .35, .84, '#e0b030'); m.loft(.7, (-.5, .5, .35, .84), 2.6, (-.3, .3, .38, .66), '#e0b030'); m.box(-1.0, .5, .5, 1.1, .36, .74, '#c88a28'); m.box(-1.0, .5, -1.1, -.5, .36, .74, '#c88a28')
    m.loft(-1.35, (-.44, .44, .84, 1.85), -1.15, (-.44, .44, .84, 1.7), '#4a3428'); engine(m, -1.75, .84); [m.bar((-2.0, y, .8), (-2.3, y, 2.35), .06, '#4a4a50') for y in (-.5, .5)]; m.loft(-2.75, (-1.25, 1.25, 2.42, 2.56), -1.95, (-1.25, 1.25, 2.28, 2.42), '#c84040')
    if who: driver(m, -.6, **who)
    [tag(m, -.25, s * 1.12, .56, '8') for s in (-1, 1)]
def white(m, who, spin=0.0):                 # half a bathtub
    running(m, 1.45, -1.45, 1.3, .55, spin); m.loft(-1.7, (-.7, .7, .5, 1.5), 1.6, (-.66, .66, .5, 1.4), '#f0e8d8', top='#8a8f94'); m.loft(-2.0, (-.9, .9, 1.44, 1.62), 1.95, (-.86, .86, 1.36, 1.54), '#f8f4ec', top='#a89a88', line=.5)
    m.bar((1.8, 0, 1.5), (1.8, 0, 2.05), .1, '#b8b4a8'); m.bar((1.8, 0, 2.05), (1.35, 0, 2.0), .09, '#c8ccc8'); [m.bar((1.78, y, 1.6), (1.78, y, 1.86), .1, c) for y, c in ((-.42, '#c84040'), (.42, '#3e6a9a'))]
    if who: driver(m, -.55, sink=-.3, wheel=(.95, 1.85), **who)
    [tag(m, -.3, s * .76, .98, '5') for s in (-1, 1)]
KART = dict(blue=blue, red=red, green=green, yellow=yellow, white=white)
KIDS = dict(
    blue=dict(look=dict(skin='#c08860', shirt='#d8d4c8', legs='#5a4a3a', helmet='#f0e8d8', stripe='#3e6a9a', gloves='#4a4a50')),
    red=dict(look=dict(HIS)),
    green=dict(look=dict(skin='#8a5a40', shirt='#c8a060', legs='#3a4a6a', helmet='#c85848', stripe='#f0e8d8', gloves='#3a3230')),
    yellow=dict(look=dict(skin='#e8c0a0', shirt='#4a4e6a', legs='#4a3428', helmet='#f0f0e4', stripe='#e0b030', gloves='#7a4a6a')),
    white=dict(look=dict(skin='#d8a880', shirt='#a04a40', legs='#4a4e6a', helmet='#3e6a9a', stripe='#f0e8d8', gloves='#c8a060')))

# ------------------------------------------------------------------------------------------------ drawings
N = 8
NEAR = None
def near(px):
    global NEAR
    if NEAR is None: pal = np.array(outings.colours(), np.float32); NEAR = pal, outings.lab(pal)
    pal, q = NEAR; return pal[((outings.lab(np.clip(px, 0, 255))[:, None] - q[None]) ** 2).sum(-1).argmin(-1)].astype(np.uint8)
def pressed(draw, w=W, h=H, x0=0, y0=0):
    """What `draw` draws, in the scene colours, with hard edges."""
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w * N, h * N); g = cairo.Context(surf); g.scale(N, N); g.translate(-x0, -y0); g.set_line_join(cairo.LINE_JOIN_ROUND); g.set_line_cap(cairo.LINE_CAP_ROUND); draw(g)
    a = np.frombuffer(bytes(surf.get_data()), np.uint8).reshape(h, N, w, N, 4).astype(np.float32).mean((1, 3)); al = a[..., 3] / 255; out = np.zeros((h, w, 4), np.uint8); hit = al > .45
    if hit.any(): out[hit, :3] = near(a[hit][:, 2::-1] / al[hit][:, None]); out[hit, 3] = 255
    return out
def small(a, x, y, t):
    col = near(np.array([[42, 26, 20]], np.float32))[0]
    for i, b in enumerate(outings.GLYPH[t]):
        X, Y = x + i % 3, y + i // 3
        if b == '1' and 0 <= Y < a.shape[0] and 0 <= X < a.shape[1]: a[Y, X] = (*col, 255)

SHADOW = 96                                            # how see-through a shadow's pixels are, which is how the engine knows one
def under(a, pts, x0, y0):
    """The ground below something gets darker where nothing else is drawn."""
    b = pressed(lambda g: ([g.move_to(*pts[0]), [g.line_to(*p) for p in pts[1:]], g.close_path(), g.set_source_rgb(0, 0, 0), g.fill()]), a.shape[1], a.shape[0], x0, y0)
    m = (b[..., 3] > 0) & (a[..., 3] == 0); a[m] = (28, 18, 12, SHADOW)

def kart(cam, name, X, Z, way, who=True, spin=0.0, pitch=0.0, up=0.0, roll=0.0, **how):
    """One kart as it is at one moment: its pixels, and where they go."""
    m = Thing(cam, X, Z, way, pitch, up, roll); m.tags, m.plates = [], []; KART[name](m, {**KIDS[name], **how} if who else None, spin)
    fx, fy = cam.at(X, 0, Z); k = cam.k(Z); w, h = int(k * 8.4) + 6, int(k * 6.6) + 6; x0, y0 = round(fx) - w // 2, round(fy) - int(k * 4.6) - 2
    a = pressed(m.draw, w, h, x0, y0)
    for (x, y), n in m.tags:
        if k > 7: x, y = round(x) - x0, round(y) - y0; [a.__setitem__((y + dy, x + dx), (*near(np.array([[240, 232, 216]], np.float32))[0], 255)) for dy in range(-3, 4) for dx in range(-3, 4) if abs(dx) + abs(dy) < 5 and 0 <= y + dy < h and 0 <= x + dx < w]; small(a, x - 1, y - 2, n)
    for v, n in m.plates:
        f = m.turn((1, 0, 0))
        if k > 7 and f[2] > .3: x, y = m.px(v); small(a, round(x) - x0 - 1, round(y) - y0 - 2, n)
    g = Thing(cam, X, Z, way); under(a, [g.px(p) for p in ((-2.5, -1.5, 0), (2.7, -1.5, 0), (3.1, 0, 0), (2.7, 1.7, 0), (-2.5, 1.7, 0))] if name != 'red' else [g.px(p) for p in ((-1.9, -1.2, 0), (1.9, -1.2, 0), (1.9, 1.4, 0), (-1.9, 1.4, 0))], x0, y0)
    return a, x0, y0, fy
def someone(cam, look, X, Z, pose, face=1, up=0.0):
    fx, fy = cam.at(X, 0, Z); k = cam.k(Z); w, h = int(k * 5.4) + 6, int(k * 7.4) + 6; x0, y0 = round(fx) - w // 2, round(fy) - int(k * 6.6) - 2
    a = pressed(lambda g: person(g, fx, fy - up * k, k, look, pose, face), w, h, x0, y0)
    r = .95 * k * (1.25 if pose.get('low') else .8); under(a, [(fx + math.cos(t) * r, fy + math.sin(t) * r * .3) for t in np.linspace(0, 2 * math.pi, 20)], x0, y0); return a, x0, y0, fy

def kneeling(b, near_=(1.5, 1.5), far_=(1.4, 1.2), lean=.22, look=0.0, nod=0.0):
    """Down on one knee, the way Tommy does it: the near knee on the ground, the far foot flat in front."""
    t, s = b['thigh'], b['shin']; hip = (-.05, t * .98 + .1)
    return dict(hip=hip, lean=lean, front=(-s * .82, .1, -.9), knee=(.02 + t * .08, .2), back=(t * .95, 0), near=near_, far=far_, look=look, nod=nod, low=True)

# ------------------------------------------------------------------------------------------------ where they are
def quad(s, cam, pts, col, ol=0, a=1.0): s.poly([cam.at(X, 0, Z) for X, Z in pts], col, ol, a)
def bale(cam, X, Z, way=0.0, tip=0.0, up=0.0, seed=1, long=3.0):
    """Three feet of hay, tied twice."""
    m = Thing(cam, X, Z, way, 0, up, tip); L, D, T = long / 2, .78, 1.55; ties = [(n, [(x, y0, z0), (x, y1, z1)], '#8a5a28', .07) for x in (-L * .45, L * .45) for n, y0, z0, y1, z1 in (('right', D, .05, D, T - .05), ('top', -D, T, D, T), ('left', -D, .05, -D, T - .05))]
    m.box(-L, L, -D, D, 0, T, '#d0a44c', top='#e4bc68', marks=ties); r = random.Random(seed)
    def hay(g):
        for _ in range(int(9 * L)):
            x, z = r.uniform(-L, L), r.uniform(.05, T); a = m.px((x, D if m.turn((0, 1, 0))[2] > 0 else -D, z)); b = m.px((x + r.uniform(-.35, .35), D if m.turn((0, 1, 0))[2] > 0 else -D, max(.02, min(T, z + r.uniform(-.18, .18)))))
            g.move_to(*a); g.line_to(*b); g.set_source_rgb(*hexc(r.choice(['#f0d488', '#b8883a', '#f8e4a0', '#a87e34']))); g.set_line_width(max(.35, .05 * m.k())); g.stroke()
        for _ in range(int(7 * L)):
            x = r.uniform(-L, L); y = r.uniform(-D, D); a = m.px((x, y, T)); g.move_to(*a); g.line_to(a[0] + r.uniform(-1.6, 1.6), a[1] - r.uniform(0, 1.6)); g.set_source_rgb(*hexc(r.choice(['#f8e4a0', '#f0d488']))); g.set_line_width(.5); g.stroke()
    m.add((0, D, T), hay, 3); return m

def meadow(s, cam, z0, cols, n, seed_far=.4):
    """Grass, a blade at a time, the right size for how far off it is."""
    for _ in range(n):
        y = cam.hy + 14 + (H + 4 - cam.hy - 14) * s.rnd.random() ** .8; X, Z = cam.ground(s.rnd.uniform(-4, W + 4), y); k = cam.k(Z); x = cam.at(X, 0, Z)[0]; ln = k * s.rnd.uniform(.12, .34); s.line(x, y, x + s.rnd.uniform(-.4, .4) * ln, y - ln, .25 + k * .018, s.rnd.choice(cols), .8)
def soil(s, cam, inside, n, cols=('#d0a47c', '#c4946a', '#8e6240', '#9a6c48')):
    """Dirt, with the ground the right depth."""
    for _ in range(n):
        y = cam.hy + 16 + (H + 2 - cam.hy - 16) * s.rnd.random(); x = s.rnd.uniform(-4, W + 4); X, Z = cam.ground(x, y)
        if inside(X, Z): k = cam.k(Z); s.line(x, y, x + s.rnd.uniform(.3, .9) * k, y + s.rnd.uniform(-.04, .04) * k, .25 + k * .025, s.rnd.choice(cols), .7)
def treeline(s, y, col, seed, tall): s.ridge(y, 2.2, col, seed, 1.2, tall)
def heavens(s, y1):
    s.sky(['#6fa2b6', '#a8c4c0', '#e8dcb4', '#f4dca4'], y1); [s.cloud(cx, cy, w, h, '#fbf4e4', '#b4bcb4', 34, .55) for cx, cy, w, h in ((62, 20, 120, 10), (214, 13, 150, 11), (300, 27, 90, 7), (128, 34, 110, 5), (250, 38, 100, 5))]

def tent(s, cam, X, Z, wide=22, deep=10):
    """Where the pies are."""
    a = lambda x, y, z: cam.at(X + x, y, Z + z); w = wide / 2; k = cam.k(Z)
    for x in (-w, w): s.line(*a(x, 0, deep), *a(x, 7.4, deep), .22 * k, '#8a6a4a')
    s.poly([a(-w * .72, 10.4, deep / 2), a(w * .72, 10.4, deep / 2), a(w * 1.06, 7.4, 0), a(-w * 1.06, 7.4, 0)], '#f4ead0', .5); s.poly([a(-w * .72, 10.4, deep / 2), a(-w * .2, 10.4, deep / 2), a(-w * .3, 7.4, 0), a(-w * 1.06, 7.4, 0)], '#e4d4b4', 0, .5)
    n = 11
    for i in range(n): x0, x1 = -w * 1.06 + i * w * 2.12 / n, -w * 1.06 + (i + 1) * w * 2.12 / n; s.poly([a(x0, 7.4, 0), a(x1, 7.4, 0), a((x0 + x1) / 2, 6.3, 0)], '#c84040' if i % 2 else '#f4ead0', .3)
    for i, (x, sh, hr) in enumerate(((-.62, '#c85848', '#4a2e22'), (-.2, '#e8dcc0', '#8a8f94'), (.3, '#3e6a9a', '#5a3622'), (.7, '#5a7a4a', '#2a1a14'))): fx, fy = a(x * w, 0, 3); s.oval(fx, fy - 4.0 * k, .62 * k, 1.5 * k, sh, .35); s.oval(fx, fy - 5.7 * k, .55 * k, .62 * k, '#d8a880' if i % 2 else '#a87850', .35); s.oval(fx, fy - 6.0 * k, .56 * k, .36 * k, hr, 0)
    s.poly([a(-w * .9, 2.7, 0), a(w * .9, 2.7, 0), a(w * .9, .1, 0), a(-w * .9, .1, 0)], '#f0e4c8', .4); s.poly([a(-w * .9, 2.7, 1.8), a(w * .9, 2.7, 1.8), a(w * .9, 2.7, 0), a(-w * .9, 2.7, 0)], '#fbf4e4', .4)
    for i in range(8): x, y = a(-w * .8 + i * w * .225, 2.75, .5); s.oval(x, y - .1 * k, .72 * k, .3 * k, '#c88a48', .3); s.oval(x, y - .26 * k, .52 * k, .18 * k, '#e8b868' if i % 3 else '#a84838', 0)
    for x in (-w, w): s.line(*a(x, 0, 0), *a(x, 7.4, 0), .24 * k, '#a8825a')

def stand(s, cam, x0, x1, Z, rows, seats=None, rise=1.25, back=2.2, seat_h=1.5):
    """The grandstand. `seats` gets everywhere somebody could sit."""
    a = lambda x, y, z: cam.at(x, y, Z + z); top = rows * rise + seat_h + 7; far = rows * back
    s.poly([a(x0, 0, far), a(x1, 0, far), a(x1, top, far), a(x0, top, far)], '#8a6a4c', 0); s.poly([a(x0, 2, 0), a(x1, 2, 0), a(x1, rows * rise + 1, far), a(x0, rows * rise + 1, far)], '#8e7050', 0)
    for x in np.arange(x0, x1 + .1, (x1 - x0) / 4): s.line(*a(x, 0, far), *a(x, top, far), .3 * cam.k(Z + far), '#7a5a40')
    for r in range(rows - 1, -1, -1):
        y, z = seat_h + r * rise, r * back; k = cam.k(Z + z); s.poly([a(x0, y - .1, z + .1), a(x1, y - .1, z + .1), a(x1, y - rise, z + .1), a(x0, y - rise, z + .1)], '#6a4a34', 0, .8)
        s.poly([a(x0, y, z + 1), a(x1, y, z + 1), a(x1, y, z), a(x0, y, z)], '#d0b48a', .3); s.poly([a(x0, y, z), a(x1, y, z), a(x1, y - .28, z), a(x0, y - .28, z)], '#a88a62', .3)
        if seats is not None:
            x = x0 + 1.2 + (r % 2) * .9
            while x < x1 - 1: seats.append((r, x, y, Z + z)); x += 1.95
def stand_roof(s, cam, x0, x1, Z, rows, rise=1.25, back=2.2, seat_h=1.5):
    a = lambda x, y, z: cam.at(x, y, Z + z); top = rows * rise + seat_h + 7
    s.poly([a(x0 - 1, top + 1.4, rows * back), a(x1 + 1, top + 1.4, rows * back), a(x1 + 1.6, top - .4, -2), a(x0 - 1.6, top - .4, -2)], '#8a4a3a', .6); s.poly([a(x0 - 1.6, top - .4, -2), a(x1 + 1.6, top - .4, -2), a(x1 + 1.6, top - 1.0, -2), a(x0 - 1.6, top - 1.0, -2)], '#e8dcc4', .4)
    for x in np.linspace(x0, x1, 4): s.line(*a(x, 0, -1.4), *a(x, top - .6, -1.4), .42 * cam.k(Z), '#e8dcc4'); s.line(*(np.array(a(x, 0, -1.4)) + [.16 * cam.k(Z), 0]), *(np.array(a(x, top - .6, -1.4)) + [.16 * cam.k(Z), 0]), .12 * cam.k(Z), '#a89878')
    n = int((x1 - x0) / 2.1)
    for i in range(n): u, v = x0 - 1 + i * (x1 - x0 + 2) / n, x0 - 1 + (i + 1) * (x1 - x0 + 2) / n; s.poly([a(u, top - 1.0, -2), a(v, top - 1.0, -2), a((u + v) / 2, top - 2.7, -2)], ['#c84040', '#f4ead0', '#3e6a9a'][i % 3], .35)

# ------------------------------------------------------------------------------------------------ turn three
TURN = Cam(260, 8, 48)
OUT, IN = (-10.5, 55, 33, 33), (-9, 57.5, 17.5, 17.5)      # the bend's outer and inner edge: middle X and Z, how wide, how deep
def rim(e, t): return e[0] + math.sin(t) * e[2], e[1] - math.cos(t) * e[3]
def on_track(X, Z):
    o, i = OUT, IN
    if X < o[0]: return (22 < Z < 40) or (75 < Z < 88)
    return ((X - o[0]) / o[2]) ** 2 + ((Z - o[1]) / o[3]) ** 2 < 1 and not (((X - i[0]) / i[2]) ** 2 + ((Z - i[1]) / i[3]) ** 2 < 1 or (X < i[0] and 40 < Z < 75))
def turn_three():
    """Nobody here yet. The bales the blue kart is about to move are drawn with it."""
    outings.NOW = 'out-track'; s = Art(51); cam = TURN; heavens(s, 50); treeline(s, 41, '#7a907c', 3, 3); treeline(s, 45, '#5f7c56', 9, 6)
    g = s.g; p = cairo.LinearGradient(0, 48, 0, H); p.add_color_stop_rgb(0, *rgb('#a8a854')); p.add_color_stop_rgb(.35, *rgb('#86a046')); p.add_color_stop_rgb(1, *rgb('#5c7a34')); g.set_source(p); g.rectangle(0, 52, W, H); g.fill()
    stand(s, cam, -118, -44, 118, 6, seats := []); r = random.Random(4)
    for row, x, y, z in sorted(seats, key=lambda q: -q[3]):
        if r.random() < .5: fx, fy = cam.at(x, y, z); k = cam.k(z) * 1.15; s.rect(fx - .5 * k, fy - 1.5 * k, 1.0 * k, 1.5 * k, r.choice(['#c85848', '#3e6a9a', '#e0b030', '#f0e8d8', '#5a7a4a', '#7a4a6a']), .2); s.oval(fx, fy - 2.0 * k, .5 * k, .55 * k, r.choice(['#d8a880', '#8a5a40', '#e8c0a0']), .2)
    stand_roof(s, cam, -118, -44, 118, 6); tent(s, cam, 24, 104, 30)
    arc = [rim(OUT, t) for t in np.linspace(0, math.pi, 60)]; quad(s, cam, [(-60, 22), *arc, (-90, 88)], '#a87850'); quad(s, cam, [(-60, 40), *[rim(IN, t) for t in np.linspace(0, math.pi, 50)], (-90, 75)], '#8ca048')
    soil(s, cam, on_track, 900)
    for q in (.3, .42, .62, .74):                         # where everybody's wheels have been
        run = [(-60, 22 + 18 * q)] + [tuple(np.array(rim(OUT, t)) * (1 - q) + np.array(rim(IN, t)) * q) for t in np.linspace(0, math.pi, 60)] + [(-90, 88 - 13 * q)]
        for (a, b), (c, d) in zip(run, run[1:]): s.line(*cam.at(a, 0, b), *cam.at(c, 0, d), .3 * cam.k((b + d) / 2), '#8e6240', .55)
    for (a, b), (c, d) in zip(arc, arc[1:]): s.line(*cam.at(a, 0, b), *cam.at(c, 0, d), .12 * cam.k(b), '#7a5438', .8)
    meadow(s, cam, 0, ['#a0a850', '#7a9040', '#b8b85c', '#5c7430'], 0)
    for _ in range(2600):
        y = 58 + 124 * s.rnd.random() ** .8; X, Z = cam.ground(s.rnd.uniform(-4, W + 4), y)
        if on_track(X, Z): continue
        k = cam.k(Z); x = cam.at(X, 0, Z)[0]; ln = k * s.rnd.uniform(.14, .4); s.line(x, y, x + s.rnd.uniform(-.4, .4) * ln, y - ln, .22 + k * .02, s.rnd.choice(['#a4b95a', '#86a046', '#b8b85c', '#52692e', '#6b8638']), .8)
    # bales down both sides of the far straight, round the inside, and round the outside
    row = [(x, 90, 0) for x in range(-88, -8, 8)] + [(x, 73.4, 0) for x in range(-70, -8, 9)] + [(*rim(IN, t), -(t)) for t in (1.02, 1.35, 1.7, 2.1, 2.55)] + [(x, 41.6, 0) for x in (-14.5, -23, -32, -41)]
    row += [(*(np.array(rim(OUT, t)) + np.array([math.sin(t), -math.cos(t)]) * 1.2), -t) for t in (1.16, 1.27, 1.38, 1.5, 1.62, 1.75, 1.89, 2.04, 2.2, 2.38, 2.58, 2.8)]
    for i, (X, Z, w) in enumerate(sorted(row, key=lambda q: -q[1])): x0, y0 = cam.at(X, 0, Z); k = cam.k(Z); s.oval(x0 + .3 * k, y0 + .1 * k, 1.9 * k, .5 * k, '#3a3018', 0, .35); bale(cam, X, Z, w, seed=i).draw(s.g)
    for i, (X, Z, w) in enumerate(((-9.6, 19.2, .05), (-6.0, 19.0, -.04), (-2.4, 19.3, .03))): x0, y0 = cam.at(X, 0, Z); s.oval(x0 + 4, y0 + 1, 26, 5, '#2a3018', 0, .4); bale(cam, X, Z, w, seed=70 + i).draw(s.g)
    for _ in range(70):                                   # daisies
        x, y = s.rnd.uniform(0, W), s.rnd.uniform(140, 178); X, Z = cam.ground(x, y)
        if not on_track(X, Z) and not (0 < x < 150 and y < 164): s.oval(x, y - 3, 1.1, .9, '#f8f4ec', 0); s.oval(x, y - 3, .45, .4, '#e0b030', 0)
    s.glow(292, 6, 190, '#fff0b8', .32); return s

# ------------------------------------------------------------------------------------------------ the grid
GRID = Cam(300, 7, 34)
def grid(seats):
    """The start line, from the grass in the middle, with the grandstand behind."""
    outings.NOW = 'out-track'; s = Art(61); cam = GRID; s.sky(['#6fa2b6', '#9cc0c8', '#dcdcc0', '#f4dca4'], 40); [s.cloud(cx, cy, w, h, '#fbf4e4', '#b4bcb4', 30, .55) for cx, cy, w, h in ((292, 12, 90, 7), (262, 24, 60, 4))]
    treeline(s, 27, '#7a907c', 3, 4); treeline(s, 31, '#5f7c56', 9, 7)
    g = s.g; p = cairo.LinearGradient(0, 38, 0, H); p.add_color_stop_rgb(0, *rgb('#a4b05a')); p.add_color_stop_rgb(.4, *rgb('#86a046')); p.add_color_stop_rgb(1, *rgb('#587632')); g.set_source(p); g.rectangle(0, 40, W, H); g.fill()
    tent(s, cam, 40, 84, 20); stand(s, cam, -48, 13.5, 46, 6, seats, seat_h=3.1)
    a = lambda x, y, z: cam.at(x, y, z)
    for x in (-34, -18.6, -3.2, 13): s.line(*a(x, 0, 45), *a(x, 20, 45), 2.6, '#e8dcc4'); s.line(a(x, 0, 45)[0] + 1, a(x, 0, 45)[1], a(x, 20, 45)[0] + 1, a(x, 20, 45)[1], .8, '#a89878')
    for x0 in (-34, -18.6, -3.2):                         # the bunting along the front
        rope = lambda t: a(x0 + 15.4 * t, 11.6 - 1.5 * 4 * t * (1 - t), 44.8); [s.line(*rope(i / 20), *rope((i + 1) / 20), .5, '#4a3428') for i in range(20)]
        for i in range(8): (ax, ay), (bx, by) = rope((i + .12) / 8), rope((i + .88) / 8); s.poly([(ax, ay), (bx, by), ((ax + bx) / 2, (ay + by) / 2 + 8)], ['#c84040', '#f4ead0', '#3e6a9a'][i % 3], .4)
    s.poly([a(-60, 3.1, 44.6), a(13.6, 3.1, 44.6), a(13.6, .2, 44.6), a(-60, .2, 44.6)], '#e4d4b0', .5); [s.line(*a(x, 3.1, 44.6), *a(x, .2, 44.6), .4, '#b8a078') for x in np.arange(-58, 13, 1.6)]; s.poly([a(-60, 3.4, 44.6), a(13.6, 3.4, 44.6), a(13.6, 3.0, 44.6), a(-60, 3.0, 44.6)], '#c84040', .4)
    quad(s, cam, [(-60, 22), (60, 22), (90, 42), (-90, 42)], '#a87850'); inside = lambda X, Z: 22 < Z < 42; soil(s, cam, inside, 1100)
    for z in (24.0, 25.6, 32.0, 33.4, 37): [s.line(*a(x, 0, z), *a(x + 3, 0, z), .26 * cam.k(z), '#8e6240', .5) for x in range(-40, 40, 3)]
    for r in range(13):                                   # the start line
        for c in range(2): z0 = 22.2 + r * 1.5; quad(s, cam, [(-12.6 + c * .9, z0), (-11.7 + c * .9, z0), (-11.7 + c * .9, z0 + 1.5), (-12.6 + c * .9, z0 + 1.5)], '#f4f0e0' if (r + c) % 2 else '#2a2420')
    for z, c, w in ((42, '#7a5438', .14), (22, '#7a5438', .16)): s.line(*a(-60, 0, z), *a(60, 0, z), w * cam.k(z), c, .8)
    for i, x in enumerate(np.arange(-30, 40, 7.2)): x0, y0 = a(x, 0, 43); s.oval(x0 + 2, y0 + .6, 13, 2.4, '#3a3018', 0, .35); bale(cam, x, 43.2, 0, seed=20 + i).draw(s.g)
    for _ in range(2400):
        y = 76 + 106 * s.rnd.random() ** .8; X, Z = cam.ground(s.rnd.uniform(-4, W + 4), y)
        if 21.6 < Z < 42 or (Z > 42 and X < 14): continue
        k = cam.k(Z); x = cam.at(X, 0, Z)[0]; ln = k * s.rnd.uniform(.14, .4); s.line(x, y, x + s.rnd.uniform(-.4, .4) * ln, y - ln, .22 + k * .02, s.rnd.choice(['#a4b95a', '#86a046', '#b8b85c', '#52692e', '#6b8638']), .8)
    # on this side: a bale to sit on, with a coffee flask, and what Tommy brought
    for X, Z, w, sd in ((-6.9, 15.4, .12, 41), (-10.2, 15.0, -.05, 42)): x0, y0 = a(X, 0, Z); s.oval(x0 + 6, y0 + 1, 36, 6, '#2a3018', 0, .45); bale(cam, X, Z, w, seed=sd).draw(s.g)
    fx, fy = a(-6.6, 1.55, 15.2); s.box(fx - 3, fy - 13, 6, 12, '#3e6f6b', 0, .6); s.box(fx - 3.4, fy - 17, 6.8, 4.4, '#c8ccc8', 0, .6); s.box(fx + 8, fy - 5.4, 6, 5.6, '#f0e8d8', 0, .6); s.curve([(fx + 14, fy - 4), (fx + 17, fy - 4), (fx + 17, fy - 1), (fx + 14, fy - 1)], .9, '#f0e8d8')
    x, y = 268, 158; s.oval(x + 16, y + 1, 32, 5, '#2a3018', 0, .5)
    s.poly([(x - 2, y - 14), (x + 32, y - 14), (x + 35, y - 25), (x + 1, y - 25)], '#8a2e24', .6); s.poly([(x + 2, y - 15), (x + 31, y - 15), (x + 33, y - 23), (x + 3, y - 23)], '#5a2018', 0)      # the lid, open
    s.box(x - 2, y - 14, 34, 14, '#c0392c', 0, .6); s.line(x - 1, y - 9, x + 31, y - 9, .5, '#7a2018'); s.rect(x + 12, y - 11, 6, 3, '#c8ccc8', .4)
    for dx, l, c in ((3, 7, '#c8ccc8'), (8, 5, '#e0b030'), (15, 8, '#b8b4a8'), (22, 6, '#3e6a9a'), (27, 7, '#c8ccc8')): s.line(x + dx, y - 14, x + dx + 2, y - 14 - l, 1.5, c)
    x, y = 312, 166; s.oval(x + 3, y + 1, 14, 4, '#2a3018', 0, .5); s.box(x - 7, y - 19, 18, 19, '#c84040', 0, .6); s.line(x - 3, y - 21.5, x + 7, y - 21.5, 1.6, '#8a2e24'); s.line(x - 3, y - 21, x - 3, y - 18, 1.4, '#8a2e24'); s.line(x + 7, y - 21, x + 7, y - 18, 1.4, '#8a2e24'); s.line(x - 5, y - 17, x + 9, y - 3, .7, '#8a2e24'); s.line(x + 9, y - 17, x - 5, y - 3, .7, '#8a2e24')
    s.line(236, 168, 256, 163, 2.2, '#b8b4a8'); s.oval(236, 168, 2.8, 2.2, '#b8b4a8', .4); s.oval(235.4, 168.2, 1.2, .9, '#4a6a30', 0)
    for _ in range(60):
        x, y = s.rnd.uniform(0, W), s.rnd.uniform(140, 178)
        if not (20 < x < 110 and y < 160) and not (258 < x < 320): s.oval(x, y - 3, 1.1, .9, '#f8f4ec', 0); s.oval(x, y - 3, .45, .4, '#e0b030', 0)
    s.glow(300, 4, 170, '#fff0b8', .3); return s

SHADE = '#7a5a40'                                      # the stand has a roof on
FANS = [dict(skin=mixc(a, SHADE, .16), shirt=mixc(b, SHADE, .24), hair=mixc(c, SHADE, .3), hat=d and mixc(d, SHADE, .24)) for a, b, c, d in (('#d8a880', '#c85848', '#4a2e22', None), ('#8a5a40', '#e0b030', '#2a1a14', None), ('#e8c0a0', '#3e6a9a', '#c89a60', '#c84040'), ('#c08860', '#f0e8d8', '#3a2a22', None), ('#d8a880', '#5a7a4a', '#8a8f94', '#e8dcc0'), ('#a87850', '#7a4a6a', '#2a1a14', None), ('#e8c0a0', '#c8a060', '#8a4a2a', None), ('#6a4430', '#3e6f6b', '#1c120c', '#3e6a9a'), ('#d8a880', '#f0e8d8', '#e0c080', None), ('#c08860', '#a04a40', '#5a3622', '#e0b030'))]
def fan(g, look, pose):
    """Somebody in the stand, looking at you. Their feet are behind the row in front."""
    k = 6.2; x, y = 9, 21
    capsule(g, (x - 2, y - .5), (x - 2.2, y + 3), 3.2, 2.6, '#4a4e6a'); capsule(g, (x + 2, y - .5), (x + 2.2, y + 3), 3.2, 2.6, '#4a4e6a')
    capsule(g, (x, y - 1.6), (x, y - 6.2), 7.4, 7.2, look['shirt'])
    hands = {'sit': ((-2.4, -1), (2.4, -1)), 'left': ((-2.4, -1), (2.4, -1)), 'right': ((-2.4, -1), (2.4, -1)), 'wave': ((-2.4, -1), (6.4, -16)), 'waved': ((-2.4, -1), (3.6, -17.4)), 'clap': ((-1.1, -7), (1.1, -7)), 'claps': ((-3.2, -6.6), (3.2, -6.6)), 'cheer': ((-5.6, -16.4), (5.6, -16.4)), 'cheers': ((-4.6, -17.6), (4.6, -17.6))}[pose]
    for sd, (hx, hy) in zip((-1, 1), hands): ex, ey = sd * 4.6, -4.4 if hy > -8 else -9.6; capsule(g, (x + sd * 3.4, y - 6.8), (x + ex, y + ey), 2.3, 2.1, look['shirt'], .92); capsule(g, (x + ex, y + ey), (x + hx, y + hy), 2.1, 1.9, look['skin'])
    hx = x + {'left': -.9, 'right': .9}.get(pose, 0); hy = y - 11.8; blob(g, hx, hy, 3.3, 3.5, look['hair'] if not look['hat'] else look['skin']); e = {'left': -1.1, 'right': 1.1}.get(pose, 0); blob(g, hx + e * .5, hy + .7, 2.5, 2.5, look['skin'], 0)
    if look['hat']: g.arc(hx, hy - .8, 3.3, math.pi, 2 * math.pi); g.close_path(); g.set_source_rgb(*hexc(look['hat'])); g.fill_preserve(); g.set_source_rgba(*INKC, .9); g.set_line_width(.6); g.stroke(); g.rectangle(hx - 3.4 + e, hy - 1.5, 6.8, 1.2); g.set_source_rgb(*hexc(look['hat'], .8)); g.fill()
    for dx in (-1.25, 1.25): g.rectangle(hx + e + dx - .5, hy + .1, 1, 1.3); g.set_source_rgb(*hexc('#2a1a14')); g.fill()
POSES = ['sit', 'left', 'right', 'wave', 'waved', 'clap', 'claps', 'cheer', 'cheers']

# ------------------------------------------------------------------------------------------------ the film
class Film:
    """Every drawing once, on one sheet."""
    def __init__(s): s.cells, s.have, s.shots = [], {}, {}
    def cell(s, a):
        ys, xs = np.nonzero(a[..., 3])
        if not len(ys): return -1, 0, 0
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; b = a[y0:y1, x0:x1]; key = (b.shape, b.tobytes())
        if key not in s.have: s.have[key] = len(s.cells); s.cells.append(b.copy())
        return s.have[key], int(x0), int(y0)
    def sheet(s, wide=1024):
        order = sorted(range(len(s.cells)), key=lambda i: (-s.cells[i].shape[0], -s.cells[i].shape[1])); at = [None] * len(order); x = y = tall = 0
        for i in order:
            h, w = s.cells[i].shape[:2]
            if x + w > wide: x, y, tall = 0, y + tall, 0
            at[i] = [x, y, w, h]; x += w; tall = max(tall, h)
        out = np.zeros((y + tall, wide, 4), np.uint8)
        for i, (x, y, w, h) in enumerate(at): out[y:y + h, x:x + w] = s.cells[i]
        return Image.fromarray(out, 'RGBA'), at

ALPHA = b''
def listed(im):
    """The same picture with its colours in a list, which makes a much smaller file."""
    global ALPHA
    a = np.asarray(im).copy(); a[a[..., 3] == 0] = 0; cols, idx = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True); assert len(cols) <= 256, len(cols)
    out = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), 'P'); out.putpalette([int(v) for c in cols for v in c[:3]]); ALPHA = bytes(int(c[3]) for c in cols); return out

class Shot:
    def __init__(s, film, name): s.film, s.name, s.actors, s.puffs, s.fumes = film, name, [], [], []
    def play(s, first, then, shiver=None, stop=None):
        """`first` once, then `then` for ever. Each picture is a drawing (pixels, x, y, how far down its feet are) or None."""
        def run(frames):
            out = []
            for f in frames:
                if f is None: e = [-1, 0, 0, 0]
                else: c, dx, dy = s.film.cell(f[0]); e = [c, f[1] + dx, f[2] + dy, round(f[3] * 4)] if c >= 0 else [-1, 0, 0, 0]
                if out and out[-1][:4] == e: out[-1][4] += 1
                else: out.append([*e, 1])
            return out
        assert len(then) and 720 % len(then) == 0, len(then); a = {'first': run(first), 'then': run(then)}
        if shiver is not None: a['shiver'] = shiver
        s.actors.append(a)
    def data(s): return {'actors': s.actors, **({'puffs': s.puffs} if s.puffs else {}), **({'fumes': s.fumes} if s.fumes else {})}
    def settled(s, base, k=0):
        """The picture once everybody has stopped."""
        px = np.asarray(base.convert('RGB')).copy(); on = []
        for a in s.actors:
            n = k
            for e in a['then']:
                if n < e[4]: on.append(e); break
                n -= e[4]
        for c, x, y, z, _ in sorted(on, key=lambda e: e[3]):
            if c < 0: continue
            b = s.film.cells[c]
            for j in range(b.shape[0]):
                for i in range(b.shape[1]):
                    X, Y = x + i, y + j
                    if 0 <= X < W and 0 <= Y < H and b[j, i, 3]: px[Y, X] = b[j, i, :3] if b[j, i, 3] > 200 else near(px[Y, X][None].astype(np.float32) * .62)[0]
        return Image.fromarray(px, 'RGB')

ease = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0.0, min(1.0, u)))
def blend(a, b, u):
    """Between two poses."""
    if isinstance(a, dict): return {k: blend(a.get(k), b.get(k), u) if k in a and k in b else (a.get(k) if u < .5 else b.get(k)) for k in {**a, **b}}
    if isinstance(a, (tuple, list)) and isinstance(b, (tuple, list)): return tuple(blend(p, q, u) for p, q in zip(a, b))
    if isinstance(a, bool) or a is None or b is None or isinstance(a, str): return a if u < .5 else b
    return a + (b - a) * u
def full(b, pose):
    """A pose with its knees worked out, so it can turn into another one."""
    k = lambda f: bend(pose['hip'], (f[0], f[1] + .22 * b['shin']), b['thigh'], b['shin'], 1); toe = lambda f: (*f, 0.0)[:3]
    return {'nod': 0.0, 'look': 0.0, 'lean': 0.0, 'low': False, **pose, 'knee': pose.get('knee') or k(pose['front']), 'backknee': pose.get('backknee') or k(pose['back']), 'front': toe(pose['front']), 'back': toe(pose['back'])}
def script(marks, n):
    """`marks` is (second, thing) in order: which one is on at each of `n` pictures."""
    out = []
    for i in range(n): out.append([m for m in marks if m[0] <= i / FPS + 1e-6][-1][1])
    return out
def exhaust_at(cam, name, X, Z, way):
    m = Thing(cam, X, Z, way); x, z = dict(blue=(-2.95, 1.26), red=(-2.25, .96), yellow=(-2.7, 1.18), green=(-2.3, .8), white=(-2.2, .9))[name]; p = m.px((x, .4, z)); return [round(p[0], 1), round(p[1], 1), 1 if math.cos(way) < 0 else -1, round(cam.k(Z), 2)]
def dusty(shot, cam, t, X, Z, way, how, r=1.0):
    for y in (-1.2, 1.2): m = Thing(cam, X, Z, way); p = m.px((-1.8, y, .1)); k = cam.k(Z); shot.puffs.append([round(t, 2), round(p[0], 1), round(p[1], 1), round(.3 * k * r, 1), round(1.25 * k * r, 1), round(-math.cos(way) * how * .22 * k, 1), round(-.8 * k * r, 1), 1.3, round(cam.row(Z) * 4) - 2])

def rolling(shot, cam, name, path, t0, seconds, then, wheel=.5, dust=True, **how):
    """A kart going somewhere. `path(u)` is where it is and which way it's pointing; it slows down and stops."""
    out, gone, last = [None] * round(t0 * FPS), 0.0, path(0); n = round(seconds * FPS)
    for i in range(n):
        u = 1 - (1 - i / n) ** 2; X, Z, w = path(u); step = math.hypot(X - last[0], Z - last[1]); gone += step; last = (X, Z, w); left = 1 - i / n
        out.append(kart(cam, name, X, Z, w, spin=gone / wheel, pitch=-.035 * math.sin(math.pi * min(1, i / n * 1.1)) + (.03 * math.sin((i - n) * 1.6) if left < .12 else 0), **{**how, 'nod': how.get('nod', 0) + (.08 if left > .15 else 0)}))
        if dust and step * FPS > 2: dusty(shot, cam, t0 + i / FPS, X, Z, w, step * FPS, min(1, step * FPS / 9))
    shot.play(out, then, shiver=how.get('seed', len(shot.actors) + 1))

def cloth(phase, amp, rock):
    """The yellow flag: a dish towel on a broom handle, held up in front of you."""
    lean = .1 + rock * math.sin(phase); px, py = 22, 196; up = (math.sin(lean), -math.cos(lean)); side = (math.cos(lean), math.sin(lean)); L = 150
    at = lambda d, o: (px + up[0] * d + side[0] * o, py + up[1] * d + side[1] * o); n = 22
    ripple = lambda q: amp * q ** .8 * math.sin(phase * 1.0 - q * 5.2 + .4); droop = lambda q: (1.5 + (7 - amp) * 1.6) * q ** 1.6
    top = [(at(L - 3, 0)[0] + q * 47 * (1 - .012 * abs(ripple(q))), at(L - 3, 0)[1] + ripple(q) + droop(q) - rock * 20 * q * math.cos(phase)) for q in np.linspace(0, 1, n)]; bot = [(at(L - 35, 0)[0] + q * 46, at(L - 35, 0)[1] + ripple(q + .06) + droop(q) - rock * 20 * q * math.cos(phase)) for q in np.linspace(0, 1, n)]
    def draw(g):
        g.move_to(*at(0, 0)); g.line_to(*at(L, 0)); g.set_source_rgba(*INKC, .95); g.set_line_width(4.6); g.stroke(); g.move_to(*at(0, 0)); g.line_to(*at(L, 0)); g.set_source_rgb(*hexc('#c89a60')); g.set_line_width(3.2); g.stroke(); g.move_to(*at(0, -.7)); g.line_to(*at(L, -.7)); g.set_source_rgb(*hexc('#e8c088')); g.set_line_width(.9); g.stroke()
        for i in range(n - 1):
            slope = (top[i + 1][1] - top[i][1]) / max(.5, top[i + 1][0] - top[i][0]); q = [top[i], top[i + 1], bot[i + 1], bot[i]]; g.move_to(*q[0]); [g.line_to(*v) for v in q[1:]]; g.close_path(); c = hexc('#f0c030', max(.7, min(1.18, 1.0 - slope * .55))); g.set_source_rgb(*c); g.fill_preserve(); g.set_source_rgb(*c); g.set_line_width(.4); g.stroke()
        for q in (.1, .2, .84, .92):
            for i in (int(q * (n - 1)),): g.move_to(*top[i]); g.line_to(*bot[i]); g.set_source_rgb(*hexc('#f8f0d8')); g.set_line_width(1.7); g.stroke()
        g.move_to(*top[0]); [g.line_to(*v) for v in top[1:] + bot[::-1]]; g.close_path(); g.set_source_rgba(*INKC, .95); g.set_line_width(1.0); g.stroke()
        for d in (4, 33): blob(g, *at(L - d, 0), 1.7, 1.4, '#e8dcc4', .5)
    return pressed(draw), 0, 0, 400

# ------------------------------------------------------------------------------------------------ what happens
def on_the_grid(film):
    """The last two roll up to the line. Tommy pushes one pedal, and then the other."""
    shot = Shot(film, 'out-track-grid'); cam = GRID; seats = []; base = grid(seats).picture(.34); L = math.pi
    # two karts come in along the far side and stop
    for name, X, t0, look in (('blue', -5.9, .3, [(0, 0), (6, .9), (8, 0), (14, -.7), (16, 0)]), ('white', 3.4, 1.5, [(0, 0), (3, -.9), (5, 0), (11, .8), (13, 0)])):
        then = [kart(cam, name, X, 32.6, L, yaw=y) for y in dict.fromkeys(q for _, q in look)]; by = dict(zip(dict.fromkeys(q for _, q in look), then))
        rolling(shot, cam, name, lambda u, X=X: (24 + (X - 24) * u, 32.6, L), t0, 3.6, [by[y] for y in script(look, 240)]); shot.fumes.append([*exhaust_at(cam, name, X, 32.6, L), round(t0 + 3.6, 1)])
    def sitting(name, X, Z, way, marks):
        made = {}; frames = []
        for h in script(marks, 240):
            key = tuple(sorted(h.items())); made[key] = made.get(key) or kart(cam, name, X, Z, way, **h); frames.append(made[key])
        shot.play([], frames, shiver=len(shot.actors) + 1); shot.fumes.append([*exhaust_at(cam, name, X, Z, way), 0])
    wave = [(t0 + i * .25, dict(yaw=-1.9, far='wave' if i % 2 else 'up')) for t0 in (9.0,) for i in range(8)]
    sitting('green', -8.6, 24.6, L, [(0, {}), (2.5, dict(yaw=-1.1)), (4.5, {}), *wave, (11, {}), (15, dict(yaw=.9)), (17, dict(yaw=0, nod=.1)), (18, {})])
    tap = [(6 + i * .25, dict(yaw=-.4 if i < 8 else 0, turn=.08 if i % 2 else -.08)) for i in range(10)]
    sitting('yellow', -.9, 25.4, L, [(0, {}), *tap, (8.5, {}), (12.5, dict(yaw=2.4)), (14, {}), (16, dict(yaw=-1.3)), (18.5, {})])
    # Tommy and his kid. She looks at the wheel, or he does; the story never says which, and the helmet stays on.
    down, at_him, ahead = dict(yaw=-1.0, nod=.16), dict(yaw=-.45), {}
    sitting('red', 8.7, 24.6, L + .0, [(0, at_him), (1.0, down), (3.2, at_him), (3.6, dict(yaw=-.45, nod=.12)), (3.9, at_him), (5.0, down), (7.2, at_him), (7.6, dict(yaw=-.45, nod=.12)), (7.9, at_him), (8.2, dict(yaw=-.45, nod=.12)), (8.5, at_him), (10.5, ahead), (12.6, dict(yaw=0, nod=.08)), (12.9, ahead), (13.2, dict(yaw=0, nod=.08)), (13.5, ahead), (16.5, at_him)])
    rest, push = kneeling(GROWN, (1.55, 1.25), (1.7, 1.75), .2), kneeling(GROWN, (2.02, .92), (1.7, 1.75), .34, nod=.12); push2 = kneeling(GROWN, (2.12, 1.12), (1.7, 1.75), .36, nod=.12)
    back_ = kneeling(GROWN, (.9, 1.5), (1.7, 1.75), .1); pat, patted = kneeling(GROWN, (2.3, 3.7), (1.6, 1.7), .2, nod=-.08), kneeling(GROWN, (2.4, 3.4), (1.6, 1.7), .22, nod=-.08); knee = kneeling(GROWN, (.95, 1.55), (1.05, 1.5), .06)
    keys = [(0, rest), (1.0, rest), (1.25, push), (2.9, push), (3.2, rest), (5.0, rest), (5.25, push2), (6.9, push2), (7.2, rest), (8.6, back_), (10.6, back_), (11.8, knee), (12.2, pat), (12.4, patted), (12.65, pat), (12.85, patted), (13.1, pat), (13.5, knee), (18.4, knee), (19.2, rest), (20, rest)]
    frames, seen = [], {}
    for i in range(240):
        t = i / FPS; a = [q for q in keys if q[0] <= t + 1e-6][-1]; b = next((q for q in keys if q[0] > t + 1e-6), a); u = 0 if b[0] == a[0] else ease((t - a[0]) / (b[0] - a[0])); key = (id(a[1]), id(b[1]), round(u, 2) if a[1] is not b[1] else 0)
        seen[key] = seen.get(key) or someone(cam, TOMMY, 5.5, 23.7, blend(full(GROWN, a[1]), full(GROWN, b[1]), u)); frames.append(seen[key])
    shot.play([], frames)
    # the grandstand
    r = random.Random(12); cells = [[film.cell(pressed(lambda g: fan(g, look, p), 18, 27)) for p in POSES] for look in FANS]; people = []
    for row, x, y, z in sorted(seats, key=lambda q: -q[3]):
        fx, fy = cam.at(x + r.uniform(-.2, .2), y, z)
        if r.random() < .7 and -8 < fx < 226 and fy > -4: people.append([round(fx) - 9, round(fy) - 21, r.randrange(len(FANS))])
    shot.crowd = {'cells': cells, 'people': people, 'fence': int(cam.at(0, 3.4, 44.6)[1])}
    return shot, base

def straw(at, t, seed=9, n=70):
    """Hay thrown up by a go-kart, `t` seconds after."""
    r = random.Random(seed); cam = TURN
    def draw(g):
        for i in range(n):
            vx, vy, vz = r.gauss(1.5, 4.5), r.uniform(3, 13), r.gauss(1.5, 3.5); s0 = r.uniform(-1.2, 1.2); spin = r.uniform(-9, 9); a0 = r.uniform(0, 6.28); ln = r.uniform(.25, .6); drag = r.uniform(.55, 1); c = r.choice(['#f0d488', '#d8ac50', '#f8e4a0', '#e4bc68'])
            y0 = r.uniform(.4, 1.8); land = (vy + math.sqrt(vy * vy + 2 * 24 * y0)) / 24; q = min(t, land); X, Y, Z = at[0] + s0 + vx * q * drag, max(.03, y0 + vy * q - 12 * q * q), at[1] - vz * q * drag
            if t >= land and i % 3 == 0 and at[0] + s0 + vx * land * drag > 9 and Z > 31: continue
            a = a0 + spin * q; x, y = cam.at(X, Y, Z); k = cam.k(Z) * ln; dy = math.sin(a) * k * (1 if t < land else .25); g.move_to(x - math.cos(a) * k, y - dy); g.line_to(x + math.cos(a) * k, y + dy); g.set_source_rgb(*hexc(c)); g.set_line_width(1.05); g.stroke()
    return pressed(draw)
STOPPED = dict(red=(-2.6, 35.6), yellow=(-6.2, 28.6), green=(-12.0, 35.4), white=(-14.4, 28.0))
HIT, BLUE = 2.0, (12.0, 31.2)
OWNED = [(.72, (3.4, -.6, .5, 0), .5), (.82, (3.3, .9, -.5, .34), 1.1), (.93, (.8, .5, -.16, 0), .3), (1.04, (.15, .1, -.04, 0), .12)]
def bales(shot, first, then_n=240):
    """The ones it hits, before and after: how far each goes, which way it ends up, and how high it hops."""
    def one(i, t):
        a, (dx, dz, turn, tip), hop = OWNED[i]; X, Z = rim(OUT, a); X, Z = X + math.sin(a) * 1.2, Z - math.cos(a) * 1.2; u = 0 if t <= 0 else 1 - math.exp(-t * 7); y = max(0.0, hop * math.sin(math.pi * min(1, t / .55))) if t > 0 else 0
        m = bale(TURN, X + dx * u, Z + dz * u, -a + turn * u, tip * u, y + abs(tip) * u * .9, seed=30 + i); fx, fy = TURN.at(X + dx * u, 0, Z + dz * u); k = TURN.k(Z + dz * u); w, h = int(k * 5.4), int(k * 5); x0, y0 = round(fx) - w // 2, round(fy) - int(k * 3.6); b = pressed(m.draw, w, h, x0, y0); g = Thing(TURN, X + dx * u, Z + dz * u, -a + turn * u); under(b, [g.px(p) for p in ((-1.5, -.8, 0), (1.7, -.8, 0), (1.9, 1.1, 0), (-1.3, 1.1, 0))], x0, y0); return b, x0, y0, fy
    for i in range(len(OWNED)):
        end = one(i, 9); shot.play([one(i, f / FPS - HIT) if f / FPS < HIT + 1.4 else end for f in range(round((HIT + 1.5) * FPS))] if first else [], [end] * then_n)
def boy(t_look, n=240, **kw):
    """The boy in the blue kart, breathing."""
    made = {}; out = []
    for i, h in enumerate(script(t_look, n)):
        key = (tuple(sorted(h.items())), i // 10 % 2); made[key] = made.get(key) or kart(TURN, 'blue', *BLUE, .06, pitch=.05, straw=9, **{**h, 'lean': h.get('lean', 0) + (.04 if key[1] else 0), 'nod': h.get('nod', 0) + (.05 if key[1] else 0)}); out.append(made[key])
    return out
def queue(shot, who, first=False):
    """The others, stopped, with their engines running."""
    looks = dict(red=[(0, dict(yaw=.0)), (4, dict(yaw=.35)), (12, {})], yellow=[(0, {}), (5, dict(yaw=.9)), (7, {}), (13, dict(yaw=-.6)), (15.5, {})], green=[(0, dict(lean=.2)), (3, {}), (9, dict(yaw=1.2)), (11, {}), (16, dict(lean=.2))], white=[(0, {}), (2, dict(yaw=.6)), (6, dict(lean=.2)), (10, {}), (17, dict(yaw=1.4)), (19, {})])
    for i, name in enumerate(who):
        X, Z = STOPPED[name]; made = {}; then = []
        for h in script(looks[name], 240): key = tuple(sorted(h.items())); made[key] = made.get(key) or kart(TURN, name, X, Z, 0.0, **h); then.append(made[key])
        if first: t0 = 3.0 + 1.15 * i; rolling(shot, TURN, name, lambda u, X=X, Z=Z: (-29 + (X + 29) * u, Z + (1 - u) ** 2 * (30.5 - Z), 0.0), t0, 3.2, then); shot.fumes.append([*exhaust_at(TURN, name, X, Z, 0), round(t0 + 3.2, 1)])
        else: shot.play([], then, shiver=i + 1); shot.fumes.append([*exhaust_at(TURN, name, X, Z, 0), 0])
def waving(shot, n, amp, rock, first=()):
    shot.play(list(first), [cloth(i / n * 2 * math.pi, amp, rock) for i in range(n)])

def the_crash(film):
    shot = Shot(film, 'out-track-crash'); cam = TURN; frames = [None] * round(.7 * FPS); spin = 0.0; hit = round(HIT * FPS); X0, end = 10.0, BLUE[0]
    for f in range(len(frames), hit + 30):
        t = f / FPS - HIT; v = 20.0
        if t < 0: X = X0 + v * t; w = .05 * math.sin(t * 9); spin += v / FPS / .5; frames.append(kart(cam, 'blue', X, BLUE[1], w, spin=spin, pitch=.02 * math.sin(t * 23), up=abs(math.sin(t * 17)) * .06, lean=-.3, near='wheel', yaw=0)); dusty(shot, cam, f / FPS, X, BLUE[1], 0, 9, 1.15)
        else:
            u = 1 - math.exp(-t * 8); X = X0 + (end - X0) * u + .35 * math.exp(-t * 5) * math.sin(t * 13); nose = -.2 * math.exp(-t * 5) * math.cos(t * 9) + .05 * u; frames.append(kart(cam, 'blue', X, BLUE[1], .06 * u, spin=spin + u, pitch=nose, up=.5 * math.exp(-t * 5) * math.sin(min(math.pi, t * 11)), lean=.9 * math.exp(-t * 4) * math.cos(t * 7), nod=.2 * math.exp(-t * 3), straw=min(9, int(t * 30))))
    shot.play(frames, boy([(0, dict(nod=.1, near='down', far='down')), (5, dict(yaw=0, near='down', far='down')), (9, dict(yaw=.9, near='down', far='down')), (12, dict(nod=.14, near='down', far='down'))]))
    bales(shot, True); at = (14.4, 30.6); last = straw(at, 9), 0, 0, 0
    shot.play([None] * hit + [(straw(at, i / FPS), 0, 0, 399 if i < 14 else 0) for i in range(20)], [last] * 240)
    r = random.Random(3); cx, cy = cam.at(14.2, .3, 30.8)
    for i in range(26): shot.puffs.append([round(HIT + r.uniform(0, .5), 2), round(cx + r.uniform(-16, 14), 1), round(cy - r.uniform(0, 9), 1), round(r.uniform(2, 4), 1), round(r.uniform(6, 11), 1), round(r.uniform(-14, 16), 1), round(-r.uniform(5, 20), 1), round(r.uniform(1.2, 2.6), 1), 1600])
    queue(shot, ['red', 'yellow', 'green', 'white'], True); waving(shot, 12, 6.0, .13); return shot

GRASS = (1.2, 45.8, -.36)
def after(shot, seated=True):
    """How it all looks once the dust has gone."""
    bales(shot, False); shot.play([], [(straw((14.4, 30.6), 9), 0, 0, 0)] * 240); queue(shot, ['yellow', 'green', 'white'])
def pulling_over(film):
    shot = Shot(film, 'out-track-over'); cam = TURN; after(shot); shot.play([], boy([(0, dict(nod=.1, near='down', far='down')), (5, dict(yaw=0, near='down', far='down')), (9, dict(yaw=.9, near='down', far='down')), (12, dict(nod=.14, near='down', far='down'))]))
    (x0, z0), (x1, z1, w1) = STOPPED['red'], GRASS; pts = [(x0, z0), (x0 + 3.6, z0 + .2), (x1 - 1.6, z1 - 5.5), (x1, z1)]
    def path(u):
        b = lambda t: tuple((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * q + 3 * (1 - t) * t * t * r + t ** 3 * v for p, q, r, v in zip(*pts)); X, Z = b(u); a, c = b(min(1, u + .02)), b(max(0, u - .02)); way = math.atan2(-(a[1] - c[1]), a[0] - c[0]); return X, Z, way * (1 - ease((u - .8) / .2)) + w1 * ease((u - .8) / .2)
    still_ = kart(cam, 'red', x0, z0, 0.0); wait = [still_] * round(.9 * FPS); n = round(4.2 * FPS); frames = list(wait); gone, last = 0.0, path(0)
    for i in range(n):
        q = i / n; u = ease(min(1, q * 1.0)); X, Z, w = path(u); step = math.hypot(X - last[0], Z - last[1]); gone += step; last = (X, Z, w); frames.append(kart(cam, 'red', X, Z, w, spin=gone / .46, up=abs(math.sin(gone * 1.4)) * .08 * (Z > 41), yaw=.3 * (q > .5)))
        if i % 3 == 0 and step * FPS > 2 and Z < 42: dusty(shot, cam, .9 + q * 4.2, X, Z, w, 6, .6)
    off = kart(cam, 'red', *GRASS); sigh = kart(cam, 'red', *GRASS, yaw=.7); shot.play(frames, [off] * 60 + [sigh] * 60 + [off] * 36 + [kart(cam, 'red', *GRASS, near='down', far='down', nod=.1)] * 84); m = exhaust_at(cam, 'red', *GRASS)
    for i in range(7): shot.puffs.append([round(5.1 + i * .16, 2), m[0], m[1], 1.0, 3.2, -4, -7, 1.6, 1600])
    waving(shot, 24, 3.4, .03); return shot

def walk(b, q, speed):
    """One step and the next: `q` 0 to 1 is both. Feet on the ground stay where they were put."""
    t, s = b['thigh'], b['shin']; stride = speed
    def foot(p):
        p %= 1
        if p < .58: u = p / .58; return (stride * (.5 - u), 0, 0.0)
        u = (p - .58) / .42; return (stride * (-.5 + ease(u)), .34 * math.sin(math.pi * u), -.5 * (1 - u) + .3 * u)
    a, c = foot(q), foot(q + .5); hip = (0, (t + s * 1.12) * .985 - .04 * math.cos(q * 4 * math.pi)); sw = math.sin(q * 2 * math.pi); h = hip[1] + b['body'] * .25
    return dict(hip=hip, lean=.07, front=a, back=c, near=(-.42 * math.cos(q * 2 * math.pi) + .1, h), far=(.42 * math.cos(q * 2 * math.pi) + .1, h), look=.35)
def going_back(film):
    shot = Shot(film, 'out-track-help'); cam = TURN; after(shot); shot.play([], [kart(cam, 'red', *GRASS, who=False)] * 240); b = KID; stand_ = walk(b, .25, 0.0); stand_ = {**stand_, 'front': (.16, 0, 0), 'back': (-.16, 0, 0), 'near': (.12, stand_['hip'][1] + .1), 'far': (.05, stand_['hip'][1] + .1)}
    # sitting, up on the seat, a jump down on this side, across the grass and the dirt, and down on one knee
    frames = [kart(cam, 'red', *GRASS)] * round(.7 * FPS); empty = (GRASS[0], GRASS[1]); out = [None] * len(frames); X, Z = GRASS[0], GRASS[1]
    crouch = {**stand_, 'hip': (-.2, stand_['hip'][1] * .62), 'lean': .5, 'near': (.7, 1.2), 'far': (.8, 1.2)}
    for i in range(7): u = ease(i / 6); out.append(someone(cam, HIS, X - .2, Z - .06, blend(full(b, crouch), full(b, stand_), u), up=.7)); frames.append(None)
    for i in range(3): out.append(someone(cam, HIS, X - .2, Z - .06, stand_, up=.7)); frames.append(None)
    land = (X + .3, Z - 2.4)
    for i in range(6): u = i / 5; out.append(someone(cam, HIS, X - .2 + (land[0] - X + .2) * u, Z - .06 + (land[1] - Z + .06) * u, blend(full(b, stand_), full(b, crouch), .5 * math.sin(math.pi * u) + .3 * u), up=.7 * (1 - u) + .8 * math.sin(math.pi * u))); frames.append(None)
    for i in range(3): out.append(someone(cam, HIS, *land, blend(full(b, crouch), full(b, stand_), (i + 1) / 3))); frames.append(None)
    goal = (7.1, 28.3); far = math.hypot(goal[0] - land[0], goal[1] - land[1]); pace = 5.0; n = round(far / pace * FPS); step = 1.72
    for i in range(1, n + 1): u = i / n; out.append(someone(cam, HIS, land[0] + (goal[0] - land[0]) * u, land[1] + (goal[1] - land[1]) * u, walk(b, i / FPS * pace / (step / .58) , step))); frames.append(None)
    here = kneeling(b, (.98, 1.0), (.9, .85), .2, look=.1); hand = kneeling(b, (1.25, 1.62), (.9, .85), .24, look=.0); told = kneeling(b, (1.25, 1.5), (.9, .85), .24, look=.0, nod=.12); point = kneeling(b, (1.3, 1.02), (.9, .85), .3, look=.2, nod=.14)
    for i in range(3): out.append(someone(cam, HIS, *goal, blend(full(b, walk(b, n / FPS * pace / (step / .58), step)), full(b, stand_), (i + 1) / 3)))
    for i in range(6): out.append(someone(cam, HIS, *goal, blend(full(b, stand_), full(b, here), ease((i + 1) / 6))))
    keys = [(0, here), (1.0, here), (1.4, hand), (5.0, hand), (5.2, told), (5.4, hand), (5.65, told), (5.9, hand), (9.0, hand), (9.5, point), (12.0, point), (12.4, here), (18, here), (20, here)]; then, seen = [], {}
    for i in range(240):
        t = i / FPS; a = [q for q in keys if q[0] <= t + 1e-6][-1]; c = next((q for q in keys if q[0] > t + 1e-6), a); u = 0 if c[0] == a[0] or a[1] is c[1] else ease((t - a[0]) / (c[0] - a[0])); key = (id(a[1]), id(c[1]) if u else 0, round(u, 2)); seen[key] = seen.get(key) or someone(cam, HIS, *goal, blend(full(b, a[1]), full(b, c[1]), u)); then.append(seen[key])
    shot.play(frames, [None]); shot.play(out, then); slump, turned, nods = dict(nod=.1, near='down', far='down'), dict(yaw=2.0, near='down', far='down'), dict(yaw=2.0, nod=.16, near='down', far='down')
    settle = boy([(0, slump), (3.6, dict(yaw=1.2, near='down', far='down')), (4.4, turned)], len(out) // 20 * 20 + 20); shot.play(settle[:len(out)], boy([(0, turned), (6.2, nods), (6.5, turned), (6.8, nods), (7.1, turned), (9.7, dict(yaw=.3, nod=.14, near='down', far='down')), (12.2, turned)]))
    waving(shot, 24, 3.4, .03); return shot

if __name__ == '__main__':
    root = os.path.abspath(f'{HERE}/../..'); look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None; out = look or f'{root}/public/art/scenes'; os.makedirs(out, exist_ok=True); film = Film()
    first, base = on_the_grid(film); base.save(f'{out}/out-track-grid-m.png'); turn = turn_three().picture(.34); turn.save(f'{out}/out-track-turn-m.png'); shots = [(first, base), *((make(film), turn) for make in (the_crash, pulling_over, going_back))]
    # the crowd goes in the still picture too
    r = random.Random(8); still = np.asarray(base).copy()
    for x, y, who in first.crowd['people']:
        c, dx, dy = first.crowd['cells'][who][r.choice([0, 0, 0, 1, 2, 3, 5])]; b = film.cells[c]
        for j in range(b.shape[0]):
            for i in range(b.shape[1]):
                if b[j, i, 3] > 200 and 0 <= x + dx + i < W and 0 <= y + dy + j < first.crowd['fence']: still[y + dy + j, x + dx + i] = b[j, i, :3]
    sheet, at = film.sheet(); listed(sheet).save(f'{out}/raceday.png', transparency=ALPHA); data = {'cells': at, 'shots': {s.name: s.data() for s, _ in shots}}; data['shots']['out-track-grid']['crowd'] = first.crowd
    for shot, b in shots: shot.settled(Image.fromarray(still) if shot is first else b).save(f'{out}/{shot.name}.png')
    with open(f'{out}/raceday.json' if look else f'{root}/src/game/motion/raceday.json', 'w') as f: json.dump(data, f, separators=(',', ':')); f.write('\n')
    print('race day:', len(film.cells), 'drawings on a sheet', sheet.size, os.path.getsize(f'{out}/raceday.png') // 1024, 'KB')
