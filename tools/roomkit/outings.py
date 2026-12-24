"""The places the weekends happen (src/game/weekend/places.ts), painted.

Nobody is in them: the crew are in the words, and their faces are beside the words. Each is drawn large with cairo
(antialiased, lit, a little rough), brought down to 320x180, and pressed into the same colours as the rest of
public/art/scenes (social_scenes.scene_colours), so they sit next to the painted ones.

    python3 tools/roomkit/outings.py              # all of them
    python3 tools/roomkit/outings.py out-porch    # one
    python3 tools/roomkit/outings.py --from PAINTING.png out-porch   # press a real painting in instead
    python3 tools/roomkit/outings.py --check      # every place is 320x180, in the scene colours, at most 72 of them
    python3 tools/roomkit/outings.py --ref DIR    # the layouts at 1280x720, smooth and with blank signs, to paint from

A place in PAINTED came from a painting: the source is kept in reference/painted/scenes/, its signs are stamped from
WORDS, and drawing "all of them" leaves it alone.

Drawing needs cairocffi, numpy and Pillow; --from and --check need only the last two. Same seed, same picture.
"""
import contextlib, math, os, random, sys
import numpy as np
try: import cairocffi as cairo
except ImportError: cairo = None      # --from and --check don't draw
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault('CC_REPO', os.path.abspath(f'{HERE}/../..'))
from scenekit import BAYER, GLYPH, H, W, REPO
from social_scenes import fit_169, scene_colours, stamp_words

K = 4                     # drawn this many times larger
OUT = os.environ.get('SCENES_OUT', f'{REPO}/public/art/scenes')
INK = '#1c120c'
MAX_COLOURS = 72
REF = False               # --ref: hand back the big smooth picture, with nothing written on the signs

# The motion (src/game/motion/) draws some things itself, so it needs the place without them, and sometimes the place a
# moment later. 'm': no steam, no smoke, no falling star, no still rain, no crowd, no flag, no fifth tree. 'b': the same, and the heron, the cat or the dog has moved.
MOMENT = ''
MOVING = ['out-ballfield', 'out-stones', 'out-firehall', 'out-school', 'out-reeds', 'out-track', 'out-track-crash', 'out-boatyard', 'out-hill', 'out-trailend']
LATER = ['out-reeds', 'home-holt', 'out-party']

# Places that came from a painting. Add the id here before you run --from.
PAINTED = {'out-porch', 'out-league'}
# What is written on a painted place's signs: (x, y, text, colour, scale), the top left of the first letter in 320x180
# pixels. A letter is 3x5 times the scale, and steps 4 times the scale.
WORDS = {
    # each lane's number and score, over the lane
    'out-league': [w for i, n in enumerate(range(4, 16)) for x in [round(160 + (i - 5.5) * 26.64 - (10.5 if n > 9 else 8.5))]
                   for w in ((x, 23, str(n), '#fff8e4', 1), (x + (10 if n > 9 else 6), 23, str(97 + i * 31 % 88), '#fff8e4', 1))],
}

def rgb(c, k=0.0):
    c = c.lstrip('#'); v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [min(1, max(0, x + (1 - x) * k if k > 0 else x * (1 + k))) for x in v]
def mixc(a, b, t):
    a, b = rgb(a), rgb(b)
    return '#' + ''.join(f'{int(round((x + (y - x) * t) * 255)):02x}' for x, y in zip(a, b))
def tone(c, k): return '#' + ''.join(f'{int(round(x * 255)):02x}' for x in rgb(c, k))

class Art:
    def __init__(s, seed):
        s.surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W * K, H * K)
        s.g = cairo.Context(s.surf); s.g.scale(K, K)
        s.rnd = random.Random(seed); s.seed = seed
        s.g.set_line_cap(cairo.LINE_CAP_ROUND); s.g.set_line_join(cairo.LINE_JOIN_ROUND)
    # --- plain shapes
    @contextlib.contextmanager
    def only(s, show):
        """Draw this only if `show`. The dice are thrown either way, so nothing else in the picture changes."""
        s.g.save()
        if not show: s.g.new_path(); s.g.rectangle(0, 0, 0, 0); s.g.clip()
        yield
        s.g.restore()
    def ink(s, col, a=1.0): s.g.set_source_rgba(*rgb(col), a)
    def poly(s, pts, col, ol=.45, a=1.0):
        g = s.g; g.move_to(*pts[0]); [g.line_to(*p) for p in pts[1:]]; g.close_path(); s.ink(col, a)
        if ol: g.fill_preserve(); s.ink(INK, .85); g.set_line_width(ol); g.stroke()
        else: g.fill()
    def rect(s, x, y, w, h, col, ol=.45, a=1.0): s.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], col, ol, a)
    def box(s, x, y, w, h, col, top=0.0, ol=.45):
        """A box seen from the front: lit along the top, darker toward the foot."""
        g = s.g; p = cairo.LinearGradient(0, y, 0, y + h)
        p.add_color_stop_rgb(0, *rgb(col, .16)); p.add_color_stop_rgb(.3, *rgb(col)); p.add_color_stop_rgb(1, *rgb(col, -.3))
        g.rectangle(x, y, w, h); g.set_source(p); g.fill_preserve(); s.ink(INK, .85); g.set_line_width(ol); g.stroke()
        if top: s.poly([(x, y), (x + w, y), (x + w - top, y - top), (x + top, y - top)], tone(col, .28), ol)
    def oval(s, cx, cy, rx, ry, col, ol=.45, a=1.0):
        g = s.g; g.save(); g.translate(cx, cy); g.scale(max(rx, .01), max(ry, .01)); g.arc(0, 0, 1, 0, 2 * math.pi); g.restore(); s.ink(col, a)
        if ol: g.fill_preserve(); s.ink(INK, .85); g.set_line_width(ol); g.stroke()
        else: g.fill()
    def line(s, x1, y1, x2, y2, w, col, a=1.0):
        g = s.g; g.move_to(x1, y1); g.line_to(x2, y2); s.ink(col, a); g.set_line_width(w); g.stroke()
    def curve(s, pts, w, col, a=1.0):
        g = s.g; g.move_to(*pts[0]); g.curve_to(*pts[1], *pts[2], *pts[3]); s.ink(col, a); g.set_line_width(w); g.stroke()
    def words(s, x, y, t, col, k=1):
        if REF: return
        s.ink(col)
        for ch in t.upper():
            for i, b in enumerate(GLYPH.get(ch, GLYPH[' '])):
                if b == '1': s.g.rectangle(x + (i % 3) * k, y + (i // 3) * k, k, k); s.g.fill()
            x += 4 * k
    # --- light
    def glow(s, cx, cy, r, col, a=.5, squash=1.0):
        g = s.g; g.save(); g.set_operator(cairo.OPERATOR_SCREEN); g.translate(cx, cy); g.scale(1, squash)
        p = cairo.RadialGradient(0, 0, 0, 0, 0, r)
        for t, m in ((0, 1), (.25, .62), (.55, .22), (1, 0)): p.add_color_stop_rgba(t, *rgb(col), a * m)
        g.set_source(p); g.arc(0, 0, r, 0, 2 * math.pi); g.fill(); g.restore()
    def dim(s, col, a, x=0, y=0, w=W, h=H):
        g = s.g; g.save(); g.set_operator(cairo.OPERATOR_MULTIPLY); s.ink(col, a); g.rectangle(x, y, w, h); g.fill(); g.restore()
    def fade(s, y0, y1, col, a0, a1, op=cairo.OPERATOR_OVER):
        g = s.g; g.save(); g.set_operator(op); p = cairo.LinearGradient(0, y0, 0, y1)
        p.add_color_stop_rgba(0, *rgb(col), a0); p.add_color_stop_rgba(1, *rgb(col), a1)
        g.set_source(p); g.rectangle(0, min(y0, y1), W, abs(y1 - y0)); g.fill(); g.restore()
    # --- out of doors
    def sky(s, stops, y1=H):
        p = cairo.LinearGradient(0, 0, 0, y1)
        for i, c in enumerate(stops): p.add_color_stop_rgb(i / (len(stops) - 1), *rgb(c))
        s.g.set_source(p); s.g.rectangle(0, 0, W, H); s.g.fill()
    def cloud(s, cx, cy, w, h, light, dark, n=26, a=.55):
        for i in range(n):
            t = s.rnd.uniform(-1, 1); rr = h * (1 - abs(t) ** 1.7) * s.rnd.uniform(.35, .8) + .8
            x = cx + t * w / 2; y = cy - rr * .35 + s.rnd.uniform(-.25, .2) * h
            s.oval(x, y + rr * .35, rr * 1.7, rr * .62, dark, 0, a * .55); s.oval(x, y, rr * 1.45, rr * .5, light, 0, a * .6)
    def noise1(s, x, seed, rough=1.0):
        r = random.Random(seed); ph = [r.uniform(0, 9) for _ in range(6)]
        return sum(math.sin(x * f * rough + p) * am for f, p, am in zip((.018, .041, .083, .17, .33, .7), ph, (1, .6, .35, .2, .12, .07))) / 1.8
    def ridge(s, y, amp, col, seed, rough=1.0, trees=0.0):
        g = s.g; g.move_to(0, H)
        for i in range(0, W * 2 + 1):
            x = i / 2; yy = y + amp * s.noise1(x, seed, rough)
            if trees: yy -= trees * abs(math.sin(x * 1.9 + seed) * .5 + math.sin(x * 3.7 + seed * 2) * .35 + math.sin(x * 7.3) * .15)
            g.line_to(x, yy)
        g.line_to(W, H); g.close_path(); s.ink(col); g.fill()
    def tree(s, x, base, h, col, light=-1, spread=.62, a=1.0):
        """A round tree: dark mass, then lit clumps toward the light."""
        w = h * spread
        s.poly([(x - h * .035, base), (x + h * .035, base), (x + h * .02, base - h * .5), (x - h * .02, base - h * .5)], '#3a2418', 0, a)
        for k, dx, n in ((-.38, 0, 34), (-.12, .1, 30), (.14, .24, 22), (.34, .36, 12)):
            for _ in range(n):
                an = s.rnd.uniform(0, 2 * math.pi); r = math.sqrt(s.rnd.random())
                px = x + math.cos(an) * r * w * .5 * (1 - dx * .7) + light * w * dx * .42; py = base - h * .62 + math.sin(an) * r * h * .36 * (1 - dx * .6) - h * dx * .16
                s.oval(px, py, h * s.rnd.uniform(.045, .1), h * s.rnd.uniform(.035, .075), tone(col, k) if k <= 0 else mixc(col, '#5a9a48', k * 2.2), 0, a)
    def pine(s, x, base, h, col, light=-1):
        s.rect(x - h * .02, base - h * .15, h * .04, h * .15, '#33201a', 0)
        n = max(5, int(h / 5))
        for i in range(n):
            t = i / n; y = base - h * .1 - t * h * .86; w = h * .26 * (1 - t) + .6
            for q in range(5):
                j = s.rnd.uniform(-1, 1); s.poly([(x + j * w * .3, y - h * .13), (x + j * w - w * .22, y + s.rnd.uniform(0, 1.4)), (x + j * w + w * .22, y + s.rnd.uniform(0, 1.4))], tone(col, .16 if j * light > .25 else -.18 if j * light < -.3 else 0), 0)
    def grass(s, y0, y1, cols, n=900, far=.5, near=3.2):
        for _ in range(n):
            t = s.rnd.random() ** .7; y = y0 + (y1 - y0) * t; x = s.rnd.uniform(-2, W + 2); ln = far + (near - far) * t
            s.line(x, y, x + s.rnd.uniform(-.4, .4) * ln, y - ln, .22 + .35 * t, s.rnd.choice(cols), .75)
    def water(s, y0, y1, cols, n=420, x0=0, x1=W):
        for _ in range(n):
            t = s.rnd.random(); y = y0 + (y1 - y0) * t; ln = 2 + 12 * t * s.rnd.random(); x = s.rnd.uniform(x0, x1)
            s.line(x - ln / 2, y, x + ln / 2, y, .25 + .6 * t, s.rnd.choice(cols), .5)
    def bulbs(s, x0, y0, x1, y1, sag, n, cols=('#ffd890',), r=.75, gl=7):
        pts = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)) for t in [i / 40 for i in range(41)]]
        for a, b in zip(pts, pts[1:]): s.line(*a, *b, .28, '#2a1a12', .9)
        for i in range(n):
            t = (i + .5) / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) + .9; c = cols[i % len(cols)]
            s.glow(x, y, gl, '#ffd890', .5); s.oval(x, y, r, r * 1.15, tone(c, .35), 0)
    def boards(s, x, y, w, h, col, step=4, ol=.45):
        s.box(x, y, w, h, col, 0, ol); k = y + step
        while k < y + h - .5: s.line(x + .3, k, x + w - .3, k, .3, tone(col, -.42), .8); s.line(x + .3, k + .45, x + w - .3, k + .45, .25, tone(col, .2), .5); k += step
    def planks(s, y0, col, vx=W / 2, vy=None, n=17):
        """A floor going away from you."""
        vy = y0 - 60 if vy is None else vy
        g = s.g; p = cairo.LinearGradient(0, y0, 0, H); p.add_color_stop_rgb(0, *rgb(col, -.35)); p.add_color_stop_rgb(1, *rgb(col))
        g.rectangle(0, y0, W, H - y0); g.set_source(p); g.fill()
        for i in range(-n, n + 1):
            xb = vx + i * W / n * 1.15; t = (y0 - vy) / (H - vy); s.line(vx + (xb - vx) * t, y0, xb, H, .35, tone(col, -.5), .6)
            for _ in range(2):
                q = s.rnd.uniform(.05, 1); s.line(vx + (xb - vx) * (t + (1 - t) * q), y0 + (H - y0) * q, vx + (xb + W / n * 1.15 - vx) * (t + (1 - t) * q), y0 + (H - y0) * q, .3, tone(col, -.45), .5)
    def picnic(s, x, y, w, col='#8a5a38', cloth=None):
        d = w * .16
        s.poly([(x + d * .3, y + 7), (x + w + d * .3, y + 7), (x + w + d * .3, y + 8.3), (x + d * .3, y + 8.3)], tone(col, -.3))
        for lx in (x + w * .12, x + w * .88): s.line(lx, y + 1, lx - 2, y + 10, .9, tone(col, -.45)); s.line(lx, y + 1, lx + 2, y + 10, .9, tone(col, -.45))
        s.poly([(x, y), (x + w, y), (x + w - d, y - 4), (x + d, y - 4)], cloth or tone(col, .15)); s.rect(x, y, w, 1.4, tone(cloth or col, -.2))
    def wheel(s, x, y, r):
        s.oval(x, y, r, r, '#1a1614'); s.oval(x, y, r * .5, r * .5, '#8a8f94', .3); s.oval(x, y, r * .18, r * .18, '#3a3f44', 0)
    # --- done
    def picture(s, vign=.42, grain=.018, dith=.034, warm=None):
        a = np.frombuffer(bytes(s.surf.get_data()), np.uint8).reshape(H * K, s.surf.get_stride(), 1)[:, :W * K * 4].reshape(H * K, W * K, 4)[:, :, 2::-1].astype(np.float32) / 255
        r = np.random.default_rng(s.seed)
        g = np.kron(r.normal(0, 1, (H, W // 2)), np.ones((K, K * 2))).astype(np.float32); a = a * (1 + grain * g[..., None])
        yy, xx = np.mgrid[0:H * K, 0:W * K].astype(np.float32)
        rr = np.sqrt(((xx / (W * K) - .5) * 1.75) ** 2 + ((yy / (H * K) - .5) * 1.8) ** 2)
        a *= (1 - vign * np.clip(rr - .5, 0, 1) ** 1.35)[..., None]
        if warm: a *= np.array(rgb(warm), np.float32) * 1.12
        big = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGB')
        if REF: return big
        im = big.resize((W, H), Image.BOX)
        b = np.asarray(im).astype(np.float32); y, x = np.mgrid[0:H, 0:W]
        b = np.clip(b + ((BAYER[y % 4, x % 4] - .47) * dith * 255)[..., None], 0, 255)
        return press(b)

PAL = {}
# Rooms with a lamp on. Given the outdoor colours too, the haze round a warm bulb comes out gray.
INDOORS = ['home-holt', 'out-library', 'out-study', 'out-party']
NOW = ''                  # the place being painted
# The scene colours were mixed for rooms with a lamp on. Outdoors needs more: without these, green grass turned to gold
# and a blue sky turned gray (24 December 2026). Dark to light, all leaning warm like the rest.
OUTDOOR = (
    '#26351c #3a4f26 #52692e #6b8638 #86a046 #a4b95a #c3cf7c'          # grass and leaves in sun
    ' #2c4a3c #4f7a5a #7fa67a'                                           # woods, further off
    ' #4f86ae #74a8c8 #98c0d6 #bcd8e0 #e2ead8'                           # sky by day
    ' #3a2c4e #5a4270 #86587e #b8707c #dc8a74 #f0b088'                   # dusk and dawn
    ' #0e1626 #17243c #243a5a #3a587e'                                   # night
    ' #1c5a78 #2e86a4 #62b4c4 #a6ccd2 #8fa4ae #b4c4c8'                   # water, rain and mist
).split()

def lab(c):
    # Oklab: near in it means near to the eye, so a green stays a green
    c = np.asarray(c, np.float32) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    m = np.cbrt(c @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0515, .1074, .6300]], np.float32))
    return m @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]], np.float32)

