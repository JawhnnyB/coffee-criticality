"""Where an evening goes (src/game/flow/eveningPlaces.ts), painted the way outings.py paints a weekend.

    python3 tools/roomkit/evenings.py                 # all of them, into public/art/scenes
    python3 tools/roomkit/evenings.py eve-tailgate    # one
    SCENES_OUT=/tmp/look python3 tools/roomkit/evenings.py

`eve-you` isn't a place. It's you from behind, in the sprite's key colours, so your own hoodie and hair go on it
(src/game/pixel.ts recolorA6) when you sit down beside Elena.
"""
import math, os, sys
import numpy as np
import cairocffi as cairo
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import outings
from outings import Art, W, H, K, INK, rgb, tone, mixc, OUT

def path(g, pts):
    """Straight to a point, or round to it: (x, y), or one handle (hx, hy, x, y), or two."""
    g.move_to(*pts[0])
    for p in pts[1:]:
        if len(p) == 2: g.line_to(*p)
        elif len(p) == 6: g.curve_to(*p)
        else: (x0, y0), (hx, hy, x, y) = g.get_current_point(), p; g.curve_to(x0 + (hx - x0) * 2 / 3, y0 + (hy - y0) * 2 / 3, x + (hx - x) * 2 / 3, y + (hy - y) * 2 / 3, x, y)
    g.close_path()
def shape(s, pts, col, ol=.45, a=1.0):
    path(s.g, pts); s.ink(col, a)
    if ol: s.g.fill_preserve(); s.ink(INK, .85); s.g.set_line_width(ol); s.g.stroke()
    else: s.g.fill()
@__import__('contextlib').contextmanager
def inside(s, pts):
    s.g.save(); path(s.g, pts); s.g.clip(); yield; s.g.restore()

# The way out of the back of the van: what you see the evening through.
DOOR = [(64, 128), (54, 118, 50, 66, 57, 42), (60, 28, 70, 23, 86, 22), (110, 20, 210, 20, 234, 22), (250, 23, 260, 28, 263, 42), (270, 66, 266, 118, 256, 128)]

def tower(s, x, y, w, h, col, light):
    """A cooling tower: wide at the foot, narrow at two thirds, a little wider at the top. Lit from the left."""
    b, n, t = w / 2, w * .3, w * .35
    pts = [(x - b, y), (x - n * 1.15, y - h * .45, x - n, y - h * .6, x - n, y - h * .7), (x - n, y - h * .85, x - t, y - h * .95, x - t, y - h), (x + t, y - h), (x + t, y - h * .95, x + n, y - h * .85, x + n, y - h * .7), (x + n, y - h * .6, x + n * 1.15, y - h * .45, x + b, y)]
    shape(s, pts, col, 0)
    with inside(s, pts):
        for i in range(9):
            q = i / 8; s.rect(x - b + w * q, y - h, w / 8 + .3, h, mixc(light, col, min(1, q * 2.1)), 0, .8 if q < .5 else .25)
        for i in range(1, 6): s.line(x - b, y - h * i / 6, x + b, y - h * i / 6, .2, tone(col, -.3), .4)
    s.oval(x, y - h, t, 1.3, tone(col, -.35), .3)

def elena(s, x, y):
    """From behind, sitting, with a paper cup. The tie in her hair is on her left, the same as on her badge."""
    hair, dark, lit = '#5a3626', '#3a2218', '#8a5434'; shirt, fold = '#d9a42e', '#a87820'
    # jeans, then the shirt over them
    shape(s, [(x - 14, y + 1), (x - 15, y - 6, x - 13, y - 13, x - 9, y - 14), (x + 9, y - 14), (x + 13, y - 13, x + 15, y - 6, x + 14, y + 1)], '#3c5468')
    for d in (-1, 1): s.rect(x + d * 6 - 3, y - 7.5, 6, 5, '#34495c', .25)
    # far arm, holding the cup out in front, then the near one, flat on the tailgate
    shape(s, [(x + 12, y - 38), (x + 18, y - 36, x + 19, y - 26, x + 18, y - 20), (x + 13, y - 19), (x + 11, y - 28)], tone(shirt, -.12))
    body = [(x - 12, y - 11), (x - 13, y - 22, x - 14.5, y - 32, x - 13, y - 37), (x - 11, y - 42, x - 5, y - 43.5, x, y - 43.5), (x + 5, y - 43.5, x + 11, y - 42, x + 13, y - 37), (x + 14.5, y - 32, x + 13, y - 22, x + 12, y - 11), (x + 6, y - 9, x - 6, y - 9, x - 12, y - 11)]
    shape(s, body, shirt)
    with inside(s, body):
        s.rect(x + 6, y - 46, 9, 40, mixc(shirt, '#ffd880', .45), 0, .8); s.rect(x - 16, y - 46, 10, 40, fold, 0, .5)
        for a, b, c, d in ((-3, -36, -2, -12), (4, -34, 6, -14), (-9, -20, -4, -13)): s.line(x + a, y + b, x + c, y + d, .7, fold, .8)
        s.rect(x - 16, y - 31, 32, 2.6, '#d8d8c8', .2, .95)
    shape(s, [(x - 12.6, y - 38), (x - 18, y - 36, x - 20, y - 22, x - 19.6, y - 6), (x - 15, y - 5), (x - 14.6, y - 16, x - 13, y - 24, x - 11.6, y - 30)], tone(shirt, -.08))
    s.oval(x - 17.4, y - 3.4, 2.8, 2.6, '#d89a70', .4); s.rect(x - 20, y - 20, 5, 2.4, '#d8d8c8', .2)
    # neck and collar
    s.rect(x - 4, y - 48, 8, 6, '#c88a62', .3); shape(s, [(x - 7, y - 42), (x - 4, y - 46), (x + 4, y - 46), (x + 7, y - 42)], tone(shirt, .1), .4)
    # hair: the back of her head, the tail, and the tie
    s.oval(x + 12.4, y - 57, 1.8, 2.8, '#d89a70', .4)
    head = [(x - 13, y - 56), (x - 14, y - 68, x - 7, y - 74, x + 1, y - 74), (x + 10, y - 74, x + 14.4, y - 66, x + 13, y - 56), (x + 12, y - 49, x + 6, y - 45, x, y - 45), (x - 6, y - 45, x - 12, y - 49, x - 13, y - 56)]
    shape(s, head, hair, .55)
    with inside(s, head):
        for i in range(26): t = i / 25; s.curve([(x - 12 + 25 * t, y - 72 + 6 * abs(t - .5)), (x - 11 + 22 * t, y - 62), (x - 14 + 14 * t, y - 57), (x - 13 + 3 * t, y - 56)], .55, dark if i % 3 else lit, .7)
        s.oval(x - 8, y - 68, 7, 5, lit, 0, .5)
    tail = [(x - 13, y - 60), (x - 21, y - 62, x - 24, y - 52, x - 21, y - 40), (x - 20, y - 37), (x - 17, y - 41, x - 13.6, y - 48, x - 12, y - 54)]
    shape(s, tail, hair, .55)
    with inside(s, tail): [s.curve([(x - 13 - i, y - 59), (x - 18 - i, y - 56), (x - 20 - i * .4, y - 48), (x - 20, y - 38)], .6, dark if i % 2 else lit, .8) for i in range(5)]
    s.oval(x - 13.4, y - 58, 2.3, 3, '#d04a3c', .45)

def shade_back(s, x, y, a=.62):
    """The sun's in front of them, so what you see of them is in shadow."""
    g = s.g; g.push_group(); elena(s, x, y); mask = g.pop_group(); g.save(); g.set_operator(cairo.OPERATOR_MULTIPLY); s.ink('#8a6a86', a); g.mask(mask); g.restore()

def cup(s, x, y): s.poly([(x - 2.6, y - 7), (x + 2.6, y - 7), (x + 2, y), (x - 2, y)], '#f4ead8', .4); s.rect(x - 2.5, y - 5, 5, 2.4, '#8a5a38', .2)

