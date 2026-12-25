"""Talk faces in the walking sprites' own style (22 Dec 2026). One 48x48 bust per frame, shown at 4x.

The rules come from the sprites (public/art/gen/sprites): a one-pixel dark brown outline, a light, a base and a shadow
tone per material, tall dark eyes with one white glint, a bar of blush, no whites of the eye. Mood is carried by brows,
lids, mouth and blush. Same sheet layout as anime_faces.py: 6 moods down, idle / talk / blink across.

The even mood's idle and talk frames are also the opening scenes' stills (portrait-<id>-smile.png and -talk.png), and
Priya's are the reactor builder's.

    python3 tools/artkit/crew_faces.py            # writes public/art/ui/faces-crew/<id>.png and the stills
    python3 tools/artkit/crew_faces.py --check    # fails if a pixel differs
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

REPO = os.environ.get('CC_REPO', os.getcwd())
S = 48
MOODS = ['even', 'warm', 'soft', 'wry', 'sharp', 'tired']
FRAMES = ['idle', 'talk', 'blink']
INK, EYE, GLINT, GLOW = (59, 35, 24), (42, 24, 16), (255, 248, 228), (122, 78, 52)
LIP, MOUTH, TONGUE, TEETH = (154, 58, 48), (110, 36, 36), (214, 108, 100), (255, 244, 226)
Y, X = np.mgrid[0:S, 0:S]

def hx(*c): return [tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) for v in c]

# Colours are read off each walking sprite: [light, base, shadow]. rest = the mouth when nothing is going on.
CREW = {
    'elena': dict(skin=[(238, 188, 144), (224, 168, 120), (192, 136, 80)], hair=[(154, 106, 72), (106, 64, 48), (84, 50, 44)],
                  top=[(236, 196, 96), (216, 166, 58), (176, 132, 40)], blush=(232, 138, 120), wall=(240, 216, 144), floor=(222, 196, 126)),
    'mabel': dict(skin=hx('fbdcb8', 'f5c9a0', 'dba37a'), hair=hx('f6f2ea', 'd6d0c6', 'aaa2b0'), top=hx('e0845a', 'c8643c', '9e4a2a'), wall='f0d0b0', floor='d8b99c', rest='smile', happy=True, brow='8f8896'),
    'holt': dict(skin=hx('fbdcb8', 'f5c9a0', 'dba37a'), hair=hx('e8cc98', 'c8a878', 'a0846d'), top=hx('c4905a', 'a8764a', '805634'), wall='d8c8b0', floor='c3b29c', rest='flat', lid=True, brow='866a58', thick=True, lip='8a4a3a'),
    'colt': dict(skin=hx('fbdcb8', 'f5c9a0', 'dba37a'), hair=hx('eeeae2', 'c8c0b8', '9a92a0'), top=hx('8cb492', '6b8f71', '48684e'), wall='d4dcc4', floor='bfc4ae', rest='flat', brow='857d8c', thick=True),
    'tommy': dict(skin=hx('eebc90', 'e0a878', 'c08850'), hair=hx('5a463a', '3a2a22', '2c1f1c'), top=hx('fff6e6', 'efe2c4', 'c8b890'), wall='c8d8e8', floor='b5c0ce', rest='grin', brow='3a2932', by=1, hat=hx('fff070', 'e8b830', 'b88818')),
    'marcus': dict(skin=hx('f8d6b0', 'f0c498', 'd49c70'), hair=hx('d8743e', 'b0502a', '8f4535'), top=hx('dc8058', 'c4603a', '9a4428'), wall='e8c8b0', floor='d1b29c', rest='flat', brow='8a3c22', thick=True, lip='6a2418'),
    'priya': dict(skin=hx('dca67a', 'c98e62', 'a8704a'), hair=hx('5a4034', '2b1d18', '1e1418'), top=hx('68a058', '488038', '305824'), wall='f0d8b8', floor='d8c0a3', rest='smile', brow='1a1010', thick=True, bx=2),
    'jordan': dict(skin=hx('e6b48a', 'd8a070', 'b88050'), hair=hx('7a5a48', '4a3028', '3c2628'), top=hx('f4aa50', 'e08a30', 'a86020'), wall='e8d0a0', floor='d1b98e', rest='grin', brow='38232a', thick=True),
    # The player's hood and hair use the exact triples introPaint.ts swaps for the badge's colours.
    'player': dict(skin=hx('fbdcb8', 'f5c9a0', 'e0ac84'), hair=hx('9a6238', '7a4a2a', '573320'), top=hx('7ab458', '5a9438', '3a6824'), wall='c8e0b0', floor='b5c79c', rest='smile', brow='573321', glasses=True),
}
for _k in CREW.values():
    for _f in ('wall', 'floor', 'brow', 'lip'):
        if isinstance(_k.get(_f), str): _k[_f] = hx(_k[_f])[0]
    _k.setdefault('blush', (232, 138, 120)); _k.setdefault('rest', 'smirk')

def sup(cx, cy, rx, ry, n=2.0):
    return np.abs((X + .5 - cx) / rx) ** n + np.abs((Y + .5 - cy) / ry) ** n <= 1

def poly(*pts):
    im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).polygon(pts, fill=255); return np.asarray(im) > 0

def box(x, y, w, h):
    return (X >= x) & (X < x + w) & (Y >= y) & (Y < y + h)

def edge(m):
    e = np.zeros_like(m); e[1:] |= m[:-1]; e[:-1] |= m[1:]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]
    return e & ~m

class Art:
    def __init__(s): s.a = np.zeros((S, S, 3), np.uint8)
    def put(s, m, c): s.a[m] = c
    def bars(s, c, *rows):
        for x, y, w, h in rows: s.put(box(x, y, w, h), c)

def elena_body(p):
    """Everything that does not move: wall, shoulders, neck, head, hair. Returns the art."""
    k = CREW[p]; sk, hr, tp = k['skin'], k['hair'], k['top']; a = Art()
    a.put(Y >= 0, k['wall']); a.put(Y >= 38, k['floor'])
    # shoulders and polo
    body = poly((5, 48), (5, 43), (9, 39), (17, 37), (29, 37), (37, 39), (41, 43), (41, 48))
    a.put(edge(body), INK); a.put(body, tp[1]); a.put(body & (X <= 10), tp[0]); a.put(body & (X >= 35), tp[2])
    a.put(body & (X == 11) & (Y > 42), tp[2]); a.put(body & (X == 34) & (Y > 42), INK)
    neck = box(18, 33, 10, 6); a.put(edge(neck) & (Y > 34) & (Y < 39), INK); a.put(neck, sk[2])
    a.put(poly((19, 38), (27, 38), (23, 42)), sk[1]); a.put(poly((20, 38), (26, 38), (24, 39), (22, 39)), sk[2])
    a.bars(tp[0], (15, 37, 3, 2), (17, 39, 2, 2), (19, 41, 2, 2), (28, 37, 3, 2), (27, 39, 2, 2), (25, 41, 2, 2))
    a.bars(tp[2], (22, 43, 2, 5)); a.bars(tp[0], (22, 44, 1, 1), (22, 46, 1, 1))
    # pocket badge with its red dot
    a.bars(tp[2], (30, 43, 4, 3)); a.bars((200, 64, 64), (31, 42, 2, 2))
    # bun behind the head, held by the red clip
    bun = sup(39.5, 15, 5.4, 6.4) | sup(41, 19, 3.4, 5.5)
    a.put(edge(bun), INK); a.put(bun, hr[1]); a.put(bun & (X + Y * .4 > 48.5), hr[2]); a.put(sup(38.4, 12, 1.6, 1.5), hr[0])
    head = sup(23, 22.4, 15.4, 12.6, 2.9); cap = sup(23, 19.5, 17, 14.8, 2.5) & (Y < 28)
    a.put(edge(head | cap), INK)
    a.put(head, sk[1]); a.put(head & (X >= 33), sk[2]); a.put(head & (Y >= 33), sk[2]); a.put(head & (X <= 11) & (Y > 22) & (Y < 32), sk[0])
    face = poly((8, 29), (8, 24), (10, 20), (13, 17), (18, 15), (21, 13), (23, 11), (25, 14), (30, 15), (34, 17), (36, 20), (37, 24), (37, 29))
    hair = cap & ~face
    a.put(hair, hr[1]); a.put(hair & (X >= 33) & (Y > 8), hr[2]); a.put(hair & edge(face), hr[2])
    a.put(hair & sup(16, 10, 6.4, 3.0) & ~sup(17, 11.6, 6.6, 3.0), hr[0]); a.bars(hr[0], (8, 15, 1, 4), (9, 13, 1, 3))
    a.bars(hr[2], (23, 6, 1, 5), (29, 8, 1, 4), (13, 13, 1, 3)); a.bars(hr[0], (26, 7, 2, 1), (27, 8, 1, 2))
    a.bars((144, 40, 48), (33, 8, 4, 4)); a.bars((214, 64, 60), (33, 8, 3, 3)); a.bars((250, 150, 130), (33, 8, 1, 1))
    for m in (box(32, 8, 1, 4), box(33, 7, 4, 1), box(37, 8, 1, 4)): a.put(m, INK)
    return a

def torso(a, k, neck=True):
    sk, tp = k['skin'], k['top']
    a.put(Y >= 0, k['wall']); a.put(Y >= 38, k['floor'])
    body = poly((5, 48), (5, 43), (9, 39), (17, 37), (29, 37), (37, 39), (41, 43), (41, 48))
    a.put(edge(body), INK); a.put(body, tp[1]); a.put(body & (X <= 10), tp[0]); a.put(body & (X >= 35), tp[2])
    a.put(body & (X == 11) & (Y > 42), tp[2]); a.put(body & (X == 34) & (Y > 42), INK)
    n = box(18, 33, 10, 6); a.put(edge(n) & (Y > 34) & (Y < 39), INK); a.put(n, sk[2])
    return body

def skull(a, k, cap, face, ears=True):
    """Head, ears and hair. cap is the hair's whole shape and face is the opening in it."""
    sk, hr = k['skin'], k['hair']
    head = sup(23, 22.4, 15.4, 12.6, 2.9)
    ear = (box(6, 23, 3, 5) | box(37, 23, 3, 5)) if ears else np.zeros((S, S), bool)
    a.put(edge(head | cap | ear), INK)
    a.put(ear, sk[1]); a.put(ear & (X >= 37), sk[2]); a.bars(sk[2], (7, 25, 1, 2))
    a.put(head, sk[1]); a.put(head & (X >= 33), sk[2]); a.put(head & (Y >= 33), sk[2]); a.put(head & (X <= 11) & (Y > 22) & (Y < 32), sk[0])
    hair = cap & ~(face & (head | ear))
    a.put(hair, hr[1]); a.put(hair & (X >= 33) & (Y > 8), hr[2]); a.put(hair & edge(face), hr[2])
    return head, hair

