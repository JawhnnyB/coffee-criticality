"""Eight intro tableaux, 320x180 native. Real room art (no characters) + the in-game A6 sprites + a few story props."""
import os, sys
REPO = os.environ.get('CC_REPO', os.getcwd())
os.environ.setdefault('CONTENT_TS', f'{REPO}/src/game/content.ts')
os.environ.setdefault('ROOMS_OUT', './out/rooms')
sys.path.insert(0, f'{REPO}/tools/roomkit')
from kit import *
import render_rooms as rr
from PIL import Image
SPR = os.environ.get('CC_SPRITES', f'{REPO}/public/art/gen/sprites')
OUT = os.environ.get('UI_OUT', './out/ui')
os.makedirs(OUT, exist_ok=True)

_cache = {}
def _hx(h): return tuple(int(h[k:k+2], 16) for k in (1, 3, 5))
def _shade(c, k): return tuple(max(0, min(255, int(v * k + 0.5))) for v in c)
def tint_player(im, hoodie='#c4783a', hair=('#7a4a2a', '#9a6238', '#573320'), glasses=True):
    """pixel.ts recolorA6, key for key. Defaults = artSpec DEFAULT_PLAYER_LOOK (copper hoodie, brown hair, glasses)."""
    hood = _hx(hoodie); base, light, dark = (_hx(h) for h in hair)
    step = tuple(int((a + b) / 2 + 0.5) for a, b in zip(base, dark))
    swap = {(0x5a, 0x94, 0x38): hood, (0x3a, 0x68, 0x24): _shade(hood, .72), (0x98, 0xc8, 0x60): _shade(hood, 1.22),
            (0x7a, 0x40, 0x28): base, (0xc4, 0x78, 0x40): light, (0x6a, 0x40, 0x28): step,
            (0x4e, 0x28, 0x18): dark, (0x4a, 0x2c, 0x1c): dark, (0x4a, 0x2c, 0x18): dark}
    if not glasses: swap.update({(0x3a, 0x2a, 0x2c): (0xf5, 0xc9, 0xa0), (0xfb, 0xe6, 0xd2): (0xf5, 0xc9, 0xa0)})
    im = im.copy(); px_ = im.load()
    for yy in range(im.height):
        for xx in range(im.width):
            r, g, b, a = px_[xx, yy]
            if a >= 8 and (r, g, b) in swap: px_[xx, yy] = swap[(r, g, b)] + (a,)
    return im
def spr(who, facing='down'):
    k = (who, facing)
    if k in _cache: return _cache[k]
    if facing == 'down': im = Image.open(f'{SPR}/{who}_idle_32.png').convert('RGBA')
    elif facing == 'sit': im = Image.open(f'{SPR}/{who}_sit.png').convert('RGBA')
    else:
        sh = Image.open(f'{SPR}/{who}_walk4.png').convert('RGBA')
        row = 2 if facing == 'up' else 1
        col = 1 if row == 1 else 0      # side views mid-stride, so the tableau has some life
        im = sh.crop((col*32, row*64, col*32+32, row*64+64))
        if facing == 'left': im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if who == 'player': im = tint_player(im)
    bb = im.getbbox(); im = im.crop(bb); _cache[k] = im; return im
