"""Thicker cuts of the game's three faces (the owner, 26 December 2026: "The font is still overall too thin in some places").

    python3 tools/artkit/thicker.py            # writes the faces the game loads
    python3 tools/artkit/thicker.py --out DIR  # somewhere else, to look first

These are pixel faces with strokes one pixel wide, and nobody shows them at the size they were drawn for, so on a normal
screen a stroke came out about a pixel and a half wide with soft edges. Every stroke here is widened by a part of one of
the face's own pixels, half to each side. The letters keep their widths, so no line on any screen moves.

Departure Mono is Helena Zhang's, under the SIL Open Font License, which allows this. A changed version carries its own
name (nameID 1), and the licence stays beside it in public/fonts.
"""
import os, sys
import pathops
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# source, how much wider and taller a stroke gets (in the face's own pixels), one of those pixels in font units, name, outputs
FACES = [
    ('tools/artkit/faces/departure-mono-400.woff2', .42, .22, None, 'CC Departure', ('public/fonts/cc-departure-500.woff2', 'public/fonts/cc-departure-500.woff')),
    ('tools/artkit/faces/CCPixel5x7.ttf', .45, .3, None, 'CCPixel5x7 Thick', ('public/art/ui/CCPixel5x7-thick.ttf',)),
    ('tools/artkit/faces/CCPixel3x5.ttf', .25, .15, None, 'CCPixel3x5 Thick', ('public/art/ui/CCPixel3x5-thick.ttf',)),
]

def grid(font):
    """The size of one of the face's pixels: the smallest step between any two edges of the plain letters."""
    gs = font.getGlyphSet(); cm = font.getBestCmap(); xs = set()
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    for ch in 'EFHILTehiln':
        if ord(ch) in cm:
            p = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(p); xs |= {round(q[0]) for _, a in p.value for q in a}
    xs = sorted(xs); return min(b - a for a, b in zip(xs, xs[1:]) if b - a > 4)

def thicken(src, wide, tall, px, name, outs, base):
    font = TTFont(os.path.join(ROOT, src)); px = px or grid(font); dx, dy = wide * px, tall * px; gs = font.getGlyphSet(); cff = 'CFF ' in font; new = {}
    for g in font.getGlyphOrder():
        path = pathops.Path()
        for sx, sy in ((-dx / 2, -dy / 2), (dx / 2, -dy / 2), (-dx / 2, dy / 2), (dx / 2, dy / 2)): gs[g].draw(TransformPen(path.getPen(glyphSet=gs), (1, 0, 0, 1, sx, sy)))
        path.simplify(fix_winding=True, keep_starting_points=False); new[g] = path
    if cff:
        from fontTools.fontBuilder import FontBuilder
        from fontTools.ttLib import newTable
        for t in ('CFF ', 'VORG'):
            if t in font: del font[t]
        font.sfntVersion = '\0\1\0\0'; font['glyf'] = newTable('glyf'); font['loca'] = newTable('loca'); font['glyf'].glyphOrder = font.getGlyphOrder(); font['glyf'].glyphs = {}
        font['maxp'].tableVersion = 0x00010000
        for k in ('maxZones', 'maxTwilightPoints', 'maxStorage', 'maxFunctionDefs', 'maxInstructionDefs', 'maxStackElements', 'maxSizeOfInstructions'): setattr(font['maxp'], k, 1 if k == 'maxZones' else 0)
    for g, path in new.items():
        pen = TTGlyphPen(None); path.draw(Cu2QuPen(pen, 1.0, reverse_direction=False)); adv = font['hmtx'].metrics[g][0]; font['glyf'][g] = pen.glyph(); gl = font['glyf'][g]
        if gl.numberOfContours: gl.recalcBounds(font['glyf'])
        font['hmtx'].metrics[g] = (adv, getattr(gl, 'xMin', 0) if gl.numberOfContours else 0)
    for t in ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'VDMX', 'LTSH'):
        if t in font: del font[t]
    for n in font['name'].names:
        if n.nameID in (1, 16): n.string = name
        elif n.nameID == 4: n.string = name
        elif n.nameID == 6: n.string = name.replace(' ', '') + '-Regular'
    for o in outs:
        f = os.path.join(base, o) if base != ROOT else os.path.join(ROOT, o); os.makedirs(os.path.dirname(f), exist_ok=True); font.flavor = {'woff2': 'woff2', 'woff': 'woff'}.get(o.rsplit('.', 1)[1]); font.save(f); print(f'{o}: {os.path.getsize(f)} bytes, one pixel is {px} units, strokes +{dx:.0f} by {dy:.0f}')

if __name__ == '__main__':
    base = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else ROOT
    for f in FACES: thicken(*f, base)