def shine(a, hair, c, cx=16, cy=10):
    a.put(hair & sup(cx, cy, 6.4, 3.0) & ~sup(cx + 1, cy + 1.6, 6.6, 3.0), c)

def beard(a, head, hr):
    b = head & ((Y >= 28) | ((Y >= 25) & ((X <= 10) | (X >= 35))) | ((Y == 27) & (X >= 18) & (X <= 27)))
    a.put(b, hr[1]); a.put(b & (X >= 31), hr[2]); a.put(b & (Y >= 33), hr[2]); a.bars(hr[0], (12, 29, 2, 1), (14, 31, 2, 1))

def body(p):
    k = CREW[p]; sk, hr, tp = k['skin'], k['hair'], k['top']; a = Art(); WHITE = (246, 236, 216)
    b = torso(a, k)
    if p == 'mabel':
        a.put(b & box(15, 40, 16, 8), WHITE); a.put(b & box(28, 40, 3, 8), (216, 200, 176)); a.put(b & box(15, 40, 2, 8), (255, 250, 240))
        a.bars(WHITE, (15, 37, 3, 3), (28, 37, 3, 3)); a.put(poly((18, 37), (28, 37), (23, 40)), sk[2]); a.bars((224, 176, 48), (21, 39, 4, 2), (21, 45, 4, 2)); a.bars((255, 220, 120), (21, 39, 1, 1), (21, 45, 1, 1))
        bun = sup(23, 6.4, 7, 5, 2.3); a.put(edge(bun), INK); a.put(bun, hr[1]); a.put(bun & (X >= 27), hr[2])
        cap = sup(23, 21, 16.8, 12.6, 2.4) & (Y < 29)
        head, hair = skull(a, k, cap, poly((9, 29), (9, 26), (11, 22), (14, 18), (19, 16), (23, 15), (27, 16), (32, 18), (35, 22), (37, 26), (37, 29)), ears=False)
        a.put(bun & (Y >= 9), hr[2]); a.put(bun & sup(20, 5, 3.2, 2.2) & ~sup(20.6, 6.2, 3.2, 2.2), hr[0]); shine(a, hair, hr[0], 15, 13.5); a.bars(hr[2], (23, 11, 1, 3), (29, 12, 1, 3))
    elif p in ('holt', 'colt'):
        if p == 'holt':
            a.put(poly((17, 37), (29, 37), (23, 46)), WHITE); a.put(poly((21, 38), (25, 38), (25, 48), (21, 48)), (176, 42, 58)); a.bars((128, 26, 40), (22, 38, 3, 2), (24, 41, 1, 7))
            for q in (((14, 38), (18, 37), (21, 47), (18, 44)), ((32, 38), (28, 37), (25, 47), (28, 44))): a.put(poly(*q), tp[2])
            a.bars((42, 58, 90), (13, 43, 2, 2))
            cap = sup(23, 19.5, 16.8, 14, 2.5) & (Y < 24)
            op = poly((8, 31), (8, 22), (10, 20), (13, 18), (17, 16), (22, 15), (26, 16), (31, 19), (35, 21), (38, 22), (38, 31))
        else:
            a.bars(WHITE, (15, 37, 4, 3), (27, 37, 4, 3)); a.put(poly((19, 37), (27, 37), (23, 40)), sk[2]); a.bars((200, 204, 208), (22, 40, 2, 8)); a.bars(tp[2], (15, 40, 1, 8), (30, 40, 1, 8), (25, 44, 5, 1), (16, 44, 5, 1))
            cap = sup(23, 18.4, 16.6, 12.6, 2.6) & (Y < 23)
            op = poly((8, 31), (8, 20), (11, 18), (13, 15), (18, 14), (28, 14), (33, 15), (35, 18), (38, 20), (38, 31))
        head, hair = skull(a, k, cap, op); shine(a, hair, hr[0], 16, 9.5)
        if p == 'holt': a.bars(hr[2], (25, 7, 1, 6), (30, 9, 1, 6)); a.bars(hr[0], (19, 13, 4, 1), (17, 14, 3, 1))
        else: a.bars(hr[2], (20, 8, 1, 3), (28, 8, 1, 4)); beard(a, head, hr)
    elif p == 'tommy':
        a.bars(tp[2], (17, 37, 3, 2), (19, 39, 2, 1), (26, 37, 3, 2), (25, 39, 2, 1), (22, 41, 2, 7)); a.bars(tp[2], (28, 43, 5, 3)); a.bars(tp[0], (22, 43, 1, 1), (22, 46, 1, 1))
        cap = sup(23, 19.5, 16, 14, 2.6) & (Y < 25)
        skull(a, k, cap, poly((8, 31), (8, 22), (11, 20), (12, 18), (15, 19), (17, 17), (28, 17), (30, 19), (33, 18), (35, 20), (38, 22), (38, 31)))
        ht = k['hat']; dome = sup(23, 14, 16, 12.4, 2.3) & (Y < 13); brim = box(5, 13, 36, 3)
        a.put(edge(dome | brim), INK); a.put(dome, ht[1]); a.put(dome & (X >= 33), ht[2]); a.put(brim, ht[2]); a.bars(ht[1], (5, 13, 28, 1))
        a.put(dome & sup(15, 7.5, 7, 4.2) & ~sup(16, 9, 7, 4.2), ht[0]); a.bars(ht[2], (22, 3, 1, 7), (26, 3, 1, 7)); a.bars(ht[0], (23, 2, 3, 1))
    elif p == 'marcus':
        d = (138, 48, 32)
        for x in (15, 22, 29): a.put(b & (X >= x) & (X < x + 2), d)
        for y in (40, 45): a.put(b & (Y >= y) & (Y < y + 2), d)
        for x in (15, 22, 29): a.put(b & (X >= x) & (X < x + 2) & (((Y >= 40) & (Y < 42)) | ((Y >= 45) & (Y < 47))), (106, 36, 24))
        a.put(b & (X >= 35) & ~((Y % 5 == 0) | (Y % 5 == 1)), tp[2]); a.put(poly((18, 37), (28, 37), (23, 40)), sk[2])
        spikes = poly((13, 9), (15, 3), (19, 8)) | poly((25, 7), (30, 3), (31, 9)) | poly((18, 7), (22, 4), (26, 7))
        cap = (sup(23, 19.5, 16.8, 13.6, 2.5) & (Y < 24)) | spikes
        head, hair = skull(a, k, cap, poly((9, 31), (9, 22), (11, 20), (13, 16), (16, 15), (19, 16), (24, 14), (28, 16), (31, 15), (34, 18), (35, 20), (37, 22), (37, 31)))
        shine(a, hair, hr[0], 14, 11); a.bars(hr[0], (17, 6, 1, 3), (28, 6, 1, 3)); a.bars(hr[2], (22, 8, 1, 4), (27, 10, 1, 4), (13, 14, 1, 3)); beard(a, head, hr)
    elif p == 'priya':
        a.put(poly((16, 37), (30, 37), (28, 48), (18, 48)), (255, 248, 228)); a.put(poly((18, 37), (28, 37), (23, 41)), sk[2])
        a.bars((192, 74, 56), (15, 37, 2, 3), (17, 40, 2, 2), (19, 42, 2, 1), (21, 43, 4, 1), (25, 42, 2, 1), (27, 40, 2, 2), (29, 37, 2, 3)); a.bars((144, 42, 32), (21, 46, 4, 1))
        bun = sup(23, 5.6, 7, 4.6, 2.3); a.put(edge(bun), INK); a.put(bun, hr[1]); a.put(bun & (X >= 27), hr[2]); a.put(bun & sup(20, 4.6, 3, 2) & ~sup(20.8, 5.8, 3, 2), hr[0])
        cap = sup(23, 21, 17, 13.4, 2.6) & (Y < 32)
        head, hair = skull(a, k, cap, poly((10, 35), (10, 24), (12, 20), (15, 17), (19, 14), (23, 12), (27, 14), (31, 17), (34, 20), (36, 24), (36, 35)), ears=False)
        band = box(17, 8, 13, 2); a.put(edge(band) & (Y < 11) & (Y > 7) & ((X < 17) | (X > 29)), INK); a.put(band, (192, 74, 56)); a.bars((144, 42, 32), (26, 8, 4, 2)); a.bars((230, 120, 96), (18, 8, 3, 1))
        shine(a, hair, hr[0], 14, 14); a.bars(hr[0], (22, 10, 1, 2), (9, 19, 1, 4)); a.bars((192, 74, 56), (22, 16, 2, 2)); a.bars((224, 176, 48), (9, 32, 2, 2), (36, 32, 2, 2))
    elif p == 'jordan':
        a.bars(tp[2], (15, 37, 4, 2), (27, 37, 4, 2), (17, 39, 12, 1)); a.bars(WHITE, (19, 40, 1, 5), (26, 40, 1, 4)); a.bars(tp[2], (15, 46, 17, 1))
        sp = np.zeros((S, S), bool)
        for q in (((8, 13), (10, 3), (15, 8)), ((14, 9), (18, 2), (22, 7)), ((20, 7), (25, 1), (28, 7)), ((27, 7), (33, 3), (34, 10)), ((32, 10), (39, 8), (38, 17))): sp |= poly(*q)
        cap = (sup(23, 19.6, 16.8, 13.6, 2.5) & (Y < 24)) | sp
        head, hair = skull(a, k, cap, poly((9, 31), (9, 22), (11, 21), (13, 16), (15, 20), (18, 15), (20, 18), (23, 14), (26, 18), (28, 15), (31, 19), (34, 16), (35, 21), (37, 22), (37, 31)))
        shine(a, hair, hr[0], 14, 11); a.bars(hr[0], (12, 7, 1, 3), (18, 5, 1, 3), (25, 4, 1, 3)); a.bars(hr[2], (22, 9, 1, 3), (29, 9, 1, 4))
    elif p == 'player':
        a.bars(tp[2], (15, 37, 4, 2), (27, 37, 4, 2), (17, 39, 12, 1)); a.bars(WHITE, (19, 40, 1, 4), (26, 40, 1, 4))
        for y in range(38, 48): a.put(b & (Y == y) & (X >= 10 + (y - 38) * 2) & (X < 13 + (y - 38) * 2), (74, 48, 32))
        tuft = poly((20, 7), (25, 1), (28, 7))
        cap = (sup(23, 19.5, 16.8, 14, 2.5) & (Y < 24)) | tuft
        head, hair = skull(a, k, cap, poly((8, 31), (8, 23), (10, 21), (13, 19), (16, 18), (22, 17), (28, 15), (33, 14), (36, 17), (37, 21), (38, 23), (38, 31)))
        shine(a, hair, hr[0], 15, 10.5); a.bars(hr[0], (24, 4, 1, 3), (30, 9, 2, 1)); a.bars(hr[2], (20, 10, 1, 4), (27, 8, 1, 5))
    return a