def put(cv, who, facing, cx, feet):
    im = spr(who, facing)
    cv.ellipse_shadow(cx, feet-1, 6, 2, .32)
    cv.im.alpha_composite(im, (cx - im.width//2, feet - im.height))
def crop(cv, x, y, w=320, h=180, fill='#3b2318'):
    out = Cv(w, h, hx(fill)+(255,))
    out.im.alpha_composite(cv.im.crop((x, y, x+w, y+h)) if x >= 0 and y >= 0 else cv.im.crop((x, y, x+w, y+h)), (0, 0))
    return out

def padlock(cv, x, y):
    cv.r(x+1, y, 4, 1, OL); cv.r(x, y+1, 1, 3, OL); cv.r(x+5, y+1, 1, 3, OL)           # shackle
    cv.r(x-1, y+3, 8, 6, OL); cv.r(x, y+4, 6, 4, hx('#e0b030')); cv.r(x, y+4, 6, 1, hx('#f4d060')); cv.px(x+3, y+6, OL)
def tag(cv, x, y):
    cv.r(x+2, y-6, 1, 6, OL)                                                              # string
    cv.r(x-1, y, 9, 12, OL); cv.r(x, y+1, 7, 10, hx('#f4ecd8')); cv.r(x, y+1, 7, 3, hx('#c04a38'))
    cv.r(x+1, y+6, 5, 1, hx('#8a7a6a')); cv.r(x+1, y+8, 4, 1, hx('#8a7a6a'))
# 3x5 caps, the same font as tools/roomkit/scenekit.py. Signs are stamped, never painted by a model.
_GLYPH = {
    'A': "010101111101101", 'C': "011100100100011", 'E': "111100110100111", 'I': "111010010010111",
    'N': "101111111111101", 'R': "110101110101101", 'S': "011100010001110", 'V': "101101101101010",
    ' ': "000000000000000",
}
def letters(cv, x, y, s, col):
    c = hx(col) if isinstance(col, str) else col
    for ch in s.upper():
        g = _GLYPH.get(ch, _GLYPH[' '])
        for i, bit in enumerate(g):
            if bit == '1': cv.px(x + (i % 3), y + (i // 3), c)
        x += 4
def service_card(cv, x, y):
    """A small card hung on a valve stem. Two lines, 3×5 font. No wider than 32."""
    # SERVICE is 7 glyphs at a 4px step: 4*6+3 = 27. The card is 31 wide.
    w, h = 31, 15
    cv.r(x, y, w, h, OL)
    cv.r(x + 1, y + 1, w - 2, h - 2, hx('#f4ecd8'))
    cv.r(x + 1, y + 1, w - 2, 2, hx('#c04a38'))
    letters(cv, x + 12, y + 4, 'IN', '#3b2318')
    letters(cv, x + 2, y + 9, 'SERVICE', '#3b2318')
def hard_hat(cv, x, y):
    """A yellow hard hat hanging from a peg."""
    cv.r(x, y+5, 12, 3, OL); cv.r(x+1, y+6, 10, 1, hx('#f4d060'))
    cv.r(x+2, y+1, 8, 6, OL); cv.r(x+3, y+2, 6, 4, hx('#e0b030')); cv.r(x+3, y+2, 6, 1, hx('#f4d060'))
    cv.r(x+5, y, 2, 2, hx('#e0b030'))
def pencil(cv, x, y):
    cv.r(x, y, 12, 2, OL); cv.r(x, y, 2, 2, hx('#c4783a')); cv.r(x+2, y, 7, 2, hx('#e0b030'))
    cv.r(x+9, y, 2, 2, hx('#f4ecd8')); cv.px(x+11, y, OL)
def pin(cv, x, y):
    """A bowling pin. No letters."""
    cv.r(x+2, y, 2, 2, OL); cv.r(x+1, y+2, 4, 3, hx('#f4ecd8')); cv.r(x+2, y+2, 2, 1, hx('#c04a38'))
    cv.r(x, y+5, 6, 6, OL); cv.r(x+1, y+6, 4, 4, hx('#f4ecd8')); cv.r(x+1, y+6, 4, 1, hx('#fff8ec'))
def ball(cv, x, y):
    cv.d.ellipse([x, y, x+7, y+7], fill=OL); cv.d.ellipse([x+1, y+1, x+6, y+6], fill=hx('#3a6a8a'))
    cv.px(x+3, y+2, hx('#f4ecd8'))
def predawn(cv):
    """The lot before sunrise: the sky goes blue, the ground keeps a little of the day, a thin dawn band."""
    im = cv.im; px = im.load(); sky = (36, 52, 84); warm = hx('#e0a850')
    for y in range(im.height):
        k = 0.62 if y < 30 else (0.34 if y < 120 else 0.2)
        for x in range(im.width):
            r, g, b, a = px[x, y]
            px[x, y] = (int(r * (1 - k) + sky[0] * k), int(g * (1 - k) + sky[1] * k), int(b * (1 - k) + sky[2] * k), a)
    cv.d = __import__('PIL.ImageDraw', fromlist=['ImageDraw']).Draw(cv.im)
    cv.r(0, 28, cv.w, 1, warm); cv.r(0, 29, cv.w, 1, hx('#c4783a'))
def ajar(cv):
    """The control door, open, with the lit board in the gap. Room coordinates, before the crop."""
    x, y = 160, 0
    cv.r(x, y, 64, 18, OL); cv.r(x+1, y+1, 62, 15, hx('#6a4a32'))
    cv.r(x+2, y+2, 10, 13, hx('#3a2818')); cv.r(x+4, y+6, 3, 3, hx('#c9a227'))
    cv.r(x+14, y+2, 38, 13, hx('#1c2830'))
    for i in range(5):
        col = '#e8c450' if i == 0 else ('#8cb094' if i % 2 == 0 else '#3d5c44')
        cv.r(x+18+i*7, y+6, 4, 4, hx(col))
    cv.r(x+54, y+2, 8, 13, hx('#3a2818'))
def gauge(cv, x, y, ang):
    import math
    cv.d.ellipse([x-6, y-6, x+6, y+6], fill=OL); cv.d.ellipse([x-5, y-5, x+5, y+5], fill=hx('#f4ecd8'))
    cv.r(x-3, y+2, 7, 1, hx('#8a7a6a'))
    cv.d.line([(x, y), (x+int(math.cos(ang)*4), y+int(math.sin(ang)*4))], fill=hx('#a82a3a'))
    cv.r(x-2, y+6, 5, 3, OL); cv.r(x-1, y+6, 3, 2, hx('#7a828e'))
def seat(cv, x, y):    # child seat on the asphalt
    cv.shadow_rect(x-2, y+10, 18, 3, .3) if hasattr(cv, 'shadow_rect') else None
    cv.r(x, y+2, 14, 10, OL); cv.r(x+1, y+3, 12, 8, hx('#4a86c8')); cv.r(x+1, y+3, 12, 2, hx('#7aa8dc'))
    cv.r(x+2, y-3, 10, 6, OL); cv.r(x+3, y-2, 8, 5, hx('#4a86c8')); cv.r(x+3, y-2, 8, 1, hx('#7aa8dc'))
    cv.r(x+4, y+4, 1, 5, hx('#e8d070')); cv.r(x+9, y+4, 1, 5, hx('#e8d070')); cv.r(x+6, y+8, 3, 2, hx('#f4ecd8'))
def rear_window(cv, x, y, w, h):
    """A window cut into the van, and the child seat seen through it. The seat stays inside the frame."""
    cv.r(x, y, w, h, OL)
    cv.r(x + 1, y + 1, w - 2, h - 2, hx('#243240'))
    cv.r(x + 1, y + 1, w - 2, 1, hx('#9bb4c4'))
    cv.r(x + w // 2, y + 1, 1, h - 2, OL)
    sx, sy = x + 5, y + 3
    cv.r(sx, sy, 10, 6, OL)
    cv.r(sx + 1, sy + 1, 8, 4, hx('#4a86c8'))
    cv.r(sx + 1, sy + 1, 8, 1, hx('#7aa8dc'))
    cv.r(sx + 2, sy + 2, 1, 3, hx('#e8d070'))
    cv.r(sx + 6, sy + 2, 1, 3, hx('#e8d070'))
    cv.r(sx + 4, sy + 4, 2, 1, hx('#f4ecd8'))
def cup(cv, x, y):
    cv.r(x, y, 7, 6, OL); cv.r(x+1, y+1, 5, 4, hx('#f4ecd8')); cv.r(x+7, y+1, 2, 3, OL); cv.px(x+8, y+2, hx('#f4ecd8'))
    cv.r(x+1, y+1, 5, 1, hx('#7a4a2a'))
    cv.px(x+2, y-3, hx('#f4ecd8')); cv.px(x+3, y-4, hx('#f4ecd8')); cv.px(x+4, y-6, hx('#f4ecd8'))
def sheet(cv, x, y):   # clipboard / sheet in hand
    cv.r(x, y, 7, 9, OL); cv.r(x+1, y+1, 5, 7, hx('#f4ecd8')); cv.r(x+2, y+3, 3, 1, hx('#8a7a6a')); cv.r(x+2, y+5, 3, 1, hx('#8a7a6a')); cv.r(x+2, y-1, 3, 2, OL)
def hooks(cv, x, y):
    """Two pegs: the empty coat hook, and a yellow hard hat on the other one."""
    cv.r(x, y, 40, 16, OL); cv.r(x+1, y+1, 38, 14, hx('#8a5a38')); cv.r(x+1, y+1, 38, 2, hx('#a8703a'))
    for i in range(2):
        hx_ = x + 10 + i * 18
        cv.r(hx_, y+3, 2, 3, OL); cv.px(hx_, y+3, hx('#d8c8a0'))
    hard_hat(cv, x + 24, y + 6)

def scene_core():
    cv = load_room('reactor')
    put(cv, 'priya', 'right', 148, 178); sheet(cv, 158, 150)
    put(cv, 'player', 'left', 230, 180)
    return crop(cv, 16, 44)
def scene_core_alone():
    """The cold open (introPaint.ts BEAT_SCENE): nobody speaks yet. The player alone at the rail, back to us, looking
    up at the vessel. Priya meets you here later, in scene_core."""
    cv = load_room('reactor')
    put(cv, 'player', 'up', 184, 180)
    return crop(cv, 16, 44)
def candy_cafe(people):
    """The painted cafe (tools/roomkit/cafe_candy.py) as the game draws it: shell, stamps and people by their feet,
    the pendants last, then the room's shade and light. people: (who, facing, cx, feet)."""
    import json
    from PIL import ImageChops
    base = f'{REPO}/public/art/rooms/cafe'
    atlas = Image.open(f'{base}/candy.png').convert('RGBA')
    meta = json.load(open(f'{base}/candy.json'))
    cv = Cv(320, 256)
    cv.im.alpha_composite(atlas.crop((0, 0, 320, 256)), (0, 0))
    items = [(m['foot'], 0, m) for m in meta] + [(p[3], 1, p) for p in people]
    for foot, kind, it in sorted(items, key=lambda t: (t[0], t[1])):
        if kind == 0:
            cv.im.alpha_composite(atlas.crop((it['sx'], it['sy'], it['sx'] + it['sw'], it['sy'] + it['sh'])), (it['x'], it['y']))
        else:
            put(cv, it[0], it[1], it[2], it[3])
    shade = Image.open(f'{base}/candy-shade.png').convert('RGB')
    sys.path.insert(0, f'{REPO}/tools/roomkit')
    import cafe_candy
    rgb = cafe_candy.daylight_light(ImageChops.multiply(cv.im.convert('RGB'), shade), base)
    cv.im = rgb.convert('RGBA'); cv.d = __import__('PIL.ImageDraw', fromlist=['ImageDraw']).Draw(cv.im)
    return cv

def _opaque(im, fill=(0x16, 0x11, 0x0d, 255)):
    bg = Image.new('RGBA', im.size, fill)
    bg.alpha_composite(im)
    return bg

def load_room(rid):
    """The settled room: shell, the corridor runner, stamps, then shade and light."""
    import json
    from PIL import ImageChops, ImageDraw
    base = f'{REPO}/public/art/rooms/{rid}'
    name = 'candy' if os.path.exists(f'{base}/candy.json') else 'atlas'
    raw = json.load(open(f'{base}/{name}.json'))
    if isinstance(raw, dict):
        W, H, stamps = raw['w'], raw['h'], raw['stamps']
    else:
        stamps = raw
        W = min(s['sx'] for s in stamps)
        H = Image.open(f'{base}/{name}.png').height
    atlas = Image.open(f'{base}/{name}.png').convert('RGBA')
    cv = Cv(W, H, (0x16, 0x11, 0x0d, 255))
    cv.im.alpha_composite(atlas.crop((0, 0, W, H)), (0, 0))
    if rid == 'corridor':
        _runner(cv, W, H)
    for s in sorted(stamps, key=lambda s: s.get('foot', 0)):
        piece = atlas.crop((s['sx'], s['sy'], s['sx'] + s['sw'], s['sy'] + s['sh']))
        cv.im.alpha_composite(piece, (s['x'], s['y']))
    shade_p = f'{base}/candy-shade.png'
    if os.path.exists(shade_p):
        shade = Image.open(shade_p).convert('RGB')
        rgb = ImageChops.multiply(cv.im.convert('RGB'), shade)
        for fn, col, amt in (('candy-lamps.png', None, 0.45), ('candy-window.png', (255, 236, 196), 0.55)):
            path = f'{base}/{fn}'
            if not os.path.exists(path):
                continue
            im = Image.open(path).convert('RGBA')
            src = im.convert('RGB') if col is None else Image.new('RGB', (W, H), col)
            mask = im.split()[3].point(lambda v, a=amt: int(round(v * a)))
            layer = Image.new('RGB', (W, H))
            layer.paste(src, (0, 0), mask)
            rgb = ImageChops.screen(rgb, layer)
        cv.im = rgb.convert('RGBA')
    cv.im = _opaque(cv.im)
    cv.d = ImageDraw.Draw(cv.im)
    return cv

def _runner(cv, W, H):
    """The code runner, under the furniture."""
    band = 28
    mid_x, mid_y = round(W / 2), round(H / 2)
    def strip(x, y, w, h, along):
        cv.r(x, y, w, h, OL)
        cv.r(x + 1, y + 1, w - 2, h - 2, hx('#f3e6d0'))
        cv.r(x + 3, y + 3, w - 6, h - 6, hx('#783028'))
        if along == 'x':
            cv.r(x + 3, y + 5, w - 6, 1, hx('#b85c4a'))
            cv.r(x + 3, y + h - 6, w - 6, 1, hx('#b85c4a'))
        else:
            cv.r(x + 5, y + 3, 1, h - 6, hx('#b85c4a'))
            cv.r(x + w - 6, y + 3, 1, h - 6, hx('#b85c4a'))
    strip(mid_x - band // 2, 50, band, H - 50 - 26, 'y')
    strip(8, mid_y - band // 2, W - 16, band, 'x')
    cv.r(mid_x - band // 2 + 3, mid_y - band // 2 + 3, band - 6, band - 6, hx('#783028'))
    cv.r(mid_x - 1, mid_y - 3, 3, 1, hx('#f3e6d0'))
    cv.r(mid_x - 2, mid_y - 2, 5, 1, hx('#f3e6d0'))
    cv.r(mid_x - 3, mid_y - 1, 7, 1, hx('#f3e6d0'))
    cv.r(mid_x - 2, mid_y, 5, 1, hx('#f3e6d0'))
    cv.r(mid_x - 1, mid_y + 1, 3, 1, hx('#f3e6d0'))

def scene_cafe():
    # Mabel in her armchair, you coming in past the little table.
    cv = candy_cafe([('mabel', 'sit', 160, 190), ('player', 'right', 124, 198)])
    return crop(cv, 0, 28)
def scene_lot():
    cv = load_room('gate')
    # Rear of the van (the cab window is the one on the right). The seat is inside the glass.
    rear_window(cv, 264, 233, 22, 11)
    put(cv, 'elena', 'left', 392, 286)
    put(cv, 'player', 'right', 330, 296)
    out = crop(cv, 214, 196)
    predawn(out)
    return out
def scene_wing():
    cv = load_room('maintenance')
    # On the stem, under the hand wheel. The padlock stays beside it, clear of both people.
    cv.r(121, 143, 1, 3, OL)
    service_card(cv, 106, 146)
    padlock(cv, 146, 148)
    put(cv, 'tommy', 'left', 168, 174)
    put(cv, 'player', 'right', 88, 156)
    return crop(cv, 16, 64)
def scene_bench():
    cv = load_room('engineering')
    # The wall gauge reads lower (needle down). The one under his hand reads higher.
    gauge(cv, 250, 72, 1.15)
    put(cv, 'marcus', 'down', 232, 166)
    put(cv, 'player', 'right', 180, 170)
    gauge(cv, 218, 148, -1.05)
    pencil(cv, 206, 154)
    return crop(cv, 30, 56)
def scene_break():
    cv = load_room('breakroom')
    pin(cv, 46, 150); ball(cv, 36, 158)
    put(cv, 'jordan', 'left', 98, 170)
    put(cv, 'player', 'left', 140, 178)
    return crop(cv, -16, 52)
def scene_control(boss='holt'):
    cv = load_room('control')
    # Board A's name plate. One stamped letter, on the board he means.
    cv.r(68, 82, 11, 9, OL); cv.r(69, 83, 9, 7, hx('#1a2428')); letters(cv, 71, 84, 'A', '#e8c450')
    put(cv, boss, 'down', 182, 176)
    put(cv, 'player', 'up', 150, 196)
    return crop(cv, 16, 56)
def scene_threshold():
    cv = load_room('corridor')
    hooks(cv, 98, 22)
    ajar(cv)
    put(cv, 'player', 'up', 186, 78)
    return crop(cv, 32, 0)
SCENES = [('core', scene_core), ('core-alone', scene_core_alone), ('cafe', scene_cafe), ('lot', scene_lot), ('wing', scene_wing), ('bench', scene_bench), ('break', scene_break), ('control', scene_control), ('control-colt', lambda: scene_control('colt')), ('threshold', scene_threshold)]

def _mode_down(im, tw, th):
    """One output pixel is the colour that fills most of its source cell. Not a blur."""
    im = im.convert('RGBA')
    W, H = im.size
    src = im.load()
    out = Image.new('RGBA', (tw, th))
    dst = out.load()
    for oy in range(th):
        y0 = oy * H // th
        y1 = max(y0 + 1, (oy + 1) * H // th)
        for ox in range(tw):
            x0 = ox * W // tw
            x1 = max(x0 + 1, (ox + 1) * W // tw)
            counts = {}
            for y in range(y0, y1):
                for x in range(x0, x1):
                    p = src[x, y]
                    counts[p] = counts.get(p, 0) + 1
            dst[ox, oy] = max(counts, key=counts.get)
    return out

def _still_crop(im, rid, tw, th):
    """Crop to the still's aspect. The lot keeps the van in frame."""
    W, H = im.size
    crop_h = int(round(W * th / tw))
    if crop_h <= H:
        y0 = max(0, (H - crop_h) // 5)
        return im.crop((0, y0, W, y0 + crop_h))
    crop_w = int(round(H * tw / th))
    x0 = 180 if rid == 'gate' else max(0, (W - crop_w) // 2)
    x0 = min(x0, max(0, W - crop_w))
    return im.crop((x0, 0, x0 + crop_w, H))

# A Look is a 320×180 window of the room's own pixels. Never a resample.
LOOK_W, LOOK_H = 320, 180
# Elena's van, the stamp in public/art/rooms/gate/atlas.json.
VAN = (256, 228, 97, 46)
# Break-room plaster. The room is 288 wide, so the Look pads with this, not a scale.
BREAK_WALL = (0xE7, 0xDC, 0xC8, 255)

def _look_origin(W, H, rid):
    if rid == 'gate':
        vx, vy, vw, vh = VAN
        x0 = vx + vw // 2 - LOOK_W // 2
        y0 = vy + vh // 2 - LOOK_H // 2
    else:
        x0 = (W - LOOK_W) // 2
        # The break room's CORE plate is the door strip at y 0. A //5 crop cuts its frame.
        y0 = 0 if rid == 'breakroom' else (H - LOOK_H) // 5
    x0 = max(0, min(x0, W - min(LOOK_W, W)))
    y0 = max(0, min(y0, H - min(LOOK_H, H)))
    return x0, y0

def _look(im, rid):
    """320×180, one room pixel per still pixel. The break room is padded, not scaled."""
    W, H = im.size
    x0, y0 = _look_origin(W, H, rid)
    cw, ch = min(LOOK_W, W), min(LOOK_H, H)
    crop = im.crop((x0, y0, x0 + cw, y0 + ch))
    if crop.size == (LOOK_W, LOOK_H):
        return crop
    canvas = Image.new('RGBA', (LOOK_W, LOOK_H), BREAK_WALL)
    canvas.paste(crop, ((LOOK_W - cw) // 2, (LOOK_H - ch) // 2))
    return canvas

def bake_stills(dest):
    """48×32 cards, 80×48 plates for the two rooms that still use them, and 320×180 Looks.
    A Look is a native crop. No blur, no faces, no resample."""
    os.makedirs(dest, exist_ok=True)
    rooms = ['cafe', 'parlor', 'corridor', 'control', 'engineering', 'breakroom', 'reactor', 'maintenance', 'gate']
    # The café, corridor, control, engineering, break room and lot cards use glimpses.
    # Only the reactor and maintenance cards still use an 80×48 plate.
    plates = {'reactor', 'maintenance'}
    for rid in rooms:
        cv = load_room(rid)
        plate_im = _still_crop(cv.im, rid, 80, 48)
        still = _mode_down(plate_im, 80, 48)
        _mode_down(still, 48, 32).save(f'{dest}/glimpse_{rid}.png')
        if rid in plates:
            still.save(f'{dest}/{rid}_plate.png')
        if rid == 'parlor':
            print('still glimpse_parlor', still.size)
            continue
        look = _look(cv.im, rid)
        if look.size != (LOOK_W, LOOK_H):
            raise SystemExit(f'look {rid} {look.size}')
        look.save(f'{dest}/look_{rid}.png')
        print('still', rid, 'look', look.size)
    return rooms

if __name__ == '__main__':
    args = sys.argv[1:]
    if '--stills' in args:
        bake_stills(os.environ.get('STILLS_OUT', f'{REPO}/public/art/gen/stills'))
        args = [a for a in args if a != '--stills']
    want = args or [n for n, _ in SCENES]
    for n, f in SCENES:
        if n not in want: continue
        cv = f()
        if cv is None: print('skip', n); continue
        flat = _opaque(cv.im)
        flat.save(f'{OUT}/scene-{n}.png')
        print('ok', n, flat.width, flat.height)
