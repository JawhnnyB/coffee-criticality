"""Turn the cream teaching diagrams into dark plant screens (22 Dec 2026). Exact colour swaps, so no shape moves.

The look is the 3D core's: near-black ground, light line work, and its ramp for heat: green coldest, blue, purple, red
hottest. In the plant loops colour still means temperature: the hot leg is red, the cold leg blue.

    python3 tools/artkit/dark_screens.py          # repaints public/art/gen/stills in place; safe to run twice
    python3 tools/artkit/dark_screens.py --check  # fails if a cream picture is left
"""
import os, re, sys
import numpy as np
from PIL import Image

REPO = os.environ.get('CC_REPO', os.getcwd())
DIR = f'{REPO}/public/art/gen/stills'
LINES = ('plate_assembly plate_barriers plate_comms plate_delayed plate_doppler plate_lototo plate_period plate_reactivity plate_shuffle plate_six '
         'plate_star plate_stop plate_verify plate_xenon peer term_D term_b2 term_fiss term_fq term_k term_kinf term_lap term_pellet term_pnl '
         'term_sa term_scatter').split()
LOOPS = [f'{a}_{b}' for a, bs in (('plate', 'pwr bwr pebble msr fhr msfr'), ('thumb', 'pwr bwr pebble msr')) for b in bs.split()]
CREAM = {'ecdcc4', 'f3e6d0', 'f4e8d0', 'efe0c8'}
SHARED = {'ecdcc4': '100c14', 'f3e6d0': '100c14', 'dcc8aa': '1d1724', 'e8d6ba': '1d1724'}
LINE_MAP = {**SHARED, '16110d': 'e2dacd', '1a1410': 'e2dacd', '3d5c66': '245cff', '6b8f71': '1eff46', 'c4783a': 'ff1e2d', 'c9a227': 'a032ff', '50a0be': '2f9dff'}
# The plant loops use the live drawing's own map, read from the game so the two cannot drift apart.
LOOP_MAP = dict(re.findall(r'"#(\w{6})": "#(\w{6})"', open(f'{REPO}/src/game/screenPalette.ts').read()))

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def swap(im, m):
    a = np.asarray(im).copy(); was = a.copy()
    for k, v in m.items(): a[(was == rgb(k)).all(-1)] = rgb(v)
    return Image.fromarray(a)

def ground(im):
    c = max(im.getcolors(1 << 20))[1]; return '%02x%02x%02x' % c

if __name__ == '__main__':
    left = []
    for names, m in ((LINES, LINE_MAP), (LOOPS, LOOP_MAP)):
        for n in names:
            f = f'{DIR}/{n}.png'; im = Image.open(f).convert('RGB')
            if ground(im) in CREAM:
                if '--check' in sys.argv: left.append(n)
                else: swap(im, m).save(f)
    print('cream left:', left or 'none'); sys.exit(bool(left))
