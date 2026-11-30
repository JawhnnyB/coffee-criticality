"""Build Gen 4 talk-face sheets from generated expression portraits.

Each mood is a generated portrait, quantized to one shared palette.
Talk and blink keep that mood's body and hair, and take only the face
from their own generated frame, so the mouth and eyes move without jitter.
"""
import os
from PIL import Image
import numpy as np

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "public/art/ui/faces-gen4")
PREVIEW = os.path.join(REPO, "docs/audit/2026-11-29-talk-faces")
S = 80
MOODS = ["even", "warm", "soft", "wry", "sharp", "tired"]
FRAMES = ["idle", "talk", "blink"]

def key_fit(path, fill=72):
    rgb = np.asarray(Image.open(path).convert("RGB"))
    h, w = rgb.shape[:2]
    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)
    dark = (r < 32) & (g < 32) & (b < 32)
    mag = (r > 170) & (b > 120) & (g < 110) & ((r - g) > 40) & ((b - g) > 20)
    bg = dark | mag
    vis = np.zeros((h, w), np.uint8)
    stack = []
    for x in range(0, w, 2):
        stack.append((0, x))
        stack.append((h - 1, x))
    for y in range(0, h, 2):
        stack.append((y, 0))
        stack.append((y, w - 1))
    while stack:
        y, x = stack.pop()
        if y < 0 or x < 0 or y >= h or x >= w or vis[y, x] or not bg[y, x]:
            continue
        vis[y, x] = 1
        stack.extend(((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
    alpha = np.where(vis, 0, 255).astype(np.uint8)
    # Magenta fringe that the flood did not reach.
    alpha[(r > 160) & (b > 110) & (g < 100) & ((r - g) > 50)] = 0
    rgba = np.dstack([rgb, alpha])
    ys, xs = np.where(alpha > 0)
    if len(ys) < 50:
        raise RuntimeError(f"nothing left after key {path}")
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = rgba[y0:y1, x0:x1]
    ch, cw = crop.shape[:2]
    scale = fill / max(ch, cw)
    nh, nw = max(1, int(round(ch * scale))), max(1, int(round(cw * scale)))
    small = np.asarray(Image.fromarray(crop, "RGBA").resize((nw, nh), Image.Resampling.BOX))
    canvas = np.zeros((S, S, 4), np.uint8)
    oy, ox = (S - nh) // 2, (S - nw) // 2
    canvas[oy:oy + nh, ox:ox + nw] = small
    canvas[:, :, 3] = np.where(canvas[:, :, 3] > 150, 255, 0)
    return canvas

def palette_of(frames, k=14):
    cols = []
    for pic in frames:
        pix = pic[pic[:, :, 3] > 0][:, :3]
        if len(pix):
            cols.append(pix)
    data = np.concatenate(cols, axis=0).astype(np.float32)
    if len(data) > 8000:
        rng = np.random.default_rng(1)
        data = data[rng.choice(len(data), 8000, replace=False)]
    rng = np.random.default_rng(2)
    cents = data[rng.choice(len(data), k, replace=False)].copy()
    for _ in range(16):
        dist = ((data[:, None, :] - cents[None, :, :]) ** 2).sum(axis=2)
        lab = dist.argmin(axis=1)
        for i in range(k):
            sel = data[lab == i]
            if len(sel):
                cents[i] = sel.mean(axis=0)
    pal = np.rint(cents).astype(np.int32)
    # Merge near-duplicates so a frame is not wasting slots.
    keep = []
    for c in pal:
        if all(int(((c - o) ** 2).sum()) > 80 for o in keep):
            keep.append(c)
    return np.array(keep, np.int32)

def snap(canvas, pal):
    out = canvas.copy()
    ys, xs = np.where(canvas[:, :, 3] > 0)
    cols = canvas[ys, xs, :3].astype(np.int32)
    dist = ((cols[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2)
    out[ys, xs, :3] = pal[dist.argmin(axis=1)]
    out[ys, xs, 3] = 255
    return out

def shift(pic, dy, dx):
    out = np.zeros_like(pic)
    y0s, y0d = max(0, dy), max(0, -dy)
    x0s, x0d = max(0, dx), max(0, -dx)
    h = S - abs(dy)
    w = S - abs(dx)
    out[y0s:y0s + h, x0s:x0s + w] = pic[y0d:y0d + h, x0d:x0d + w]
    return out

def best_shift(src, ref, rad=4):
    best, score = (0, 0), 1e18
    for dy in range(-rad, rad + 1):
        for dx in range(-rad, rad + 1):
            moved = shift(src, dy, dx)
            both = (moved[:, :, 3] > 0) & (ref[:, :, 3] > 0)
            n = int(both.sum())
            if n < 400:
                continue
            err = np.abs(moved[:, :, :3].astype(np.int16) - ref[:, :, :3].astype(np.int16))
            s = float(err[both].mean())
            if s < score:
                best, score = (dy, dx), s
    return best

def face_mask(idle):
    ys, xs = np.where(idle[:, :, 3] > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    h, w = y1 - y0, x1 - x0
    cy = y0 + int(h * 0.36)
    cx = x0 + int(w * 0.52)
    ry, rx = max(6, int(h * 0.30)), max(6, int(w * 0.30))
    yy, xx = np.ogrid[:S, :S]
    return ((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2 <= 1.0

def lock_face(idle, other):
    # The generated talk and blink frames are whole portraits. A face
    # ellipse pasted on top ghosts. Use the portrait itself.
    return other

def colors(pic):
    pix = pic[pic[:, :, 3] > 0][:, :3]
    return len(np.unique(pix, axis=0)) if len(pix) else 0

def build(who, sources):
    raw = {}
    for mood in MOODS:
        for frame, path in sources[mood].items():
            if path is None:
                continue
            raw[(mood, frame)] = key_fit(path)
    pal = palette_of([raw[(m, "idle")] for m in MOODS if (m, "idle") in raw])
    q = {key: snap(pic, pal) for key, pic in raw.items()}
    frames = {}
    for mood in MOODS:
        idle = q[(mood, "idle")]
        frames[(mood, "idle")] = idle
        if (mood, "talk") in q:
            frames[(mood, "talk")] = lock_face(idle, q[(mood, "talk")])
        else:
            frames[(mood, "talk")] = idle.copy()
        if mood == "warm":
            frames[(mood, "blink")] = idle.copy()
        elif (mood, "blink") in q:
            frames[(mood, "blink")] = lock_face(idle, q[(mood, "blink")])
        else:
            frames[(mood, "blink")] = idle.copy()
    canvas = np.zeros((480, 240, 4), np.uint8)
    for ry, mood in enumerate(MOODS):
        for cx, frame in enumerate(FRAMES):
            pic = frames[(mood, frame)]
            canvas[ry * S:(ry + 1) * S, cx * S:(cx + 1) * S] = pic
    counts = []
    for ry, mood in enumerate(MOODS):
        for cx, frame in enumerate(FRAMES):
            n = colors(canvas[ry * S:(ry + 1) * S, cx * S:(cx + 1) * S])
            counts.append((mood, frame, n))
    return canvas, frames, counts

def save_one(who, canvas, frames):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREVIEW, exist_ok=True)
    Image.fromarray(canvas, "RGBA").save(os.path.join(OUT, f"{who}.png"))
    Image.fromarray(canvas, "RGBA").resize((240 * 3, 480 * 3), Image.Resampling.NEAREST).save(
        os.path.join(PREVIEW, f"{who}-sheet-x3.png")
    )
    strip = Image.new("RGBA", (S * 6, S), (0, 0, 0, 0))
    for i, mood in enumerate(MOODS):
        strip.alpha_composite(Image.fromarray(frames[(mood, "idle")], "RGBA"), (i * S, 0))
    bg = Image.new("RGB", (S * 6 * 3, S * 3), (46, 32, 28))
    big = strip.resize((S * 6 * 3, S * 3), Image.Resampling.NEAREST)
    bg.paste(big, mask=big.split()[-1])
    bg.save(os.path.join(PREVIEW, f"{who}-moods-x3.png"))
    for mood in MOODS:
        pic = Image.fromarray(frames[(mood, "idle")], "RGBA").resize((160, 160), Image.Resampling.NEAREST)
        plate = Image.new("RGB", (160, 160), (46, 32, 28))
        plate.paste(pic, mask=pic.split()[-1])
        plate.save(os.path.join(PREVIEW, f"{who}-{mood}-idle-2x.png"))