def press(b):
    """Into the scenes' own colours and the outdoor ones, at most MAX_COLOURS of them."""
    pal = PAL.setdefault(NOW in INDOORS, np.array(scene_colours() if NOW in INDOORS else colours(), np.float32))
    px = lab(np.clip(b, 0, 255).reshape(-1, 3))
    def near(p):
        q, out = lab(p), np.empty(len(px), np.int32)
        for i in range(0, len(px), 4096): out[i:i + 4096] = ((px[i:i + 4096, None] - q[None]) ** 2).sum(-1).argmin(-1)
        return out
    idx = near(pal); used, n = np.unique(idx, return_counts=True)
    if len(used) > MAX_COLOURS:
        p = pal[np.sort(used[np.argsort(-n)[:MAX_COLOURS]])]; idx = near(p)
    else: p = pal
    return Image.fromarray(p[idx].astype(np.uint8).reshape(H, W, 3), 'RGB')

def colours(): return sorted({*scene_colours(), *(tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in OUTDOOR)})

# ---------------------------------------------------------------------------------------------------------------------
# Things that turn up in more than one place

def fire_truck(s, x, y, w=74, flip=False, dark=0.0):
    g = s.g; g.save()
    if flip: g.translate(x * 2 + w, 0); g.scale(-1, 1)
    red = tone('#b03a2c', -dark); h = w * .34
    s.box(x + w * .3, y - h, w * .7, h * .82, red, 1.5); s.box(x, y - h * 1.02, w * .29, h * .84, red, 1.2)
    s.rect(x + w * .03, y - h * .9, w * .11, h * .34, '#5a7a88'); s.rect(x + w * .16, y - h * .9, w * .1, h * .34, '#5a7a88')
    s.rect(x, y - h * .36, w, h * .08, '#e8dcc0', .25)
    for i in range(4): s.box(x + w * (.34 + i * .155), y - h * .74, w * .13, h * .32, '#9aa4a8')
    s.rect(x + w * .3, y - h * 1.12, w * .66, .8, '#c8ccc8', .2); s.rect(x + w * .3, y - h * 1.2, w * .66, .8, '#c8ccc8', .2)
    for i in range(9): s.line(x + w * (.32 + i * .075), y - h * 1.2, x + w * (.32 + i * .075), y - h * 1.1, .5, '#c8ccc8')
    s.box(x + w * .05, y - h * 1.12, w * .16, h * .09, '#d8584a'); s.rect(x - w * .015, y - h * .2, w * .03, h * .12, '#c8ccc8')
    for cx in (.13, .66, .84): s.wheel(x + w * cx, y - h * .04, h * .2)
    g.restore()

def pickup(s, x, y, w=46, col='#5a7a88', flip=False):
    g = s.g; g.save()
    if flip: g.translate(x * 2 + w, 0); g.scale(-1, 1)
    h = w * .34
    s.poly([(x + w * .3, y - h * .6), (x + w * .36, y - h * 1.06), (x + w * .56, y - h * 1.06), (x + w * .6, y - h * .6)], col)
    s.poly([(x + w * .34, y - h * .62), (x + w * .385, y - h * .97), (x + w * .455, y - h * .97), (x + w * .455, y - h * .62)], '#9ab4bc', .25)
    s.poly([(x + w * .475, y - h * .62), (x + w * .475, y - h * .97), (x + w * .54, y - h * .97), (x + w * .575, y - h * .62)], '#9ab4bc', .25)
    s.box(x, y - h * .62, w, h * .46, col); s.rect(x + w * .62, y - h * .7, w * .38, h * .12, tone(col, -.12))
    s.rect(x - w * .01, y - h * .24, w * .06, h * .1, '#c8ccc8', .25); s.oval(x + w * .015, y - h * .45, w * .014, h * .08, '#f4e0a0', .25)
    for cx in (.19, .8): s.wheel(x + w * cx, y - h * .1, h * .25)
    g.restore()

def house(s, x, y, w, h, col, roof='#5a4038', lit=(), porch=None):
    s.boards(x, y - h, w, h, col, 2.4); s.poly([(x - 3, y - h), (x + w + 3, y - h), (x + w - w * .16, y - h - h * .45), (x + w * .16, y - h - h * .45)], roof)
    for i in range(3):
        wx = x + w * (.12 + i * .3); on = i in lit
        s.rect(wx, y - h * .78, w * .15, h * .34, '#f4d080' if on else '#2a3040'); s.line(wx + w * .075, y - h * .78, wx + w * .075, y - h * .44, .4, '#e8dcc0')
        if on: s.glow(wx + w * .075, y - h * .6, w * .3, '#f0b050', .4)

def plant_far(s, x, y, k=1.0, col='#2a2e40', lights=True, steam='#c8c0c8', sa=.3):
    """The plant from a long way off: the dome, the stack, the hall, and the steam."""
    s.rect(x - 34 * k, y - 8 * k, 74 * k, 8 * k, col, 0); s.rect(x + 16 * k, y - 13 * k, 20 * k, 13 * k, col, 0)
    s.rect(x - 18 * k, y - 14 * k, 20 * k, 14 * k, col, 0); s.g.arc(x - 8 * k, y - 14 * k, 10 * k, math.pi, 0); s.ink(col); s.g.fill(); s.rect(x - 28 * k, y - 26 * k, 2.6 * k, 26 * k, col, 0)
    for i in range(12):
        t = i / 11; s.oval(x + 30 * k + t * 10 * k + s.rnd.uniform(-1, 1), y - 14 * k - t * 44 * k, (2.4 + 7 * t) * k, (3 + 5 * t) * k, steam, 0, 0 if MOMENT else sa * (1 - t * .75))
    if lights:
        s.glow(x - 26.7 * k, y - 26 * k, 5 * k, '#f05040', .8); s.oval(x - 26.7 * k, y - 26 * k, .7 * k, .7 * k, '#ff9080', 0)
        for dx, dy in ((-30, -4), (-20, -3), (-13, -5), (2, -4), (9, -4), (19, -9), (25, -9), (31, -9), (22, -4), (34, -4), (38, -3)):
            s.glow(x + dx * k, y + dy * k, 3.4 * k, '#f4c060', .7); s.oval(x + dx * k, y + dy * k, .55 * k, .55 * k, '#ffe8b0', 0)

# ---------------------------------------------------------------------------------------------------------------------
# The places

def porch():
    s = Art(11); s.sky(['#8ab4c0', '#b8ccc0', '#e8d8b0'], 110)
    for i in range(5): s.cloud(30 + i * 70, 18 + (i % 3) * 9, 60, 8, '#f8f0dc', '#c8c8b8', 22, .5)
    s.ridge(84, 6, '#6a8a70', 3, 1, 5); s.ridge(98, 4, '#4e6e4c', 9, 1, 6)
    s.tree(262, 128, 92, '#5c7e3e'); s.tree(20, 128, 78, '#4e7040')
    s.ridge(124, 1, '#7a9048', 5)
    # the house
    s.boards(74, 40, 150, 84, '#e0bc58', 5); s.poly([(64, 42), (234, 42), (206, 14), (92, 14)], '#6a4438')
    for i in range(7): s.line(68 + i, 40 - i * 4, 230 - i, 40 - i * 4, .4, '#8a5a48', .6)
    for wx in (86, 190):
        s.rect(wx - 1.6, 57, 23, 30, '#f4ead4'); s.rect(wx, 59, 19.8, 26, '#5a7078'); s.poly([(wx, 59), (wx + 8, 59), (wx, 80)], '#a8c0b8', 0, .55); s.line(wx + 10, 59, wx + 10, 85, .8, '#f4ead4'); s.line(wx, 72, wx + 20, 72, .8, '#f4ead4')
        s.poly([(wx, 59), (wx + 6, 59), (wx + 3, 74), (wx, 78)], '#e8dcc8', .2, .85); s.rect(wx - 1, 87, 22, 4, '#8a4a34'); [s.oval(wx + 2 + i * 3, 86.4, 1.8, 1.6, c, .2) for i, c in enumerate(['#c84040', '#e8c060', '#c84040', '#e08090', '#e8c060', '#c84040'])]
    s.rect(133, 55, 26, 45, '#f4ead4'); s.box(136, 58, 20, 42, '#3e6f6b'); s.rect(139, 61, 14, 16, '#8ab0a8'); s.oval(153, 82, .9, .9, '#e0b030')
    # porch roof, posts, floor
    s.poly([(68, 48), (230, 48), (236, 55), (62, 55)], '#7a5040'); s.rect(62, 55, 174, 3, '#f0e6d0')
    s.dim('#8a7aa0', .4, 74, 58, 150, 42)
    s.boards(66, 100, 166, 4, '#a8805a', 10); s.box(66, 104, 166, 20, '#8a6a4c')
    for i in range(16): s.line(68 + i * 11, 105, 68 + i * 11, 123, .3, '#4a3428', .7)
    for px in (66, 112, 176, 228): s.box(px, 58, 4, 42, '#f0e6d0')
    for a, b in ((70, 112), (180, 228)):
        s.rect(a, 82, b - a, 1.8, '#f0e6d0'); s.rect(a, 95, b - a, 1.4, '#e0d4bc'); [s.rect(q, 84, 1.1, 11, '#e8dcc4', .15) for q in np.arange(a + 3, b - 1, 4.2)]
    # five steps, and the third one is new wood
    for i in range(5):
        y = 104 + i * 6; w = 58 + i * 4; x = 146 - w / 2
        s.box(x, y, w, 6.2, '#caa06a' if i == 2 else '#96744f'); s.rect(x - 1.2, y - 1.1, w + 2.4, 1.9, '#e0bc84' if i == 2 else '#b28a62')
    # the truck, backed up, with the piano under a quilt
    s.grass(126, 180, ['#8aa04c', '#66853c', '#a4b45c', '#50702e'], 1500)
    s.poly([(116, 134), (178, 134), (212, 170), (104, 176)], '#a89a84', 0, .8); s.poly([(186, 152), (322, 146), (322, 170), (182, 174)], '#a89a84', 0, .8)
    pickup(s, 196, 164, 100, '#4a7078', flip=True)
    s.poly([(222, 141), (202, 141), (202, 102), (220, 102)], '#6a3a24'); s.poly([(234, 141), (199, 141), (198, 116), (202, 100), (224, 99), (235, 108)], '#8a9ab8', .5)
    for i in range(6):
        for j in range(5): s.rect(226.6 - i * 5.2, 105 + j * 6.3, 4.4, 5.4, ['#c87058', '#e8d8b0', '#5a7a9a', '#d8a850', '#7a9a70'][(i * 2 + j) % 5], .15, .8)
    s.line(234, 118, 198, 114, 1.1, '#e0b030'); s.line(234, 129, 198, 126, 1.1, '#e0b030')
    s.glow(250, 0, 190, '#ffe0a0', .32); s.fade(150, 180, '#2a2a18', 0, .45)
    return s.picture(.36)

def league():
    s = Art(12); s.sky(['#2a1a24', '#3a2230', '#5a3a30'])
    # One ruler for everything on a lane: `at` is where a point on lane n is, u across it (-1 to 1 is the wood) at height y.
    top, foul, pitch, half, far = 46, 146, 74, 28, .36
    wide = lambda y: far + (1 - far) * (y - top) / (H - top)
    at = lambda n, u, y: W / 2 + ((n - 9.5) * pitch + u * half) * wide(y)
    lanes = range(2, 18)
    s.rect(0, 0, W, 34, '#1e141c', 0); s.rect(0, 33, W, 15, '#120c10', 0)
    for n in lanes:
        strip = lambda u0, u1, col, ol=0, a=1.0: s.poly([(at(n, u0, top), top), (at(n, u1, top), top), (at(n, u1, H), H), (at(n, u0, H), H)], col, ol, a)
        edge = pitch / half - 1                       # where the next lane's wood starts
        strip(1, edge, '#2a1e26'); strip(1 + (edge - 1) * .36, 1 + (edge - 1) * .64, '#7a5a48')       # a gutter, the cap between, a gutter
        strip(-1, 1, '#c8894e', .3); strip(-.42, .42, '#fff0c8', 0, .15)
        for q in range(1, 9): u = q / 4.5 - 1; s.line(at(n, u, top), top, at(n, u, H), H, .22, '#7a4a28', .55)
        for q in range(-3, 4): yy = 118 + abs(q) * 4; x = at(n, q * .27, yy); s.poly([(x, yy - 4), (x + 1.4, yy), (x - 1.4, yy)], '#6a2a20', 0)
    # the far end: a wall between each pair of pits, ten pins standing on their own lane, and its number over them
    for n in range(4, 16):
        c, w = at(n, 0, top), half * far; g0, g1 = at(n, 1, top), at(n + 1, -1, top)
        s.rect(g0, 33, g1 - g0, 14, '#4a343c', .2)
        s.glow(c, 41, 13, '#fff0c8', .5)
        for row in (4, 3, 2, 1):                      # the back row first, so the head pin is in front
            for k in range(row):
                x, y = c + (k - (row - 1) / 2) * w * .56, 45 + (4 - row) * .9
                s.poly([(x - .5, y - 5.4), (x + .5, y - 5.4), (x + 1.05, y - 2), (x + .7, y), (x - .7, y), (x - 1.05, y - 2)], '#f8f0e0', .2); s.oval(x, y - 6.1, .72, .95, '#f8f0e0', .2); s.line(x - .4, y - 5, x + .4, y - 5, .5, '#c84040')
        s.rect(c - 12.4, 20, 24.8, 11, '#3e6f6b' if n % 2 else '#a03a40'); left = c - (21 if n > 9 else 17) / 2
        s.words(left, 23, str(n), '#f8e6c4', 1); s.words(left + (10 if n > 9 else 6), 23, str(97 + (n - 4) * 31 % 88), '#f8e6c4', 1)
    # the approach, the ball return, a tray of fries
    s.poly([(0, foul), (W, foul), (W, H), (0, H)], '#a86a3c', .4); s.line(0, foul + .6, W, foul + .6, 1.3, '#2a1a14'); [s.line(x, foul, x + (x - 160) * .5, H, .3, '#6a4024', .6) for x in range(-60, 390, 11)]
    s.box(115, 142, 90, 13, '#5a3a48', 3)          # between nine and ten, where a ball return goes
    for i, c in enumerate(['#3e6a9a', '#c84040', '#3a7a5a', '#7a4a8a', '#e0902a', '#2a2a34']):
        x = 125 + i * 14; s.oval(x, 137, 6.4, 6.4, c); s.oval(x - 2, 134.8, 1.9, 1.5, '#fff8e8', 0, .75); [s.oval(x + 1.5 + dx, 134.5 + dy, .7, .7, INK, 0) for dx, dy in ((0, 0), (2, .4), (1, 2))]
    s.box(20, 154, 58, 8, '#8a5a38', 6); s.poly([(34, 150), (54, 150), (52, 155), (36, 155)], '#e8dcc0'); [s.line(38 + i * 1.6, 151, 37 + i * 1.7, 144 + i % 3, 1.1, '#e8b850') for i in range(9)]
    s.rect(236, 150, 26, 17, '#f4ead4'); [s.line(238, 153 + i * 2.6, 260, 153 + i * 2.6, .3, '#8a7a60') for i in range(5)]; s.line(258, 147, 268, 160, 1, '#c84040')
    s.glow(160, 40, 150, '#f0b060', .28, .5); s.fade(0, 40, '#120c14', .35, 0)
    return s.picture(.4)

