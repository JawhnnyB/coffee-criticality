"""The old walk and the new one, side by side, at the speed the game moves people (before-and-after.mp4).
    python3 docs/audit/2026-12-24-walking/clip.py OUT.mp4       needs ffmpeg and the sprites
"""
import math, os, subprocess, sys
from PIL import Image, ImageDraw
R = os.path.abspath(f'{os.path.dirname(os.path.abspath(__file__))}/../../..'); S = f'{R}/public/art/gen/sprites'
sys.path.insert(0, f'{R}/tools/roomkit')
from scenekit import GLYPH
WHO = ['player', 'mabel', 'holt', 'elena', 'tommy', 'priya', 'marcus', 'jordan']; W, H, FPS, SECS = 320, 180, 30, 18
old = {w: Image.open(f'{S}/{w}_walk4.png').convert('RGBA') for w in WHO}; new = {w: Image.open(f'{S}/{w}_move.png').convert('RGBA') for w in WHO}
def words(d, x, y, t, c):
    for ch in t.upper():
        for i, b in enumerate(GLYPH.get(ch, GLYPH[' '])):
            if b == '1': d.point((x + i % 3, y + i // 3), c)
        x += 4
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=1280:720:flags=neighbor', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[1]], stdin=subprocess.PIPE)
def standing(i, t):
    blink = (t + i * .83) % 3.4 < .13; breath = ((t + i * .9) / 3.3) % 1 < .46; return 1 if blink else 0 if breath else 5
for f in range(FPS * SECS):
    t = f / FPS; walk = t < 12; side = t < 6; gone = 70 * min(t, 12) if side or walk else 840; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); phase = 8 * t
    for k, y0 in enumerate((0, 90)):
        for x in range(-32, W + 32, 16):                        # the floor goes by at the speed of a walk
            for r in range(9):
                ox = x - (gone % 32 if side else 0); oy = y0 + r * 16 - (0 if side else (gone if walk else 840) % 32); a = ((x // 16) + r) % 2; yy0, yy1 = max(y0, int(oy)), min(y0 + 89, int(oy) + 15)
                if yy1 >= yy0: d.rectangle([int(ox), yy0, int(ox) + 15, yy1], fill='#d8c4a0' if a else '#c8b088')
        for i, w in enumerate(WHO):
            x = 6 + i * 39; row = 1 if side else 0
            if k == 0: c, r = (int(phase) % 4 if walk else 0), (row if walk else 0); s = old[w]
            else: c, r = ((int((phase + 3) * 2) % 8), row) if walk else (standing(i, t), 3); s = new[w]
            d.ellipse([x + 10, y0 + 80, x + 22, y0 + 84], fill='#a08a6a'); q = s.crop((c * 32, r * 64, c * 32 + 32, r * 64 + 64)); im.paste(q, (x, y0 + 19), q)
        d.rectangle([4, y0 + 4, 4 + 4 * len(('BEFORE', 'AFTER')[k]) + 4, y0 + 12], fill='#3b2318'); words(d, 7, y0 + 6, ('BEFORE', 'AFTER')[k], '#f3e6d0')
    p.stdin.write(im.tobytes())
p.stdin.close(); p.wait()
