#!/usr/bin/env python3
"""C1. Draw plate_dt at 160x90 on PAL: hands, a red T-hot band, a blue T-cold band,
and a ΔT needle inside a green band. No sky, no plume, no digits.
Writes reference/painted/plate_dt.png. pixelize.py turns that into the still.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "reference/painted/plate_dt.png"

# PAL, no cherenkov.
INK = (0x1A, 0x14, 0x10)
CREAM = (0xF3, 0xE6, 0xD0)
CREAMD = (0xDC, 0xC8, 0xAA)
STEEL = (0x3D, 0x5C, 0x66)
STEELD = (0x24, 0x38, 0x40)
STEELL = (0x5A, 0x7A, 0x84)
WOOD = (0x6A, 0x4A, 0x32)
WOODD = (0x3A, 0x28, 0x18)
RED = (0xB8, 0x5C, 0x4A)
REDD = (0x78, 0x30, 0x28)
LEAF = (0x6B, 0x8F, 0x71)
LEAFL = (0x8C, 0xB0, 0x94)
LEAFLD = (0x3D, 0x5C, 0x44)
SKY = (0x6A, 0x9A, 0xAA)
SKYD = (0x5A, 0x4A, 0x58)
SKIN = (0xE8, 0xC4, 0xA0)
SKIN2 = (0xC4, 0x94, 0x68)
COPPER = (0xC4, 0x78, 0x3A)


def main():
    im = Image.new("RGB", (160, 90), WOODD)
    d = ImageDraw.Draw(im)
    # The board. No window, no sky.
    d.rectangle((6, 8, 153, 78), fill=STEELD, outline=INK)
    d.rectangle((8, 10, 151, 18), fill=STEEL)
    # T-hot, left. A vertical column with a red band and the level inside it.
    d.rectangle((22, 24, 46, 70), fill=INK)
    d.rectangle((24, 26, 44, 68), fill=STEELL)
    d.rectangle((24, 30, 44, 48), fill=REDD)  # the red band
    d.rectangle((24, 36, 44, 42), fill=RED)  # the reading, inside the band
    d.rectangle((20, 34, 24, 36), fill=CREAM)  # a tick at the band, not a digit
    # T-cold, right. A blue band.
    d.rectangle((114, 24, 138, 70), fill=INK)
    d.rectangle((116, 26, 136, 68), fill=STEELL)
    d.rectangle((116, 40, 136, 58), fill=SKYD)
    d.rectangle((116, 46, 136, 52), fill=SKY)
    # ΔT meter between them. Green band, needle inside the band.
    d.ellipse((62, 28, 98, 64), fill=INK)
    d.ellipse((66, 32, 94, 60), fill=CREAMD)
    d.pieslice((66, 32, 94, 60), start=200, end=340, fill=LEAFLD)
    d.pieslice((70, 36, 90, 56), start=210, end=330, fill=LEAFL)
    # Needle inside the green arc. Pillow measures clockwise from 3 o'clock,
    # so 200°–340° is the upper arc. The hub is (80, 46). (78, 34) is up, in that arc,
    # not down-left into the cream.
    d.line((80, 46, 78, 34), fill=INK, width=2)
    d.ellipse((77, 43, 83, 49), fill=COPPER, outline=INK)
    # Two hands on the lower board, palms down, no face.
    d.polygon([(18, 78), (34, 66), (52, 66), (58, 78)], fill=SKIN, outline=INK)
    d.polygon([(102, 78), (108, 66), (126, 66), (142, 78)], fill=SKIN, outline=INK)
    for x in (36, 42, 48):
        d.rectangle((x, 62, x + 4, 68), fill=SKIN, outline=INK)
    for x in (110, 116, 122):
        d.rectangle((x, 62, x + 4, 68), fill=SKIN, outline=INK)
    d.rectangle((8, 74, 151, 78), fill=WOOD)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    im.save(OUT)
    print("wrote", OUT, im.size)


if __name__ == "__main__":
    main()
