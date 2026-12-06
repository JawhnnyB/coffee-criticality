#!/usr/bin/env python3
"""Put pictures side by side on one labelled sheet, so a pass can be looked at in one image.

    python3 tools/artkit/contact_sheet.py OUT.png FILE [FILE ...]
        --scale N          draw each picture N times bigger, hard pixel edges (default 2)
        --cols N           pictures per row (default 2)
        --guides           on 320x180 pictures, outline what the talk screen covers (see below)
        --masters a,b      add those face masters (tools/artkit/masters/<name>.png) as the last tiles
        --before DIR       put DIR/<same file name> left of each picture, labelled "before"

Each label gives the file name, its size and its colour count.

The guides are for the crew scenes (public/art/scenes/*.png), measured off the 1280x720 talk screen
(docs/audit/2026-11-28-social/crew-together-1280.png), in scene pixels:
    red      the talk box, x 76-244, y 107-163: faces and the thing the scene is about must not sit under it
    red      the caption and NEW PAGE badges, x 4-68, y 4-20, and SOUND ON, x 295-316, y 4-16
    red      the taskbar, y 172-180
    yellow   x 16 and x 304: a 16:10 screen crops outside these lines
"""
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

RED = (230, 40, 40)
YELLOW = (240, 210, 40)
COVERED = [(76, 107, 244, 163), (4, 4, 68, 20), (295, 4, 316, 16), (0, 172, 319, 179)]


def arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name)
        v = sys.argv[i + 1]
        del sys.argv[i:i + 2]
        return v
    return default


def flag(name):
    if name in sys.argv:
        sys.argv.remove(name)
        return True
    return False


def tile(path, scale, guides, label=None):
    im = Image.open(path).convert('RGB')
    colours = len(im.getcolors(1 << 24))
    big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    if guides and im.size == (320, 180):
        d = ImageDraw.Draw(big)
        for x0, y0, x1, y1 in COVERED:
            d.rectangle((x0 * scale, y0 * scale, (x1 + 1) * scale - 1, (y1 + 1) * scale - 1), outline=RED, width=2)
        for x in (16, 304):
            d.line((x * scale, 0, x * scale, big.height), fill=YELLOW, width=1)
    text = f'{label + " · " if label else ""}{os.path.basename(path)}  {im.width}x{im.height}  {colours} colours'
    return big, text


def main():
    scale = int(arg('--scale', '2'))
    cols = int(arg('--cols', '2'))
    masters = arg('--masters', '')
    before = arg('--before')
    guides = flag('--guides')
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    out, files = sys.argv[1], sys.argv[2:]
    tiles = []
    for f in files:
        if before:
            b = os.path.join(before, os.path.basename(f))
            if os.path.exists(b):
                tiles.append(tile(b, scale, guides, 'before'))
        tiles.append(tile(f, scale, guides, 'after' if before else None))
    for m in [m for m in masters.split(',') if m]:
        tiles.append(tile(os.path.join(ROOT, 'tools/artkit/masters', f'{m}.png'), scale, False, 'master'))
    if before:
        cols = 2
    # Flow layout: the sheet is as wide as `cols` of the widest picture; smaller pictures (masters) pack in rows.
    pad, lab = 8, 14
    width = cols * (max(t[0].width for t in tiles) + pad) + pad
    places, x, y, row_h = [], pad, pad, 0
    for im, text in tiles:
        need = max(im.width, 8 * len(text) // 2)
        if x > pad and x + need > width - pad:
            x, y, row_h = pad, y + row_h + lab + pad, 0
        places.append((x, y))
        x += max(im.width, min(need, width - 2 * pad)) + pad
        row_h = max(row_h, im.height)
    sheet = Image.new('RGB', (width, y + row_h + lab + pad), (34, 26, 22))
    d = ImageDraw.Draw(sheet)
    for (im, text), (x, y) in zip(tiles, places):
        sheet.paste(im, (x, y))
        d.text((x, y + im.height + 2), text, fill=(244, 232, 208))
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    sheet.save(out, optimize=True)
    print('wrote', out, f'{len(tiles)} pictures')


if __name__ == '__main__':
    main()