def bay(s):
    """The lake at the end of the shift, from the edge of the lot. Everything outside the van."""
    g = s.g; hz = 84
    s.sky(['#26305a', '#4a4478', '#8a567e', '#d07a74', '#f4ac78', '#ffdc9c'], hz + 2)
    for i in range(9): s.cloud(s.rnd.uniform(40, 280), 24 + i * 6.4, 130 - i * 8, 3.8 - i * .22, ['#a86a86', '#d88078', '#f8b488'][min(2, i // 3)], ['#4a4474', '#7a5078', '#c07870'][min(2, i // 3)], 24, .55)
    for x, y in ((84, 22), (120, 17), (196, 20), (168, 28), (232, 24), (102, 33), (248, 36), (146, 21), (214, 31)): s.glow(x, y, 2.6, '#e8e8ff', .7); s.oval(x, y, .5, .5, '#ffffff', 0)
    s.glow(158, hz, 96, '#ffd89a', .75, .55); s.glow(158, hz, 40, '#fff0c0', .6, .6)
    s.ridge(77, 6, '#8a6480', 7, 1, 1.4); s.ridge(82, 2.6, '#5e4a6e', 2, 1.4, 2.6)
    # the water, with the sky lying in it
    p = cairo.LinearGradient(0, hz + 2, 0, 122)
    for t, c in ((0, '#f8bc88'), (.25, '#d08a80'), (.6, '#7a5e84'), (1, '#3e4468')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.rectangle(0, hz + 2, W, 40); g.fill()
    s.water(hz + 3, 118, ['#ffd8a0', '#a87488', '#5a5480', '#e89c80', '#3e4470'], 460)
    for i in range(60): y = hz + 3 + i * .55; ww = 5 + i * .16 + s.rnd.uniform(-2, 4); xx = 158 + s.rnd.uniform(-3, 3) * (1 + i * .05); s.line(xx - ww, y, xx + ww, y, .5, '#ffecc0', .5 * (1 - i / 80))
    # the plant, round the bay on the right: two towers, the dome, the hall, and their lights in the water
    s.poly([(196, 90), (212, 86.4), (330, 85), (330, 93), (206, 92.6)], '#4a4058', 0)
    base = 89
    for x, w, h in ((222, 25, 40), (246, 29, 47)):
        for i in range(26):
            t = i / 25; s.oval(x + 1 + t * 17 + s.rnd.uniform(-1.6, 1.6), base - h - 1 - t * 34, 4.6 + 9 * t, 3.4 + 5.4 * t, '#f0b8a4' if i % 2 else '#b87e8c', 0, 0 if outings.MOMENT else .34 * (1 - t * .8))
    tower(s, 222, base, 25, 40, '#5e4c66', '#f0a884'); tower(s, 246, base + 1, 29, 47, '#6a5470', '#f8b48c')
    s.rect(196, 80, 17, 10, '#564862', 0); s.g.arc(204, 80, 8, math.pi, 0); s.ink('#6e5872'); s.g.fill(); s.g.arc(202.6, 80, 6.6, math.pi, math.pi * 1.6); s.ink('#d8947e', .55); s.g.set_line_width(1.6); s.g.stroke()
    s.rect(258, 78, 34, 13, '#4e4260', 0); s.rect(262, 74, 14, 5, '#564862', 0)
    for x, y in ((199, 85), (204, 86.4), (209, 85), (233, 86), (236.4, 87), (261, 82), (265, 82), (269, 82), (261, 87), (267, 87)):
        s.glow(x, y, 4, '#ffc860', .8); s.oval(x, y, .7, .7, '#fff0c0', 0); [s.line(x - 1.4 + s.rnd.uniform(-1, 1), 93 + k * 2.4, x + 1.4 + s.rnd.uniform(-1, 1), 93 + k * 2.4, .5, '#ffd080', .6 - k * .1) for k in range(5)]
    for x, y in ((222, base - 41.6), (246, base - 47.6)): s.glow(x, y, 5, '#f05040', .8); s.oval(x, y, .8, .8, '#ffa090', 0)
    [s.oval(x, 92 + i * 1.7, w - i * 2, 1, '#4a4060', 0, .36 - i * .04) for x, w in ((222, 11), (246, 13)) for i in range(6)]
    # the near bank and the edge of the lot
    g.move_to(0, 112); g.curve_to(80, 108, 200, 110, W, 107); g.line_to(W, 134); g.line_to(0, 134); g.close_path(); s.ink('#2e3a34'); g.fill()
    for _ in range(420): x = s.rnd.uniform(40, 280); y = s.rnd.uniform(109, 119); s.line(x, y, x + s.rnd.uniform(-.8, .8), y - s.rnd.uniform(1, 3), .4, s.rnd.choice(['#4a5a44', '#6a7048', '#8a7a50', '#26302c']), .85)
    s.rect(0, 118, W, 2.4, '#a89a90', .3); s.rect(0, 120.4, W, 14, '#3e3a48', 0); s.poly([(92, 120.4), (95, 120.4), (90, 134), (86, 134)], '#d8ccb8', 0, .75); s.poly([(228, 120.4), (231, 120.4), (238, 134), (234, 134)], '#d8ccb8', 0, .75)
    # one lamp, just come on
    s.rect(81, 44, 1.8, 74, '#2a2434', 0); s.rect(81, 43, 12, 1.6, '#2a2434', 0); s.poly([(89, 44.6), (97, 44.6), (95, 47), (91, 47)], '#3a3040', .2); s.glow(93, 48, 13, '#ffd890', .8); s.oval(93, 47.4, 2.6, 1, '#fff4d0', 0); s.glow(92, 116, 26, '#ffd080', .35, .3)

def tailgate(her=True):
    s = Art(61); g = s.g; bay(s)
    # the tailgate, let down, with its two straps
    s.poly([(62, 131), (258, 131), (250, 119), (70, 119)], '#b8a488', .5); s.poly([(70, 119), (250, 119), (250.6, 120.4), (69.4, 120.4)], '#fff0cc', 0, .8); s.rect(62, 129, 196, 3.4, '#6a5a50', .3)
    for i in range(7): s.line(78 + i * 27.4, 119.6, 72 + i * 29.4, 130, .5, '#8a7864', .6)
    for a, b in ((56, 70), (264, 250)): s.line(a, 92, b, 120, 1.1, '#2a2228')
    if not her: van_inside(s); return s.picture(.46)
    s.oval(132, 122, 20, 2.6, INK, 0, .45); elena(s, 132, 121); shade_back(s, 132, 121); cup(s, 154, 119.6)
    # her edges catch the last of it
    for pts in ([(135, 47.4), (142, 48.6, 146, 56, 145, 65)], [(147, 82), (151, 86, 151.4, 94, 150, 101)], [(111, 63), (110, 70, 111, 76, 112.4, 81)]):
        g.move_to(*pts[0]); g.curve_to(*pts[1]); s.ink('#ffd090', .85); g.set_line_width(1); g.stroke()
    van_inside(s)
    return s.picture(.46, warm=None)

def van_inside(s):
    """The van from where the driver would look back: her daughter's seat, a rod, a blanket, and a string of lights."""
    g = s.g; dark = '#33241f'
    g.save(); g.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); path(g, DOOR); g.rectangle(-2, -2, W + 4, H + 4); g.clip()
    s.rect(-2, -2, W + 4, H + 4, dark, 0)
    # the walls and the roof come toward you, a panel at a time
    for pts, c in (([(-2, -2), (57, 42), (50, 118), (-2, 182)], '#3e2c26'), ([(322, -2), (263, 42), (270, 118), (322, 182)], '#38282a'), ([(-2, -2), (322, -2), (234, 22), (86, 22)], '#4a362c'), ([(64, 128), (256, 128), (330, 184), (-10, 184)], '#5a3e2c')): s.poly(pts, c, 0)
    for i in range(7): t = i / 6; s.line(86 + 148 * t, 22, -20 + 360 * t, -2, .5, '#2a1c18', .8)
    # floor boards, and the light falling in along them
    for i in range(12): t = i / 11; s.line(64 + 192 * t, 128, -16 + 352 * t, 184, .6, '#38241a', .9)
    for i in range(40): t = s.rnd.random(); q = s.rnd.uniform(0, 1); x0 = 64 + 192 * t; x1 = -16 + 352 * t; s.line(x0 + (x1 - x0) * q, 128 + 56 * q, x0 + (x1 - x0) * min(1, q + .2), 128 + 56 * min(1, q + .2), .4, '#7a5236', .5)
    s.poly([(92, 128), (232, 128), (262, 184), (54, 184)], '#f0a868', 0, .22); s.poly([(112, 128), (210, 128), (226, 184), (90, 184)], '#ffc888', 0, .18)
    # curtains, tied back
    for x, d in ((52, -1), (268, 1)):
        for i in range(6):
            xx = x + d * i * 5.2; s.poly([(xx, 22 - i * 3), (xx + d * 5.4, 20 - i * 3), (xx + d * (7.4 + i * .5), 74), (xx + d * (4 + i * 1.7), 118 + i * 5), (xx + d * (-1 + i * 1.7), 116 + i * 5), (xx + d * 2, 74)], ('#6a7a4e', '#56663e', '#465434')[i % 3], .3)
        s.poly([(x + d * 1, 72), (x + d * 34, 70), (x + d * 34, 75), (x + d * 1, 76.4)], '#c8a060', .3)
    g.restore()
    # the edge of the door, lit
    path(g, DOOR); s.ink('#1c1210'); g.set_line_width(3.2); g.stroke(); path(g, DOOR); s.ink('#f0a070', .5); g.set_line_width(.9); g.stroke()
    s.rect(60, 127, 200, 3.2, '#8a8078', .4); s.line(60, 127.4, 260, 127.4, .6, '#ffe0b0', .8)
    # lights along the roof
    s.bulbs(52, 16, 160, 7, 4, 7, ('#ffd890', '#ffc0a0', '#ffe8b0'), 1.25, 10); s.bulbs(160, 7, 268, 16, 4, 7, ('#ffe8b0', '#ffd890', '#ffc0a0'), 1.25, 10)
    # a rod along the right wall
    s.line(306, 166, 276, 24, 1.3, '#7a4a2c'); s.line(276, 24, 268, 4, .7, '#a87848'); [s.oval(304 - i * 7, 156 - i * 33, 1.5, 1.7, '#c8ccc8', .3) for i in range(4)]; s.oval(301, 146, 4.4, 4.4, '#6a6e74'); s.oval(301, 146, 1.6, 1.6, '#c8a060', .2)
    # a folded blanket and her bag, on the right
    s.oval(286, 176, 40, 5, INK, 0, .4)
    for i, c in enumerate(('#a04a44', '#c8a060', '#3e5a6a')): s.box(250 + i * 2, 166 - i * 9, 58 - i * 4, 9.4, c); [s.line(256 + i * 2 + k * 9, 166 - i * 9 + 1, 256 + i * 2 + k * 9, 174 - i * 9, .7, tone(c, .3), .6) for k in range(6)]
    # work boots, left where she took them off
    for x in (214, 229):
        s.oval(x + 2, 171, 9, 2, INK, 0, .4); shape(s, [(x - 5, 150), (x + 4, 150), (x + 4.4, 160), (x + 11, 162, x + 12, 166, x + 11.6, 170), (x - 5.4, 170)], '#6a4630', .5); s.rect(x - 5.8, 168.4, 18, 2.4, '#2a1a14', .2); [s.line(x + 1 + k * .8, 154 + k * 2.6, x + 5 + k * 1.2, 154 + k * 2.6, .5, '#d8b070') for k in range(4)]; s.rect(x - 5, 149, 9, 2.4, '#8a6244', .3)
    # the seat. There's a dragon buckled into it
    s.oval(40, 178, 44, 5, INK, 0, .45)
    shell = [(8, 178), (2, 150, 4, 108, 14, 94), (20, 84, 54, 84, 62, 94), (72, 108, 74, 150, 70, 178)]
    shape(s, shell, '#4a5a78', .7)
    with inside(s, shell):
        s.rect(50, 80, 30, 100, '#7a7a90', 0, .4); s.rect(0, 80, 12, 100, '#2e3850', 0, .6)
    pad = [(16, 172), (12, 146, 14, 114, 20, 102), (26, 94, 50, 94, 56, 102), (62, 114, 63, 146, 60, 172)]
    shape(s, pad, '#8a5a50', .5)
    with inside(s, pad): [s.oval(20 + (i % 5) * 9 + (i // 5 % 2) * 4, 102 + (i // 5) * 10, 1.1, 1.1, '#e0b878', 0, .6) for i in range(40)]
    for d in (-1, 1): shape(s, [(38 + d * 24, 118), (38 + d * 34, 112, 38 + d * 37, 132, 38 + d * 33, 146), (38 + d * 26, 146), (38 + d * 25, 134)], '#5a6a88', .5)
    dx, dy = 38, 152
    s.oval(dx, dy, 13, 14, '#5e9a5a', .5); s.oval(dx, dy + 3, 8, 9.6, '#d8d08a', .3); [s.line(dx - 6, dy - 2 + k * 4, dx + 6, dy - 2 + k * 4, .5, '#a89a58') for k in range(4)]
    for d in (-1, 1): shape(s, [(dx + d * 11, dy - 6), (dx + d * 20, dy - 16, dx + d * 22, dy - 8, dx + d * 19, dy + 2), (dx + d * 15, dy - 1)], '#c8784a', .45); s.oval(dx + d * 12.6, dy + 5, 3.8, 3, '#5e9a5a', .45); s.oval(dx + d * 8, dy + 14, 5, 3.6, '#5e9a5a', .45)
    s.oval(dx, dy - 19, 11.6, 9.6, '#6aa864', .5); s.oval(dx, dy - 15, 7, 5, '#8ac07a', .3)
    for d in (-1, 1): s.oval(dx + d * 4.6, dy - 21, 1.9, 2.3, '#1a1414', .2); s.oval(dx + d * 5.1, dy - 21.8, .7, .7, '#ffffff', 0); s.oval(dx + d * 2.2, dy - 15.6, .7, .6, '#2e4a2e', 0); s.poly([(dx + d * 6, dy - 26), (dx + d * 10.6, dy - 33), (dx + d * 10, dy - 24)], '#d8c08a', .4)
    s.poly([(dx - 2.4, dy - 27.6), (dx, dy - 33), (dx + 2.4, dy - 27.6)], '#c8784a', .4); s.curve([(dx - 3, dy - 12.6), (dx - 1, dy - 11), (dx + 1, dy - 11), (dx + 3, dy - 12.6)], .6, '#2e4a2e')
    for d in (-1, 1): s.line(dx + d * 9, dy - 10, dx + d * 1.4, dy + 6, 2.2, '#2a2430')
    s.line(dx, dy + 6, dx, dy + 18, 2.4, '#2a2430'); s.box(dx - 3, dy + 3.4, 6, 5, '#d04a3c')
    # it's darker in here than out there
    g.save(); g.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); path(g, DOOR); g.rectangle(-2, -2, W + 4, H + 4); g.clip(); s.dim('#6a5470', .5); g.restore()
    s.glow(160, 92, 110, '#ffb070', .2); s.glow(66, 120, 50, '#ffb878', .3); s.glow(160, 150, 90, '#ffb878', .24, .5); s.glow(160, 10, 130, '#ffc880', .3, .2)

KEY = {'base': (0x5a, 0x94, 0x38), 'shade': (0x3a, 0x68, 0x24), 'light': (0x98, 0xc8, 0x60), 'hair': (0x7a, 0x40, 0x28), 'dark': (0x6a, 0x40, 0x28), 'lit': (0xc4, 0x78, 0x40),
       'skin': (0xd8, 0x9a, 0x70), 'jean': (0x34, 0x3a, 0x54), 'jean2': (0x26, 0x2a, 0x40), 'ink': (0x1c, 0x12, 0x0c), 'rim': (0xff, 0xd0, 0x90), 'cup': (0xf4, 0xea, 0xd8), 'band': (0x8a, 0x5a, 0x38)}
def you():
    """You beside her, 48 x 84, one flat colour to a pixel. The hood is down, and you've got the other cup."""
    w, h = 48, 84; big = 8; out = np.zeros((h, w, 4), np.uint8); x, y = 23, 82
    layers = []
    def lay(col, pts=None, oval=None):
        surf = cairo.ImageSurface(cairo.FORMAT_A8, w * big, h * big); g = cairo.Context(surf); g.scale(big, big); g.set_source_rgba(0, 0, 0, 1)
        if pts: path(g, pts); g.fill()
        else: cx, cy, rx, ry = oval; g.save(); g.translate(cx, cy); g.scale(rx, ry); g.arc(0, 0, 1, 0, 7); g.restore(); g.fill()
        a = np.frombuffer(bytes(surf.get_data()), np.uint8).reshape(h * big, surf.get_stride())[:, :w * big].reshape(h, big, w, big).mean((1, 3)) > 127
        out[a] = (*KEY[col], 255); return a
    lay('jean', [(x - 14, y + 1), (x - 15, y - 6, x - 13, y - 13, x - 9, y - 14), (x + 9, y - 14), (x + 13, y - 13, x + 15, y - 6, x + 14, y + 1)]); lay('jean2', [(x + 4, y - 14), (x + 15, y - 8), (x + 14, y + 1), (x + 5, y + 1)])
    for d, c in ((-1, 'base'), (1, 'shade')): lay(c, [(x + d * 12, y - 38), (x + d * 19, y - 36, x + d * 21, y - 22, x + d * 20, y - 6), (x + d * 14.6, y - 5), (x + d * 14.6, y - 16, x + d * 13, y - 24, x + d * 11, y - 30)]); lay('skin', oval=(x + d * 17.4, y - 3.6, 2.8, 2.6))
    body = [(x - 13, y - 9), (x - 14, y - 22, x - 15, y - 32, x - 14, y - 37), (x - 12, y - 42, x - 5, y - 44, x, y - 44), (x + 5, y - 44, x + 12, y - 42, x + 14, y - 37), (x + 15, y - 32, x + 14, y - 22, x + 13, y - 9)]
    b = lay('base', body); lay('shade', [(x + 5, y - 42), (x + 12, y - 42), (x + 15, y - 30), (x + 13, y - 9), (x + 7, y - 9)]); lay('shade', [(x - 13, y - 13), (x + 13, y - 13), (x + 13, y - 9), (x - 13, y - 9)])
    lay('light', [(x - 13, y - 36), (x - 10, y - 40), (x - 9.6, y - 16), (x - 12.4, y - 16)]); lay('shade', [(x - 1, y - 24), (x + .4, y - 24), (x + .4, y - 14), (x - 1, y - 14)])
    lay('skin', [(x - 4, y - 49), (x + 4, y - 49), (x + 4, y - 42), (x - 4, y - 42)])
    lay('shade', [(x - 11, y - 41), (x - 9, y - 47, x + 9, y - 47, x + 11, y - 41), (x + 9, y - 28, x + 3, y - 25, x, y - 25), (x - 3, y - 25, x - 9, y - 28, x - 11, y - 41)]); lay('base', [(x - 9.4, y - 40), (x - 7, y - 44, x + 6, y - 44, x + 8, y - 40), (x + 7, y - 30, x + 2, y - 27.6, x - .4, y - 27.6), (x - 3, y - 27.6, x - 8, y - 30, x - 9.4, y - 40)]); lay('light', [(x - 8.6, y - 39), (x - 6, y - 41.6), (x - 5, y - 34), (x - 7, y - 33)])
    lay('skin', oval=(x - 12.6, y - 57, 1.8, 2.8)); lay('skin', oval=(x + 12.6, y - 57, 1.8, 2.8))
    head = [(x - 12.6, y - 55), (x - 14.4, y - 68, x - 7, y - 73.4, x, y - 73.4), (x + 8, y - 73.4, x + 14.4, y - 67, x + 12.6, y - 55), (x + 10, y - 49, x + 6, y - 48.6, x, y - 48.6), (x - 6, y - 48.6, x - 10, y - 49, x - 12.6, y - 55)]
    lay('hair', head); lay('dark', [(x + 3, y - 73), (x + 14, y - 66), (x + 12, y - 50), (x + 4, y - 48.6), (x + 8, y - 60)]); lay('lit', [(x - 10, y - 66), (x - 5, y - 71), (x - 1, y - 71), (x - 7, y - 62), (x - 10, y - 58)])
    for i in range(5): lay('dark', [(x - 9 + i * 3.4, y - 57), (x - 8 + i * 3.4, y - 57), (x - 8.6 + i * 3.6, y - 48.4), (x - 9.4 + i * 3.6, y - 48.4)])
    # an outline, and the light round the side the sun's on
    a = out[..., 3] > 0; pad = np.pad(a, 1); edge = ~a & (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]); left = a & ~pad[1:-1, :-2]
    out[edge] = (*KEY['ink'], 150); yy = np.arange(h)[:, None]; out[left & (yy > 8) & (yy < 70) & (yy % 9 != 4)] = (*KEY['rim'], 255)
    for i in range(-20, 21): out[h - 1, x + i] = (*KEY['ink'], int(120 * (1 - abs(i) / 22))) if out[h - 1, x + i, 3] == 0 else out[h - 1, x + i]
    return Image.fromarray(out, 'RGBA')

def camper(s, x, y):
    """Her van from the side, the back open and a light on."""
    s.oval(x + 38, y + 1, 48, 4, INK, 0, .5); body, trim = '#2c6e6a', '#f4e6c8'
    shape(s, [(x, y - 4), (x, y - 34), (x + 2, y - 42, x + 6, y - 44), (x + 58, y - 44), (x + 66, y - 43, x + 72, y - 32, x + 74, y - 22), (x + 82, y - 20, x + 84, y - 14, x + 84, y - 4)], body, .6)
    shape(s, [(x, y - 24), (x, y - 34), (x + 2, y - 42, x + 6, y - 44), (x + 58, y - 44), (x + 66, y - 43, x + 71, y - 33, x + 73, y - 24)], trim, .4)
    s.poly([(x, y - 24), (x + 73, y - 24), (x + 74.4, y - 20.4), (x, y - 20.4)], '#d8b04a', .3)
    for a, w in ((8, 17), (29, 17)): s.rect(x + a, y - 39, w, 12, '#3a2c3a', .4); s.rect(x + a + 1, y - 38, w - 2, 10, '#ffd890', 0); [s.rect(x + a + 1 + k * (w - 6), y - 38, 4, 10, '#6a7a4e', 0) for k in (0, 1)]
    shape(s, [(x + 50, y - 27), (x + 50, y - 39), (x + 57, y - 39), (x + 63, y - 38, x + 66, y - 32, x + 67.4, y - 27)], '#5a6a86', .4); s.line(x + 48, y - 26, x + 48, y - 6, .5, tone(body, -.35)); s.rect(x + 51, y - 17.6, 5, 1.4, '#8a8078', .2)
    s.rect(x - 2, y - 7, 88, 3.4, '#8a8078', .3); s.oval(x + 82, y - 13, 1.6, 2.4, '#fff0c8', .2); s.rect(x + 4, y - 48, 46, 2, '#4a3a34', .2); [s.rect(x + 6 + k * 14, y - 46.6, 1.4, 3, '#4a3a34', 0) for k in range(4)]; s.box(x + 12, y - 54, 18, 6, '#a04a44'); s.line(x + 6, y - 50, x + 58, y - 51, 1, '#7a4a2c')
    for a in (17, 67): s.oval(x + a, y - 4, 7.4, 7.4, '#241c20', .4); s.oval(x + a, y - 4, 3.4, 3.4, '#c8c0b4', .3)
    s.poly([(x, y - 9), (x - 13, y - 8), (x - 13, y - 6.4), (x, y - 6.6)], tone(body, -.1), .4); s.poly([(x, y - 43), (x - 15, y - 47), (x - 15, y - 45.4), (x, y - 40.4)], trim, .4); s.glow(x - 6, y - 24, 24, '#ffd080', .6); s.glow(x + 26, y - 33, 34, '#ffd080', .4)

def lot():
    """The lot at the end of the shift: her van, one lamp, and everybody else's empty space."""
    s = Art(65); bay(s); g = s.g
    p = cairo.LinearGradient(0, 120, 0, H); p.add_color_stop_rgb(0, *rgb('#544a5c')); p.add_color_stop_rgb(1, *rgb('#2c2632')); g.rectangle(0, 120.4, W, H); g.set_source(p); g.fill()
    for _ in range(700): x, y = s.rnd.uniform(0, W), s.rnd.uniform(121, H); s.line(x, y, x + s.rnd.uniform(1, 4), y, .4, s.rnd.choice(['#6a5e70', '#3a3240', '#7a6a70']), .5)
    for i in range(9): x = 160 + (i - 4) * 44; q = (x - 160) / 44; s.poly([(x - .8, 121), (x + .8, 121), (160 + q * 58 + 1.4, 142), (160 + q * 58 - 1.4, 142)], '#d8ccc0', 0, .7)
    s.poly([(-10, 160), (330, 160), (330, 161.4), (-10, 161.4)], '#c8a048', 0, .5); s.poly([(-10, 163.4), (330, 163.4), (330, 164.8), (-10, 164.8)], '#c8a048', 0, .5)
    s.glow(92, 138, 70, '#ffd890', .4, .34); s.poly([(40, 128), (240, 128), (214, 180), (66, 180)], '#ffb888', 0, .07); camper(s, 174, 146)
    # a bench at the edge of it, and somebody's cup on it
    for x in (102, 140): s.rect(x, 114, 2, 10, '#2a2228', .2)
    s.rect(98, 112, 48, 2.6, '#7a5238', .3); s.rect(98, 104, 48, 2.4, '#7a5238', .3); s.rect(98, 108, 48, 2, '#6a442e', .3); cup(s, 134, 112)
    return s.picture(.4)

def title():
    """The first thing anybody sees. Monday, twenty to seven: your coffee on the rail of the dock, and the plant across the lake."""
    s = Art(66); g = s.g; hz = 100
    s.sky(['#2e4a7a', '#5a6a9a', '#a088a8', '#e8a890', '#ffcc90', '#ffe8b4'], hz + 2)
    for i in range(10): s.cloud(s.rnd.uniform(10, 310), 14 + i * 7.6, 120 - i * 7, 4 - i * .24, ['#8a86b0', '#c898a8', '#f8c0a0'][min(2, i // 3)], ['#4a5a8a', '#8a7898', '#d89888'][min(2, i // 3)], 26, .5)
    for x, y in ((30, 12), (76, 8), (122, 18), (188, 9), (286, 14), (52, 26)): s.glow(x, y, 2.2, '#f0f0ff', .5); s.oval(x, y, .45, .45, '#ffffff', 0)
    s.glow(150, hz, 120, '#ffe0a0', .8, .55); s.glow(150, hz, 50, '#fff4cc', .75, .7); s.oval(150, hz - 2, 11, 11, '#fff8dc', 0)
    s.ridge(92, 8, '#8a86a8', 3, 1, 1.2); s.ridge(98, 3.4, '#5e6e86', 9, 1.3, 2.4)
    p = cairo.LinearGradient(0, hz + 2, 0, 152)
    for t, c in ((0, '#ffd8a0'), (.22, '#d8a898'), (.6, '#6a86a0'), (1, '#355a78')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.rectangle(0, hz + 2, W, 52); g.fill(); s.water(hz + 3, 152, ['#ffe4b0', '#b89aa0', '#5a7e98', '#f0b898', '#3a5e7c'], 620)
    for i in range(80): y = hz + 3 + i * .56; ww = 5 + i * .16 + s.rnd.uniform(-2, 4); xx = 150 + s.rnd.uniform(-3, 3) * (1 + i * .05); s.line(xx - ww, y, xx + ww, y, .5, '#fff4d0', .55 * (1 - i / 100))
    # the plant: two towers, the dome, the turbine hall, still on its night lights
    base = hz + 5; s.poly([(206, base + 1), (222, base - 2.4), (330, base - 4), (330, base + 4), (216, base + 3.6)], '#4a5a56', 0)
    for x, w, h in ((238, 32, 52), (270, 37, 61)):
        for i in range(30):
            t = i / 29; s.oval(x + 1 + t * 26 + s.rnd.uniform(-2, 2), base - h - 1 - t * 40, 5.6 + 12 * t, 4 + 7 * t, '#fff0dc' if i % 2 else '#d8a8a0', 0, 0 if outings.MOMENT else .4 * (1 - t * .8))
    tower(s, 238, base, 32, 52, '#8a7e8c', '#ffdcb4'); tower(s, 270, base + 1, 37, 61, '#968896', '#ffe4bc')
    s.rect(206, base - 12, 20, 12, '#6e6a7a', 0); g.arc(215, base - 12, 9.4, math.pi, 0); s.ink('#8e8a98'); g.fill(); g.arc(213.4, base - 12, 7.6, math.pi, math.pi * 1.6); s.ink('#ffe0b8', .7); g.set_line_width(1.8); g.stroke()
    s.rect(286, base - 14, 40, 15, '#6a6476', 0); s.rect(292, base - 19, 16, 6, '#767082', 0); s.rect(286, base - 14, 40, 1.4, '#d89a80', 0)
    for x, y in ((209, -5), (215, -5), (221, -5), (255, -3), (290, -8), (296, -8), (302, -8), (308, -8), (314, -8)): s.glow(x, base + y, 4, '#ffd070', .8); s.oval(x, base + y, .8, .8, '#fff4cc', 0); [s.line(x - 1.4 + s.rnd.uniform(-1, 1), base + 5 + k * 2.6, x + 1.4 + s.rnd.uniform(-1, 1), base + 5 + k * 2.6, .5, '#ffdc98', .55 - k * .1) for k in range(5)]
    for x, y in ((238, base - 53.6), (270, base - 61.6)): s.glow(x, y, 5, '#f05040', .7); s.oval(x, y, .8, .8, '#ffa090', 0)
    [s.oval(x, base + 5 + i * 2, w - i * 2, 1.1, '#5a6070', 0, .34 - i * .035) for x, w in ((238, 14), (270, 16)) for i in range(7)]
    # morning mist, low on the water
    for i in range(26): s.oval(s.rnd.uniform(0, W), hz + 5 + s.rnd.uniform(-2, 7), s.rnd.uniform(14, 40), 1.6, '#ffeccc', 0, .16)
    # the dock: its rail, and boards going away under it
    g.rectangle(0, 152, W, 30); p = cairo.LinearGradient(0, 152, 0, H); p.add_color_stop_rgb(0, *rgb('#6a4430')); p.add_color_stop_rgb(1, *rgb('#3a241c')); g.set_source(p); g.fill()
    for i in range(23): t = (i - 11) / 11; s.line(160 + t * 170, 152, 160 + t * 300, H, .7, '#2a1812', .9)
    for _ in range(170): x, y = s.rnd.uniform(0, W), s.rnd.uniform(153, H); q = (x - 160) / 170; s.line(x, y, x + q * 6, y + 4, .4, s.rnd.choice(['#8a5c3e', '#4a2e20', '#a87450']), .5)
    for x in (22, 110, 206, 296): s.box(x - 5, 146, 10, 40, '#6e4630', 0); s.rect(x - 5, 146, 2, 40, '#c08a5c', 0, .8)
    s.rect(-2, 138, W + 4, 9, '#8a5a3c', .5); s.rect(-2, 138, W + 4, 2, '#ffd09a', 0, .85); s.rect(-2, 145, W + 4, 2, '#4a2c20', 0); [s.line(s.rnd.uniform(0, W), y, s.rnd.uniform(0, W), y + .3, .35, '#5a3826', .6) for y in (141, 142.4, 143.8) for _ in range(5)]
    for x in (22, 110, 206, 296): [s.oval(x + d, 142.6, .9, .9, '#3a2418', 0) for d in (-2.4, 2.4)]
    # the mug. Somebody has chalked a mark on it
    x, y = 176, 138.6; s.oval(x + 4, y + .6, 17, 1.8, INK, 0, .5)
    g.save(); g.arc(x + 13, y - 13, 7, -math.pi * .5, math.pi * .5); s.ink(INK, .9); g.set_line_width(4.4); g.stroke(); g.arc(x + 13, y - 13, 7, -math.pi * .5, math.pi * .5); s.ink('#a85a34'); g.set_line_width(3); g.stroke(); g.restore()
    cupp = [(x - 13, y - 25), (x + 13, y - 25), (x + 12, y - 3), (x + 12, y, x + 9, y), (x - 9, y), (x - 12, y, x - 12, y - 3)]; shape(s, cupp, '#c46e3e', .6)
    with inside(s, cupp): s.rect(x - 14, y - 26, 6, 30, '#ffb878', 0, .8); s.rect(x - 8, y - 26, 3, 30, '#e08e58', 0, .8); s.rect(x + 5, y - 26, 9, 30, '#8a4628', 0, .75); s.rect(x - 14, y - 4, 28, 4, '#8a4628', 0, .5)
    s.oval(x, y - 25, 13, 3.2, '#e8a070', .5); s.oval(x, y - 24.7, 11, 2.3, '#3a1e14', .2); s.oval(x - 3, y - 24.4, 5, .8, '#8a5030', 0, .8)
    for k in range(4): s.line(x - 5 + k * 3, y - 18, x - 5.6 + k * 3, y - 9, 1.1, '#fff4e0')
    s.line(x - 7.6, y - 10.4, x + 6.6, y - 17, 1.1, '#fff4e0')
    if not outings.MOMENT:
        for i in range(26): t = i / 25; s.oval(x + 1 + math.sin(t * 6.4) * 4 * t + t * 8, y - 28 - t * 50, 2.4 + 6 * t, 3 + 4.4 * t, '#fff4e4', 0, .3 * (1 - t))
    s.glow(150, hz, 130, '#ffd898', .16)
    return s.picture(.3)

# ---------------------------------------------------------------------------------------------------------------------
GAMES = (('GOLF', '#4e9a5a', '#a8e08a'), ('CATCH', '#d8783a', '#ffc870'), ('ROD.BANK', '#3e7ab0', '#8ad0f0'), ('PEBBLE', '#8a5ab0', '#e0a8f0'))
SCREENS = [(28 + i * 74, 62, 72 + i * 74, 92) for i in range(4)]
def cabinet(s, i, name, col, lit):
    """One of Mabel's, from the front, switched on."""
    x, y = 22 + i * 74, 158; g = s.g
    s.oval(x + 28, y + 1, 34, 5, INK, 0, .5); s.glow(x + 28, 78, 52, lit, .34)
    shape(s, [(x - 1, y), (x - 1, y - 58), (x + 2, y - 64), (x + 1, y - 104), (x + 55, y - 104), (x + 54, y - 64), (x + 57, y - 58), (x + 57, y)], col, .6)
    s.rect(x + 1, y - 104, 5, 104, tone(col, .24), 0, .7); s.rect(x + 50, y - 104, 6, 104, tone(col, -.4), 0, .6)
    # the sign on top, lit from inside
    s.box(x - 1, y - 122, 58, 18, tone(col, -.2)); s.rect(x + 3, y - 119, 50, 12, mixc(lit, '#fff4d8', .55), .3); w = len(name) * 4 - 1; s.words(round(x + 28 - w / 2), y - 115, name, '#2a1820'); s.glow(x + 28, y - 113, 34, lit, .16)
    # the screen
    s.rect(x + 3, y - 99, 50, 36, '#1a1218', .4); sx0, sy0, sx1, sy1 = SCREENS[i]; s.rect(sx0, sy0, sx1 - sx0, sy1 - sy0, mixc(col, '#0e1018', .62), 0)
    cx, cy = (sx0 + sx1) / 2, (sy0 + sy1) / 2
    if i == 0:                                       # a hole, a windmill, a flag
        s.rect(sx0 + 3, sy0 + 5, 38, 20, '#5aa04a', 0); s.poly([(cx - 4, sy0 + 20), (cx + 4, sy0 + 20), (cx + 2.4, sy0 + 9), (cx - 2.4, sy0 + 9)], '#e8d8b0', .2); None if outings.MOMENT else [s.line(cx, sy0 + 10, cx + math.cos(a) * 8, sy0 + 10 + math.sin(a) * 8, 1.6, '#f4ead8') for a in (.6, 2.17, 3.74, 5.31)]; s.line(sx1 - 7, sy0 + 21, sx1 - 7, sy0 + 10, .8, '#f4ead8'); s.poly([(sx1 - 7, sy0 + 10), (sx1 - 1.6, sy0 + 12), (sx1 - 7, sy0 + 14)], '#d84a3a', 0); s.oval(sx0 + 8, sy0 + 20, 1.5, 1.5, '#ffffff', 0)
    elif i == 1:                                     # things falling, and a bucket
        for dx, dy, c in () if outings.MOMENT else ((8, 6, '#ffe080'), (17, 14, '#f0f0e0'), (29, 8, '#ff9070'), (36, 17, '#ffe080')): s.oval(sx0 + dx, sy0 + dy, 2, 2, c, 0)
        if not outings.MOMENT: s.poly([(cx - 7, sy1 - 7), (cx + 7, sy1 - 7), (cx + 5, sy1 - 1.6), (cx - 5, sy1 - 1.6)], '#c8d0d8', .2)
    elif i == 2:                                     # rods, at their own heights
        for k, h in enumerate((9, 14, 6, 18, 11, 7, 15)): s.rect(sx0 + 5 + k * 5.2, sy0 + 3, 3.2, 24, '#1e3a58', 0); outings.MOMENT or s.rect(sx0 + 5 + k * 5.2, sy0 + 3, 3.2, h, '#a8e0f8', 0)
    else:                                            # a great many balls
        for k in range(46): s.oval(sx0 + 4 + (k % 9) * 4.6 + (k // 9 % 2) * 2.2, sy1 - 3 - (k // 9) * 4.3, 2.1, 2.1, ('#e8b0f0', '#c080e0', '#f0d0a0')[k * 7 % 3], .15)
    s.poly([(sx0, sy0), (sx0 + 16, sy0), (sx0 + 4, sy1), (sx0, sy1)], '#ffffff', 0, .1)
    # the shelf with the stick and buttons, the coin door, the feet
    s.poly([(x - 3, y - 62), (x + 59, y - 62), (x + 61, y - 52), (x - 5, y - 52)], tone(col, .12)); s.rect(x - 5, y - 52, 66, 3, tone(col, -.45), .3); s.line(x + 13, y - 57, x + 12, y - 63, 1.3, '#2a2026'); s.oval(x + 12, y - 64, 2.6, 2.6, '#d83a3a', .3)
    for k, c in enumerate(('#ffe080', '#a8e08a', '#ff9080')): s.oval(x + 33 + k * 7, y - 57, 2.2, 1.5, c, .3)
    s.rect(x + 17, y - 38, 22, 24, tone(col, -.35), .4); [s.rect(x + 21 + k * 9, y - 34, 4, 6, '#2a1a18', .2) or s.rect(x + 22.4 + k * 9, y - 33, 1.2, 4, '#ff9050', 0) for k in range(2)]; s.rect(x + 22, y - 23, 12, 5, '#1a1014', .2); s.rect(x - 1, y - 5, 58, 5, '#2a1a1c', .3)

def parlor():
    """Mabel's, after hours. Nobody's on the other cabinets, and the golf one's warmed up."""
    s = Art(62); outings.room(s, '#5a4a80', 112, None); s.rect(0, 74, W, 38, '#3e3464', .3); [s.line(x, 76, x, 111, .4, '#2e2650') for x in range(6, W, 17)]; s.rect(0, 72, W, 2.6, '#c8a0c8', .3)
    # two lines of neon, a window with the last of the day, a picture of whoever won
    for y, x0, x1, c in ((12, 98, 224, '#f080a8'), (19, 112, 210, '#80c8f0')): s.glow(160, y, 90, c, .3, .16); s.line(x0, y, x1, y, 2.6, tone(c, -.3)); s.line(x0, y, x1, y, 1.1, mixc(c, '#ffffff', .6))
    # carpet with its little dots
    g = s.g; p = cairo.LinearGradient(0, 112, 0, H); p.add_color_stop_rgb(0, *rgb('#4a2c24')); p.add_color_stop_rgb(1, *rgb('#7a4c34')); g.rectangle(0, 112, W, H); g.set_source(p); g.fill()
    for r_ in range(9): yy = 116 + r_ * r_ * .8; [s.oval(160 + (c - 9.5 + (r_ % 2) * .5) * (15 + r_ * 2.4), yy, .7 + r_ * .09, .35 + r_ * .05, '#c89060', 0, .55) for c in range(20)]
    for i, (n, c, l) in enumerate(GAMES): cabinet(s, i, n, c, l)
    for i, (_, _, l) in enumerate(GAMES): s.glow(50 + i * 74, 166, 40, l, .3, .34)
    s.dim('#7a6490', .42)
    for i, (_, _, l) in enumerate(GAMES): sx0, sy0, sx1, sy1 = SCREENS[i]; s.glow((sx0 + sx1) / 2, (sy0 + sy1) / 2, 34, l, .42 if i else .6, .8)
    # two coins on the glass, and a red bench pulled up with her tea towel on it
    for x in (56, 62): s.oval(x, 95.4, 2.4, 1.2, '#ffd870', .3); s.glow(x, 95, 6, '#ffe090', .5)
    s.oval(52, 178, 32, 4, INK, 0, .4); s.box(24, 162, 56, 7, '#a83240', 3); [s.rect(x, 169, 3, 11, '#4a2c20', .3) for x in (28, 73)]; s.poly([(58, 159.6), (74, 159.6), (75, 172), (60, 172)], '#f0e4cc', .4); [s.line(58.6 + k * .1, 162 + k * 3, 74.4, 162 + k * 3, .7, '#c84a44', .8) for k in range(4)]
    s.glow(52, 120, 90, '#c8f0a0', .16)
    return s.picture(.44)

def mabel(s, x, y):
    """Mabel from the front, behind her counter, pouring. `y` is the counter top; `x` is the middle of her."""
    hair, dark, lit = '#c8c4c4', '#8e8a94', '#f0ece6'; card, fold = '#b0552e', '#7e3820'; skin = '#e8b890'
    # her far arm, then the cardigan and the blouse
    shape(s, [(x + 11, y - 26), (x + 20, y - 24, x + 22, y - 12, x + 20, y), (x + 13, y), (x + 11, y - 12)], tone(card, -.12))
    body = [(x - 17, y + 2), (x - 18, y - 14, x - 17, y - 26, x - 10, y - 29), (x - 5, y - 31), (x + 5, y - 31), (x + 10, y - 29), (x + 17, y - 26, x + 18, y - 14, x + 17, y + 2)]
    shape(s, body, card)
    with inside(s, body):
        s.rect(x + 7, y - 32, 14, 40, fold, 0, .5); s.rect(x - 18, y - 32, 6, 40, tone(card, .18), 0, .7)
        s.poly([(x - 5, y - 32), (x + 5, y - 32), (x + 6, y + 4), (x - 6, y + 4)], '#f6ead4', .3); [s.oval(x, y - 22 + k * 7, .9, .9, '#d8a030', 0) for k in range(4)]
        s.line(x - 5, y - 30, x - 6.4, y + 2, .8, fold); s.line(x + 5, y - 30, x + 6.4, y + 2, .8, fold)
    s.rect(x - 3, y - 36, 6, 7, '#d8a078', .3); s.poly([(x - 6, y - 31), (x, y - 27), (x - 1, y - 33)], '#fff6e4', .3); s.poly([(x + 6, y - 31), (x, y - 27), (x + 1, y - 33)], '#fff6e4', .3)
    # hair behind, face, hair in front, and the bun
    s.oval(x, y - 63, 6.6, 5.6, hair, .5); s.oval(x - 1.6, y - 64.4, 3.4, 2.4, lit, 0, .8); s.oval(x, y - 49, 14, 13, hair, .55)
    face = [(x - 10.6, y - 50), (x - 11, y - 40, x - 6, y - 34.6, x, y - 34.6), (x + 6, y - 34.6, x + 11, y - 40, x + 10.6, y - 50), (x + 9, y - 57, x - 9, y - 57, x - 10.6, y - 50)]
    shape(s, face, skin, .4)
    with inside(s, face): s.rect(x + 5, y - 60, 8, 30, '#c8895e', 0, .4)
    fringe = [(x - 13.4, y - 46), (x - 14, y - 60, x - 6, y - 62.4, x, y - 62.4), (x + 6, y - 62.4, x + 14, y - 60, x + 13.4, y - 46), (x + 11, y - 48, x + 10.6, y - 54, x + 5, y - 56), (x, y - 52, x - 8, y - 54, x - 10.8, y - 50), (x - 11.4, y - 48), (x - 12, y - 46)]
    shape(s, fringe, hair, .45); [s.curve([(x - 10 + k * 4.4, y - 61 + abs(k - 2.4) * 1.1), (x - 8 + k * 3.6, y - 58), (x - 8.4 + k * 3.8, y - 56), (x - 9 + k * 4, y - 54.6)], .55, lit if k % 2 else dark, .8) for k in range(6)]
    # looking down at what she's pouring, and pleased about it
    for d in (-1, 1): s.curve([(x + d * 4.6 - 2.2, y - 46.4), (x + d * 4.6 - 1, y - 45), (x + d * 4.6 + 1, y - 45), (x + d * 4.6 + 2.2, y - 46.4)], .95, '#3a2418'); s.oval(x + d * 7, y - 42, 1.9, 1.1, '#e08a70', 0, .6)
    s.curve([(x - 2.6, y - 40), (x - 1, y - 38.6), (x + 1, y - 38.6), (x + 2.6, y - 40)], .8, '#8a3a2c')
    # the near arm comes across to the kettle
    shape(s, [(x - 14, y - 26), (x - 22, y - 22, x - 27, y - 18, x - 29, y - 13), (x - 25, y - 8), (x - 20, y - 11, x - 14, y - 13, x - 11, y - 14)], tone(card, .06)); s.oval(x - 28, y - 11, 3, 2.8, skin, .4)

def kettle(s, x, y):
    """Her copper one, tipped."""
    g = s.g; g.save(); g.translate(x, y); g.rotate(-.3)
    g.arc(0, -12, 8.4, math.pi * 1.08, math.pi * 1.92); s.ink(INK, .9); g.set_line_width(2.6); g.stroke(); g.arc(0, -12, 8.4, math.pi * 1.08, math.pi * 1.92); s.ink('#4a2a1c'); g.set_line_width(1.5); g.stroke()
    shape(s, [(-9, -5), (-16, -10), (-17, -9), (-10, 0)], '#b8683a', .45); pot = [(-10, 0), (-12, -9, -6, -13, 0, -13), (6, -13, 12, -9, 10, 0)]; shape(s, pot, '#c87840', .5)
    with inside(s, pot): s.oval(-4, -8, 3.4, 4, '#ffc890', 0, .75); s.rect(4, -14, 8, 16, '#8a4628', 0, .55)
    s.oval(0, -13, 4, 1.3, '#a85c34', .3); s.oval(0, -14.6, 1.2, 1.2, '#e8b070', .25); g.restore()

def cafe(her=True):
    """Mabel's, after she's turned the sign round. Three cups out, and the kettle still going."""
    s = Art(67); g = s.g; outings.room(s, '#7a5a44', 112, None); [s.line(x, 0, x, 112, .5, '#5e4232', .7) for x in range(3, W, 13)]; s.rect(0, 0, W, 3, '#4a3020', 0)
    # the window: the lake again, and the same two towers
    s.box(8, 14, 74, 66, '#6a4028'); g.save(); g.rectangle(12, 18, 66, 58); g.clip(); p = cairo.LinearGradient(0, 18, 0, 64)
    for t, c in ((0, '#34406e'), (.45, '#8a5a86'), (.8, '#e08c78'), (1, '#ffcc90')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.paint(); s.ridge(56, 3, '#5a4a6e', 5, 1, 2); s.rect(12, 58, 66, 20, '#6a5a84', 0); [s.line(12 + s.rnd.uniform(0, 56), 59 + i * .8, 20 + s.rnd.uniform(0, 58), 59 + i * .8, .5, ('#f0b090', '#4a4a74')[i % 2], .7) for i in range(22)]
    tower(s, 58, 59, 11, 18, '#5e4c66', '#f0a884'); tower(s, 69, 60, 13, 22, '#6a5470', '#f8b48c'); s.rect(44, 55, 8, 4, '#4a4058', 0); [s.glow(x, 57, 3, '#ffc860', .8) for x in (46, 50, 64)]; g.restore(); s.line(45, 18, 45, 76, 1.8, '#6a4028'); s.line(12, 47, 78, 47, 1.8, '#6a4028'); s.rect(5, 79, 80, 4, '#8a5a38', .4)
    s.oval(20, 77, 5, 2, '#a85a3a', .4); [s.oval(20 + math.cos(a) * 5, 71 + math.sin(a) * 4, 2.6, 2, '#4f7a44', .25) for a in (0, .8, 1.6, 2.4, 3.2, 4.2, 5.2)]
    # the wall: everything anybody ever said out loud
    s.box(94, 10, 96, 56, '#6a4028'); s.rect(98, 14, 88, 48, '#2a3230', .3); w = 13 * 4 - 1; s.words(round(142 - w / 2), 18, 'SAID OUT LOUD', '#f0e6d0')
    for r_ in range(4):
        for c in range(7 if r_ < 3 else 4):
            x, y = 104 + c * 11.4, 28 + r_ * 8.4; [s.line(x + k * 1.9, y, x + k * 1.9 - .3, y + 5, .6, '#e8dcc4', .85) for k in range(4)]; s.line(x - 1.2, y + 4, x + 6.8, y + 1, .6, '#e8dcc4', .85)
    s.rect(98, 63, 88, 2.4, '#8a5a38', .3); s.rect(110, 61.6, 6, 1.6, '#fff4e0', .2)
    # shelves of mugs behind her
    for y in (34, 60):
        s.rect(204, y, 112, 3, '#8a5a38', .4)
        for i in range(9): x = 209 + i * 12.2; c = ('#c46e3e', '#4e7a78', '#e8d8b8', '#a04a44', '#6a7a4e', '#d8a040')[(i * 5 + y) % 6]; s.rect(x, y - 8, 7.4, 8, c, .35); s.rect(x, y - 8, 2, 8, tone(c, .25), 0, .7); s.g.arc(x + 8, y - 4, 2.3, -1.5, 1.5); s.ink(tone(c, -.1)); s.g.set_line_width(1); s.g.stroke()
    s.rect(204, 6, 112, 2.4, '#8a5a38', .3); [s.rect(210 + i * 21, 8.4, 15, 9, ('#d8c8a0', '#a86a3a', '#8a9a7a')[i % 3], .35) for i in range(5)]
    mabel(s, 254, 106)
    # the counter: a cake under glass, the cups, the kettle
    s.poly([(-4, 104), (324, 104), (324, 113), (-4, 113)], '#b8824e', .4); s.rect(-4, 104, 330, 1.6, '#ffd8a0', 0, .8); s.rect(-4, 113, 330, 70, '#7a4a2e', .4); [s.rect(-2 + i * 41, 120, 35, 50, '#8a5636', .4) for i in range(8)]; s.rect(-4, 113, 330, 3, '#4a2c1c', 0, .8)
    s.oval(298, 103, 17, 2.6, '#e8dcc4', .4); s.rect(286, 91, 24, 11, '#6a3a24', .4); s.rect(286, 91, 24, 3, '#f0c8b0', .3); s.rect(286, 97, 24, 1.6, '#f0c8b0', 0); g.arc(298, 101, 16, math.pi, 0); s.ink('#e8f4f4', .26); g.fill_preserve(); s.ink('#ffffff', .7); g.set_line_width(.8); g.stroke(); s.oval(298, 84, 1.6, 1.6, '#e8dcc4', .3); s.line(287, 95, 290, 89, 1.1, '#ffffff', .6)
    kettle(s, 222, 97); s.line(207.6, 95, 206, 103, 1.2, '#6a3a20', .9)
    for x, c in ((205, '#e8d8b8'), (92, '#4e7a78')): s.rect(x - 4, 100, 8, 9, c, .4); s.rect(x - 4, 100, 2.2, 9, tone(c, .3), 0, .7); s.oval(x, 100, 4, 1.2, '#3a2018', .3); s.g.arc(x + 4.6, 104.4, 2.4, -1.5, 1.5); s.ink(c); s.g.set_line_width(1.2); s.g.stroke()
    if not outings.MOMENT:
        for x in (205, 92):
            for i in range(9): t = i / 8; s.oval(x + math.sin(t * 5 + x) * 2, 97 - t * 17, 1 + 2.6 * t, 1.6 + 2 * t, '#fff0dc', 0, .32 * (1 - t))
    # her keys, with the little plastic dragon on them
    if her: s.oval(68, 107.6, 3.4, 1.9, '#d8dcd8', .4); s.oval(68, 107.6, 2, .9, '#a87848', 0); s.line(71, 108, 79, 109.6, 1.5, '#e8e8e0'); s.line(70, 109, 75, 111.4, 1.5, '#d8b050'); s.oval(61, 108.6, 3.4, 2.4, '#6ab064', .4)
    # stools, and who's on them
    for x in (120, 184): s.oval(x, 178, 20, 3, INK, 0, .4); s.rect(x - 1.6, 156, 3.2, 26, '#5a5a60', .3); s.oval(x, 153, 17, 4.6, '#6a2a28', .5); s.oval(x, 151, 17, 4.4, '#a83a38', .4)
    if her: elena(s, 120, 150); shade_back(s, 120, 150, .22)
    # three lamps on long cords
    s.dim('#8a6a78', .5)
    for x in (88, 197, 312):
        s.line(x, 0, x, 20, .9, '#2a1a14'); s.poly([(x - 4, 20), (x + 4, 20), (x + 11, 29), (x - 11, 29)], '#b06a38', .5); s.line(x - 8, 26.4, x - 4, 21.4, 1.1, '#ffcf98', .8); s.oval(x, 29, 11, 1.7, '#fff2cc', .2); s.glow(x, 31, 60, '#ffc878', .55, .9); s.glow(x, 104, 62, '#ffc070', .34, .4)
    if her:
        for pts in ([(123, 76.4), (130, 77.6, 134, 85, 133, 94)], [(135, 111), (139, 115, 139.4, 123, 138, 130)]): g.move_to(*pts[0]); g.curve_to(*pts[1]); s.ink('#ffd090', .8); g.set_line_width(1); g.stroke()
    s.glow(46, 46, 50, '#f0a088', .22)
    return s.picture(.4)

def office():
    """Holt's, with the door open. He isn't in the picture, so it's Colt's as well."""
    s = Art(63); outings.room(s, '#6a5440', 108, '#6a4028', 150); s.rect(0, 72, W, 36, '#5a3a26', .3); [s.rect(6 + i * 32, 77, 26, 26, '#6a4630', .35) for i in range(10)]; s.rect(0, 70, W, 2.4, '#8a5e3c', .3)
    # the window: the dome, the stack, and the sky going
    s.rect(108, 12, 92, 54, '#8a5a38'); g = s.g; g.save(); g.rectangle(112, 16, 84, 46); g.clip(); p = cairo.LinearGradient(0, 16, 0, 62)
    for t, c in ((0, '#3a3a68'), (.4, '#8a587e'), (.75, '#e08a74'), (1, '#ffc888')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.paint(); s.ridge(58, 3, '#5a4a6a', 5); s.g.arc(156, 60, 15, math.pi, 0); s.ink('#4a4258'); s.g.fill(); s.rect(128, 34, 3.4, 30, '#4a4258', 0); s.rect(174, 50, 22, 14, '#403a50', 0); [s.oval(x, y, .8, .8, '#ffe0a0', 0) or s.glow(x, y, 4, '#ffc860', .7) for x, y in ((178, 55), (184, 55), (190, 55), (152, 56), (160, 56))]; s.oval(129.7, 33.6, .9, .9, '#ff9080', 0); s.glow(129.7, 33.6, 5, '#f05040', .8); g.restore()
    s.line(154, 16, 154, 62, 1.6, '#8a5a38'); s.rect(104, 65, 100, 3.4, '#9a6a44', .4)
    # shelves, very straight, and the door standing open on the hall
    outings.shelf(s, 218, 16, 58, 88, '#5a3422', 5); s.rect(286, 14, 40, 128, '#e8c890', 0); s.rect(292, 14, 34, 128, '#f4dca8', 0); s.poly([(286, 142), (326, 142), (300, 184), (214, 184)], '#ffdc98', 0, .32); s.poly([(278, 12), (286, 14), (286, 142), (278, 154)], '#7a4a2c', .5); s.rect(284, 10, 40, 4, '#5a3422', .3); s.oval(281, 86, 1.3, 1.6, '#e0c060', .3)
    # one framed log page, on the wall by itself
    s.rect(60, 20, 30, 38, '#4a2c1c'); s.rect(63, 23, 24, 32, '#f0e4c8', .2); [s.line(66, 28 + i * 3.4, 84 - (i * 5 % 7), 28 + i * 3.4, .6, '#5a4a48') for i in range(8)]; s.rect(16, 24, 30, 24, '#4a2c1c'); s.rect(19, 27, 24, 18, '#8a9a9a', .2); [s.oval(23 + i * 5, 37, 1.6, 2, '#e0b088', 0) or s.rect(21 + i * 5, 39, 4, 6, ('#3a4a5a', '#5a4a3a')[i % 2], 0) for i in range(4)]
    # the desk, one lamp, a book face down, and two chairs
    s.oval(150, 172, 118, 8, INK, 0, .45); s.box(48, 130, 200, 42, '#6a3c24', 0); [s.rect(54 + i * 66, 136, 60, 30, '#7a482c', .35) for i in range(3)]; s.poly([(42, 130), (254, 130), (238, 112), (58, 112)], '#9a5e38'); s.rect(42, 130, 212, 3, '#6a3c24', .3); s.poly([(92, 127), (196, 127), (190, 115), (98, 115)], '#3e5a48', .3)
    s.rect(84, 104, 12, 3, '#c8a040', .3); s.oval(90, 121, 8, 2.4, '#c8a040', .4); s.line(90, 120, 90, 100, 1.6, '#c8a040'); s.poly([(76, 101), (104, 101), (99, 91), (81, 91)], '#3e7a5a', .5); s.oval(90, 101, 13.6, 1.8, '#fff4cc', .2)
    s.poly([(130, 124), (147, 117), (164, 124), (147, 121.6)], '#a03a40', .5); s.poly([(132, 124.6), (147, 119.6), (162, 124.6), (147, 123)], '#f4ead0', .2); s.poly([(204, 122), (226, 122), (222, 115), (203, 115)], '#f4ead0', .3); [s.line(206, 116.6 + i * 1.6, 220, 116.6 + i * 1.6, .4, '#6a5a58') for i in range(3)]; s.box(178, 113, 6, 7, '#e8e0d0'); s.oval(181, 113, 3, 1, '#3a2018', .2)
    s.box(136, 88, 30, 26, '#4a2a1e', 0); s.oval(151, 88, 15, 4, '#4a2a1e', .4); [s.oval(142 + (i % 3) * 9, 94 + (i // 3) * 8, .8, .8, '#c89060', 0) for i in range(6)]
    for x, d in ((86, 1), (206, -1)): s.oval(x, 180, 22, 3, INK, 0, .4); s.box(x - 14, 140, 28, 24, '#7a3a34'); s.oval(x, 140, 14, 4, '#7a3a34', .4); [s.oval(x - 7 + (i % 3) * 7, 147 + (i // 3) * 8, .8, .8, '#e0a070', 0) for i in range(6)]; s.box(x - 16, 162, 32, 7, '#8a443c', 2); [s.rect(x + e, 169, 3, 13, '#3a2018', .3) for e in (-14, 11)]
    s.dim('#7a6484', .5); s.glow(90, 108, 96, '#ffc878', .62, .75); s.glow(90, 112, 34, '#fff0c0', .5, .5); s.glow(154, 40, 60, '#f0a080', .24); s.glow(306, 90, 80, '#ffd890', .4)
    return s.picture(.48)

def home():
    """Yours. Still light out, boots by the door, and tomorrow's badge on the bedside table."""
    s = Art(64); outings.room(s, '#7a8a78', 104, '#a87848', 170, '#6e7e6c'); s.rect(0, 100, W, 4, '#e8dcc0', .3); g = s.g
    s.rect(156, 10, 88, 70, '#f0e6cc'); g.save(); g.rectangle(160, 14, 80, 62); g.clip(); p = cairo.LinearGradient(0, 14, 0, 76)
    for t, c in ((0, '#8ab4c8'), (.55, '#f0d8a0'), (1, '#ffc880')): p.add_color_stop_rgb(t, *rgb(c))
    g.set_source(p); g.paint(); s.glow(214, 58, 40, '#fff0b0', .9); s.oval(214, 56, 6, 6, '#fffae0', 0); s.ridge(68, 3, '#7a9a78', 3, 1, 3); s.ridge(73, 2, '#567a58', 6, 1, 3); outings.plant_far(s, 178, 71, .34, '#6a7a88', False, '#ffffff', .5); g.restore(); s.line(200, 14, 200, 76, 1.8, '#f0e6cc'); s.line(160, 44, 240, 44, 1.8, '#f0e6cc'); s.rect(152, 79, 96, 4, '#fff4dc', .4)
    for x, d in ((150, 1), (250, -1)): [s.poly([(x + d * i * 3.2, 6), (x + d * i * 3.2 + 4, 6), (x + d * i * 2 + 4, 96), (x + d * i * 2, 96)], '#e8d8a8' if i % 2 else '#d8c490', .2) for i in range(5)]
    # the door, a coat, and the boots
    s.box(14, 12, 48, 94, '#8a5a3a'); [s.rect(20 + (i % 2) * 19, 20 + (i // 2) * 40, 16, 32, '#7a4c30', .35) for i in range(4)]; s.oval(56, 62, 2, 2, '#e8c860', .3); s.line(72, 26, 96, 26, 1.6, '#6a4028'); [shape(s, [(84 + d * 8, 28), (84 + d * 14, 32), (84 + d * 16, 62), (84 + d * 10, 63), (84 + d * 8, 40)], '#4e6c76', .5) for d in (-1, 1)]; shape(s, [(77, 27), (91, 27), (95, 34), (94, 70), (74, 70), (73, 34)], '#5a7a84', .5); shape(s, [(78, 27), (90, 27), (84, 38)], '#e8c890', .4); s.line(84, 38, 84, 70, .7, '#3a5a64'); [s.oval(86.4, 44 + k * 8, .8, .8, '#e8c860', 0) for k in range(3)]; s.rect(76, 54, 6, 7, '#4e6c76', .3); s.rect(87, 54, 6, 7, '#4e6c76', .3); s.oval(84, 25.6, 1.2, 1.2, '#e8c860', .2)
    for x in (74, 88): s.oval(x + 3, 118, 9, 1.8, INK, 0, .4); shape(s, [(x - 4, 100), (x + 4, 100), (x + 4.4, 109), (x + 10, 111), (x + 10.6, 117), (x - 4.4, 117)], '#8a5a3a', .5); s.rect(x - 5, 115.6, 16, 2.2, '#3a2418', .2); [s.line(x, 103 + k * 2.4, x + 4, 103 + k * 2.4, .5, '#e8c890') for k in range(3)]
    # the bed, made up with somebody's grandmother's quilt
    s.oval(214, 176, 100, 8, INK, 0, .35); s.box(286, 78, 8, 90, '#8a5a3a'); s.box(116, 118, 8, 54, '#8a5a3a'); s.rect(120, 122, 34, 42, '#7a4c30', .3)
    s.poly([(122, 130), (152, 112), (296, 112), (290, 130)], '#f4ead4', .5); s.poly([(122, 130), (290, 130), (290, 164), (122, 164)], '#d8c8a8', .5)
    cols = ('#c8604a', '#e8c070', '#5a8a7a', '#f0e0c0', '#4a6a8a', '#d89060')
    for r_ in range(4):
        for c in range(12): y0, y1 = 112 + r_ * 4.5, 116.5 + r_ * 4.5; k0, k1 = r_ / 4, (r_ + 1) / 4; xa = lambda c, k: (152 - 30 * k) + (258 - 152 + 4 * k + 30 * k * .4) * c / 12; s.poly([(xa(c, k0), y0), (xa(c + 1, k0), y0), (xa(c + 1, k1), y1), (xa(c, k1), y1)], cols[(c * 5 + r_ * 3) % 6], .25)
    for r_ in range(4): [s.rect(122 + c * 11.9, 130 + r_ * 8, 11.9, 8, cols[(c * 5 + r_ * 7 + 1) % 6], .25) for c in range(12)]
    s.poly([(122, 162), (265, 162), (265, 166), (122, 166)], '#c8604a', .3); s.oval(276, 111, 19, 8, '#fff8ea', .5); s.oval(272, 108, 14, 4, '#ffffff', 0, .6)
    # the bedside table
    s.box(298, 122, 30, 46, '#7a4c30', 3); s.rect(301, 128, 24, 12, '#8a5a3a', .3); s.oval(313, 134, 1.2, 1.2, '#e8c860', .2); s.box(302, 108, 13, 10, '#c84a40'); s.rect(303.6, 109.8, 9.8, 6, '#1a2420', 0); s.words(304.4, 110.6, '5', '#a8f0a0'); s.words(309.4, 110.6, '5', '#a8f0a0')
    # late sun, straight across the floor and up the quilt
    s.dim('#a08a90', .3); s.poly([(162, 104), (238, 104), (150, 184), (40, 184)], '#ffd890', 0, .3); s.poly([(172, 112), (236, 112), (206, 164), (130, 164)], '#ffe8a8', 0, .32); s.line(196, 104, 90, 184, 2.4, '#8a6a50', .3); s.glow(212, 56, 120, '#ffd890', .42); s.glow(150, 140, 100, '#ffc878', .22)
    return s.picture(.4)

PLACES = {'title-dawn': title, 'eve-tailgate': tailgate, 'eve-van': lambda: tailgate(False), 'eve-lot': lot, 'eve-cafe': cafe, 'eve-counter': lambda: cafe(False), 'eve-parlor': parlor, 'eve-office': office, 'eve-home': home}
MOVING = ['title-dawn', 'eve-tailgate', 'eve-van', 'eve-lot', 'eve-cafe', 'eve-counter', 'eve-parlor']

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if len(sys.argv) < 2 or 'eve-you' in sys.argv: you().save(f'{OUT}/eve-you.png', optimize=True)
    for n in [a for a in sys.argv[1:] if a in PLACES] or ([] if 'eve-you' in sys.argv else PLACES):
        for moment in ('', 'm') if n in MOVING else ('',):
            outings.MOMENT, outings.NOW = moment, n
            f = f'{OUT}/{n}{"-m" if moment else ""}.png'; PLACES[n]().save(f, optimize=True); print(f, os.path.getsize(f))
