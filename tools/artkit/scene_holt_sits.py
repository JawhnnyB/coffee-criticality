"""Thursday's painting: the same control room, with Holt in the chair instead of standing beside it.

Moves the pixels already in public/art/intro/scene-control.png. Nothing is generated. Run from the repo root.
"""
from PIL import Image

src = Image.open("public/art/intro/scene-control.png").convert("RGB")
im = src.copy()
# The floor tiles repeat every 32 px, so the patch 32 px to the right covers where he stood.
im.paste(src.crop((187, 78, 211, 128)), (155, 78))
TORSO = src.crop((155, 82, 179, 112))
LEGS = src.crop((155, 112, 179, 123))
sky = src.crop((187, 82, 211, 123))  # the same tiles with nobody on them, to cut him out


def put(part, base, x, y):
    for j in range(part.height):
        for i in range(part.width):
            if part.getpixel((i, j)) != base.getpixel((i, j)):
                im.putpixel((x + i, y + j), part.getpixel((i, j)))


put(TORSO, sky.crop((0, 0, 24, 30)), 85, 79)
put(LEGS.resize((24, 7), Image.NEAREST), sky.crop((0, 30, 24, 41)).resize((24, 7), Image.NEAREST), 85, 108)
im.save("public/art/intro/scene-control-sat.png")
