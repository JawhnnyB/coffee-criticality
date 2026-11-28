"""CONCEPT (28 Nov 2026, for the owner): the cast as 8-bit sprites.

The owner felt the detailed chibi sheet was wrong and pointed at 8-bit games instead. The rules here are the 8-bit
ones, held strictly:
  - 16x24 sprites, drawn pixel by pixel (each grid below is the sprite);
  - colours from the NES palette, six at most per person counting the black outline (an NES sprite is two
    overlapping 3-colour layers), with one extra skin tone allowed where the NES palette has none that fits;
  - flat colour, no gradients, no anti-aliasing; a black outline; 1-pixel arms;
  - big heads (11 of the 24 rows), 1x2 black eyes, a 2-pixel mouth;
  - identity carried by silhouette: hair, hats, a prop.

    python3 tools/artkit/eightbit_cast.py      # /tmp/eightbit/<who>.png (16x24) and /tmp/eightbit/sheet.png
"""
import os
from PIL import Image, ImageDraw

OUT = os.environ.get('EIGHTBIT_OUT', '/tmp/eightbit')

# The NES palette (2C02, as FCEUX shows it): the entries the cast uses.
NES = {
    'black': '#000000', 'white': '#FCFCFC', 'grey': '#BCBCBC', 'dgrey': '#747474',
    'peach': '#FCD8A8', 'pink': '#FCBCB0', 'orange': '#FC9838', 'rust': '#C84C0C', 'red': '#D82800', 'maroon': '#A80010',
    'yellow': '#F0BC3C', 'cream': '#FCE4A0', 'blue': '#0070EC', 'navy': '#24188C', 'sky': '#3CBCFC',
    'green': '#00A800', 'dgreen': '#005000', 'sage': '#009038', 'teal': '#008088', 'cyan': '#00E8D8',
    'brown': '#7C0800', 'dbrown': '#402C00', 'olive': '#887000',
}
EXTRA = {'tan': '#E8A878', 'deep': '#A8603C'}           # skin tones the NES palette lacks
C = {**NES, **EXTRA}

