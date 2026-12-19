#!/usr/bin/env python3
"""Pack each room's shell and stamps into one atlas. Pixels stay put."""
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public" / "art" / "rooms"
SRC = (ROOT / "src/game/roomArt.ts").read_text()
rooms = re.findall(r"^\s{2}(\w+): \[$", SRC, re.M)


def stamps_of(rid):
    m = re.search(rf"{rid}: \[(.*?)\],", SRC, re.S)
    out = []
    if not m:
        return out
    for src, x, y, foot, kind in re.findall(
        r'src: "([^"]+)", x: (-?\d+), y: (-?\d+), foot: (-?\d+), kind: "([^"]+)"',
        m.group(1),
    ):
        out.append((src.split("?")[0], int(x), int(y), int(foot), kind))
    return out


def pack(rid, save=True):
    shell = Image.open(ART / rid / "shell.png").convert("RGBA")
    items = []
    for src, x, y, foot, kind in stamps_of(rid):
        im = Image.open(ROOT / "public" / src.lstrip("/")).convert("RGBA")
        items.append((im, x, y, foot, kind))
    x0 = shell.width
    y0 = 0
    col_w = 0
    placed = []
    for im, x, y, foot, kind in items:
        if y0 > 0 and y0 + im.height > shell.height:
            x0 += col_w
            y0 = 0
            col_w = 0
        placed.append((im, x0, y0, x, y, foot, kind))
        col_w = max(col_w, im.width)
        y0 += im.height
    aw = x0 + col_w if placed else shell.width
    ah = shell.height
    atlas = Image.new("RGBA", (aw, ah), (0, 0, 0, 0))
    atlas.paste(shell, (0, 0))
    meta = []
    for im, sx, sy, x, y, foot, kind in placed:
        atlas.alpha_composite(im, (sx, sy))
        meta.append({"kind": kind, "x": x, "y": y, "foot": foot, "sx": sx, "sy": sy, "sw": im.width, "sh": im.height})
    # prove the atlas redraws the room
    back = Image.new("RGBA", shell.size, (0, 0, 0, 0))
    back.alpha_composite(atlas.crop((0, 0, shell.width, shell.height)))
    for st in meta:
        back.alpha_composite(atlas.crop((st["sx"], st["sy"], st["sx"] + st["sw"], st["sy"] + st["sh"])), (st["x"], st["y"]))
    ref = shell.copy()
    for im, _sx, _sy, x, y, _foot, _kind in placed:
        ref.alpha_composite(im, (x, y))
    n = 0
    a, b = back.load(), ref.load()
    for yy in range(shell.height):
        for xx in range(shell.width):
            if a[xx, yy] != b[xx, yy]:
                n += 1
    if n:
        raise SystemExit(f"{rid} atlas drifted by {n}px")
    if save:
        atlas.save(ART / rid / "atlas.png")
        (ART / rid / "atlas.json").write_text(
            __import__("json").dumps({"src": f"/art/rooms/{rid}/atlas.png", "w": shell.width, "h": shell.height, "stamps": meta})
        )
        print(rid, atlas.size, "stamps", len(meta))
    return atlas, meta


# Candy rooms are painted by *_candy.py and pointed at candy.png from roomAtlas.ts.
# A procedural pack would replace that sheet. Leave them, and their ?v= lines, alone.
CANDY = {"cafe", "parlor", "corridor", "control", "engineering", "breakroom"}


def pixels_differ(a, b):
    if a.size != b.size:
        return -1
    pa, pb = a.convert("RGBA").load(), b.convert("RGBA").load()
    n = 0
    for y in range(a.size[1]):
        for x in range(a.size[0]):
            if pa[x, y] != pb[x, y]:
                n += 1
    return n


def main():
    """Repack only rooms that are not candy. Do not rewrite roomAtlas.ts.

    Candy entries are hand-kept (candy.png, comments, cache keys). Rewriting the
    module from this packer points those rooms at a procedural atlas.png.
    A non-candy atlas is written only when its pixels already match the file
    on disk, so a bake cannot move a stamp on the sheet.
    """
    for rid in rooms:
        if rid in CANDY:
            print(rid, "candy kept")
            continue
        atlas, meta = pack(rid, save=False)
        old_path = ART / rid / "atlas.png"
        old = Image.open(old_path).convert("RGBA")
        n = pixels_differ(atlas, old)
        if n != 0:
            raise SystemExit(f"{rid} atlas would drift by {n}px; not written")
        print(rid, atlas.size, "stamps", len(meta), "atlas 0 drift, not rewritten")
    print("roomAtlas.ts kept")


if __name__ == "__main__":
    main()
