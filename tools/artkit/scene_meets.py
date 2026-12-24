"""The meeting paintings for the later weeks: the same rooms, with the person whose day it is standing in them.

Puts the crew's own sprites (public/art/gen/sprites) into the paintings already in public/art/intro. Nothing is
generated. Run from the repo root: python3 tools/artkit/scene_meets.py
"""
from PIL import Image

ART = "public/art/intro/scene-"
load = lambda n: Image.open(f"{ART}{n}.png").convert("RGB")


def crew(who, pose, flip=False):
    """One standing frame, cut to its own edges. pose: 0 front, 1 side (facing right), 2 back."""
    sheet = Image.open(f"public/art/gen/sprites/{who}_walk4.png").convert("RGBA")
    f = sheet.crop((0, pose * 64, 32, pose * 64 + 64))
    f = f.crop(f.getbbox())
    return f.transpose(Image.FLIP_LEFT_RIGHT) if flip else f


def stand(im, who, x, y, pose=0, flip=False):
    """Feet at (x, y), with the soft shadow everybody in these paintings has."""
    s = crew(who, pose, flip)
    px = im.load()
    for dy, half in ((0, 8), (1, 7)):
        for dx in range(-half, half + 1):
            r, g, b = px[x + dx, y + dy]
            px[x + dx, y + dy] = (int(r * 0.78), int(g * 0.78), int(b * 0.8))
    im.paste(s, (x - s.width // 2, y - s.height), s)
    return im


def control():
    """The floor tiles repeat every 32 px, so the patch 32 px to the right covers where Holt stood."""
    im = load("control")
    im.paste(im.crop((187, 78, 211, 128)), (155, 78))
    return im


def bench():
    im = load("bench")
    wall = im.getpixel((160, 80))
    leg = im.getpixel((194, 68))
    im.paste(wall, (172, 70, 214, 110))
    im.paste(wall, (196, 110, 204, 113))
    im.paste(leg, (192, 66, 196, 88))
    return im


def core():
    im = load("core")
    im.paste(load("core-alone").crop((116, 84, 153, 142)), (116, 84))
    return im


def brk():
    """Jordan's spot in the break room, from the same floor two tiles over."""
    im = load("break")
    im.paste(im.crop((106, 122, 126, 140)), (106, 104))
    return im


OUT = {
    "control-elena": lambda: stand(control(), "elena", 167, 119),
    "control-jordan": lambda: stand(control(), "jordan", 167, 119),
    "bench-priya": lambda: stand(bench(), "priya", 200, 110, 1, True),
    "core-jordan": lambda: stand(core(), "jordan", 133, 134, 1),
    "threshold-holt": lambda: stand(load("threshold"), "holt", 214, 92),
    "threshold-colt": lambda: stand(load("threshold"), "colt", 214, 92),
}
if __name__ == "__main__":
    for name, make in OUT.items():
        make().save(f"{ART}{name}.png")
        print(name)