L, R, W = 13, 29, 4  # the eyes: left edges and width
def eyes(a, top=20, h=6, glint=True, lid=None, sk=None):
    for x in (L, R):
        a.bars(EYE, (x, top, W, h))
        if glint: a.bars(GLINT, (x + 1, top + 1, 1, 2)); a.bars(GLOW, (x + 2, top + h - 2, 1, 1))
        if lid: a.bars(INK, (x - 1, top - 1, W + 2, 1))

def shut(a, y=24):
    for x in (L, R): a.bars(INK, (x - 1, y, W + 2, 1)); a.bars(INK, (x - 1, y - 1, 1, 1), (x + W, y - 1, 1, 1))

def happy(a, y=22):
    for x in (L, R): a.bars(INK, (x, y, W, 1), (x - 1, y + 1, 1, 2), (x + W, y + 1, 1, 2), (x, y + 1, 1, 1), (x + W - 1, y + 1, 1, 1))

BX = 0
def blush(a, c, y=27, w=4, h=1):
    a.bars(c, (9 + BX, y, w, h), (33 - BX, y, w, h))

LENS, FRAME = (251, 230, 210), (58, 42, 44)
# While somebody talks the mouth goes between wide ('talk'), half open and round, and they can blink in the middle of a
# word (chatter.ts mouthFor picks). These are on a second sheet, <who>-say.png: half, round, and wide with eyes shut.
SAYS = ['half', 'round', 'talkblink']
SAID = {'even': (((21, 30, 5, 2),), ((22, 29, 3, 3),)), 'warm': (((19, 28, 9, 1), (20, 29, 7, 1), (21, 30, 5, 1)), ((21, 28, 5, 1), (21, 29, 5, 3), (22, 32, 3, 1))),
        'soft': (((22, 30, 3, 1),), ((22, 29, 2, 3),)), 'wry': (((22, 29, 6, 1), (23, 30, 4, 1)), ((23, 29, 3, 3),)),
        'sharp': (((20, 29, 7, 2),), ((22, 29, 4, 3),)), 'tired': (((22, 30, 4, 1),), ((22, 30, 3, 2),))}
