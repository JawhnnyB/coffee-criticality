"""Snap the six new talk-face references down to 80px cast palettes.

The masters in tools/artkit/masters/ are the source the mood painter reads.
Each master is at most 15 colours, magenta keyed out, BOX-scaled, then snapped.
"""
import os
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = {
    "elena": "/workspace/artifacts/imagine_images/8cd3a436-264f-45ac-bdfd-a372c90322c3.jpg",
    "tommy": "/workspace/artifacts/imagine_images/f9096ea3-9ba5-44b0-a0a7-13a137a2b566.jpg",
    "marcus": "/workspace/artifacts/imagine_images/b4bba425-6fb9-4ed4-af4c-0bd5c73b55a2.jpg",
    "priya": "/workspace/artifacts/imagine_images/1eae7730-84e9-4dff-8419-c202ca15e6a7.jpg",
    "jordan": "/workspace/artifacts/imagine_images/b9576de2-de80-4696-bcb2-74c908cdabc5.jpg",
    "colt": "/workspace/artifacts/imagine_images/ee3b840f-9d18-4ec1-bb31-a1fcd4d434f7.jpg",
}

def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

PAL = {
    "elena": [
        "3a2418", "e0a878", "c08850", "f0c8a0", "6a4030", "8a5a40", "4a2a20",
        "d8a63a", "ecc460", "b08428", "3d5c66", "f4ecd8", "c84040", "c8ccd0", "e09888",
    ],
    "tommy": [
        "2a1810", "e0a878", "c08850", "f0c8a0", "3a2a22", "5a4030",
        "e8b830", "ffe08a", "b88818", "efe2c4", "c8b890", "2a4458",
        "c8ccd0", "6a7078", "a84838",
    ],
    "marcus": [
        "3a2218", "f0c498", "d49c70", "f8d8b8", "9e4a2a", "c0643a", "6a3018",
        "c4603a", "dc8058", "9a4428", "f4ecd8", "2c3844", "7ec8b8", "3a7058", "a04038",
    ],
    "priya": [
        "1a100c", "c98e62", "a8704a", "e0b088", "2b1d18", "5a4034",
        "488038", "68a058", "305824", "3a68a8", "a8c4dc", "c04030",
        "2a9a98", "f4ecd8", "d08070",
    ],
    "jordan": [
        "2a1810", "d8a070", "b88050", "f0c8a0", "4a3028", "6a4a3a",
        "d08c30", "e8a850", "a86c20", "2a8a88", "f4ecd8", "6a4030",
        "c05040", "e09880", "3a2c28",
    ],
    "colt": [
        "2a201c", "f5c9a0", "dba37a", "f8e0c8", "c8c0b4", "e4ded2", "908880",
        "6b8f71", "8cb492", "48684e", "f4f6f8", "c0c4c8", "a04840", "e0a090", "4a3428",
    ],
}

def key_and_fit(path, fill=74):
    rgb = np.asarray(Image.open(path).convert("RGB")).astype(np.int16)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    mag = (r > 145) & (b > 115) & (g < 140) & ((r - g) > 35) & ((b - g) > 25)
    rgba = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    rgba[:, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.where(mag, 0, 255)
    # Drop a one-pixel fringe that the JPEG left on the magenta.
    op = rgba[:, :, 3] > 0
    neigh = (
        np.pad(op, 1)[1:-1, :-2].astype(np.uint8)
        + np.pad(op, 1)[1:-1, 2:].astype(np.uint8)
        + np.pad(op, 1)[:-2, 1:-1].astype(np.uint8)
        + np.pad(op, 1)[2:, 1:-1].astype(np.uint8)
    )
    rgba[:, :, 3] = np.where(op & (neigh >= 2), 255, 0)
    ys, xs = np.where(rgba[:, :, 3] > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = rgba[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    scale = fill / max(h, w)
    nh, nw = max(1, int(round(h * scale))), max(1, int(round(w * scale)))
    small = np.asarray(Image.fromarray(crop, "RGBA").resize((nw, nh), Image.Resampling.BOX))
    canvas = np.zeros((80, 80, 4), np.uint8)
    oy, ox = (80 - nh) // 2, (80 - nw) // 2
    canvas[oy:oy + nh, ox:ox + nw] = small
    # BOX mix with transparency: keep a pixel only if it was mostly opaque.
    canvas[:, :, 3] = np.where(canvas[:, :, 3] > 140, 255, 0)
    return canvas

def snap(canvas, palette):
    pal = np.array([hx(c) for c in palette], np.int32)
    out = canvas.copy()
    ys, xs = np.where(canvas[:, :, 3] > 0)
    cols = canvas[ys, xs, :3].astype(np.int32)
    dist = ((cols[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2)
    pick = dist.argmin(axis=1)
    out[ys, xs, :3] = pal[pick]
    out[ys, xs, 3] = 255
    return out

def main():
    out_dir = os.path.join(ROOT, "tools/artkit/masters")
    os.makedirs(out_dir, exist_ok=True)
    preview = os.path.join(ROOT, "docs/audit/2026-11-29-talk-faces")
    os.makedirs(preview, exist_ok=True)
    for who, path in SRC.items():
        fitted = key_and_fit(path)
        q = snap(fitted, PAL[who])
        n = len(np.unique(q[q[:, :, 3] > 0][:, :3], axis=0))
        Image.fromarray(q, "RGBA").save(os.path.join(out_dir, f"{who}.png"))
        Image.fromarray(q, "RGBA").resize((400, 400), Image.Resampling.NEAREST).save(
            os.path.join(preview, f"{who}-master-x5.png")
        )
        print(who, "colours", n, "opaque", int((q[:, :, 3] > 0).sum()))

if __name__ == "__main__":
    main()
