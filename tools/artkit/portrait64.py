"""PROTOTYPE (28 Nov 2026, for the owner to judge): 64x64 talk portraits aiming at a warm, Stardew-like bar.

What changes from cast.py's 48x48 A-series:
  - each face is built for the person (age, jaw, nose, brows), not one template with a hair swap;
  - skin, hair and cloth are lit as forms (light from the top-left) in 4-5 hue-shifted steps, outlined in a dark
    shade of their own colour rather than one brown;
  - eyes have whites, a coloured iris, a lid line and a highlight; brows and mouth carry the mood;
  - five moods per person, matching the moods the dialogue already tags lines with (warm, even, wry, soft, tired).

    python3 tools/artkit/portrait64.py            # writes /tmp/portrait64/*.png and a comparison sheet
"""
import os, math
import numpy as np
from PIL import Image

OUT = os.environ.get('P64_OUT', '/tmp/portrait64')
S = 64

def hx(c):
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

class L:
    """One layer: RGBA pixels, drawn with a few primitives."""
    def __init__(s):
        s.a = np.zeros((S, S, 4), dtype=np.uint8)
    def px(s, x, y, c, a=255):
        if 0 <= x < S and 0 <= y < S: s.a[y, x] = (*hx(c), a)
    def r(s, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w): s.px(xx, yy, c)
    def mask_ellipse(s, cx, cy, rx, ry):
        yy, xx = np.mgrid[0:S, 0:S]
        return ((xx + .5 - cx) / rx) ** 2 + ((yy + .5 - cy) / ry) ** 2 <= 1
    def fill(s, m, c):
        s.a[m] = (*hx(c), 255)
    def shade(s, m, cx, cy, rx, ry, ramp, light=(-.55, -.62, .56), cuts=(-.05, .28, .55, .8)):
        """Light a filled mask as if it were a rounded form: ramp is dark to light."""
        yy, xx = np.mgrid[0:S, 0:S]
        nx = np.clip((xx + .5 - cx) / rx, -1, 1); ny = np.clip((yy + .5 - cy) / ry, -1, 1)
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        lv = np.array(light) / np.linalg.norm(light)
        i = nx * lv[0] + ny * lv[1] + nz * lv[2]
        idx = np.zeros_like(i, dtype=int)
        for k, t in enumerate(cuts): idx[i > t] = k + 1
        idx = np.clip(idx, 0, len(ramp) - 1)
        for k, c in enumerate(ramp):
            sel = m & (idx == k)
            s.a[sel] = (*hx(c), 255)
    def poly_mask(s, pts):
        from PIL import ImageDraw
        im = Image.new('L', (S, S), 0); ImageDraw.Draw(im).polygon(pts, fill=255)
        return np.asarray(im) > 0
    def outline(s, c):
        """A 1px outline round the layer's shape, in a dark shade of its own colour."""
        al = s.a[..., 3] > 0
        edge = np.zeros_like(al)
        edge[1:, :] |= al[:-1, :] & ~al[1:, :]; edge[:-1, :] |= al[1:, :] & ~al[:-1, :]
        edge[:, 1:] |= al[:, :-1] & ~al[:, 1:]; edge[:, :-1] |= al[:, 1:] & ~al[:, :-1]
        s.a[edge] = (*hx(c), 255)

def stack(*layers, bg=None):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    if bg: im.alpha_composite(bg)
    for l in layers: im.alpha_composite(Image.fromarray(l.a, 'RGBA'))
    return im

def backdrop(top, bottom):
    b = L()
    for y in range(S):
        t = y / (S - 1)
        c = tuple(round(hx(top)[i] * (1 - t) + hx(bottom)[i] * t) for i in range(3))
        k = 3 if y > 50 else 2 if y > 30 else 1 if y > 12 else 0
        c = tuple(round(hx(top)[i] + (hx(bottom)[i] - hx(top)[i]) * k / 3) for i in range(3))
        b.a[y, :] = (*c, 255)
    return Image.fromarray(b.a, 'RGBA')