def say(a, mood, frame):
    a.bars(MOUTH, *SAID[mood][SAYS.index(frame)])
    if frame == 'half' and mood in ('warm', 'sharp', 'wry'): a.bars(TEETH, *{'warm': ((20, 28, 7, 1),), 'sharp': ((21, 29, 5, 1),), 'wry': ((23, 29, 4, 1),)}[mood])
def face(p, mood, frame, glasses=True):
    k = CREW[p]; a = elena_body(p) if p == 'elena' else body(p); talk, blink, part = frame in ('talk', 'talkblink'), frame in ('blink', 'talkblink'), frame in ('half', 'round'); c = k['blush']; sk = k['skin']
    global BX; BX = k.get('bx', 0)
    lip, ink, by = k.get('lip', LIP), k.get('brow', INK), k.get('by', 0)
    if k.get('glasses') and glasses:
        a.bars(LENS, (L - 1, 19, 7, 8), (R - 2, 19, 7, 8))
    def brow(*r):
        r = [(x, y + by, w, h) for x, y, w, h in r]
        a.bars(ink, *r)
        if k.get('thick'): a.bars(ink, *[(x, y - 1, w, h) for x, y, w, h in r])
    if mood == 'even':
        brow((13, 17, 4, 1), (29, 17, 4, 1)); shut(a) if blink else happy(a) if k.get('happy') else eyes(a, 21, 5, lid=True) if k.get('lid') else eyes(a); blush(a, c)
        if part: say(a, mood, frame)
        elif talk: a.bars(MOUTH, (21, 29, 5, 3)); a.bars(TONGUE, (22, 31, 3, 1))
        elif k['rest'] == 'smirk': a.bars(lip, (21, 30, 4, 1), (25, 29, 1, 1))
        elif k['rest'] == 'smile': a.bars(lip, (20, 29, 1, 1), (21, 30, 5, 1), (26, 29, 1, 1))
        elif k['rest'] == 'flat': a.bars(lip, (20, 30, 7, 1))
        else: a.bars(lip, (19, 28, 1, 1), (20, 29, 1, 1), (21, 30, 5, 1), (26, 29, 1, 1), (27, 28, 1, 1)); a.bars(TEETH, (20, 28, 7, 1), (21, 29, 5, 1))
    elif mood == 'warm':
        brow((13, 16, 4, 1), (12, 17, 1, 1), (29, 16, 4, 1), (33, 17, 1, 1)); happy(a); blush(a, c, 26, 4, 2)
        h = 5 if talk else 3
        if part: say(a, mood, frame)
        else: a.bars(MOUTH, (19, 28, 9, 1), (20, 29, 7, h - 2), (21, 27 + h, 5, 1)); a.bars(TEETH, (20, 28, 7, 1))
        if talk: a.bars(TONGUE, (21, 31, 5, 1))
    elif mood == 'soft':
        brow((12, 18, 2, 1), (14, 17, 3, 1), (29, 17, 3, 1), (32, 18, 2, 1))
        if blink: shut(a)
        else: eyes(a, 21, 5, lid=True); a.bars(GLINT, (L + 1, 22, 2, 1), (R + 1, 22, 2, 1))
        blush(a, c, 26, 4, 2)
        if part: say(a, mood, frame)
        elif talk: a.bars(MOUTH, (22, 29, 3, 2))
        else: a.bars(lip, (21, 30, 4, 1), (20, 29, 1, 1), (25, 29, 1, 1))
    elif mood == 'wry':
        brow((13, 18, 4, 1), (29, 16, 2, 1), (31, 15, 2, 1), (33, 16, 1, 1))
        if blink: shut(a)
        else:
            eyes(a); a.bars(sk[1], (L, 20, W, 2)); a.bars(INK, (L - 1, 22, W + 2, 1)); a.bars(GLINT, (L + 1, 23, 1, 1))
        blush(a, c)
        if part: say(a, mood, frame)
        elif talk: a.bars(MOUTH, (22, 29, 6, 1), (23, 30, 4, 2)); a.bars(TEETH, (23, 29, 4, 1))
        else: a.bars(lip, (21, 30, 4, 1), (25, 29, 2, 1), (27, 28, 1, 1))
    elif mood == 'sharp':
        brow((12, 17, 3, 1), (13, 18, 4, 1), (16, 19, 2, 1), (31, 17, 3, 1), (29, 18, 4, 1), (28, 19, 2, 1))
        if blink: shut(a, 25)
        else: eyes(a, 21, 5, glint=False); a.bars(GLINT, (L + 1, 22, 1, 1), (R + 1, 22, 1, 1)); a.bars(GLOW, (L + 2, 24, 1, 1), (R + 2, 24, 1, 1))
        if part: say(a, mood, frame)
        elif talk: a.bars(MOUTH, (20, 29, 7, 3)); a.bars(TEETH, (21, 29, 5, 1))
        else: a.bars(lip, (21, 29, 5, 1), (20, 30, 1, 1), (26, 30, 1, 1))
    elif mood == 'tired':
        brow((13, 18, 2, 1), (15, 17, 2, 1), (29, 17, 2, 1), (31, 18, 2, 1))
        if blink: shut(a, 25)
        else:
            eyes(a, 22, 4, glint=False); a.bars(INK, (L - 1, 22, W + 2, 1), (R - 1, 22, W + 2, 1)); a.bars(GLOW, (L + 1, 24, 1, 1), (R + 1, 24, 1, 1))
        a.bars(sk[2], (L, 27, W, 1), (R, 27, W, 1))
        if part: say(a, mood, frame)
        elif talk: a.bars(MOUTH, (22, 30, 4, 2))
        else: a.bars(lip, (21, 30, 2, 1), (23, 31, 2, 1), (25, 30, 1, 1))
    if k.get('glasses') and glasses:
        for x in (L - 2, R - 3):
            a.bars(FRAME, (x, 18, 9, 1), (x, 27, 9, 1), (x, 18, 1, 10), (x + 8, 18, 1, 10))
        a.bars(FRAME, (L + 6, 20, 7, 1), (8, 20, 3, 1), (R + 6, 20, 3, 1))
    if p != 'elena': a.a[:, 1:] = a.a[:, :-1].copy()  # Elena sits left to make room for her bun; the rest are centred
    return Image.fromarray(a.a)