def field(soccer=False):
    s = Art(21 if soccer else 13)
    if soccer: s.sky(['#7ab0c4', '#b8d4cc', '#f0e6c0'], 78)
    else: s.sky(['#5a7a9a', '#a8a898', '#f0c078', '#f8d890'], 84)
    for i in range(7): s.cloud(s.rnd.uniform(0, W), 14 + i * 7, 90 - i * 6, 7 - i * .5, '#fff0d0', '#b8a89c' if not soccer else '#b8ccc8', 26, .5)
    s.ridge(72, 7, '#7a8a80' if soccer else '#8a7a78', 4, 1, 3); s.ridge(80, 5, '#5a7454' if soccer else '#6a5e4c', 8, 1.2, 7)
    if soccer:
        s.box(18, 56, 112, 28, '#b86a4c', 0); s.rect(14, 53, 120, 4, '#e8dcc0'); [s.rect(24 + i * 13, 63, 8, 10, '#6a8a94') for i in range(8)]; s.rect(66, 70, 12, 14, '#3e5a6a'); s.words(52, 59, 'SCHOOL', '#f8f0dc')
        s.line(142, 40, 142, 86, 1, '#c8ccc8'); s.poly([(142, 41), (158, 43), (157, 50), (142, 50)], '#c85848', .2)
    for x, h in ((206, 40), (236, 48), (268, 38), (300, 46), (-4, 40)) if soccer else ((5, 30), (300, 34), (277, 26)): s.tree(x, 88, h, '#5a7a3e' if soccer else '#6a6a34', 1 if soccer else -1)
    g = s.g; p = cairo.LinearGradient(0, 84, 0, H)
    for t, c in ((0, '#8a9a4c'), (.4, '#7a9044'), (1, '#4e6e34')) if soccer else ((0, '#a0a24c'), (.35, '#7e9042'), (1, '#4e6a2e')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.rectangle(0, 84, W, H); g.fill()
    if soccer:
        away = lambda x, y0, y: 200 + (x - 200) * (y - 74) / (y0 - 74)      # a line running away from you, toward the school
        for i in range(-13, 12, 2): s.poly([(200 + i * 4.3, 84), (204.3 + i * 4.3, 84), (200 + (i + 1) * 45.6, H), (200 + i * 45.6, H)], '#9ab050', 0, .35)
        s.grass(88, 180, ['#90a84c', '#6a8a3c', '#a8bc60', '#52722e'], 1500)
        white = lambda x0, y0, x1, y1, w=.9: s.line(x0, y0, x1, y1, w, '#f4f0e0', .85)
        white(58, 104, 322, 104); white(58, 104, away(58, 104, 118), 118, 1); white(150, 104, away(150, 104, 128), 128); white(away(150, 104, 128), 128, 322, 128, 1.1)
        white(190, 104, away(190, 104, 112), 112); white(away(190, 104, 112), 112, away(278, 104, 112), 112); white(away(278, 104, 112), 112, 278, 104)
        # a small goal with its net behind it, the corner flag, a bag of oranges and a ball
        for i in range(12): s.line(206 + i * 5.1, 79, 212 + i * 4, 99, .22, '#f0ece0', .7)
        for i in range(7): s.line(206.6 + i * .9, 80 + i * 3.1, 261.4 - i * .9, 80 + i * 3.1, .22, '#f0ece0', .7)
        for (x0, y0, x1, y1) in ((206, 78, 212, 99), (262, 78, 256, 99)): s.line(x0, y0, x1, y1, .7, '#d8d4c8')
        for (x0, y0, x1, y1) in ((206, 104, 206, 78), (262, 104, 262, 78), (206, 78, 262, 78)): s.line(x0, y0, x1, y1, 1.7, '#f8f4e8')
        s.line(58, 104, 58, 84.6, 1, '#e8dcc0'); s.poly([(58, 84.8), (67, 87.4), (58, 90.4)], '#e0902a')
        s.oval(108, 172, 13, 2, INK, 0, .3); s.poly([(97, 172), (98.6, 152), (117, 151.4), (119, 172)], '#c8a070'); s.line(108, 152, 108.6, 172, .4, '#9a7448', .7); s.poly([(98.6, 152), (117, 151.4), (115, 149.6), (100.6, 150)], '#6a4a34', .3)
        [s.oval(x, y, 2.9, 2.8, c, .3) for x, y, c in ((103, 150.6, '#e8902a'), (108.6, 149.4, '#f0a040'), (113.4, 150.8, '#e8902a'), (128, 170, '#e8902a'), (134, 172.4, '#f0a040'))]
        bx, by, br = 172, 160, 6.8; s.oval(bx, by + br, 7.6, 1.5, INK, 0, .35); s.oval(bx, by, br, br, '#f4f0e4', .5)
        spot = lambda x, y, q, t: s.poly([(x + math.cos(k * 1.2566 + t) * q, y + math.sin(k * 1.2566 + t) * q) for k in range(5)], '#2a2a34', 0)
        g.save(); g.arc(bx, by, br, 0, 7); g.clip(); spot(bx - .4, by - .4, 2.4, -1.57); [spot(bx - .4 + math.cos(k * 1.2566 - 1.57) * 6.6, by - .4 + math.sin(k * 1.2566 - 1.57) * 6.6, 2.4, 1.57) for k in range(5)]; [s.line(bx - .4 + math.cos(k * 1.2566 - 1.57) * 2.4, by - .4 + math.sin(k * 1.2566 - 1.57) * 2.4, bx - .4 + math.cos(k * 1.2566 - 1.57) * 4.6, by - .4 + math.sin(k * 1.2566 - 1.57) * 4.6, .4, '#6a6a70') for k in range(5)]; g.restore()
        s.glow(300, 6, 170, '#fff0c0', .42)
        return s.picture(.3)
    # the fence, the trucks beyond it, smoke off the back of one
    for i, c in enumerate(['#8a4034', '#4a6478', '#d8ccb0', '#5a6a4a', '#7a4a3a', '#38485a']): pickup(s, 93 + i * 23, 93.5, 17, c, i % 2 == 0)
    for i in range(16): t = i / 15; s.oval(151 + t * 15 + s.rnd.uniform(-.6, .6), 88 - t * 28, 1.2 + t * 6, 1.2 + t * 4, '#e8d8c0', 0, 0 if MOMENT else .2 * (1 - t))
    for x in range(0, W, 5): s.line(x, 90, x, 95.6, .45, '#c8c4b0')
    for y in (90, 95.6): s.line(0, y, W, y, .4, '#c8c4b0')
    for x in np.arange(0, W, 1.6): s.line(x, 90, x + 2.6, 95.6, .1, '#d8d4c0', .5); s.line(x, 95.6, x + 2.6, 90, .1, '#d8d4c0', .5)
    s.grass(97, 180, ['#a8a850', '#7e9240', '#b8b85c', '#56702e'], 1500)
    # the infield: home, first, second, third, and the foul lines run through first and third
    home, first, second, third = (160, 171), (254, 136), (160, 107), (66, 136)
    s.poly([(160, 182), (300, 126), (246, 107), (160, 99), (74, 107), (20, 126)], '#b87a4c', 0)
    inner = [(160, 163), (243, 136), (160, 110), (77, 136)]; s.poly(inner, '#7e8c3c', 0)
    g.save(); g.move_to(*inner[0]); [g.line_to(*q) for q in inner[1:]]; g.close_path(); g.clip(); s.grass(108, 166, ['#a8a04a', '#7a8638', '#667430'], 420, .4, 1.6); g.restore()
    s.oval(160, 136, 10, 3.4, '#c88a58', 0); s.rect(158.4, 135.2, 3.2, .8, '#f8f0e0', .2); s.oval(160, 172, 17, 5.6, '#b87a4c', 0)
    for (bx, by) in (first, third): k = (bx - home[0]) / (by - home[1]); s.line(*home, home[0] + k * (100 - home[1]), 100, .9, '#f8f0e0', .8)
    for x, y in (first, second, third): s.poly([(x - 2.6, y), (x, y - 1.1), (x + 2.6, y), (x, y + 1.1)], '#f8f0e0', .2)
    s.poly([(157, 169.8), (163, 169.8), (163, 171.4), (160, 173), (157, 171.4)], '#f8f0e0', .3)
    # bleachers in foul ground, with hard hats left on them
    for i in range(4): s.box(262 + i * 8, 172 - i * 8, 90, 2.8, '#b8bcb4', 3); s.line(266 + i * 8, 174 - i * 8, 266 + i * 8, H, .9, '#7a8084')
    for x, y, c in ((274, 167.4, '#f0e8d0'), (286, 167.4, '#e0b030'), (296, 159.4, '#e0b030'), (309, 151.4, '#c85848'), (290, 151.4, '#f0e8d0'), (306, 143.4, '#e0b030')): s.oval(x, y, 4.4, 1.8, c); s.g.arc(x, y - .6, 3, math.pi, 0); s.ink(c); s.g.fill_preserve(); s.ink(INK); s.g.set_line_width(.35); s.g.stroke()
    # the backstop, close
    for x in (6, 40, 74): s.line(x, 180, x, 104 + abs(x - 40) * .1, 1.7, '#8a9094')
    s.line(4, 104, 76, 104, 1.5, '#8a9094'); [s.line(6 + i * 3.4, 105, 24 + i * 3.4, 180, .16, '#d8dcd4', .8) for i in range(16)]; [s.line(24 + i * 3.4, 105, 6 + i * 3.4, 180, .16, '#d8dcd4', .8) for i in range(16)]
    s.line(92, 176, 118, 165, 2.4, '#d8a868'); s.line(88, 177.6, 97, 174, 1.4, '#a87a48'); s.oval(128, 174, 5, 3.6, '#9a5a30'); s.oval(124.6, 172.6, 1.7, 1.7, '#f8f4e8')
    s.glow(20, 50, 200, '#ffc060', .5, .7); s.fade(140, 180, '#2a1c14', 0, .4)
    return s.picture(.38)

def stones():
    s = Art(14); s.sky(['#6a7c7c', '#8a9a94', '#a8b0a0'], 90)
    for d, (y, c, n, h) in enumerate(((70, '#7e9088', 26, 70), (80, '#5c7468', 20, 82), (90, '#42594c', 13, 96))):
        for i in range(n):
            x = s.rnd.uniform(-10, W + 10); w = .8 + d * .9
            if d == 2 and 120 < x < 205: continue
            s.line(x, y + 6, x + s.rnd.uniform(-2, 2), y - h, w, mixc(c, '#3a2a24', .55))
            for _ in range(16): s.oval(x + s.rnd.gauss(0, 9), y - h * s.rnd.uniform(.35, 1.05), s.rnd.uniform(3, 7), s.rnd.uniform(2, 4.4), tone(c, s.rnd.uniform(-.16, .24)), 0, .7)
        s.fade(0, 100, '#b8c0b0', .2, .32)
    s.ridge(92, 3, '#4a6044', 6, 1.4, 3)
    # the stream comes down toward you
    g = s.g; g.move_to(148, 84); g.curve_to(170, 96, 120, 108, 96, 130); g.curve_to(70, 152, 40, 168, 20, 184); g.line_to(300, 184); g.curve_to(262, 158, 236, 146, 222, 126); g.curve_to(206, 106, 186, 98, 172, 84); g.close_path()
    p = cairo.LinearGradient(0, 84, 0, H); p.add_color_stop_rgb(0, *rgb('#a8b8b0')); p.add_color_stop_rgb(.45, *rgb('#6e8684')); p.add_color_stop_rgb(1, *rgb('#3e5458')); s.g.set_source(p); g.fill()
    g.save(); g.move_to(148, 84); g.curve_to(170, 96, 120, 108, 96, 130); g.curve_to(70, 152, 40, 168, 20, 184); g.line_to(300, 184); g.curve_to(262, 158, 236, 146, 222, 126); g.curve_to(206, 106, 186, 98, 172, 84); g.close_path(); g.clip()
    s.water(86, 180, ['#c8d4c8', '#8aa09a', '#4a6264', '#dce4d8'], 700)
    for i, (x, y, r) in enumerate(((98, 150, 13), (124, 146, 12), (150, 149, 14), (179, 145, 12), (206, 149, 14), (233, 146, 12))):
        s.oval(x, y + 2, r * 1.15, r * .4, '#2e4044', 0, .7); s.oval(x, y, r, r * .33, '#8a9488', .35); s.oval(x - r * .2, y - .8, r * .62, r * .17, '#b4bcac', 0, .8); s.curve([(x - r * 1.2, y + 3), (x - r * .4, y + 6), (x + r * .5, y + 6), (x + r * 1.25, y + 3)], .5, '#e0e8dc', .8)
    g.restore()
    # banks, ferns, the big rock, the end of the path
    s.poly([(0, 118), (40, 112), (92, 118), (84, 132), (52, 152), (20, 180), (0, 184)], '#4a5a38', 0); s.poly([(W, 112), (250, 110), (216, 116), (236, 136), (262, 152), (300, 184), (W, 184)], '#4a5a38', 0)
    s.poly([(0, 150), (44, 128), (70, 124), (60, 138), (26, 166), (0, 180)], '#7a6248', 0)
    s.poly([(256, 122), (266, 100), (290, 94), (312, 104), (318, 128), (296, 138), (266, 136)], '#7e867c', .5); s.poly([(266, 100), (290, 94), (300, 104), (278, 112)], '#a8b0a0', 0); [s.oval(s.rnd.uniform(262, 312), s.rnd.uniform(108, 134), 3, 1.6, '#5e7a48', 0, .8) for _ in range(20)]
    s.grass(116, 180, ['#6e8a48', '#50703a', '#8aa058'], 420) if False else None
    for bx, by, k in ((14, 176, 1.5), (30, 150, 1), (296, 172, 1.5), (270, 158, 1.1), (312, 152, 1.1), (6, 140, 1), (62, 122, .7), (244, 122, .7)):
        for i in range(11):
            a = -math.pi * (.08 + .84 * i / 10); ln = 13 * k * s.rnd.uniform(.8, 1.15); x1, y1 = bx + math.cos(a) * ln, by + math.sin(a) * ln * .8
            s.curve([(bx, by), (bx + math.cos(a) * ln * .4, by - ln * .5), (x1, y1 - ln * .1), (x1, y1)], .6, '#4e7038')
            for q in range(3, 10): u = q / 10; px, py = bx + (x1 - bx) * u, by + (y1 - by) * u - math.sin(u * math.pi) * ln * .22; s.line(px, py, px + math.cos(a + 1.3) * 2.6 * k * (1 - u * .6), py + math.sin(a + 1.3) * 2.6 * k * (1 - u * .6), .5, '#7a9a4c'); s.line(px, py, px + math.cos(a - 1.3) * 2.6 * k * (1 - u * .6), py + math.sin(a - 1.3) * 2.6 * k * (1 - u * .6), .5, '#5c7e40')
    for _ in range(420): x = s.rnd.uniform(-5, W); y = s.rnd.uniform(-8, H); ln = s.rnd.uniform(5, 12); s.line(x, y, x - ln * .16, y + ln, .22, '#e8f0e4', s.rnd.uniform(.12, .4) * (0 if MOMENT else 1))
    s.fade(40, 80, '#c8d0c0', 0, .26); s.fade(80, 120, '#c8d0c0', .26, 0); s.dim('#a8b8c0', .35)
    return s.picture(.45)

def firehall(name='firehall'):
    """The fire company lot at dusk, laid for a barbecue."""
    s = Art(15); s.sky(['#2e3860', '#5a5080', '#b06a70', '#f0a868'], 96)
    for i in range(6): s.cloud(s.rnd.uniform(0, W), 40 + i * 8, 100, 5, '#f8b888', '#7a5878', 24, .5)
    s.ridge(92, 6, '#4a3a58', 5, 1, 4); plant_far(s, 262, 98, .72, '#2e2844', True, '#e8b0a0', .34); s.water(98, 104, ['#f0a868', '#8a5a70'], 90)
    # the hall, doors up, lit inside
    s.boards(-6, 34, 118, 84, '#d8ccb0', 4); s.poly([(-12, 36), (118, 36), (104, 18), (-12, 18)], '#6a3a34'); s.box(84, 6, 14, 30, '#d8ccb0'); s.poly([(82, 7), (100, 7), (91, -4)], '#6a3a34'); s.oval(91, 14, 3, 3, '#f8f0d8')
    s.rect(10, 42, 88, 9, '#8a2e28'); s.words(16, 44, 'FIRE CO NO 2', '#f8e6c4', 1); s.words(78, 44, '1911', '#f8e6c4', 1)
    for x in (6, 57):
        s.rect(x, 58, 46, 60, '#f0b860'); s.fade(58, 118, '#8a4a28', 0, 0); s.rect(x, 58, 46, 6, '#b03a2c'); s.glow(x + 23, 82, 40, '#ffd080', .5); s.rect(x + 3, 72, 4, 22, '#a86a34', .2); [s.rect(x + 9 + i * 7, 74, 5, 9, c, .2) for i, c in enumerate(['#c84040', '#e0b030', '#c84040', '#e0b030', '#c84040'])]
    s.ridge(116, .8, '#56603a', 5); s.grass(118, 180, ['#6a7440', '#4a5a34', '#8a8a4c', '#3a4a30'], 1300)
    s.poly([(0, 118), (108, 118), (128, 150), (0, 160)], '#8a7a70', 0); s.glow(40, 124, 64, '#f0b060', .4, .4)
    fire_truck(s, 118, 123, 94, True, .1); fire_truck(s, 214, 127, 101, True, .06)
    # the pit: cinder blocks, embers, smoke
    s.box(4, 138, 70, 9, '#a8a098', 4); s.poly([(8, 138), (70, 138), (67, 134.4), (11, 134.4)], '#f08030', 0); [s.oval(s.rnd.uniform(12, 66), s.rnd.uniform(134.8, 137.6), 1, .6, s.rnd.choice(['#ffd070', '#f06028', '#ffe8b0']), 0) for _ in range(60)]
    [s.line(8 + i * 5.2, 138, 11 + i * 4.7, 134.4, .4, '#2a2a2a') for i in range(13)]; [s.oval(14 + i * 6.4, 134.6 + i % 2, 2.7, 1.5, '#b06a34', .3) for i in range(9)]; s.glow(38, 134, 46, '#f07030', .5, .6)
    for i in range(26): t = i / 25; s.oval(38 + t * 46 + s.rnd.uniform(-4, 4), 130 - t * 90, 4 + t * 14, 3 + t * 8, '#d8c0b0', 0, 0 if MOMENT else .13 * (1 - t))
    for x, y, w in ((104, 150, 64), (190, 154, 70), (96, 166, 82), (206, 172, 92)):
        s.picnic(x, y, w, '#8a5a38', '#e8dcc0' if y != 154 else '#c85848')
        for i in range(5): cx = x + w * (.2 + i * .15); s.oval(cx, y - 2, 2.3, .9, '#f8f0e0', .25); s.oval(cx + 3.6, y - 2.6, .9, 1.2, s.rnd.choice(['#c84040', '#3e6a9a', '#e0b030']), .25)
    for x in (112, 200, 292): s.line(x, 180, x, 92, 1.1, '#3a2a20')
    s.bulbs(100, 52, 200, 94, 7, 13, ('#ffd890',), .9, 9); s.bulbs(200, 94, 292, 92, 9, 11, ('#ffd890',), .9, 9); s.bulbs(112, 93, 200, 94, 8, 11, ('#ffd890',), .9, 9); s.bulbs(292, 92, 340, 80, 5, 6, ('#ffd890',), .9, 9)
    return s.picture(.4)

def school():
    s = Art(16); s.sky(['#1a1218', '#241820'])
    # the stage
    s.box(34, 116, 252, 14, '#a8683a'); s.poly([(34, 116), (286, 116), (262, 98), (58, 98)], '#c88a50'); [s.line(58 + i * 12, 98, 34 + i * 14.8, 116, .3, '#7a4a28', .7) for i in range(18)]
    s.rect(52, 22, 216, 77, '#33446a'); s.glow(208, 46, 40, '#f8f0c8', .3); [s.oval(s.rnd.uniform(60, 262), s.rnd.uniform(26, 70), .6, .6, '#f8f0d8', 0, .9) for _ in range(34)]
    s.oval(208, 45, 14, 14, '#f0e0a8'); s.oval(204, 41, 3, 2.4, '#d8c488', 0); s.oval(212, 50, 4, 3, '#d8c488', 0); s.oval(203, 51, 2, 1.5, '#d8c488', 0)
    [s.line(52 + i * 31, 24, 52 + i * 31 + s.rnd.uniform(-3, 3), 99, .5, '#24335a', .7) for i in range(1, 7)]
    s.poly([(52, 99), (52, 84), (92, 78), (140, 86), (190, 79), (232, 85), (268, 80), (268, 99)], '#4a6a4c', 0)
    # five plywood trees, and the last one has wandered
    for i, x in enumerate((78, 108, 138, 170, 226)):
        y = 110 if i == 4 else 104; g1 = ['#5c8a48', '#6a9450', '#4e7c44', '#64904c', '#7aa04c'][i]
        with s.only(i < 4 or not MOMENT):
            s.rect(x - 3, y - 20, 6, 20, '#8a5a38'); s.box(x - 7, y - 3, 14, 4, '#c8a070')
            for dx, dy, r in ((0, -36, 11), (-8, -29, 8.5), (8, -29, 8.5), (0, -26, 9)): s.oval(x + dx, y + dy, r, r * .92, g1, .5)
            [s.oval(x + s.rnd.uniform(-10, 10), y - 32 + s.rnd.uniform(-9, 8), 1.7, 1.2, tone(g1, .3), 0) for _ in range(12)]; s.oval(x, y - 28, 4.2, 4.4, '#2a2018', .5)
    s.poly([(182, 104), (190, 86), (202, 104)], '#d8b070'); s.rect(188, 96, 5, 8, '#7a4a30')
    # curtains, footlights
    for x, d in ((20, 1), (300, -1)):
        for i in range(9): s.poly([(x + d * i * 5.4 - 4, 6), (x + d * i * 5.4 + 4, 6), (x + d * i * 4.4 + 4, 118), (x + d * i * 4.4 - 4, 118)], '#a03a40' if i % 2 else '#7a2830', .3)
        s.line(x + d * 4, 74, x + d * 38, 70, 1.6, '#e0b030')
    for i in range(22): x = 8 + i * 14.5; s.poly([(x - 8, 4), (x + 8, 4), (x + 6, 20), (x, 25), (x - 6, 20)], '#a03a40' if i % 2 else '#8a3038', .35)
    s.rect(0, 0, W, 5, '#5a2028', 0)
    for i in range(11): x = 46 + i * 22.8; s.glow(x, 114, 17, '#ffe0a0', .42, 1.5); s.oval(x, 116.5, 2.8, 1.6, '#f8e8b8')
    s.glow(160, 66, 120, '#ffe0a8', .3, .7); s.glow(226, 82, 34, '#fff0c0', .4)
    # the dark, and rows of folding chairs
    s.rect(0, 130, W, 50, '#1c141a', 0); s.fade(130, 150, '#6a4038', .5, 0)
    for r, (y, n, k) in enumerate(((142, 17, 1), (157, 14, 1.25), (177, 11, 1.65))):
        for i in range(n):
            x = W / 2 + (i - (n - 1) / 2) * 21 * k
            if n == 14 and i in (6, 7): x += -6 if i == 6 else 6
            s.box(x - 7 * k, y - 11 * k, 14 * k, 8 * k, '#4a4048' if r else '#6a5450', 0, .4); s.line(x - 7 * k, y - 11 * k, x - 8 * k, y + 6 * k, .9, '#3a3238'); s.line(x + 7 * k, y - 11 * k, x + 8 * k, y + 6 * k, .9, '#3a3238')
    s.poly([(146, 140), (169, 139), (172, 160), (165, 163), (150, 163), (143, 158)], '#c8a860'); s.line(157, 141, 158, 161, .5, '#8a6a38')
    return s.picture(.5)

def reeds():
    s = Art(17); s.sky(['#3e4a6a', '#6a6a88', '#b08a90', '#ecc0a0'], 82)
    for i in range(5): s.cloud(s.rnd.uniform(20, W), 30 + i * 9, 120, 3.6, '#f0c8b0', '#7a7490', 22, .5)
    s.ridge(76, 7, '#6a6a86', 7, 1, 2); s.ridge(82, 3, '#565a74', 2, 1.3, 4); plant_far(s, 74, 88, .62, '#3a4660', True, '#e8c8c0', .3)
    g = s.g; p = cairo.LinearGradient(0, 86, 0, H)
    for t, c in ((0, '#e0b8a4'), (.2, '#a89aa4'), (.6, '#66708a'), (1, '#3a465e')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.rectangle(0, 86, W, H); g.fill(); s.water(88, 180, ['#d8b8b0', '#8a8a9c', '#56607a', '#f0d0b8'], 420)
    [s.oval(76, 88 + i * 1.5, 25 - i * 3, 1.1, '#3a4660', 0, .34 - i * .05) for i in range(5)]
    # posts, and the heron by the second one
    for x, y, h in ((156, 128, 26), (206, 134, 30), (262, 142, 34)):
        s.box(x - 2.4, y - h, 4.8, h, '#5a4a44'); s.oval(x, y - h, 2.6, 1.2, '#8a7668'); s.poly([(x - 2.2, y), (x + 2.2, y), (x + 1.4, y + 20), (x - 1.4, y + 20)], '#3a3440', 0, .5); s.oval(x, y, 5.5, 1.2, '#d8b8b0', 0, .6)
    hx_, hy = 222, 136; b = '#6a7a90'
    s.line(hx_ - 1, hy + 2, hx_ - 1.4, hy - 13, 1.1, '#3a3430'); s.line(hx_ + 2.4, hy + 2, hx_ + 2, hy - 13, 1.1, '#3a3430')
    s.poly([(hx_ - 9, hy - 10), (hx_ - 3, hy - 17), (hx_ + 4, hy - 21), (hx_ + 6, hy - 16), (hx_ + 2, hy - 11)], b, .4); s.poly([(hx_ - 10, hy - 9), (hx_ - 2, hy - 15), (hx_ + 1, hy - 12)], '#4a566e', 0)
    if MOMENT == 'b':                                 # reaching down to the water
        s.curve([(hx_ + 4, hy - 18), (hx_ + 14, hy - 24), (hx_ + 14, hy - 14), (hx_ + 13, hy - 7)], 2.5, '#56647e'); s.oval(hx_ + 13, hy - 6, 1.9, 2.5, '#56647e', .3); s.poly([(hx_ + 12, hy - 4), (hx_ + 14.4, hy - 4), (hx_ + 13.6, hy + 3.4)], '#e0a850', .2); s.line(hx_ + 12, hy - 8, hx_ + 9, hy - 12, .7, '#2e3448'); s.oval(hx_ + 13.8, hy - 6, .4, .4, INK, 0)
    else:
        s.curve([(hx_ + 4, hy - 19), (hx_ + 11, hy - 25), (hx_ + 1, hy - 30), (hx_ + 6, hy - 37)], 2.5, '#56647e'); s.oval(hx_ + 7, hy - 37.6, 2.6, 1.8, '#56647e', .3); s.poly([(hx_ + 9, hy - 38.4), (hx_ + 17.5, hy - 36.6), (hx_ + 9, hy - 36.6)], '#e0a850', .2); s.line(hx_ + 6, hy - 38.6, hx_ - 1, hy - 36.6, .7, '#2e3448'); s.oval(hx_ + 7.8, hy - 38, .4, .4, INK, 0)
    s.line(hx_, hy + 4, hx_ + 2, hy + 24, 2.4, '#6a7a90', .3)
    # mist
    for i in range(46): s.oval(s.rnd.uniform(-20, W + 20), s.rnd.uniform(92, 150), s.rnd.uniform(24, 62), s.rnd.uniform(1.4, 4), '#f0dcd0', 0, .075)
    s.glow(300, 84, 120, '#ffd0a0', .55, .5)
    # reeds, close, and two camp stools with a thermos
    for _ in range(330):
        x = s.rnd.choice([s.rnd.uniform(-6, 74), s.rnd.uniform(250, 326), s.rnd.uniform(-6, 326)]); near = s.rnd.random(); y = 168 + near * 16; h = s.rnd.uniform(26, 62) * (.55 if 74 < x < 250 else 1); b_ = s.rnd.uniform(-9, 9)
        c = s.rnd.choice(['#4e5a40', '#6a6a44', '#3a4636', '#8a7a4c', '#2e3a30']); s.curve([(x, y), (x + b_ * .1, y - h * .5), (x + b_ * .5, y - h * .8), (x + b_, y - h)], .4 + near * .6, c)
        if s.rnd.random() < .16: s.oval(x + b_, y - h, 1.2, 4.4, '#6a4028', .25)
    # the bank, and on it two camp stools and a thermos
    g.move_to(-4, 146); g.curve_to(30, 147, 66, 151, 100, 160); g.curve_to(130, 168, 170, 173, 200, 184); g.line_to(-4, 184); g.close_path(); s.ink('#6e6a4c'); g.fill_preserve(); s.ink('#3e3a2c'); g.set_line_width(.7); g.stroke()
    top = lambda x: 147 + max(0, x) ** 1.62 * .0082
    for _ in range(520):
        x = s.rnd.uniform(-4, 176); y = s.rnd.uniform(top(x) + .5, 182); ln = s.rnd.uniform(2, 5) * (.7 + (y - 146) * .02); s.line(x, y, x + s.rnd.uniform(-1.6, 1.6), y - ln, .5, s.rnd.choice(['#7e8450', '#949a5c', '#565c3a', '#6e7a48']), .9)
    def stool(x, y):
        s.oval(x + 1, y + .6, 14, 2.4, INK, 0, .4)
        for a, b, c in (((-10, -14.6), (9, -2.6), '#5e4630'), ((10.6, -15), (-8, -3), '#5e4630'), ((-8.6, -10.6), (10, 0), '#a88458'), ((12.4, -11), (-7, .6), '#a88458')): s.line(x + a[0], y + a[1], x + b[0], y + b[1], 1.7, c)
        s.poly([(x - 11.6, y - 16.4), (x + 10.6, y - 16.8), (x + 13.4, y - 11.6), (x - 9.4, y - 11)], '#d87058', .7); s.poly([(x - 9.4, y - 11), (x + 13.4, y - 11.6), (x + 13, y - 9), (x - 9, y - 8.4)], '#a04a3c', .4); [s.line(x - 11.2 + q * 22.2, y - 15.7 - q * .4, x - 9.4 + q * 22.8, y - 11 - q * .6, 1.5, '#f0e0c4', .9) for q in (.28, .55, .82)]
    stool(24, 169); stool(60, 173)
    s.box(39.6, 160.6, 6, 13, '#3a6a4a'); s.rect(39.2, 157.6, 6.8, 3.6, '#c8ccc8')
    return s.picture(.42)

def room(s, wall, y, floor=None, vx=W / 2, stripe=None):
    g = s.g; p = cairo.LinearGradient(0, 0, 0, y); p.add_color_stop_rgb(0, *rgb(wall, -.35)); p.add_color_stop_rgb(1, *rgb(wall))
    g.rectangle(0, 0, W, y); g.set_source(p); g.fill()
    if stripe: [s.line(x, 0, x, y, 1.6, stripe, .35) for x in range(4, W, 11)]
    if floor: s.planks(y, floor, vx)

def lamp(s, x, y, h=30, shade='#f0c878', r=80, a=.6):
    s.line(x, y, x, y - h, 1.1, '#6a4a30'); s.oval(x, y, 5, 1.4, '#6a4a30'); s.poly([(x - 5, y - h - 9), (x + 5, y - h - 9), (x + 9, y - h + 2), (x - 9, y - h + 2)], shade)
    s.glow(x, y - h, r, '#ffc070', a); s.glow(x, y - h - 2, 16, '#fff0c0', .6)

def shelf(s, x, y, w, h, wood='#6a4028', rows=5):
    s.box(x, y, w, h, wood); cols = ['#8a3a30', '#3e5a6a', '#c8a060', '#4a6a4a', '#7a4a6a', '#d8c8a0', '#5a3a2a', '#a86a3a', '#2e4454']
    for r in range(rows):
        yy = y + 2 + r * (h - 3) / rows; hh = (h - 3) / rows - 2; s.rect(x + 1.6, yy, w - 3.2, hh, tone(wood, -.55), .2); q = x + 2.2
        while q < x + w - 4:
            bw = s.rnd.uniform(1.3, 3); bh = hh * s.rnd.uniform(.66, .95)
            if s.rnd.random() < .93: s.rect(q, yy + hh - bh, bw, bh, s.rnd.choice(cols), .22)
            q += bw + .1

def holt_table():
    s = Art(31); room(s, '#6a6a58', 104, '#7a4a2c', 150)
    s.rect(0, 78, W, 26, '#5a3a28', .3); [s.rect(6 + i * 32, 82, 26, 18, '#6a4630', .3) for i in range(10)]; s.rect(0, 76, W, 2.4, '#8a5a38')
    # the window with the porch light, the mantel with its one photograph
    s.rect(34, 16, 52, 50, '#8a5a38'); s.rect(37, 19, 46, 44, '#1e2a48'); s.glow(76, 30, 26, '#f0b860', .55); s.oval(76, 28, 2, 2.4, '#fff0c0', .2); s.line(60, 19, 60, 63, 1.4, '#8a5a38'); s.line(37, 41, 83, 41, 1.4, '#8a5a38')
    for x, d in ((28, 1), (92, -1)): [s.poly([(x + d * i * 3, 12), (x + d * i * 3 + 3, 12), (x + d * i * 2.4 + 3, 70), (x + d * i * 2.4, 70)], '#6a3a34' if i % 2 else '#7e4a40', .2) for i in range(5)]
    s.box(212, 62, 78, 42, '#8a4a38'); [s.line(212, 66 + i * 5, 290, 66 + i * 5, .3, '#5a2e24') for i in range(8)]; s.rect(226, 76, 50, 28, '#1c1210'); s.glow(251, 98, 30, '#f08040', .55, .7); [s.poly([(240 + i * 4, 104), (242 + i * 4, 92 - (i % 3) * 3), (245 + i * 4, 104)], '#f0a040', 0, .9) for i in range(5)]; s.rect(206, 57, 90, 5, '#7a4a2c')
    s.rect(240, 37, 22, 20, '#c8a060'); s.rect(242.4, 39.4, 17.2, 15.2, '#d8c8a8', .2); s.oval(247, 45.5, 2, 2.4, '#8a6a50', .2); s.oval(244.6, 45.6, .7, 1, '#8a6a50', 0); s.oval(249.4, 45.6, .7, 1, '#8a6a50', 0); s.rect(244.6, 48, 5, 6, '#3a4a5a', .2); s.oval(255, 46, 2, 2.3, '#c89a78', .2); s.rect(252.6, 48.4, 5, 5.6, '#a04a40', .2)
    s.box(284, 47, 5, 10, '#3e6f6b'); s.box(212, 50, 8, 7, '#c8a060')
    # a long table, two places at one end, and a great deal of table left over
    s.oval(170, 152, 158, 24, '#6a2e34', 0, .55); s.oval(170, 152, 146, 20, '#7e4040', 0, .5)
    for x in (38, 290): s.box(x, 142, 9, 44, '#6a4028')
    for x in (64, 262): s.box(x, 126, 5, 24, '#4a2a1c')
    for x in (80, 158, 236):
        s.rect(x - 4, 85, 33, 43, '#2a1610', 0); s.box(x - 3, 86, 31, 42, '#8a5230', 1.6); [s.rect(x + 1.4 + i * 6.4, 91, 3.6, 26, '#2e1a12', .2) for i in range(4)]
    s.poly([(28, 142), (306, 142), (282, 116), (56, 116)], '#a86a38'); s.box(28, 142, 278, 6, '#8a5228'); [s.line(56 + i * 28, 116, 28 + i * 34.6, 142, .25, '#7a4622', .7) for i in range(9)]; s.poly([(100, 141), (220, 141), (208, 117), (112, 117)], '#ffd890', 0, .13)
    for x, y, f in ((78, 134, 1), (92, 121, -1)):
        s.oval(x, y, 10.5, 3.6, '#f0e8d8'); s.oval(x, y - .3, 7, 2.3, '#d8c8b0', .2); s.oval(x - 1, y - .9, 3.6, 1.5, '#b07a44', .2); s.oval(x + 3.4, y - .4, 1.6, .9, '#6a8a48', 0)
        s.line(x - 14, y + 1.6, x - 13, y - 2.4, .6, '#d8dcd8'); s.line(x + 14, y + 1.6, x + 13, y - 2.4, .6, '#d8dcd8'); s.poly([(x + 16.5, y - 8), (x + 21, y - 8), (x + 20.4, y - 1), (x + 17, y - 1)], '#c8dce0', .3, .7)
    s.poly([(110, 137), (125, 137), (123, 130), (110, 130)], '#f8f0e0', .3); [s.line(112, 131.6 + i * 1.8, 121, 131.6 + i * 1.8, .45, '#3a3a4a') for i in range(3)]
    s.box(166, 122, 12, 5, '#c84040') if False else None
    # the dog, asleep
    if MOMENT == 'b':                                 # somebody said his name
        s.oval(104, 166, 21, 6.6, '#a8683a'); s.poly([(84, 166), (86, 156), (98, 156), (104, 164)], '#b07040'); s.oval(90, 154, 8.6, 6.6, '#b07040'); s.oval(120, 162, 9, 7.6, '#a8683a'); s.oval(83, 156.4, 6.4, 4.2, '#c8895a'); s.oval(77.8, 155.6, 1.7, 1.3, INK, 0); s.poly([(92, 149), (99, 151), (97, 161), (92, 158)], '#7a4426'); s.curve([(128, 162), (138, 164), (138, 172), (126, 172)], 3, '#a8683a'); s.oval(86.4, 152.6, .9, 1.1, INK, 0); s.oval(82, 169.5, 6, 2.2, '#c8895a'); s.oval(108, 172, 26, 2, INK, 0, .3)
    else:
        s.oval(104, 166, 21, 6.6, '#a8683a'); s.oval(90, 160, 9, 7, '#b07040'); s.oval(120, 162, 9, 7.6, '#a8683a'); s.oval(84, 163, 7.4, 4.8, '#c8895a'); s.oval(78.4, 163.6, 1.7, 1.3, INK, 0); s.poly([(88, 156), (95, 158), (93, 167), (88, 165)], '#7a4426'); s.curve([(128, 162), (138, 164), (138, 172), (126, 172)], 3, '#a8683a'); s.curve([(81.6, 161), (83, 162), (84.4, 162), (85.4, 161)], .5, INK); s.oval(108, 172, 26, 2, INK, 0, .3)
    # one lamp, low over the end that's set
    s.line(100, 0, 100, 30, .9, '#2a1a12'); s.poly([(92, 30), (108, 30), (118, 44), (82, 44)], '#3e6f6b'); s.oval(100, 44.4, 18, 2.6, '#fff0c0', .3); s.dim('#6a5a78', .62); s.glow(100, 60, 112, '#ffc070', .72); s.glow(96, 128, 58, '#ffd898', .45, .5); s.glow(251, 96, 50, '#f08040', .3)
    return s.picture(.5)

def pool():
    s = Art(32); s.rect(0, 0, W, 96, '#7ea8a8', 0)
    for y in range(0, 96, 6): s.line(0, y, W, y, .22, '#5e8a8c', .7); [s.line(x + (3 if y // 6 % 2 else 0), y, x + (3 if y // 6 % 2 else 0), y + 6, .2, '#5e8a8c', .5) for x in range(0, W, 8)]
    s.rect(0, 70, W, 7, '#2e5a78', 0); s.rect(0, 0, W, 26, '#4a6a70', 0)
    for i in range(9): s.line(i * 40, 0, 160 + (i * 40 - 160) * .75, 26, 2.2, '#c8ccc0'); s.line(i * 40, 0, 160 + (i * 40 - 160) * .75, 26, .5, '#8a9490')
    for i in range(6): x = 22 + i * 49; s.rect(x, 32, 34, 30, '#e8f0dc'); s.rect(x, 32, 34, 30, '#c8e4e4'); s.poly([(x, 32), (x + 20, 32), (x, 56)], '#f4f8e8', 0, .7); s.line(x + 17, 32, x + 17, 62, .9, '#5a7a80'); s.line(x, 47, x + 34, 47, .9, '#5a7a80'); s.poly([(x - 10, 180), (x + 40, 180), (x + 34, 62), (x, 62)], '#e8fce8', 0, .05)
    for i in range(80): s.curve([(x0 := s.rnd.uniform(0, W), y0 := s.rnd.uniform(2, 30)), (x0 + 6, y0 - 3), (x0 + 12, y0 + 3), (x0 + 19, y0)], .5, '#d8f4ec', .4)
    # the deck and the water
    s.rect(0, 92, W, 12, '#c8c4ac', .3); [s.line(x, 92, 160 + (x - 160) * 1.16, 104, .25, '#9a9884') for x in range(0, W + 1, 10)]
    g = s.g; g.move_to(-6, 104); g.line_to(326, 104); g.line_to(326, 184); g.line_to(-6, 184); g.close_path(); p = cairo.LinearGradient(0, 104, 0, H)
    for t, c in ((0, '#5ab0b8'), (.4, '#3a94a8'), (1, '#1e6078')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.fill(); s.rect(0, 102, W, 2.6, '#f0ecd8', .3)
    for i in range(5):
        for q in range(26):
            u = q / 25; y = 112 + i * 15 + math.sin(q * .9 + i) * .9; x = u * W; s.oval(x, y, 3 + i * .7, 1.1 + i * .34, ['#e8503c', '#f4f0e0'][q % 2] if i % 2 == 0 else ['#3e6a9a', '#f4f0e0'][q % 2], .2)
    for _ in range(300): t = s.rnd.random(); x, y = s.rnd.uniform(-8, W), 106 + 74 * t; ln = 5 + t * 16; s.curve([(x, y), (x + ln * .3, y - 1.6 - t), (x + ln * .6, y + 1.6 + t), (x + ln, y)], .3 + t * .6, s.rnd.choice(['#d8fcf0', '#a0e0dc', '#2a7a90']), .42)
    # a bench with a coat and one shoe by it, a lifeguard's chair, a kickboard
    s.box(48, 84, 76, 3.4, '#c89a60'); [s.line(x, 87, x, 96, 1.3, '#7a8084') for x in (54, 86, 118)]; s.poly([(56, 86), (58, 80.4), (66, 78.6), (75, 80), (78, 86), (78.4, 94), (72, 92.6), (69, 95), (62, 93), (56.6, 94.4)], '#c85848'); [s.line(x, 82, x + d, 92, .6, '#8a3428', .8) for x, d in ((62, -1), (68, .6), (73, 1.6))]; s.poly([(56, 86), (78, 86), (77, 83.6), (57, 83.6)], '#d87060', 0); s.poly([(98, 84), (114, 84), (112, 80), (100, 80)], '#f0ecd8'); s.poly([(82, 98), (92, 98), (92, 95), (86, 92), (82, 93)], '#3a3040')
    for x in (252, 278): s.line(x, 98, x + (4 if x < 260 else -4), 48, 1.8, '#f0f0e4')
    for i in range(4): s.line(253 + i * .8, 90 - i * 10, 277 - i * .8, 90 - i * 10, 1.3, '#f0f0e4')
    s.box(253, 45, 24, 4, '#c85040'); s.box(254, 28, 22, 17, '#c85040'); s.oval(265, 36.4, 6, 6, '#f4f0e0', .2); [s.poly([(265 + math.cos(a + d) * q, 36.4 + math.sin(a + d) * q) for q, d in ((6, -.32), (6, .32), (2.6, .32), (2.6, -.32))], '#e0902a', 0) for a in (0, 1.57, 3.14, 4.71)]; s.oval(265, 36.4, 2.7, 2.7, '#8a3428', .2)
    s.box(196, 90, 22, 7, '#e0b030', 2); s.rect(142, 40, 1, 1, '#ffffff', 0) if False else None
    s.glow(160, 40, 200, '#d8fff0', .22); s.fade(100, 180, '#0a2a3a', 0, .35)
    return s.picture(.36)

def bucket():
    s = Art(33); s.sky(['#1a2240', '#2e3a60', '#5a5a7a', '#a87a80'], 104); [s.oval(s.rnd.uniform(0, W), s.rnd.uniform(0, 50), .4, .4, '#f0ead8', 0, .8) for _ in range(44)]
    s.ridge(92, 6, '#28304c', 5, 1, 4)
    # the street behind: lit on the left, dark on the right
    for i, (x, w, h, c) in enumerate(((122, 34, 28, '#5a4a50'), (160, 30, 24, '#4a4a58'), (194, 36, 30, '#3a3e52'), (234, 32, 26, '#343a50'), (270, 40, 30, '#2e344a'))): house(s, x, 108, w, h, c, '#241e2c', (0, 2) if i == 0 else (1,) if i == 1 else ())
    for x in (158, 232, 306): s.line(x, 112, x, 44, 1.6, '#1e1a24'); s.line(x - 11, 52, x + 11, 50, 1.4, '#1e1a24')
    for a, b in ((158, 232), (232, 306), (306, 380), (84, 158)): [s.curve([(a + d, 51), (a + 24 + d, 60), (b - 24 + d, 60), (b + d, 51)], .35, '#1a1620') for d in (-9, 0, 9)]
    # the firehouse, open, warm
    s.boards(-8, 22, 124, 98, '#8a5048', 5); s.poly([(-12, 24), (122, 24), (112, 12), (-12, 12)], '#3a2a30'); s.rect(18, 30, 78, 9, '#5a2420'); s.words(24, 32, 'FIRE CO NO 2', '#f0d8a8', 1); s.words(76, 32, '1911', '#f0d8a8', 1)
    for x in (8, 60):
        s.rect(x, 48, 44, 72, '#f0b860'); s.glow(x + 22, 74, 44, '#ffe0a0', .6); [s.box(x + 4 + i * 13, 96, 10, 4, '#7a8a5a') for i in range(3)]; [s.rect(x + 4 + i * 13, 100, 10, 8, '#4a5a48', .2) for i in range(3)]; s.rect(x + 2, 60, 40, 1.2, '#8a5a30', .2); [s.rect(x + 5 + i * 6, 61, 3.6, 8, ['#e0b030', '#c84040'][i % 2], .2) for i in range(6)]
    s.glow(50, 62, 96, '#f8b050', .5)
    s.poly([(0, 118), (W, 108), (W, H), (0, H)], '#2a2a38', 0); s.poly([(0, 119), (112, 119), (190, H), (0, H)], '#f0a850', 0, .24); s.glow(60, 124, 110, '#f0a850', .5, .42)
    [s.poly([(130 + i * 50, 150 - i * 4), (152 + i * 50, 148 - i * 4), (156 + i * 50, 150.5 - i * 4), (132 + i * 50, 152.6 - i * 4)], '#c8b070', 0, .6) for i in range(4)]
    # bucket trucks, nose to tail
    for i, (x, y, w) in enumerate(((272, 130, 84), (180, 146, 112), (40, 172, 150))):
        c = '#d8d4c4'; h = w * .3
        s.box(x + w * .28, y - h * .62, w * .72, h * .5, c, 1.4); s.poly([(x, y - h * .12), (x, y - h * .62), (x + w * .05, y - h * 1.12), (x + w * .25, y - h * 1.12), (x + w * .25, y - h * .12)], c); s.poly([(x + w * .03, y - h * .64), (x + w * .065, y - h * 1.02), (x + w * .15, y - h * 1.02), (x + w * .15, y - h * .64)], '#3a4a60', .25)
        s.rect(x, y - h * .4, w, h * .09, '#e0902a', .2); [s.rect(x + w * (.32 + k * .165), y - h * .56, w * .14, h * .36, '#c0bcac', .25) for k in range(4)]
        s.line(x + w * .84, y - h * .62, x + w * .84, y - h * .84, w * .016, '#4a4a50'); s.box(x + w * .45, y - h * .86, w * .07, h * .26, '#e0a030')
        s.line(x + w * .485, y - h * .84, x + w * .96, y - h * .84, w * .034, '#e0a030'); s.line(x + w * .96, y - h * .98, x + w * .4, y - h * 1.02, w * .028, '#e8b850'); s.oval(x + w * .96, y - h * .91, w * .026, w * .036, '#4a4a50'); s.box(x + w * .31, y - h * 1.1, w * .1, h * .42, '#f0ecdc')
        for k in (.13, .72, .88): s.wheel(x + w * k, y - h * .06, h * .2)
        s.oval(x + w * .012, y - h * .34, 1, 1.4, '#fff0c0', .2); s.glow(x + w * .01, y - h * .34, 12, '#ffe0a0', .4); s.glow(x + w * .15, y - h * 1.16, 9, '#f0a030', .6)
    s.glow(270, 96, 150, '#c87a78', .22, .5)
    return s.picture(.42)

def track(now='race'):
    """The kart race: 'grid' before it, 'race', 'crash' with the blue one in the bales, 'help' when somebody has gone back."""
    import karts
    s = Art(34); hit = now in ('crash', 'help')
    s.sky(['#7aa8b8', '#b8ccc0', '#f0dca8'], 84); [s.cloud(s.rnd.uniform(0, W), 14 + i * 8, 80, 7, '#f8f0dc', '#b8bcb0', 24, .5) for i in range(6)]
    s.ridge(76, 6, '#7a907c', 3, 1, 4); s.ridge(84, 4, '#5a7450', 9, 1, 7)
    # the grandstand, bunting, the pie table
    s.poly([(24, 40), (166, 40), (176, 48), (14, 48)], '#8a4a3a'); [s.line(x, 48, x, 90, 1.4, '#e8dcc4') for x in (22, 60, 98, 136, 168)]
    for i in range(6): s.box(20, 58 + i * 5.4, 150, 3, '#b8a07a', 1.6)
    with s.only(not MOMENT):
     for i in range(70):
      x, y = s.rnd.uniform(24, 166), 57 + s.rnd.randrange(6) * 5.4; c = s.rnd.choice(['#c85848', '#3e6a9a', '#e0b030', '#f0e8d8', '#5a7a4a', '#7a4a6a']); s.rect(x, y - 3.4, 2.8, 4, c, .15); s.oval(x + 1.4, y - 4.6, 1.2, 1.4, s.rnd.choice(['#d8a880', '#8a5a40', '#e8c0a0', '#6a4030']), .1)
    for i in range(19): x = 16 + i * 8.6; s.poly([(x, 48), (x + 7, 48), (x + 3.5, 54)], ['#c84040', '#f4ead0', '#3e6a9a'][i % 3], .2)
    s.poly([(236, 68), (290, 68), (300, 78), (226, 78)], '#f0e4c8'); [s.poly([(226 + i * 9.2, 78), (235.2 + i * 9.2, 78), (230.6 + i * 9.2, 83)], '#c84040' if i % 2 else '#f0e4c8', .2) for i in range(8)]; s.line(231, 78, 231, 100, 1.1, '#8a6a4a'); s.line(295, 78, 295, 100, 1.1, '#8a6a4a'); s.box(230, 92, 66, 9, '#e8dcc0', 2.6); [s.oval(238 + i * 10, 90.2, 4, 1.6, '#c88a48', .3) for i in range(6)]
    g = s.g; p = cairo.LinearGradient(0, 90, 0, H); p.add_color_stop_rgb(0, *rgb('#a8a854')); p.add_color_stop_rgb(1, *rgb('#6a8238')); g.set_source(p); g.rectangle(0, 92, W, H); g.fill(); s.grass(94, 180, ['#a0a850', '#7a9040', '#c0b860', '#5c7430'], 1100)
    # the turn
    outer, inside = karts.outer, karts.inside
    path = [k / 40 for k in range(121)]; pts = [outer(t) for t in path] + [inside(t) for t in reversed(path)]
    s.poly(pts, '#a87850', 0)
    for _ in range(420): t, q = s.rnd.uniform(0, 3), s.rnd.uniform(.08, .92); (x0, y0), (x1, y1) = outer(t), inside(t); x, y = x0 + (x1 - x0) * q, y0 + (y1 - y0) * q; s.line(x, y, x + s.rnd.uniform(2, 7), y + s.rnd.uniform(-.6, .6), .4, s.rnd.choice(['#d0a47c', '#8a6040']), .55)
    [s.rect(78 - c * 2.2 + r_ * -.5, 101.4 + r_ * 1.6, 2.2, 1.6, '#f4f0e0' if (r_ + c) % 2 else '#2a2420', 0) for r_ in range(7) for c in range(2)]      # start and finish, in front of the stand
    for q in (.36, .46, .6):                          # where everybody's wheels have been
        run = [((lambda a, b: (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q))(outer(t), inside(t))) for t in path]
        for a, b in zip(run, run[1:]): s.line(*a, *b, .5 + (a[1] - 100) * .008, '#7a5438', .6)
    def bale(x, y, w=17):
        s.poly([(x, y), (x + w, y - 1), (x + w + 4, y - 4.6), (x + 4, y - 3.8)], '#f0d488'); s.box(x, y, w, w * .5, '#d8ac50'); s.poly([(x + w, y - 1), (x + w + 4, y - 4.6), (x + w + 4, y + w * .5 - 4), (x + w, y + w * .5)], '#a87e34'); [s.line(x + q, y, x + q, y + w * .5, .5, '#8a5a2c') for q in (w * .3, w * .7)]
        for _ in range(12): q = x + s.rnd.uniform(0, w); r = y + s.rnd.uniform(1, w * .45); s.line(q, r, q + s.rnd.uniform(-2, 2), r + 1, .25, '#f8e4a0', .8)
    row = [(*outer(t), 1) for t in list(np.linspace(.42, 1, 7)) + list(np.linspace(1.12, 1.84, 9)) if not (hit and 1.62 < t < 1.72)] + [(*inside(t), .8) for t in list(np.linspace(.5, 1, 6)) + list(np.linspace(1.2, 1.8, 4)) + list(np.linspace(2, 2.5, 5))]
    for x, y, k in sorted(row, key=lambda q: q[1]): w = (7 + (y - 100) * .17) * k; bale(x - w / 2, y - w * .42, w)
    if hit:                                           # where the blue one went in: two bales shoved over, and straw everywhere
        bale(287, 146, 17); bale(268, 160, 16); [s.line(x := s.rnd.uniform(246, 318), y := s.rnd.uniform(134, 168), x + s.rnd.uniform(-4, 4), y + s.rnd.uniform(-2, 2), .5, '#f0d488') for _ in range(90)]
    # the yellow flag, hanging until somebody needs it
    s.line(52, 178, 67, 106, 1.8, '#c89a60')
    if hit and not MOMENT:
        s.poly([(66.6, 109), (76, 107.4), (86, 109.8), (96, 107.6), (93.6, 127.4), (84, 129.6), (74, 127.4), (62.8, 129)], '#f0c030')
        for q in (.14, .86): s.curve([(66.6 - 3.8 * q, 109 + 20 * q), (76 - 2 * q, 107.4 + 20 * q), (86 - 2 * q, 109.8 + 19.8 * q), (96 - 2.4 * q, 107.6 + 19.8 * q)], 1.1, '#f8f0d8', .9)
        for (x0, y0, x1, y1) in ((76, 108.4, 74, 126.6), (86, 110.8, 84, 128.8)): s.line(x0, y0, x1, y1, .5, '#c8902a', .7)
    elif not MOMENT:
        s.poly([(66.8, 108), (72.6, 110.4), (75.4, 118), (74, 127), (75, 133.6), (70.6, 131.6), (67.4, 135), (64.6, 131), (62.2, 131.6), (63.8, 120)], '#f0c030'); s.curve([(69, 110), (70.4, 118), (68.4, 126), (69.6, 132)], .7, '#c8902a'); s.curve([(65.8, 114), (66, 122), (64.6, 126), (65, 130)], .5, '#c8902a'); s.curve([(63, 129), (67, 131.4), (70, 128.6), (74.4, 131)], 1, '#f8f0d8', .9)
    if now == 'help' and not MOMENT:                  # Tommy's kid, down on one knee
        x, y = 254, 150; s.oval(x, y, 7, 1.6, INK, 0, .35); s.poly([(x - 5.6, y - .4), (x - 5, y - 4.6), (x + 1, y - 5.4), (x + 1.6, y - .4)], '#4a4e6a'); s.poly([(x + .4, y - 6), (x + 5.4, y - 5.6), (x + 5.2, y - .4), (x + 2.8, y - .4), (x + 2.6, y - 3)], '#4a4e6a'); s.poly([(x - 4, y - 4.6), (x - 3, y - 11.6), (x + 2.6, y - 12), (x + 3, y - 5)], '#3e6f6b'); s.line(x + 1.6, y - 10, x + 8, y - 8.4, 1.8, '#3e6f6b'); s.oval(x + .6, y - 14.8, 3.6, 3.6, '#e0b030'); s.poly([(x + 1.4, y - 16.4), (x + 4.4, y - 16), (x + 4.2, y - 13.2), (x + 1.2, y - 13.4)], '#2a2a34', 0)
    if now == 'grid' and not MOMENT:                  # Tommy, next to the smallest one
        x, y = 163, 107; s.poly([(x - 2.4, y), (x - 2, y - 3.4), (x + 1.6, y - 3.4), (x + 2.2, y)], '#3a4a6a', .3); s.rect(x - 1.8, y - 6.4, 3.2, 3.2, '#e8dcc0', .3); s.oval(x - .4, y - 7.8, 1.5, 1.5, '#d8a880', .3); s.poly([(x - 2.2, y - 8.2), (x + 1.4, y - 8.4), (x + .8, y - 9.8), (x - 1.6, y - 9.8)], '#e0b030', .3)
    s.glow(280, 10, 180, '#fff0b8', .35)
    im = s.picture(.34)
    if MOMENT: return im
    way = karts.lap(); near = karts.nearest(); left = math.pi
    along = lambda x, far: min((p for p in way if (p[1] < 126) == far), key=lambda p: abs(p[0] - x))
    out = {'grid': [(n, x, 105, left, True) for n, x in zip(('blue', 'white', 'yellow', 'green', 'red'), (88, 104, 120, 136, 153))],
           'race': [(n, x, y, w, True) for n, (x, y, *_, w) in (('blue', way[int(len(way) * .5)]), ('red', along(226, False)), ('green', along(24, False)), ('yellow', along(176, True)), ('white', along(112, True)))],
           'crash': [('blue', 279, 153, .06, True), ('red', 226, 151, 0, True), ('yellow', 184, 154, 0, True), ('green', 118, 151, 0, True), ('white', 26, 154, 0, True)],
           'help': [('blue', 279, 153, .06, True), ('red', 216, 126, -.5, False), ('yellow', 184, 154, 0, True), ('green', 118, 151, 0, True), ('white', 26, 154, 0, True)]}[now]
    kid = im.crop((244, 129, 266, 153)) if now == 'help' else None
    for n, x, y, w, who in sorted(out, key=lambda q: q[2]): sp, at_ = karts.one(n, x, y, w, who, near); im.paste(sp, at_, sp)
    if kid:                                           # in front of the kart, not under it
        base = track_base(); m = Image.fromarray((np.abs(np.asarray(kid).astype(int) - np.asarray(base.crop((244, 129, 266, 153))).astype(int)).sum(-1) > 20).astype(np.uint8) * 255); im.paste(kid, (244, 129), m)
    return im

def track_base():
    global MOMENT
    was, MOMENT = MOMENT, 'm'
    try: return track('crash')
    finally: MOMENT = was

def library():
    s = Art(35); room(s, '#c8ac78', 96, '#8a5a34', 160)
    for i in range(3):
        x = 58 + i * 78; s.rect(x - 3, 4, 48, 40, '#8a6040'); s.rect(x, 0, 42, 41, '#e8f0d8'); s.poly([(x, 0), (x + 42, 0), (x + 42, 14), (x, 30)], '#f8f8e4', 0, .8); [s.line(x + k * 10.5, 0, x + k * 10.5, 41, 1, '#8a6040') for k in (1, 2, 3)]; s.line(x, 20, x + 42, 20, 1, '#8a6040')
    shelf(s, -6, 26, 52, 78, '#6a4028', 6); shelf(s, 274, 26, 52, 78, '#6a4028', 6); shelf(s, 60, 58, 70, 42, '#7a4a2e', 3); shelf(s, 190, 58, 70, 42, '#7a4a2e', 3)
    s.rect(2, 17, 41, 9, '#3e6f6b'); s.words(5, 19, 'BIOGRAPHY', '#f8e6c4', 1); s.rect(272, 17, 48, 9, '#3e6f6b'); s.words(275, 19, 'LARGE PRINT', '#f8e6c4', 1)
    s.box(140, 66, 40, 34, '#7a4a2e', 2); s.box(148, 56, 8, 8, '#c84040'); s.box(158, 60, 14, 4, '#e8dcc0')
    s.oval(160, 148, 122, 29, '#7a3630', .4); s.oval(160, 148, 115, 26, '#d8b070', 0); s.oval(160, 148, 112.6, 25, '#9a4a3a', 0)
    # eight boards in a horseshoe, open toward you
    def board(x, y, w):
        d = w * .28; s.oval(x + w / 2, y + 16, w * .5, 3, INK, 0, .25); [s.line(x + q, y, x + q, y + 15, 1.2, '#5a3422') for q in (w * .12, w * .88)]
        s.poly([(x - 3, y + 1), (x + w + 3, y + 1), (x + w + 3 - d, y - d * .9), (x - 3 + d, y - d * .9)], '#a86a38'); s.rect(x - 3, y + 1, w + 6, 2, '#7a4626')
        for r in range(8):
            for c in range(8):
                a, b = r / 8, (r + 1) / 8; f = lambda u, v: (x + 2 + (w - 4) * u + (d * v * (1 - 2 * u)) * .8, y - .4 - d * .78 * v)
                s.poly([f(c / 8, a), f((c + 1) / 8, a), f((c + 1) / 8, b), f(c / 8, b)], '#f0e0b8' if (r + c) % 2 else '#6a4030', 0)
        for _ in range(17):
            c, r = s.rnd.randrange(8), s.rnd.choice([0, 0, 1, 1, 2, 5, 6, 6, 7, 7]); u, v = (c + .5) / 8, (r + .4) / 8; px, py = x + 2 + (w - 4) * u + (d * v * (1 - 2 * u)) * .8, y - .4 - d * .78 * v; col = '#f8f0dc' if r < 4 else '#2a1c18'; h = s.rnd.choice([2.2, 2.6, 3.4])
            s.poly([(px - .9, py), (px + .9, py), (px + .4, py - h * .7), (px - .4, py - h * .7)], col, .16); s.oval(px, py - h * .85, .75, .75, col, .16)
    for x, y, w in ((74, 115, 28), (122, 113, 28), (170, 113, 28), (218, 115, 28), (30, 130, 34), (256, 130, 34), (12, 154, 42), (266, 154, 42)): board(x, y, w)
    for i in range(3): x = 58 + i * 78; s.poly([(x, 41), (x + 42, 41), (x + 14, 180), (x - 62, 180)], '#ffe0a0', 0, .15)
    s.glow(140, 20, 170, '#fff0c0', .32); s.dim('#c8a890', .25)
    return s.picture(.42)

def boatyard():
    s = Art(36); s.sky(['#6a8a98', '#a8b0a4', '#e8c890'], 90); [s.cloud(s.rnd.uniform(0, W), 16 + i * 9, 110, 7, '#f0e0c4', '#8e9690', 24, .5) for i in range(6)]
    s.ridge(84, 6, '#6a7a78', 3, 1, 3); plant_far(s, 62, 90, .5, '#5a6a70', False, '#e8e0d0', .3)
    g = s.g; p = cairo.LinearGradient(0, 90, 0, 120); p.add_color_stop_rgb(0, *rgb('#d8c8a0')); p.add_color_stop_rgb(1, *rgb('#6a8a90')); g.set_source(p); g.rectangle(0, 90, W, 34); g.fill(); s.water(92, 122, ['#f0dcb0', '#5a7a84', '#8aa09c'], 260)
    s.box(-4, 104, 70, 3, '#8a7a68'); [s.line(x, 107, x, 122, 1.8, '#5a4a40') for x in (6, 30, 56)]; [s.box(30 + i * 9, 97, 1.6, 8, '#6a5a4c') for i in range(3)]
    s.boards(250, 48, 84, 74, '#7a8a84', 5); s.poly([(242, 50), (334, 50), (334, 34), (262, 34)], '#5a4640'); s.rect(268, 72, 38, 50, '#2a2828'); s.rect(262, 57, 50, 9, '#e8dcc0'); s.words(266, 59, 'BOAT YARD', '#5a2e24', 1)
    p = cairo.LinearGradient(0, 118, 0, H); p.add_color_stop_rgb(0, *rgb('#b0a088')); p.add_color_stop_rgb(1, *rgb('#7e6c58')); g.set_source(p); g.rectangle(0, 120, W, H); g.fill(); [s.oval(s.rnd.uniform(0, W), s.rnd.uniform(122, 180), s.rnd.uniform(.6, 1.7), .6, s.rnd.choice(['#c8b89c', '#8e7c66', '#6a5a4a']), 0, .8) for _ in range(420)]
    [s.line(x := s.rnd.uniform(0, W), y := s.rnd.uniform(124, 180), x + s.rnd.uniform(-1.6, 1.6), y - s.rnd.uniform(3, 8), .5, s.rnd.choice(['#8a9450', '#6a7a40'])) for _ in range(120)]
    # the boat on her stands
    s.oval(164, 160, 104, 6, INK, 0, .35)
    g.move_to(62, 86); g.curve_to(110, 100, 200, 100, 262, 78); g.line_to(256, 106); g.curve_to(250, 136, 214, 146, 170, 147); g.curve_to(122, 148, 86, 134, 62, 86); g.close_path(); p = cairo.LinearGradient(0, 84, 0, 148); p.add_color_stop_rgb(0, *rgb('#e8e0cc')); p.add_color_stop_rgb(.55, *rgb('#c8c0aa')); p.add_color_stop_rgb(1, *rgb('#8a8478')); g.set_source(p); g.fill_preserve(); s.ink(INK); g.set_line_width(.6); g.stroke()
    g.save(); g.move_to(62, 86); g.curve_to(110, 100, 200, 100, 262, 78); g.line_to(256, 106); g.curve_to(250, 136, 214, 146, 170, 147); g.curve_to(122, 148, 86, 134, 62, 86); g.close_path(); g.clip()
    g.rectangle(40, 124, 240, 30); s.ink('#8a3e30'); g.fill(); [s.curve([(60, 92 + i * 7), (112, 105 + i * 7), (200, 105 + i * 6.6), (262, 84 + i * 7)], .35, '#7a7262', .8) for i in range(7)]
    for _ in range(46): x, y = s.rnd.uniform(72, 256), s.rnd.uniform(92, 142); s.poly([(x, y), (x + s.rnd.uniform(3, 9), y + s.rnd.uniform(-1, 1)), (x + s.rnd.uniform(3, 8), y + s.rnd.uniform(2, 5)), (x - 1, y + s.rnd.uniform(1, 4))], s.rnd.choice(['#a07a54', '#8a6644', '#b8946c']), 0, .85)
    for _ in range(12): x = s.rnd.uniform(90, 250); s.line(x, 98, x + s.rnd.uniform(-1, 1), 98 + s.rnd.uniform(6, 26), .9, '#a0603a', .4)
    g.restore(); s.curve([(61, 85), (110, 99.4), (200, 99.4), (263, 77)], 2.4, '#8a5a34')
    s.poly([(142, 96), (146, 66), (200, 63), (214, 95)], '#e0d8c4'); s.poly([(140, 67), (206, 61.4), (204, 58), (142, 63)], '#8a5a34'); [s.poly([(150 + i * 17, 71 - i * .7), (162 + i * 17, 70 - i * .7), (163 + i * 17, 82 - i * .7), (150 + i * 17, 83 - i * .7)], '#3a4a50', .4) for i in range(3)]; s.line(150, 80, 160, 72, .5, '#a8b8b8')
    s.line(232, 88, 236, 54, 1.4, '#a87a4a'); s.poly([(255, 104), (262, 102), (262, 138), (253, 140)], '#7a3a2c', .5); s.oval(248, 128, 2.6, 8, '#b08a40'); s.line(236, 126, 248, 128, 1.6, '#6a6a68')
    for x, y in ((96, 128), (134, 145), (196, 146), (232, 134)): s.line(x, y, x - 7, 164, 2.2, '#7a5636'); s.line(x, y, x + 7, 164, 2.2, '#7a5636'); s.box(x - 9, 163, 18, 3.4, '#8a6442')
    s.line(108, 168, 124, 104, 1.6, '#c89a60'); s.line(119, 170, 134, 105, 1.6, '#c89a60'); [s.line(110.6 + i * 2.6, 158 - i * 10, 121 + i * 2.5, 160 - i * 10, 1.1, '#c89a60') for i in range(6)]
    s.rect(212, 152, 26, 14, '#f0e4c8'); s.words(216, 156, 'SALE', '#a03a30', 1); s.box(276, 152, 18, 16, '#3a5a6a'); s.poly([(16, 172), (44, 170), (52, 176), (20, 178)], '#8a5a34'); s.oval(296, 152, 3, 2, '#c8ccc8') if False else None
    s.glow(300, 60, 170, '#ffd890', .4); s.fade(140, 180, '#2a2018', 0, .35)
    return s.picture(.4)

def study():
    """Mabel's after closing: chairs up, one table lit, a brick of index cards."""
    s = Art(41); room(s, '#7a5236', 100, '#5a3822', 170, '#5a3a26')
    # the chalk wall, the counter with the kettle on it, the street outside
    s.box(14, 14, 112, 58, '#6a4028'); s.rect(18, 18, 104, 50, '#24352f'); s.words(42, 22, 'SAID OUT LOUD', '#e8e4d4', 1)
    for r in range(5):
        for c in range(9):
            x, y = 24 + c * 10.6, 32 + r * 7
            if r == 4 and c > 5: continue
            [s.line(x + k * 1.6, y, x + k * 1.6, y + 4.2, .5, '#d8d8c8') for k in range(4)]; s.line(x - .8, y + 3.6, x + 5.8, y + .6, .5, '#d8d8c8')
    s.rect(206, 12, 92, 60, '#8a5a38'); s.rect(210, 16, 84, 52, '#1a2038'); s.glow(270, 30, 34, '#f0b060', .55); s.line(270, 30, 270, 68, 1.2, '#0e1224'); s.oval(270, 29, 2.6, 2, '#ffe8b0', .2); s.poly([(210, 58), (294, 56), (294, 68), (210, 68)], '#2a2e44', 0); s.poly([(258, 60), (284, 60), (292, 68), (252, 68)], '#c89a58', 0, .3); s.line(252, 16, 252, 68, 1.4, '#8a5a38')
    s.box(108, 86, 110, 22, '#6a4028', 4); [s.rect(112 + i * 26, 90, 23, 14, '#7a4a2c', .4) for i in range(4)]; s.oval(122, 77, 6, 5, '#c4783a'); s.line(127, 75, 132, 72, 1.3, '#c4783a'); s.curve([(117, 73), (117, 67), (127, 67), (127, 73)], .8, '#3a2418'); s.box(196, 71, 16, 11, '#3e6f6b'); s.rect(198, 73, 12, 4, '#a8d8b0', .2)
    # tables with the chairs up on them
    def up(x, y, k):
        s.oval(x, y + 26 * k, 14 * k, 3 * k, INK, 0, .35); s.line(x, y, x, y + 25 * k, 2.2 * k, '#2e1c14'); s.oval(x, y, 19 * k, 5.4 * k, '#8a5630'); s.oval(x, y - .8, 19 * k, 5 * k, '#a06a3c', .3)
        for d in (-1, 1):
            cx = x + d * 9 * k; lg = lambda e, y0, y1, w, c: s.line(cx + e * k, y + y0 * k, cx + e * 1.06 * k, y + y1 * k, w * k, c)
            s.line(cx + d * 5 * k, y - 2 * k, cx + d * 7 * k, y + 11 * k, 1.5 * k, '#4a2a1c'); s.line(cx + d * 1.5 * k, y + 1 * k, cx + d * 3.5 * k, y + 12 * k, 1.5 * k, '#5a3422'); s.line(cx + d * 3 * k, y + 11 * k, cx + d * 7.6 * k, y + 10 * k, 2.4 * k, '#6a4028')
            [lg(e, -4, -14, 1.2, '#4a2a1c') for e in (-2.6, 5.2)]; s.box(cx - 5.6 * k, y - 4.6 * k, 11.2 * k, 3 * k, '#7a4a2c'); [lg(e, -4, -17, 1.6, '#6a4028') for e in (-5, 3.6)]; s.line(cx - 5 * k, y - 11 * k, cx + 3.8 * k, y - 11 * k, .9 * k, '#5a3422')
    for x, y, k in ((36, 112, .9), (96, 108, .8), (238, 108, .8), (292, 114, .95), (30, 146, 1.3), (296, 150, 1.35)): up(x, y, k)
    # the one that isn't
    s.oval(166, 176, 60, 9, INK, 0, .4); s.line(166, 146, 166, 176, 4.4, '#3a2418'); s.oval(166, 142, 62, 17, '#8a5630'); s.oval(166, 139.6, 62, 16.4, '#b87a44')
    for cx, d in ((92, 1), (240, -1)): s.box(cx - 9, 150, 18, 4, '#6a4028', 2); s.poly([(cx - d * 9, 152), (cx - d * 6, 152), (cx - d * 8, 122), (cx - d * 11, 122)], '#7a4a2c'); [s.line(cx + e, 154, cx + e, 176, 1.8, '#5a3422') for e in (-7, 7)]
    for i in range(10): s.poly([(146, 139 - i * 1.7), (168, 139 - i * 1.7), (171, 136 - i * 1.7), (149, 136 - i * 1.7)], '#f4ead0' if i % 2 else '#e0d4b8', .25)
    s.poly([(150, 119.6), (164, 119.6), (166.6, 117.6), (152, 117.6)], '#f8f4e4', 0)
    for x, y, a in ((112, 141, -.3), (124, 148, .2), (188, 149, -.15), (204, 141, .3), (138, 151, .05)):
        c, q = math.cos(a), math.sin(a); s.poly([(x + dx * c - dy * q, y + (dx * q + dy * c) * .5) for dx, dy in ((-8, -5), (8, -5), (8, 5), (-8, 5))], '#f8f0dc', .3); [s.line(x - 5 * c + k * q * -1, y - 2.5 * q + k * .5, x + 5 * c + k * q * -1, y + 2.5 * q + k * .5, .4, '#5a6a8a', .8) for k in (-2, 0, 2)]
    s.oval(214, 132, 9, 3, '#f0e8d8'); s.poly([(208, 131), (219, 130), (218, 124), (209, 125)], '#e0b850'); s.poly([(208, 128.4), (219, 127.4), (219, 126), (208, 127)], '#f8f0e0', 0); s.line(222, 134, 230, 132, .8, '#d8dcd8')
    s.box(118, 126, 7, 7, '#3e6a9a'); s.box(186, 127, 7.4, 8, '#3e6f6b'); s.curve([(193.4, 128.4), (197, 128.4), (197, 133), (193.4, 133)], 1.1, '#3e6f6b'); s.oval(189.7, 127, 3.4, 1, '#3a2018', 0); [s.oval(121 + i * .8, 122 - i * 3, 1.4, 1.8, '#f0e8e0', 0, .22) for i in range(4)]
    s.dim('#5a5278', .56); s.line(166, 0, 166, 54, .9, '#1a100c'); s.poly([(158, 54), (174, 54), (187, 68), (145, 68)], '#3e6f6b'); s.oval(166, 68.4, 20.5, 2.8, '#fff0c0', .3)
    s.glow(166, 84, 96, '#ffc070', .68); s.glow(166, 138, 82, '#ffdca0', .62, .42); s.glow(270, 34, 60, '#f0a850', .22); s.glow(166, 70, 26, '#fff0c8', .5)
    return s.picture(.5)

def party():
    s = Art(42); room(s, '#b88a58', 102, '#7a4a2c', 170, '#8a6038'); [s.oval(6 + i * 15 + (r % 2) * 7, 8 + r * 11, 1.3, 1.7, '#c86a50', 0, .55) for r in range(9) for i in range(22)]
    s.rect(0, 98, W, 4, '#e8d8b8', .3)
    s.rect(28, 20, 54, 58, '#f0e4c8'); s.rect(32, 24, 46, 50, '#1e2848'); s.line(55, 24, 55, 74, 1.6, '#f0e4c8'); s.line(32, 49, 78, 49, 1.6, '#f0e4c8'); [s.oval(s.rnd.uniform(34, 76), s.rnd.uniform(26, 70), .5, .5, '#e8e8f0', 0) for _ in range(16)]
    for x, d in ((22, 1), (88, -1)): [s.poly([(x + d * i * 3.4, 15), (x + d * i * 3.4 + 4, 15), (x + d * i * 2.6 + 4, 84), (x + d * i * 2.6, 84)], '#3e6f6b' if i % 2 else '#4e8a82', .2) for i in range(5)]
    for x, y, w, h, c in ((222, 26, 26, 20, '#c8a060'), (254, 22, 20, 26, '#7a4a2c'), (280, 30, 24, 18, '#c8a060'), (228, 52, 18, 16, '#7a4a2c'), (252, 54, 26, 18, '#c8a060')): s.rect(x, y, w, h, c); s.rect(x + 2.4, y + 2.4, w - 4.8, h - 4.8, '#e8dcc0', .2); s.oval(x + w * .36, y + h * .46, 1.9, 2.3, '#8a5a40', .15); s.oval(x + w * .62, y + h * .46, 1.9, 2.3, '#d8a880', .15); s.rect(x + w * .24, y + h * .6, w * .24, h * .22, '#3a4a6a', .1); s.rect(x + w * .52, y + h * .6, w * .24, h * .22, '#a04a40', .1)
    # the piano, with a cat along the top and the music up
    s.oval(152, 142, 58, 7, INK, 0, .4); s.box(98, 62, 108, 40, '#6a3a24'); s.box(94, 58, 116, 5, '#7e4a2e', 3); s.box(98, 102, 108, 38, '#5a2f1e'); s.rect(106, 68, 40, 26, '#7e4a2e', .3); s.rect(158, 68, 40, 26, '#7e4a2e', .3); s.box(94, 98, 116, 7, '#7e4a2e'); s.poly([(98, 98), (206, 98), (208, 91), (96, 91)], '#f8f0dc', .4)
    [s.line(98 + i * 3.4, 91.4, 98 + i * 3.4, 98, .22, '#8a7a68') for i in range(33)]; [s.poly([(100.4 + i * 3.4, 91.2), (102.6 + i * 3.4, 91.2), (102.6 + i * 3.4, 95.2), (100.4 + i * 3.4, 95.2)], '#1a1210', 0) for i in range(32) if i % 7 not in (2, 6)]
    s.box(96, 105, 6, 35, '#5a2f1e'); s.box(202, 105, 6, 35, '#5a2f1e'); s.poly([(136, 90), (168, 90), (166, 72), (138, 72)], '#f8f4e4', .3); s.line(152, 72, 152, 90, .4, '#8a7a68'); [s.line(140 + (i // 5) * 13.6, 75 + (i % 5) * 1.2, 150 + (i // 5) * 13.6, 75 + (i % 5) * 1.2, .18, '#4a4a5a') for i in range(10)]; [s.oval(141 + i * 3, 76 + (i * 7) % 5 * 1.1, .8, .6, '#1a1a22', 0) for i in range(8)]
    for x in (104, 200): s.box(x - 3, 53, 6, 4, '#e0b030'); s.rect(x - 1, 44, 2, 9, '#f4ead0', .2); s.oval(x, 41.6, 1.1, 2.4, '#ffe080', 0); s.glow(x, 42, 22, '#ffc860', .7)
    s.oval(170, 49, 11, 5.6, '#4a4650'); s.oval(182, 45, 5, 4.6, '#4a4650'); s.poly([(178.4, 42.4), (179.4, 37.6), (182, 41)], '#4a4650'); s.poly([(182.6, 41), (185.4, 37.4), (186.2, 42.2)], '#4a4650'); s.curve([(160, 50), (148, 50), (146, 40), (152, 37)] if MOMENT != 'b' else [(160, 51), (152, 54), (149, 58), (152, 66)], 2, '#4a4650'); s.line(163, 53, 163, 56, 1.8, '#4a4650'); s.line(177, 53, 177, 56, 1.8, '#4a4650'); [s.oval(ex, 44.6, .6, .6, '#e0d060', 0) if MOMENT != 'b' else s.line(ex - .9, 44.9, ex + .9, 44.9, .5, '#1e1a22') for ex in (180.6, 183.8)]
    s.box(130, 128, 46, 5, '#8a4a50', 3); [s.box(x, 133, 4, 18, '#5a2f1e') for x in (133, 169)]
    # the rug rolled back, a table with a cake for forty
    s.poly([(40, 163), (220, 163), (240, 184), (20, 184)], '#a03a40', .4); s.poly([(48, 166), (212, 166), (226, 184), (34, 184)], '#8a3038', 0); s.line(48, 166, 212, 166, .8, '#e0b030'); s.line(48, 166, 34, 184, .8, '#e0b030'); s.line(212, 166, 226, 184, .8, '#e0b030'); s.box(34, 156, 190, 7, '#a03a40'); s.oval(224, 159.5, 3, 3.6, '#e8d0a8'); [s.line(44 + i * 12, 157, 44 + i * 12, 163, 1, '#e0b030') for i in range(15)]
    s.poly([(236, 118), (314, 118), (322, 152), (228, 152)], '#f4ead4'); s.poly([(236, 118), (314, 118), (306, 108), (244, 108)], '#fff8e4'); [s.line(238 + i * 9, 119, 234 + i * 10, 151, .3, '#c8b898', .7) for i in range(9)]
    s.box(258, 98, 34, 13, '#f8e8d0'); s.oval(275, 98, 17, 4.4, '#fff4e0'); [s.oval(260 + i * 5, 110, 2.2, 1.5, '#e88a90', .15) for i in range(7)]; s.words(269, 101, '40', '#c84040', 2)
    [s.line(264 + i * 5.4, 96, 264 + i * 5.4, 90, .8, '#8ac0c8') or s.oval(264 + i * 5.4, 88.4, .8, 1.5, '#ffe080', 0) for i in range(5)]; s.glow(275, 88, 24, '#ffd070', .6)
    for i in range(7): x = 241 + (i % 4) * 5 + (i > 3) * 56; y = 114 - (i % 2) * 3; s.poly([(x, y - 6), (x + 3, y - 6), (x + 2.6, y), (x + .4, y)], '#e8d8a0', .25, .85)
    for (x0, y0, x1, y1, sg) in ((-4, 12, 108, 10, 9), (108, 10, 214, 10, 9), (214, 10, 326, 12, 8)): s.bulbs(x0, y0, x1, y1, sg, 9, ('#ffd890', '#f0a0a8', '#a8e0c8', '#f8e08a'), 1.5, 13)
    s.dim('#8a7090', .38); s.glow(152, 60, 130, '#ffc070', .42); s.glow(275, 96, 60, '#ffc870', .32)
    return s.picture(.44)

def hill():
    s = Art(43); s.sky(['#0e1430', '#18204a', '#283060', '#4a4470', '#6a4e70'], 128)
    # the band of the galaxy, and a great many stars
    for _ in range(420): t = s.rnd.uniform(-.1, 1.1); d = s.rnd.gauss(0, 13); x, y = t * 330 - 6 + d * .5, 98 - t * 104 + d; s.oval(x, y, s.rnd.uniform(4, 11), s.rnd.uniform(2, 5), s.rnd.choice(['#5a5a90', '#7a6a98', '#4a5488']), 0, .045)
    for _ in range(620): x, y = s.rnd.uniform(0, W), s.rnd.uniform(0, 122) ** 1; r = s.rnd.choice([.22, .28, .34, .34, .5]); s.oval(x, y, r, r, s.rnd.choice(['#f8f4e4', '#c8d4f0', '#f8dcb8']), 0, s.rnd.uniform(.35, 1))
    for _ in range(17): x, y = s.rnd.uniform(6, W - 6), s.rnd.uniform(4, 88); s.glow(x, y, 4, '#d8e0ff', .8); s.oval(x, y, .75, .75, '#ffffff', 0)
    # the one everybody saw
    for i in range(46): t = i / 45; s.line(232 - t * 92, 20 + t * 33, 230 - t * 92, 20.7 + t * 33, .15 + 1.15 * t ** 2, '#fff8e0', 0 if MOMENT else t ** 1.6)
    s.glow(140, 53, 12, '#fff8d8', 0 if MOMENT else .95)
    s.ridge(120, 7, '#1e2440', 4, 1, 3); s.ridge(128, 3, '#1a1e38', 8, 1, 4)
    g = s.g; g.rectangle(0, 130, W, 12); s.ink('#2a3050'); g.fill(); s.water(130, 142, ['#5a5a80', '#1a2040', '#8a7888'], 130); s.glow(222, 128, 60, '#f0a850', .3, .5); plant_far(s, 220, 134, 1.05, '#12162c', True, '#d0c8d8', .34); [s.line(220 + dx, 136, 220 + dx + s.rnd.uniform(-1, 1), 141, .9, '#f4c060', .5) for dx in (-31, -21, -13, 2, 9, 20, 26, 32)]; 
    # the hill, a blanket, a thermos, a big coat with nobody in it yet
    g.move_to(-4, 150); g.curve_to(70, 132, 150, 138, 210, 152); g.curve_to(260, 162, 300, 166, 326, 166); g.line_to(326, 184); g.line_to(-4, 184); g.close_path(); s.ink('#20301f'); g.fill()
    for _ in range(1100): x = s.rnd.uniform(-2, W); yb = 150 - 14 * math.sin(max(0, min(1, x / 210)) * math.pi) * (1 if x < 210 else 0) + (max(0, x - 210) * .13); y = s.rnd.uniform(yb, 182); ln = 1 + (y - 134) * .09; s.line(x, y, x + s.rnd.uniform(-1, 1), y - ln, .4, s.rnd.choice(['#2e4430', '#3a5438', '#16241a', '#4a6244']), .8)
    s.poly([(44, 156), (128, 150), (152, 168), (52, 177)], '#a04a44'); [s.line(44 + i * 14 * 1, 156 - i * 1, 52 + i * 16.6, 177 - i * 1.5, 1.5, '#e0b878', .75) for i in range(1, 6)]; [s.line(46 + i * 2.7, 161.2 + i * 5.2, 133 + i * 6, 154.6 + i * 4.5, 1.5, '#4a2a34', .7) for i in range(4)]
    s.poly([(70, 158), (80, 154.4), (100, 152.6), (114, 156), (124, 164.6), (119, 167.4), (110, 161.6), (111, 169), (92, 171.4), (78, 169.6), (79, 163), (68, 168), (64, 164.6)], '#3c4058', .6)
    s.line(91, 154, 92.6, 171, .7, '#1a1c2a'); s.poly([(84, 154.6), (91, 153.4), (90.4, 160)], '#565c7a', .3); s.poly([(98, 153), (91, 153.4), (92, 160)], '#565c7a', .3); [s.oval(95, 162.4 + i * 3, .7, .6, '#c8a868', 0) for i in range(3)]; s.box(132, 143, 5.6, 13, '#4a6a5a'); s.rect(131.6, 140.6, 6.4, 3, '#a8b0b8'); s.line(24, 172, 33, 168, 2.6, '#c8a040'); s.glow(42, 165, 24, '#ffe8a0', .35, .5)
    return s.picture(.34)

def trailend():
    s = Art(44); s.sky(['#6a9ab0', '#a8c4c0', '#f0dca8', '#f8e4b8'], 92); [s.cloud(s.rnd.uniform(0, W), 12 + i * 8, 110 - i * 6, 7 - i * .5, '#fff4dc', '#a8b4b4', 28, .5) for i in range(7)]
    for y, a, c, sd, r in ((74, 9, '#a8b8b8', 3, .8), (84, 9, '#8aa4a0', 6, .9), (95, 9, '#6e9084', 11, 1)): s.ridge(y, a, c, sd, r, 1.4)
    plant_far(s, 214, 97, .34, '#5e7a78', False, '#fffaf0', .62)
    # the valley, fields, the river going away
    g = s.g; p = cairo.LinearGradient(0, 98, 0, 150); p.add_color_stop_rgb(0, *rgb('#7e9a70')); p.add_color_stop_rgb(1, *rgb('#5e7e4a')); g.set_source(p); g.rectangle(0, 100, W, 60); g.fill()
    for i in range(26): x, y = s.rnd.uniform(-10, W), s.rnd.uniform(102, 134); w = (y - 92) * s.rnd.uniform(.8, 1.7); s.poly([(x, y), (x + w, y - 1.2), (x + w * 1.16, y + (y - 98) * .16), (x + w * .1, y + (y - 98) * .2)], s.rnd.choice(['#a8a860', '#8aa058', '#c8b070', '#6a8a50', '#b8a868']), 0, .75)
    for _ in range(150): x, y = s.rnd.uniform(0, W), s.rnd.uniform(100, 140); r = (y - 94) * .055; s.oval(x, y, r * 1.3, r, '#4a6a44', 0, .9); s.oval(x - r * .3, y - r * .4, r * .8, r * .6, '#6a8a50', 0, .8)
    for t in np.linspace(0, 1, 420):
        x = 224 - 92 * t + math.sin(t * 8.4 + .4) * (9 + 30 * t); yy = 99 + 45 * t ** 1.5; s.oval(x, yy, 1.1 + t * 8, .5 + t * 2.1, '#dce4d8' if t < .55 else '#c8d8d4', 0)
    s.fade(66, 122, '#f8ecd0', .3, .02)
    s.tree(18, 152, 96, '#4e7038', 1, .7); s.pine(300, 152, 100, '#3e5e3c', -1); s.pine(318, 156, 78, '#35523a', -1)
    # the wall, the bench, the map spread out under a stone, a folding chair
    g.rectangle(0, 146, W, 40); p = cairo.LinearGradient(0, 146, 0, H); p.add_color_stop_rgb(0, *rgb('#8a9a50')); p.add_color_stop_rgb(1, *rgb('#566c34')); g.set_source(p); g.fill(); s.grass(148, 180, ['#98a858', '#6e8840', '#b8b868', '#4e6a34'], 1000)
    y = 134
    for r in range(3):
        x = -4 + r * 5
        while x < W: w = s.rnd.uniform(9, 19); c = s.rnd.choice(['#a8a090', '#8e887c', '#b8b0a0', '#98948a', '#7e7a72']); s.poly([(x + .8, y + r * 6.4), (x + w - .8, y + r * 6.4 + s.rnd.uniform(-.7, .7)), (x + w, y + 6 + r * 6.4), (x, y + 6.2 + r * 6.4)], c, .45); s.line(x + 2, y + r * 6.4 + 1, x + w - 3, y + r * 6.4 + 1, .7, tone(c, .3), .8); x += w
    [s.oval(s.rnd.uniform(0, W), s.rnd.uniform(135, 152), 2.4, .9, '#6e8a48', 0, .8) for _ in range(44)]
    s.poly([(96, 135), (152, 134), (160, 129), (106, 129.6)], '#f0dcb0', .4); s.curve([(106, 133), (122, 129.6), (132, 134.4), (150, 131)], .5, '#8a5a34'); [s.oval(x, yy, 1.3, .8, '#c84040', 0) for x, yy in ((112, 132), (121, 131), (129, 133), (138, 132), (146, 131.4), (133, 130.6), (117, 133.6))]; s.oval(100, 131.6, 4, 2.4, '#7e7a72'); s.line(154, 129, 158, 124, 1, '#c84040')
    s.box(182, 146, 72, 4.4, '#9a6e44', 3); s.box(184, 131, 68, 4, '#a87a4c'); s.box(184, 137, 68, 4, '#a87a4c'); [s.line(x, 131, x, 171, 2.6, '#6a4830') for x in (188, 248)]; [s.line(x, 150, x - 4, 173, 2.4, '#6a4830') for x in (190, 252)]
    s.line(60, 174, 78, 150, 1.8, '#4e565a'); s.line(78, 174, 60, 150, 1.8, '#4e565a'); s.poly([(58, 151), (80, 151), (78, 155), (60, 155)], '#3e6f6b'); s.poly([(58, 134), (78, 134), (79, 143), (59, 143)], '#3e6f6b'); s.line(59, 133, 60, 152, 1.8, '#4e565a'); s.line(78, 133, 79, 152, 1.8, '#4e565a')
    s.box(270, 158, 14, 13, '#c4783a'); s.oval(277, 158, 7, 1.8, '#e0a060'); s.curve([(270, 158), (268, 148), (286, 148), (284, 158)], .9, '#5a3a28')
    s.glow(40, 30, 190, '#fff0c0', .42); s.fade(156, 180, '#26301a', 0, .35)
    return s.picture(.34)

def supper():
    s = Art(45); room(s, '#8a5a44', 104, None, 170); [s.line(0, y, W, y, .4, '#6a4032', .8) for y in range(4, 104, 6)]; [s.line(x + (6 if y // 6 % 2 else 0), y, x + (6 if y // 6 % 2 else 0), y + 6, .3, '#6a4032', .6) for y in range(4, 100, 6) for x in range(0, W, 13)]
    for x in range(-10, W, 66): s.line(x, 0, 160 + (x - 160) * .9, 18, 5, '#4a2e22'); s.line(x, 18, x + 60, 18, 1, '#4a2e22')
    s.rect(0, 14, W, 6, '#5a3828')
    # two big doors, standing open on the dusk, and the trucks out on the grass
    for x in (10, 236):
        s.rect(x - 3, 34, 80, 72, '#c8b898'); s.rect(x, 38, 74, 68, '#e09870'); g = s.g; p = cairo.LinearGradient(0, 38, 0, 106)
        for t, c in ((0, '#3a4470'), (.45, '#a86a78'), (.75, '#f0a870'), (1, '#f8c890')): p.add_color_stop_rgb(t, *rgb(c))
        g.set_source(p); g.rectangle(x, 38, 74, 68); g.fill(); g.save(); g.rectangle(x, 38, 74, 68); g.clip(); s.poly([(x, 88), (x + 74, 86), (x + 74, 106), (x, 106)], '#4a5638', 0); fire_truck(s, x + 5, 102, 64, x < 100, .1); g.restore(); s.rect(x, 38, 74, 5, '#b03a2c')
    # a painted bedsheet
    s.line(108, 30, 214, 30, 1.2, '#2a1a12'); s.poly([(110, 31), (212, 31), (214, 68), (196, 70), (160, 66.6), (128, 70), (108, 67)], '#f4ecd8', .5); [s.curve([(120 + i * 22, 32), (118 + i * 22, 46), (123 + i * 22, 56), (119 + i * 22, 67)], .5, '#c8bca4', .6) for i in range(5)]
    s.words(138, 34, 'FOUR', '#a03a30', 3); s.words(132, 51, 'WORDS', '#a03a30', 3); [s.oval(x, 31.5, 1.3, 1.3, '#e0b030', .2) for x in (111, 211)]
    [s.line(98 + i * 5, 78, 98 + i * 5, 80, 1.4, '#8a6a4a') for i in range(25)]; [s.poly([(98 + i * 9.6, 80), (105 + i * 9.6, 80), (106 + i * 9.6, 100), (97 + i * 9.6, 100)], '#3a3a40' if i % 3 else '#c8a040', .3) for i in range(13)]; [s.rect(98 + i * 9.6, 92, 7.4, 2, '#e0d070', 0) for i in range(13)]
    g = s.g; p = cairo.LinearGradient(0, 104, 0, H); p.add_color_stop_rgb(0, *rgb('#6a5a50')); p.add_color_stop_rgb(1, *rgb('#8a7664')); g.set_source(p); g.rectangle(0, 104, W, H); g.fill(); [s.line(160 + (x - 160) * .5, 104, x, H, .4, '#4a3e38', .6) for x in range(-200, 530, 40)]
    # long tables, coming toward you
    def table(xa, xb, xc, xd):
        s.poly([(xa, 110), (xb, 110), (xd, 184), (xc, 184)], '#f4ead4'); s.poly([(xc, 184), (xa, 110), (xa - 1.4, 114), (xc - 9, 184)], '#c8b898', .3); s.poly([(xd, 184), (xb, 110), (xb + 1.4, 114), (xd + 9, 184)], '#c8b898', .3)
        for i in range(8):
            t = (i / 7.4) ** 1.7; y = 112 + t * 68; k = .32 + t * .95; l, r = xa + (xc - xa) * (y - 110) / 74, xb + (xd - xb) * (y - 110) / 74
            for cx, d in ((l + 6 * k, 1), (r - 6 * k, -1)): s.oval(cx, y, 6.2 * k, 2.3 * k, '#f8f4ec', .3); s.oval(cx, y - .3 * k, 4 * k, 1.4 * k, '#d8c4a0', .15); s.oval(cx + d * k, y - .6 * k, 2 * k, .8 * k, s.rnd.choice(['#b06a3c', '#c88a48']), .1); s.poly([(cx + d * 8 * k, y - 5 * k), (cx + d * 10.4 * k, y - 5 * k), (cx + d * 10 * k, y), (cx + d * 8.4 * k, y)], '#b8d0d4', .2, .7)
            if i % 2 == 0: cx = (l + r) / 2; s.box(cx - 2.6 * k, y - 7 * k, 5.2 * k, 7 * k, '#8ab0a8'); [s.oval(cx + dx * k, y - dy * k, 1.9 * k, 1.8 * k, c, .15) for dx, dy, c in ((-2.4, 9, '#e0b030'), (2.2, 9.4, '#c85848'), (0, 11.4, '#f0e8d0'))]
    for a, b, c, d in ((117, 120.4, 97, 108), (143.6, 147, 109, 114.4), (173, 176.4, 205.6, 211), (199.6, 203, 212, 223), (88, 91.4, -12, 4), (228.6, 232, 316, 332)):
        s.poly([(a, 112), (b, 112), (d, 184), (c, 184)], '#8a5a34', .5); s.line(b - .6, 112, d - 1.4, 184, .8, '#b0784a', .8)
    table(94, 114, 14, 86); table(150, 170, 124, 196); table(206, 226, 234, 306)
    # the box with the ribbon, at the head of the middle one
    s.oval(160, 163, 9, 1.6, INK, 0, .25); s.box(153, 154, 14, 8.6, '#c4783a', 3); s.rect(158.8, 154, 2.6, 8.6, '#c84040', .2); s.oval(157.6, 150.4, 2.5, 1.5, '#d85850', .3); s.oval(162.8, 150.4, 2.5, 1.5, '#d85850', .3)
    for (x0, x1, sg) in ((-6, 108, 9), (108, 212, 7), (212, 326, 9)): s.bulbs(x0, 20, x1, 20, sg, 11, ('#ffd890',), 1.2, 13)
    s.dim('#a08898', .3); s.glow(160, 40, 170, '#ffc878', .38, .7); s.glow(160, 140, 120, '#ffd8a0', .2, .5)
    return s.picture(.42)

PLACES = {
    'out-porch': porch, 'out-league': league, 'out-ballfield': field, 'out-soccer': lambda: field(True), 'out-stones': stones,
    'out-firehall': firehall, 'out-school': school, 'out-reeds': reeds,
    'home-holt': holt_table, 'out-pool': pool, 'out-bucket': bucket, 'out-track': track, 'out-track-grid': lambda: track('grid'), 'out-track-crash': lambda: track('crash'), 'out-track-help': lambda: track('help'), 'out-library': library, 'out-boatyard': boatyard,
    'out-study': study, 'out-party': party, 'out-hill': hill, 'out-trailend': trailend, 'out-supper': supper,
}

def from_painting(src, n):
    global NOW
    place = n[:-2] if n.endswith('-b') else n          # out-reeds-b is out-reeds a moment later (the motion swaps part of it in)
    if place not in PLACES: sys.exit(f'unknown place {n}')
    if place not in PAINTED: sys.exit(f'add {place!r} to PAINTED in this file first, then run --from again')
    NOW = place
    img = stamp_words(press(np.asarray(fit_169(Image.open(src))).astype(np.float32)), WORDS.get(place, []))
    keep = f'{REPO}/reference/painted/scenes'; os.makedirs(keep, exist_ok=True)
    kept = f'{keep}/{n}{os.path.splitext(src)[1].lower() or ".png"}'
    if os.path.abspath(src) != os.path.abspath(kept):
        with open(src, 'rb') as a, open(kept, 'wb') as b: b.write(a.read())
    img.save(f'{OUT}/{n}.png'); print('pressed', n, 'colours', len(img.getcolors(1 << 16)))

def check():
    pal, bad = set(colours()), []
    for n in [*PLACES, *(f'{q}-m' for q in MOVING), *(f'{q}-b' for q in LATER)]:
        img = Image.open(f'{OUT}/{n}.png')
        if img.size != (W, H) or img.mode != 'RGB': bad.append(f'{n}: {img.size} {img.mode}, want (320, 180) RGB'); continue
        cols = {c for _, c in img.getcolors(1 << 16)}
        if cols - pal: bad.append(f'{n}: {len(cols - pal)} colours that are not scene colours')
        if len(cols) > MAX_COLOURS + len(WORDS.get(n, [])) + (60 if n.startswith('out-track') else 0): bad.append(f'{n}: {len(cols)} colours, at most {MAX_COLOURS}')
        if n in PAINTED and not any(os.path.exists(f'{REPO}/reference/painted/scenes/{n}{e}') for e in ('.png', '.jpg', '.jpeg', '.webp')): bad.append(f'{n}: its painting is not in reference/painted/scenes')
    if bad: sys.exit('\n'.join(bad))
    print('ok', len(PLACES), 'places,', len(MOVING) + len(LATER), 'for the motion,', len(PAINTED), 'of them painted')

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--check' in sys.argv: check(); sys.exit(0)
    if '--from' in sys.argv:
        if len(args) != 2: sys.exit('usage: outings.py --from PAINTING.png PLACE')
        from_painting(*args); sys.exit(0)
    if cairo is None: sys.exit('drawing needs cairocffi (pip install cairocffi)')
    if '--ref' in sys.argv:
        REF = True; os.makedirs(args[0], exist_ok=True)
        for n in args[1:] or list(PLACES): PLACES[n]().save(f'{args[0]}/{n}.jpg', quality=88); print('layout', n)
        sys.exit(0)
    for n in args or [n for n in PLACES if n not in PAINTED]:
        if n in PAINTED: sys.exit(f'{n} is a painting now; use --from')
        NOW = n
        for MOMENT in ['', *('m' for q in MOVING if q == n), *('b' for q in LATER if q == n)]:
            f = f'{n}-{MOMENT}' if MOMENT else n; PLACES[n]().save(f'{OUT}/{f}.png'); print('painted', f)