def sprite(rows, pal):
    assert len(rows) == 24, len(rows)
    im = Image.new('RGBA', (16, 24), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(rows):
        assert len(row) == 16, (y, row, len(row))
        for x, ch in enumerate(row):
            if ch == '.': continue
            px[x, y] = tuple(int(C[pal[ch]][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    used = {pal[ch] for row in rows for ch in row if ch != '.'}
    assert len(used) <= 6, (used, len(used))
    return im

# ---------------------------------------------------------------------------------------------------------------------
# The cast. K is always the black outline.
# ---------------------------------------------------------------------------------------------------------------------
MABEL = (dict(K='black', G='grey', W='white', S='peach', R='rust', O='orange'), [
    "......KKKK......",
    ".....KGWGGK.....",
    "....KKGGGGKK....",
    "...KGGGGGGGGK...",
    "..KGGWWGGGGGGK..",
    "..KGGGGGGGGGGK..",
    "..KGSSSSSSSSGK..",
    "..KGSSSSSSSSGK..",
    "..KSSKSSSSKSSK..",
    "..KSKSKSSKSKSK..",
    "..KSSSSSSSSSSK..",
    "...KSSSRRSSSK...",
    "....KKSSSSKK....",
    "...KRRWWWWRRK...",
    "..KRRRWWWWRRRK..",
    "..KRKWWKKWWKRK..",
    "..KRSKKOOKKSRK..",
    "..KRKOWOOOOKKK..",
    "...KKOOOOOOOOK..",
    "....KKOOOOKKK...",
    "...KRWWWWWWRK...",
    "...KRRRRRRRRK...",
    "....KKK..KKK....",
    "................",
])

HOLT = (dict(K='black', S='pink', H='olive', W='white', N='navy', T='red'), [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KHHHHHHHHK...",
    "..KHHHHKHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KHHHHHSSSSHK..",
    "..KHSSSSSSSSSK..",
    "..KSKKSSSSKKSK..",
    "..KSSKSSSSKSSK..",
    "..KSSSSSSSSSSK..",
    "...KSSSKKSSSK...",
    "....KKSSSSKK....",
    "...KNNWTTWNNK...",
    "..KNNNWTTWNNNK..",
    "..KNKNNTTNNKWWK.",
    "..KNKNNTTNNKWWK.",
    "..KSKNNNNNNKSWK.",
    "...KKNNNNNNKKKK.",
    "....KNNNNNNK....",
    "....KNNKKNNK....",
    "....KNNKKNNK....",
    "...KKWK..KWKK...",
    "...KKKK..KKKK...",
])

ELENA = (dict(K='black', S='tan', H='dbrown', Y='yellow', W='white', R='red'), [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KHHHHHHHHK...",
    "..KHHHHHHHHHHK..",
    "..KHHHHHHHHHHKRK",
    "..KHHSSSSSSHHKHK",
    "..KHSSSSSSSSHKHK",
    "..KSSKSSSSKSSKHK",
    "..KSSKSSSSKSSKHK",
    "..KSSSSSSSSSSKK.",
    "...KSSSRRSSSK...",
    "....KKSSSSKK....",
    "...KYYYWWYYYK...",
    "..KYYYKKKKYYYK..",
    "..KYKWWWWWWKYK..",
    "..KYSWRRRRWSYK..",
    "..KWKWWWWWWKWK..",
    "...KKKKKKKKKK...",
    "....KHHHHHHK....",
    "....KHHKKHHK....",
    "....KHHKKHHK....",
    "...KKKK..KKKK...",
    "................",
])

TOMMY = (dict(K='black', S='pink', Y='yellow', C='cream', B='blue', G='grey'), [
    "................",
    "....KKKKKKKK....",
    "...KYYCYKYYYK...",
    "..KYYCYYKYYYYK..",
    "..KYYYYYKYYYYK..",
    ".KYYYYYYYYYYYYK.",
    ".KKKKKKKKKKKKKK.",
    "..KKSSSSSSSSKK..",
    "..KSKKSSSSKKSK..",
    "..KSSKSSSSKSSK..",
    "..KSGSSSSSSGSK..",
    "...KSGSSKKGSK...",
    "....KKGGGGKK....",
    "...KCBCCCCBCK.KK",
    "..KCCBBBBBBCCKGK",
    "..KCKBBBBBBKCKGK",
    "..KCKBBYBBBKCKGK",
    "..KSKBBBBBBKSGK.",
    "...KKBBBBBBKKGK.",
    "....KBBBBBBKKGK.",
    "....KBBKKBBK.KK.",
    "....KBBKKBBK....",
    "...KKKK..KKKK...",
    "................",
])

MARCUS = (dict(K='black', S='pink', O='orange', R='rust', W='white', N='navy'), [
    "................",
    ".....KK.KK......",
    "....KOOKOOKK....",
    "...KOOOOOOOOK...",
    "..KOOOOOOOOOOK..",
    "..KOOOOOOOOOOK..",
    "..KOSOOSSOOSOK..",
    "..KOSSSSSSKKOK..",
    "..KSKKSSSSSSSK..",
    "..KSSKSSSSKSSK..",
    "..KOSSSSSSSSOK..",
    "...KOOSSKKOOK...",
    "....KOOOOOOK....",
    "...KRRWWWWRRK...",
    "..KRRRRWWRRRRK..",
    "..KRKRRRRRRKRK..",
    "..KRKKKKKKKKRK..",
    "..KRSWWWWOWSRK..",
    "..KRSWOOWWWSRK..",
    "...KKKKKKKKKK...",
    "....KNNKKNNK....",
    "....KNNKKNNK....",
    "...KKKK..KKKK...",
    "................",
])

PRIYA = (dict(K='black', S='deep', B='blue', G='green', D='brown', R='red'), [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KKKKKKKKKK...",
    "..KKKBBBKKKKKK..",
    "..KKKKKKKKKKKKK.",
    "..KKKSSSSSSKKKK.",
    "..KKSSSRSSSSKKK.",
    "..KKSKSSSSKSKK..",
    "..KSSKSSSSKSSK..",
    "..KSSSSSSSSSSK..",
    "...KSSSRRSSSK..K",
    "....KKSSSSKK.KBK",
    "...KGGGGGGGGKBBK",
    "..KGGGGGGGGGGBBK",
    "..KGKGGGGGGKGBBK",
    "..KGKGGGGGGKSBBK",
    "..KSKGGGGGGKKBBK",
    "...KKKKKKKKKKKK.",
    "....KKKKKKKK....",
    "...KDDDKKDDDK...",
    "...KDDDKKDDDK...",
    "..KDDDDKKDDDDK..",
    "..KKKKKK.KKKKK..",
])

JORDAN = (dict(K='black', S='tan', H='brown', O='orange', T='cyan', W='white'), [
    ".........K......",
    "........KHK.....",
    "....KKKKHKKK....",
    "...KHHHHHHHHK...",
    "..KHHHHHHHHHHK..",
    ".KHHHHHHHHHHHHK.",
    ".KHHSHHSSHSHHHK.",
    "..KHSSSSSSSSHK..",
    "..KSSKSSSSKSSK..",
    "..KSSKSSSSKSSK..",
    "..KSSSSSSSSSSK..",
    "...KSSKWWKSSK...",
    "....KKSSSSKK.KK.",
    "...KOOOOOOOOKWWK",
    "..KOOOOOOOOOOKHK",
    "..KTTTTTTTTTTSWK",
    "..KOKOOOOOOKOKK.",
    "..KSKOOOOOOKOK..",
    "...KKHHHHHHKK...",
    "....KHHHHHHK....",
    "....KHHKKHHK....",
    "....KHHKKHHK....",
    "...KWWWKKWWWK...",
    "...KKKK..KKKK...",
])

COLT = (dict(K='black', S='pink', G='grey', W='white', E='sage', D='dgrey'), [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KGGGGGGGGK...",
    "..KGGGGGKGGGGK..",
    "..KGGGGGGGGGGK..",
    "..KGGGSSSSSSGK..",
    "..KGSSSSSSSSGK..",
    "..KSKKSSSSKKSK..",
    "..KSSKSSSSKSSK..",
    "..KGSSSSSSSSGK..",
    "...KGGSKKSGGK...",
    "....KGGGGGGK....",
    "...KEEEWWEEEK...",
    ".KKKEEEKKEEEEK..",
    "KWWWKEEKEEEKEK..",
    "KWWWWKEKEEEKEK..",
    ".KKKKSEKEEEKSK..",
    "...KKEEKEEEKK...",
    "....KDDDDDDK....",
    "....KDDKKDDK....",
    "....KDDKKDDK....",
    "...KKKK..KKKK...",
    "................",
])

PLAYER = (dict(K='black', S='peach', H='dbrown', O='orange', N='navy', W='white'), [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KHHHHHHHHK...",
    "..KHHHHHHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KHSHHSSHHSHK..",
    "..KSSSSSSSSSSK..",
    "..KSHHHSSHHHSK..",
    "..KSHKHHHHKHSK..",
    "..KSSSSSSSSSSK..",
    "...KSSSOOSSSK...",
    "....KKSSSSKK....",
    "...KOOOOOOOOK...",
    "..KOOHOOOOOOOK..",
    "..KOKOHOOOOKOK..",
    "..KOKOOHOOOKOK..",
    ".KWKKOOOHHHKSK..",
    ".KWK.KNNNHHHK...",
    "..K.KNNNNNNK....",
    "....KNNKKNNK....",
    "....KNNKKNNK....",
    "...KWWWKKWWWK...",
    "...KKKK..KKKK...",
])

CAST = [('Mabel', MABEL), ('Holt', HOLT), ('Elena', ELENA), ('Tommy', TOMMY), ('Marcus', MARCUS), ('Priya', PRIYA),
        ('Jordan', JORDAN), ('Colt', COLT), ('You', PLAYER)]

def sheet(z=10):
    pad = 24
    cw, ch = 16 * z, 24 * z
    sw = len(CAST) * (cw + pad) + pad
    img = Image.new('RGB', (sw, ch + pad * 2 + 24), (20, 24, 44))
    d = ImageDraw.Draw(img)
    for i, (name, (pal, rows)) in enumerate(CAST):
        im = sprite(rows, pal)
        os.makedirs(OUT, exist_ok=True); im.save(f'{OUT}/{name.lower()}.png')
        x = pad + i * (cw + pad)
        big = im.resize((cw, ch), Image.NEAREST)
        img.paste(big, (x, pad), big)
        d.text((x + cw // 2 - len(name) * 3, pad + ch + 8), name.upper(), fill=(252, 252, 252))
    return img

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    sheet().save(f'{OUT}/sheet.png')
    print('wrote', OUT)