def sheet(p, frames=None):
    im = Image.new('RGB', (S * 3, S * 6))
    for r, m in enumerate(MOODS):
        for c, f in enumerate(frames or FRAMES): im.paste(face(p, m, f), (c * S, r * S))
    return im

COPPER = dict(zip(hx('7ab458', '5a9438', '3a6824'), hx('e8a860', 'c4783a', '8a4820')))

def files():
    """Every picture this script owns, by path under public/art/ui."""
    out = {f'faces-crew/{p}.png': sheet(p) for p in CREW if p != 'player'}
    out.update({f'faces-crew/{p}-say.png': sheet(p, SAYS) for p in CREW if p != 'player'})
    for p in CREW:
        for name, f in (('smile', 'idle'), ('talk', 'talk')): out[f'portraits/portrait-{p}-{name}.png'] = face(p, 'even', f)
    for name, f in (('smile', 'idle'), ('talk', 'talk')):  # without glasses the still wears the copper hood (introPaint.ts)
        px = np.asarray(face('player', 'even', f, glasses=False)).copy(); was = px.copy()
        for a, b in COPPER.items(): px[(was == a).all(-1)] = b
        out[f'portraits/portrait-player-{name}-noglasses.png'] = Image.fromarray(px)
    out['priya-48.png'], out['priya-talk.png'] = face('priya', 'even', 'idle'), face('priya', 'even', 'talk')
    return out

if __name__ == '__main__':
    bad = 0
    for rel, im in files().items():
        f = f'{REPO}/public/art/ui/{rel}'
        if '--check' in sys.argv:
            if not (os.path.exists(f) and np.array_equal(np.asarray(Image.open(f).convert('RGB')), np.asarray(im))): bad += 1; print('DIFFERS', rel)
        else: os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f)
    print('checked' if '--check' in sys.argv else 'wrote', len(files()), 'files,', bad, 'differ'); sys.exit(bool(bad))
