"""Talk faces in the walking sprites' own style (22 Dec 2026). One 48x48 bust per frame, shown at 4x.

The rules come from the sprites (public/art/gen/sprites): a one-pixel dark brown outline, a light, a base and a shadow
tone per material, tall dark eyes with one white glint, a bar of blush, no whites of the eye. Mood is carried by brows,
lids, mouth and blush. Same sheet layout as anime_faces.py: 6 moods down, idle / talk / blink across.

    python3 tools/artkit/crew_faces.py            # writes public/art/ui/faces-crew/<id>.png
    python3 tools/artkit/crew_faces.py --check    # fails if a pixel differs
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

REPO = os.environ.get('CC_REPO', os.getcwd())
OUT = f'{REPO}/public/art/ui/faces-crew'
S = 48
MOODS = ['even', 'warm', 'soft', 'wry', 'sharp', 'tired']
FRAMES = ['idle', 'talk', 'blink']
INK, EYE, GLINT, GLOW = (59, 35, 24), (42, 24, 16), (255, 248, 228), (122, 78, 52)
LIP, MOUTH, TONGUE, TEETH = (154, 58, 48), (110, 36, 36), (214, 108, 100), (255, 244, 226)
Y, X = np.mgrid[0:S, 0:S]

CREW = {
    'elena': dict(skin=[(238, 188, 144), (224, 168, 120), (192, 136, 80)], hair=[(154, 106, 72), (106, 64, 48), (84, 50, 44)],
                  top=[(236, 196, 96), (216, 166, 58), (176, 132, 40)], blush=(232, 138, 120), wall=(240, 216, 144), floor=(222, 196, 126)),
}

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

def blush(a, c, y=27, w=4, h=1):
    a.bars(c, (9, y, w, h), (33, y, w, h))

def face(p, mood, frame):
    k = CREW[p]; a = elena_body(p); talk, blink = frame == 'talk', frame == 'blink'; c = k['blush']; sk = k['skin']
    if mood == 'even':
        a.bars(INK, (13, 17, 4, 1), (29, 17, 4, 1)); shut(a) if blink else eyes(a); blush(a, c)
        if talk: a.bars(MOUTH, (21, 29, 5, 3)); a.bars(TONGUE, (22, 31, 3, 1))
        else: a.bars(LIP, (21, 30, 4, 1), (25, 29, 1, 1))
    elif mood == 'warm':
        a.bars(INK, (13, 16, 4, 1), (12, 17, 1, 1), (29, 16, 4, 1), (33, 17, 1, 1)); happy(a); blush(a, c, 26, 4, 2)
        h = 5 if talk else 3
        a.bars(MOUTH, (19, 28, 9, 1), (20, 29, 7, h - 2), (21, 27 + h, 5, 1)); a.bars(TEETH, (20, 28, 7, 1))
        if talk: a.bars(TONGUE, (21, 31, 5, 1))
    elif mood == 'soft':
        a.bars(INK, (12, 18, 2, 1), (14, 17, 3, 1), (29, 17, 3, 1), (32, 18, 2, 1))
        if blink: shut(a)
        else: eyes(a, 21, 5, lid=True); a.bars(GLINT, (L + 1, 22, 2, 1), (R + 1, 22, 2, 1))
        blush(a, c, 26, 4, 2)
        if talk: a.bars(MOUTH, (22, 29, 3, 2))
        else: a.bars(LIP, (21, 30, 4, 1), (20, 29, 1, 1), (25, 29, 1, 1))
    elif mood == 'wry':
        a.bars(INK, (13, 18, 4, 1), (29, 16, 2, 1), (31, 15, 2, 1), (33, 16, 1, 1))
        if blink: shut(a)
        else:
            eyes(a); a.bars(sk[1], (L, 20, W, 2)); a.bars(INK, (L - 1, 22, W + 2, 1)); a.bars(GLINT, (L + 1, 23, 1, 1))
        blush(a, c)
        if talk: a.bars(MOUTH, (22, 29, 6, 1), (23, 30, 4, 2)); a.bars(TEETH, (23, 29, 4, 1))
        else: a.bars(LIP, (21, 30, 4, 1), (25, 29, 2, 1), (27, 28, 1, 1))
    elif mood == 'sharp':
        a.bars(INK, (12, 17, 3, 1), (13, 18, 4, 1), (16, 19, 2, 1), (31, 17, 3, 1), (29, 18, 4, 1), (28, 19, 2, 1))
        if blink: shut(a, 25)
        else: eyes(a, 21, 5, glint=False); a.bars(GLINT, (L + 1, 22, 1, 1), (R + 1, 22, 1, 1)); a.bars(GLOW, (L + 2, 24, 1, 1), (R + 2, 24, 1, 1))
        if talk: a.bars(MOUTH, (20, 29, 7, 3)); a.bars(TEETH, (21, 29, 5, 1))
        else: a.bars(LIP, (21, 29, 5, 1), (20, 30, 1, 1), (26, 30, 1, 1))
    elif mood == 'tired':
        a.bars(INK, (13, 18, 2, 1), (15, 17, 2, 1), (29, 17, 2, 1), (31, 18, 2, 1))
        if blink: shut(a, 25)
        else:
            eyes(a, 22, 4, glint=False); a.bars(INK, (L - 1, 22, W + 2, 1), (R - 1, 22, W + 2, 1)); a.bars(GLOW, (L + 1, 24, 1, 1), (R + 1, 24, 1, 1))
        a.bars(sk[2], (L, 27, W, 1), (R, 27, W, 1))
        if talk: a.bars(MOUTH, (22, 30, 4, 2))
        else: a.bars(LIP, (21, 30, 2, 1), (23, 31, 2, 1), (25, 30, 1, 1))
    return Image.fromarray(a.a)

def sheet(p):
    im = Image.new('RGB', (S * 3, S * 6))
    for r, m in enumerate(MOODS):
        for c, f in enumerate(FRAMES): im.paste(face(p, m, f), (c * S, r * S))
    return im

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); bad = 0
    for p in CREW:
        f = f'{OUT}/{p}.png'; im = sheet(p)
        if '--check' in sys.argv:
            same = os.path.exists(f) and np.array_equal(np.asarray(Image.open(f).convert('RGB')), np.asarray(im)); bad += not same; print(p, 'ok' if same else 'DIFFERS')
        else: im.save(f); print('wrote', f, im.size)
    sys.exit(bad)
