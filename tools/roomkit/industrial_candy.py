"""Retexture maintenance, the reactor hall and the lot from the material ramps.

One flat colour was most of each floor. Those pixels take a ramp step (grain, not noise).
Stamp positions do not move. The reactor vessel stays the code drawing. The lot stays
daylight; render.ts still tints it by season.

    python3 tools/roomkit/industrial_candy.py maintenance
"""
import os, sys
from PIL import Image
from materials import RAMPS, step_at

REPO = os.environ.get("CC_REPO", os.getcwd())

# Flat colours that owned the floor, mapped onto one ramp.
ROOMS = {
    "maintenance": {
        (0x8A, 0x9A, 0xA0): "steel",
        (0x7A, 0x84, 0x88): "steel",
    },
    "reactor": {
        (0x6A, 0x8A, 0x8E): "lake",
        (0x5F, 0x77, 0x79): "lake",
    },
    "gate": {
        (0x8C, 0xB8, 0x5C): "leaf",
        (0x84, 0xB2, 0x58): "leaf",
        (0x6A, 0x9A, 0x50): "leaf",
        (0x4A, 0x80, 0x40): "leaf",
        (0x78, 0x74, 0x7C): "stone",
    },
}

def restep(room, grout):
    path = f"{REPO}/public/art/rooms/{room}/atlas.png"
    im = Image.open(path).convert("RGBA")
    p = im.load()
    keys = ROOMS[room]
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = p[x, y]
            fam = keys.get((r, g, b))
            if not fam or a == 0:
                continue
            if grout and (x % 16 == 0 or y % 16 == 0):
                rgb = RAMPS[fam][5]
            else:
                rgb = RAMPS[fam][step_at(x, y)]
            p[x, y] = rgb + (255,)
    im.save(path)
    print(room, im.size)

if __name__ == "__main__":
    room = sys.argv[1]
    grout = room == "gate"
    restep(room, grout)
