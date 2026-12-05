#!/usr/bin/env python3
"""Room proof sheet: each room drawn at native size from its atlas, with what you can and can't walk on laid over it,
and the café's numbers beside it so "to the café standard" is measured, not claimed.

  ESBUILD=... node tools/artkit/room_proof.mjs > /tmp/rooms.json
  python3 tools/artkit/room_proof.py /tmp/rooms.json OUT_DIR [room ...]

Writes OUT_DIR/<room>-proof.png (left: the room ×3; right: the same with solids red, doors green, interacts blue,
the top wall band grey) and OUT_DIR/metrics.md. The numbers, on the room as drawn (shell + stamps), floor only
below the wall band:
  colours        distinct colours in the room
  edges          share of neighbouring pixel pairs that change by more than a step (how much is drawn)
  flat floor     share of open floor (not solid, not under a stamp) taken by its single most common colour
  paint on floor share of open floor covered by a stamp's opaque pixels: furniture you can walk through
"""
import json, sys, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))

def compose(room):
    a = room["atlas"]
    sheet = Image.open(os.path.join(ROOT, "public", a["src"].lstrip("/"))).convert("RGBA")
    W, H = room["w"], room["h"]
    img = sheet.crop((0, 0, W, H)).copy()
    stampmask = np.zeros((H, W), bool)
    for s in a["stamps"]:
        piece = sheet.crop((s["sx"], s["sy"], s["sx"] + s["sw"], s["sy"] + s["sh"]))
        img.alpha_composite(piece, (s["x"], s["y"]))
        al = np.array(piece)[..., 3] > 0
        x0, y0 = s["x"], s["y"]
        x1, y1 = min(W, x0 + s["sw"]), min(H, y0 + s["sh"])
        if x1 > max(0, x0) and y1 > max(0, y0):
            stampmask[max(0, y0):y1, max(0, x0):x1] |= al[max(0, -y0):y1 - y0, max(0, -x0):x1 - x0]
    return img, stampmask

def metrics(room, img, stampmask):
    a = np.array(img)[..., :3].astype(int)
    H, W = a.shape[:2]
    cols = len({tuple(p) for p in a.reshape(-1, 3)})
    g = a.sum(2)
    edges = ((np.abs(np.diff(g, axis=1)) > 30).sum() + (np.abs(np.diff(g, axis=0)) > 30).sum()) / (H * W * 2)
    solid = np.zeros((H, W), bool)
    for b in room["solids"]:
        solid[max(0, b["y"]):b["y"] + b["h"], max(0, b["x"]):b["x"] + b["w"]] = True
    floor = np.zeros((H, W), bool); floor[room["muralH"]:, :] = True
    openf = floor & ~solid
    walk_paint = (openf & stampmask).sum() / max(1, openf.sum())
    of = openf & ~stampmask
    px = a[of]
    if len(px):
        _, counts = np.unique(px, axis=0, return_counts=True)
        flat = counts.max() / len(px)
    else:
        flat = 0
    return {"colours": cols, "edges": round(float(edges), 3), "flat_floor": round(float(flat), 3), "paint_on_floor": round(float(walk_paint), 3)}

def overlay(room, img, k=3):
    big = img.resize((img.width * k, img.height * k), Image.NEAREST)
    ov = Image.new("RGBA", big.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rectangle((0, 0, big.width, room["muralH"] * k), fill=(40, 40, 40, 90))
    for b in room["solids"]:
        d.rectangle((b["x"] * k, b["y"] * k, (b["x"] + b["w"]) * k - 1, (b["y"] + b["h"]) * k - 1), fill=(220, 40, 40, 110), outline=(255, 60, 60, 255))
    for p in room["props"]:
        r = p["rect"]
        d.rectangle((r["x"] * k, r["y"] * k, (r["x"] + r["w"]) * k - 1, (r["y"] + r["h"]) * k - 1), outline=(255, 200, 0, 200))
    for i in room["interacts"]:
        r = i["rect"]; d.rectangle((r["x"] * k + 2, r["y"] * k + 2, (r["x"] + r["w"]) * k - 3, (r["y"] + r["h"]) * k - 3), outline=(60, 140, 255, 255), width=2)
        d.text((r["x"] * k + 4, r["y"] * k + 4), i["label"], fill=(200, 220, 255, 255))
    for dd in room["doors"]:
        r = dd["rect"]; d.rectangle((r["x"] * k, r["y"] * k, (r["x"] + r["w"]) * k - 1, (r["y"] + r["h"]) * k - 1), fill=(40, 200, 80, 120))
        d.text((r["x"] * k + 2, r["y"] * k + 2), dd["to"], fill=(230, 255, 230, 255))
    out = Image.new("RGBA", (big.width * 2 + 12, big.height), (24, 24, 28, 255))
    out.alpha_composite(big, (0, 0)); out.alpha_composite(Image.alpha_composite(big, ov), (big.width + 12, 0))
    return out

def main():
    rooms = json.load(open(sys.argv[1])); outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
    pick = sys.argv[3:] or [r for r in rooms if rooms[r]["atlas"]]
    base = None; rows = []
    for rid in ["cafe"] + [p for p in pick if p != "cafe"]:
        room = rooms[rid]
        img, sm = compose(room)
        m = metrics(room, img, sm)
        if rid == "cafe": base = m
        overlay(room, img).save(os.path.join(outdir, f"{rid}-proof.png"))
        rows.append((rid, m))
    L = ["| room | colours | edges | flat floor | paint on open floor |", "|---|---|---|---|---|"]
    for rid, m in rows:
        L.append(f"| {rid} | {m['colours']} ({m['colours'] / base['colours']:.0%} of café) | {m['edges']} | {m['flat_floor']} | {m['paint_on_floor']} |")
    open(os.path.join(outdir, "metrics.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))

if __name__ == "__main__":
    main()
