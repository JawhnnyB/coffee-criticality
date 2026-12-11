#!/usr/bin/env python3
"""Draw plate_shuffle.png from C2/map.json. 160x90 on PAL, nearest x2 to 320x180.

Does not read reference/painted/plate_shuffle.png and does not edit shuffleModel.ts.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "roomkit"))
from scenekit import GLYPH  # noqa: E402

MAP = ROOT / "docs/audit/2026-12-07-grok-week/C2/map.json"
OUT = ROOT / "public/art/gen/stills/plate_shuffle.png"
SHEET = ROOT / "docs/audit/2026-12-07-grok-week/C2/shuffle-x3.png"
TILES = ROOT / "public/art/gen/ui"


def palette():
    text = (ROOT / "src/game/palette.ts").read_text()
    block = text[text.index("export const PAL") : text.index("} as const")]
    cols = []
    for key, h in re.findall(r'(\w+):\s*"#([0-9a-fA-F]{6})"', block):
        if key.startswith("cherenkov"):
            continue
        cols.append(tuple(int(h[i : i + 2], 16) for i in (0, 2, 4)))
    return cols


def nearest(rgb, cols):
    r, g, b = rgb
    return min(cols, key=lambda c: (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2)


def heat(v, mx):
    t = max(0.0, min(1.0, v / (mx * 1.02)))
    return (round(40 + t * 200), round(180 - t * 140), round(90 - t * 70))


def stamp(im, x, y, ch, col):
    g = GLYPH.get(ch, GLYPH[" "])
    px = im.load()
    for i, bit in enumerate(g):
        if bit == "1":
            px[x + (i % 3), y + (i // 3)] = col


def main():
    data = json.loads(MAP.read_text())
    rows = data["map"]
    power = data["power"]
    mx = max(power)
    cols = palette()
    cream = nearest((0xF3, 0xE6, 0xD0), cols)
    ink = nearest((0x1A, 0x14, 0x10), cols)
    plate = Image.new("RGB", (160, 90), cream)
    px = plate.load()
    for y in range(90):
        for x in range(160):
            if x < 3 or y < 3 or x >= 157 or y >= 87:
                px[x, y] = ink
    pitch, n = 12, 6
    x0 = (160 - n * pitch) // 2
    y0 = (90 - n * pitch) // 2
    marks = {"F": "F", "1": "1", "2": "2"}
    for j in range(n):
        for i in range(n):
            burn = rows[j][i]
            p = power[j * n + i]
            bg = nearest(heat(p, mx), cols)
            cell = Image.new("RGB", (pitch - 1, pitch - 1), bg).convert("RGBA")
            tile = Image.open(TILES / f"fuel_{burn}.png").convert("RGBA")
            tile = tile.resize(cell.size, Image.Resampling.NEAREST)
            cell.alpha_composite(tile)
            plate.paste(cell.convert("RGB"), (x0 + i * pitch, y0 + j * pitch))
            stamp(plate, x0 + i * pitch + 1, y0 + j * pitch + 5, marks[burn], cream)
    big = plate.resize((320, 180), Image.Resampling.NEAREST)
    big.save(OUT, optimize=True)
    SHEET.parent.mkdir(parents=True, exist_ok=True)
    big.resize((960, 540), Image.Resampling.NEAREST).save(SHEET)
    used = {c for _, c in big.getcolors(1 << 16)}
    off = used - set(cols)
    print(f"plate_shuffle.png {big.size[0]}x{big.size[1]} colours {len(used)} off {len(off)}")
    if off:
        sys.exit(1)


if __name__ == "__main__":
    main()