# ---------------------------------------------------------------------------------------------------------------------
# Faces: eyes, brows and mouth by mood
# ---------------------------------------------------------------------------------------------------------------------
def eye(f, x, y, iris, lid, mood, side):
    """An eye 5 wide, 4 tall, at (x, y) = its top-left. side: -1 the near (left) eye, +1 the far one."""
    W_, PU, HI = '#fbf4ec', '#2a1c24', '#ffffff'
    if mood == 'warm':                      # smiling eyes: a closed, upturned arc with lashes
        f.px(x, y + 3, lid); f.r(x + 1, y + 2, 3, 1, lid); f.px(x + 4, y + 3, lid)
        f.px(x - 1 if side < 0 else x + 5, y + 3, lid)
        return
    f.r(x, y + 1, 5, 3, W_)
    f.r(x + 1, y + 1, 3, 3, iris); f.r(x + 2, y + 1, 1, 3, PU) if False else f.r(x + 2, y + 2, 1, 2, PU)
    f.px(x + 1, y + 1, HI)
    f.r(x, y, 5, 1, lid); f.px(x - 1 if side < 0 else x + 5, y + 1, lid)      # the lash line, flicked out
    if mood in ('soft', 'tired'):                   # lids lower
        f.r(x, y + 1, 5, 1, lid)
    if mood == 'tired': f.r(x + 1, y + 4, 3, 1, '#c88a78')
    f.px(x + 4, y + 3, W_)

def brows(f, lx, rx, y, col, mood):
    if mood == 'wry':
        f.r(lx, y + 1, 5, 1, col); f.px(lx + 4, y, col)
        f.r(rx, y - 1, 4, 1, col); f.px(rx - 1, y, col)          # one up
    elif mood in ('soft', 'tired'):
        f.r(lx, y + 1, 4, 1, col); f.px(lx + 4, y, col)          # inner ends up
        f.r(rx + 1, y + 1, 4, 1, col); f.px(rx, y, col)
    elif mood == 'warm':
        f.r(lx, y, 5, 1, col); f.px(lx, y + 1, col)
        f.r(rx, y, 5, 1, col); f.px(rx + 4, y + 1, col)
    else:
        f.r(lx, y + 1, 5, 1, col); f.r(rx, y + 1, 5, 1, col)

def mouth(f, x, y, mood, lip, dark):
    if mood == 'warm':      # open smile
        f.r(x, y, 7, 1, dark); f.r(x + 1, y + 1, 5, 1, '#fbf4ec'); f.r(x + 1, y + 2, 5, 1, lip); f.px(x - 1, y - 1, dark); f.px(x + 7, y - 1, dark)
        f.r(x + 2, y + 3, 3, 1, dark)
    elif mood == 'wry':     # half smile, one side up
        f.r(x + 1, y + 1, 4, 1, dark); f.px(x + 5, y, dark); f.px(x + 6, y - 1, dark)
    elif mood == 'soft':
        f.r(x + 1, y + 1, 5, 1, dark); f.px(x, y, dark); f.px(x + 6, y, dark)
    elif mood == 'tired':
        f.r(x + 1, y + 1, 5, 1, dark); f.px(x, y + 2, dark); f.px(x + 6, y + 2, dark)
    else:                   # even
        f.r(x + 1, y + 1, 5, 1, dark)
    if mood != 'warm': f.r(x + 2, y + 2, 3, 1, lip)

# ---------------------------------------------------------------------------------------------------------------------
# Mabel: seventy-odd, forty years on the floor, runs the cafe. Silver bun, reading glasses on a chain, a rust cardigan
# over a cream blouse. Warm, sharp eyes; laugh lines.
# ---------------------------------------------------------------------------------------------------------------------
MABEL = dict(
    skin=['#a86458', '#d08a70', '#e8aa88', '#f6c8a4', '#ffe0c4'],
    hair=['#7a7068', '#a49c94', '#c8c2ba', '#e4e0da', '#f8f6f2'],
    cardi=['#7a3220', '#9e4a2a', '#c4643c', '#dc8058', '#ec9c74'],
    blouse=['#c8b898', '#e4d8c0', '#f4ecdc', '#fffaf0'],
    iris='#4a7a98', lid='#5a3028', brow='#8a8078', lip='#d07868', mdark='#7a3a32',
    bg=('#f6dcc0', '#e8bc98'),
)

def mabel(mood='even'):
    P = MABEL
    body, neck, head, hb, hf, face, acc = L(), L(), L(), L(), L(), L(), L()
    # shoulders: a cardigan over a blouse, cut by the frame
    m = body.mask_ellipse(32, 64, 31, 20)
    body.shade(m, 30, 56, 30, 18, P['cardi'], cuts=(-.2, .15, .45, .75))
    v = body.poly_mask([(25, 44), (39, 44), (35, 64), (29, 64)])
    body.shade(v, 30, 54, 8, 12, P['blouse'], cuts=(0, .4, .75))
    for (x, y) in ((25, 46), (26, 48), (27, 50), (28, 52)): body.px(x, y, P['cardi'][1])
    for (x, y) in ((38, 46), (37, 48), (36, 50), (35, 52)): body.px(x, y, P['cardi'][0])
    for y in (52,): body.px(32, y, '#e0b030'); body.px(32, y + 1, '#a87a20')        # a button
    body.outline(P['cardi'][0])
    # neck
    nm = neck.poly_mask([(26, 39), (38, 39), (37, 46), (27, 46)])
    neck.fill(nm, P['skin'][3]); neck.r(27, 39, 11, 4, P['skin'][1])
    neck.outline(P['skin'][0])
    # hair behind, and the bun
    hb.shade(hb.mask_ellipse(32, 24, 16, 15), 31, 23, 16, 15, P['hair'])
    hb.shade(hb.mask_ellipse(33, 6, 8, 6.5), 32, 5, 8, 6.5, P['hair'])
    for (x0, y0, x1) in ((28, 4, 36), (27, 7, 35)):
        for x in range(x0, x1): hb.px(x, y0 + (x - x0) % 3 // 2, P['hair'][1])
    hb.outline(P['hair'][0])
    # head: a softer, longer face than the chibi
    hm = head.mask_ellipse(31.5, 27, 14, 15.5)
    hm &= ~head.poly_mask([(16, 35), (25, 44), (16, 44)]) & ~head.poly_mask([(47, 35), (38, 44), (47, 44)])
    sk = P['skin']
    head.shade(hm, 29, 24, 14, 16, [sk[1], sk[2], sk[3], sk[4]], cuts=(-.25, .08, .82))
    head.outline(P['skin'][0])
    # hair front: swept back from the face in soft waves
    fr = hf.poly_mask([(17, 23), (17, 16), (21, 11), (30, 9), (39, 10), (45, 15), (46, 23), (43, 18), (37, 15), (31, 14), (25, 16), (20, 21)])
    hf.shade(fr, 29, 15, 15, 8, P['hair'][1:], cuts=(-.2, .2, .6))
    for x in range(22, 44, 4): hf.px(x, 13 + (x // 4) % 2, P['hair'][1]); hf.px(x + 1, 12 + (x // 4) % 2, P['hair'][1])
    hf.outline(P['hair'][0])
    # the face
    eye(face, 22, 24, P['iris'], P['lid'], mood, -1); eye(face, 34, 24, P['iris'], P['lid'], mood, +1)
    brows(face, 22, 34, 20 if mood != 'warm' else 21, P['brow'], mood)
    face.px(30, 29, P['skin'][2]); face.px(30, 30, P['skin'][2]); face.r(29, 31, 2, 1, P['skin'][1])   # nose: a shadow and a nostril
    face.px(19, 25, P['skin'][2]); face.px(19, 27, P['skin'][2])                                    # laugh lines at the eyes
    face.px(41, 25, P['skin'][2]); face.px(41, 27, P['skin'][2])
    face.px(24, 33, P['skin'][2]); face.px(37, 33, P['skin'][2])                                    # smile lines
    face.r(21, 29, 3, 1, '#f4a494'); face.r(36, 29, 3, 1, '#f4a494')                                 # cheeks
    mouth(face, 27, 34, mood, P['lip'], P['mdark'])
    # reading glasses on a beaded chain, resting on the cardigan
    for i, (x, y) in enumerate(((24, 42), (23, 46), (23, 50), (24, 54), (39, 42), (40, 46), (40, 50), (39, 54))): acc.px(x, y, '#e0b030' if i % 2 else '#c8a040')
    for gx in (25, 32):
        acc.r(gx, 56, 6, 4, '#3a2a2c'); acc.r(gx + 1, 57, 4, 2, '#d8e8f0'); acc.px(gx + 1, 57, '#ffffff')
    acc.r(31, 57, 1, 1, '#3a2a2c')
    bg = backdrop(*P['bg'])
    return stack(body, neck, hb, head, hf, face, acc, bg=bg)

# ---------------------------------------------------------------------------------------------------------------------
# Holt: mid-fifties, runs the site, eats lunch at his desk, stands up when people come in. Grey at the temples, a
# careful side part, deep-set eyes, a long face; a grey suit, white shirt, the maroon tie.
# ---------------------------------------------------------------------------------------------------------------------
HOLT = dict(
    skin=['#9a5e4e', '#c4826a', '#dca084', '#eebc9c', '#f8d4b6'],
    hair=['#4a3a2c', '#6a5240', '#8a6e54', '#a88a6c', '#c4a888'],
    grey=['#8a8682', '#b0aca6', '#d0ccc6'],
    suit=['#2e3440', '#3e4654', '#525c6c', '#6a7586', '#8290a0'],
    shirt=['#b8bcc4', '#dce0e4', '#f4f6f8'],
    tie=['#4a1a22', '#6a2430', '#8a3240'],
    iris='#5a6a4a', lid='#4a2a24', brow='#5a4434', lip='#b8705e', mdark='#6a3430',
    bg=('#e0d4c0', '#bcae98'),
)

def holt(mood='even'):
    P = HOLT
    body, neck, head, hb, hf, face = L(), L(), L(), L(), L(), L()
    m = body.mask_ellipse(32, 65, 32, 21)
    body.shade(m, 30, 56, 30, 19, P['suit'], cuts=(-.2, .12, .42, .72))
    sh = body.poly_mask([(25, 44), (39, 44), (35, 64), (29, 64)])
    body.shade(sh, 31, 52, 8, 12, P['shirt'], cuts=(.1, .5))
    for (x, y) in ((24, 45), (25, 47), (26, 49), (27, 52), (28, 55)): body.px(x, y, P['suit'][0])    # lapels
    for (x, y) in ((40, 45), (39, 47), (38, 49), (37, 52), (36, 55)): body.px(x, y, P['suit'][0])
    t = body.poly_mask([(30, 46), (34, 46), (35, 58), (32, 62), (29, 58)])
    body.shade(t, 31, 52, 4, 8, P['tie'], cuts=(0, .5))
    body.r(30, 45, 4, 2, P['tie'][2])
    body.outline(P['suit'][0])
    nm = neck.poly_mask([(26, 39), (38, 39), (37, 46), (27, 46)])
    neck.fill(nm, P['skin'][3]); neck.r(27, 39, 11, 5, P['skin'][1])
    for ex in (17, 45):                                                                  # ears
        em = neck.mask_ellipse(ex + 1, 29, 2.5, 4)
        neck.fill(em, P['skin'][2]); neck.px(ex + 1, 29, P['skin'][1])
    neck.outline(P['skin'][0])
    hb.shade(hb.mask_ellipse(32, 22, 15, 13), 31, 21, 15, 13, P['hair'])
    for y in range(20, 30):                                                              # grey coming in at the sides
        for x in (17, 18, 46, 47):
            if hb.a[y, x, 3] and (x + y) % 2 == 0: hb.px(x, y, P['grey'][1] if x < 30 else P['grey'][0])
    hb.outline(P['hair'][0])
    hm = head.mask_ellipse(32, 27, 13, 16)
    hm &= ~head.poly_mask([(17, 34), (26, 45), (17, 45)]) & ~head.poly_mask([(47, 34), (38, 45), (47, 45)])
    sk = P['skin']
    head.shade(hm, 29, 24, 13, 16, [sk[1], sk[2], sk[3], sk[4]], cuts=(-.25, .08, .82))
    head.outline(P['skin'][0])
    # a careful side part, the left side combed over; grey at the temples
    fr = hf.poly_mask([(19, 23), (19, 15), (23, 10), (30, 8), (38, 9), (44, 13), (45, 20), (44, 23), (41, 16), (34, 13), (27, 14), (22, 18)])
    hf.shade(fr, 30, 14, 14, 8, P['hair'][1:], cuts=(-.2, .2, .6))
    for x in range(24, 43): hf.px(x, 12 + (x - 24) // 7, P['hair'][1]) if x % 3 == 0 else None
    hf.r(25, 10, 1, 4, P['hair'][0])                                                     # the part
    for (x, y) in ((20, 17), (21, 15), (43, 15), (44, 17)): hf.px(x, y, P['grey'][2])       # and grey at the temples
    hf.outline(P['hair'][0])
    eye(face, 23, 25, P['iris'], P['lid'], mood, -1); eye(face, 34, 25, P['iris'], P['lid'], mood, +1)
    for x in range(23, 28): face.px(x, 24, P['skin'][2])                                 # deep-set: shadow over the lid
    for x in range(34, 39): face.px(x, 24, P['skin'][2])
    brows(face, 22, 34, 21, P['brow'], mood)
    for (x, y) in ((22, 22), (27, 22), (34, 22), (39, 22)):                               # heavier brows than Mabel's
        if mood == 'even': face.px(x, y, P['brow'])
    face.r(30, 27, 1, 5, P['skin'][2]); face.r(29, 32, 2, 1, P['skin'][1])                # a longer nose
    face.r(27, 17, 7, 1, P['skin'][3]) if False else face.r(26, 18, 7, 1, P['skin'][2])  # a forehead line
    face.px(25, 34, P['skin'][2]); face.px(38, 34, P['skin'][2])
    face.r(28, 42, 6, 1, P['skin'][2])                                                    # the chin
    mouth(face, 27, 35, mood, P['lip'], P['mdark'])
    bg = backdrop(*P['bg'])
    return stack(body, neck, hb, head, hf, face, bg=bg)

MOODS = ['even', 'warm', 'wry', 'soft', 'tired']

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    z = 3
    old = {w: Image.open(f'public/art/ui/portraits/portrait-{w}-smile.png').convert('RGBA') for w in ('mabel', 'holt')}
    cell = S * z
    sheet = Image.new('RGB', (cell * 6 + 7 * 10, cell * 2 + 3 * 10 + 30), (40, 28, 20))
    for row, (who, fn) in enumerate((('mabel', mabel), ('holt', holt))):
        y = 10 + row * (cell + 10)
        o = old[who].resize((cell, cell), Image.NEAREST)
        sheet.paste(o.convert('RGB'), (10, y))
        for k, md in enumerate(MOODS):
            im = fn(md); im.save(f'{OUT}/{who}-{md}.png')
            sheet.paste(im.resize((cell, cell), Image.NEAREST).convert('RGB'), (10 + (k + 1) * (cell + 10), y))
    sheet.save(f'{OUT}/compare.png')
    print('wrote', OUT)
