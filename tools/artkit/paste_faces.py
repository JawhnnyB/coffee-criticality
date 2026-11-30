"""Paste model-drawn expressions onto the talk-face masters.

Each mood is an image-to-image of that person's master. Only the face box
is copied back, snapped to the master's own colours, so hair, clothes and
props stay the master's pixels. Talk opens the mouth. Blink shuts the eyes.
Warm's blink is the warm idle.
"""
import os
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MASTER = os.path.join(ROOT, "tools/artkit/masters")
OUT = os.path.join(ROOT, "public/art/ui/faces-gen4")
PREVIEW = os.path.join(ROOT, "docs/audit/2026-11-30-talk-faces")
IMG = "/workspace/artifacts/imagine_images"
S = 80
MOODS = ["even", "warm", "soft", "wry", "sharp", "tired"]
FRAMES = ["idle", "talk", "blink"]

# x, y, w, h. Eyes, brows and mouth. Not the hair or the prop.
BOX = {
    "mabel": (20, 12, 24, 18),
    "holt": (27, 11, 22, 18),
    "elena": (29, 13, 20, 16),
    "tommy": (26, 14, 18, 16),
    "marcus": (32, 12, 18, 16),
    "priya": (26, 14, 18, 16),
    "jordan": (24, 16, 18, 16),
    "colt": (18, 11, 18, 16),
}

SRC = {
    "holt": ["657d69bf-76f5-4cff-b31c-f3d89d6263ed", "00be1ed5-3c69-4b47-9c14-88b7d6a07e7e", "49dae087-ad29-4de3-9355-1e56731f5597", "f71998c4-0487-4080-8fd8-bc1cf6d58039", "3c363c05-8c57-4745-b505-dff97b1067ff", "d85433ca-6446-46fa-b8cb-45cd9ee33bc3"],
    "mabel": ["41ad5aa9-7514-46cf-851e-19a8d67318ff", "9f6dca22-979e-4aad-a570-5c28f89681b7", "8b988479-ae49-4b5d-865d-8c8534093c6e", "21977052-fc66-4e41-a6a2-2dac86d106f8", "19d0dfb7-4737-4e8a-b054-79c53fe04044", "d6073725-d544-4def-9167-0314ae051dc7"],
    "elena": ["ae6dce1b-d846-4855-be48-bffb0663aa57", "ca0a50e1-0ac7-4b15-921e-e5e02a30e22b", "618c7f64-85fe-43f2-bb9a-ab081fb9056f", "0faa7216-7ab8-4bca-82dc-7fc6fcd26ec2", "edfd4efe-9d19-4ecf-b39f-65c114b88253", "33437f4c-f493-429c-b845-d4b9ce799eba"],
    "tommy": ["84a886b3-b962-4da2-8913-beed684a35c7", "4826374f-69ec-406b-a672-3463be590ea0", "83eb1307-1f22-49f5-9888-67cb5a108a72", "2756cf92-4b9c-49f4-92b6-9131702c6305", "117b796a-f482-4b8b-8f5d-6d58d20fb8a6", "b5aa0bab-acdb-4416-b393-957348b0f97e"],
    "marcus": ["e3012294-0c05-4712-8414-1ddb493de325", "dd3ebba6-099a-4355-b102-d8109c51ffd6", "a1a7d43c-2e5a-43ca-b3f4-4c2867fb647b", "2156bb6b-fe7c-4338-b161-3f1595035869", "3ff86a1b-14ac-4f09-9446-ec7bda79417c", "ddd2bbfc-c503-450a-b8e1-376e4cae23dc"],
    "priya": ["167c0a29-dfff-4733-b6f2-60dcdef55048", "aefbfc98-c077-437d-9190-d5b75409e9fa", "674fc58a-61ed-495d-aa76-d2c7ef5315a2", "768877c1-8082-41c7-b33c-d4a33eed4218", "54ed2bb1-df82-4346-b863-f7f29880e31a", "613c41f0-9f65-4472-b83d-b6c81dcf1c4a"],
    "jordan": ["ff2c93ec-d8e3-4e40-a236-1a5173198f45", "3b22a1fc-e705-4d4a-af19-465021854a86", "f21d534e-ce71-492b-988a-d013b71e9cc6", "15086b57-5275-4305-b40c-d2c7b303e9b8", "62867afe-f86a-4e6c-b4f7-4682a6f90260", "a9c91ebb-5dd8-4385-a675-3c4d4d228010"],
    "colt": ["ee92ebd1-68a9-4bc9-85b7-cb6775d9e088", "9c0f6915-8f20-4183-957c-a3a1274fff2a", "a00ea79e-b5a3-412e-bdf8-4b0e66d1a9d2", "34de6fbc-3f03-4311-8d9c-c82cb4138348", "571a1578-6558-4d32-b94f-11515fe3c15c", "a8f103ce-6b74-47ce-8981-d3c7849b5111"],
}

def key_place(path, master):
    rgb = np.asarray(Image.open(path).convert("RGB"))
    h, w = rgb.shape[:2]
    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)
    dark = (r < 36) & (g < 36) & (b < 36)
    mag = (r > 160) & (b > 100) & (g < 120) & ((r - g) > 40)
    bg = dark | mag
    vis = np.zeros((h, w), np.uint8)
    stack = [(0, x) for x in range(0, w, 3)] + [(h - 1, x) for x in range(0, w, 3)]
    stack += [(y, 0) for y in range(0, h, 3)] + [(y, w - 1) for y in range(0, h, 3)]
    while stack:
        y, x = stack.pop()
        if y < 0 or x < 0 or y >= h or x >= w or vis[y, x] or not bg[y, x]:
            continue
        vis[y, x] = 1
        stack.extend(((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
    alpha = np.where(vis, 0, 255).astype(np.uint8)
    alpha[(r > 150) & (b > 90) & (g < 90) & ((r - g) > 50)] = 0
    rgba = np.dstack([rgb, alpha])
    ys, xs = np.where(alpha > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = rgba[y0:y1, x0:x1]
    mys, mxs = np.where(master[:, :, 3] > 0)
    my0, my1, mx0, mx1 = mys.min(), mys.max() + 1, mxs.min(), mxs.max() + 1
    small = np.asarray(Image.fromarray(crop, "RGBA").resize((mx1 - mx0, my1 - my0), Image.Resampling.BOX))
    canvas = np.zeros_like(master)
    canvas[my0:my1, mx0:mx1] = small
    canvas[:, :, 3] = np.where(canvas[:, :, 3] > 140, 255, 0)
    return canvas

def shift(pic, dy, dx):
    out = np.zeros_like(pic)
    y0s, y0d = max(0, dy), max(0, -dy)
    x0s, x0d = max(0, dx), max(0, -dx)
    hh, ww = S - abs(dy), S - abs(dx)
    out[y0s:y0s + hh, x0s:x0s + ww] = pic[y0d:y0d + hh, x0d:x0d + ww]
    return out

def snap(pic, pal):
    out = pic.copy()
    ys, xs = np.where(pic[:, :, 3] > 0)
    if len(ys) == 0:
        return out
    cols = pic[ys, xs, :3].astype(np.int32)
    dist = ((cols[:, None, :] - pal[None, :, :]) ** 2).sum(2)
    out[ys, xs, :3] = pal[dist.argmin(1)]
    out[ys, xs, 3] = 255
    return out

def align(gen, master, box):
    x, y, w, h = box
    best = (1e9, (0, 0))
    yy, xx = np.ogrid[:S, :S]
    face = (yy >= y) & (yy < y + h) & (xx >= x) & (xx < x + w)
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            s = shift(gen, dy, dx)
            both = (s[:, :, 3] > 0) & (master[:, :, 3] > 0) & ~face
            if both.sum() < 200:
                continue
            err = np.abs(s[:, :, :3].astype(np.int16) - master[:, :, :3].astype(np.int16))[both].mean()
            if err < best[0]:
                best = (float(err), (dy, dx))
    return shift(gen, *best[1]), best

def paste(master, aligned, box):
    out = master.copy()
    x, y, w, h = box
    src = aligned[y:y + h, x:x + w]
    take = src[:, :, 3] > 0
    out[y:y + h, x:x + w][take] = src[take]
    return out

def skin_tone(frame, box):
    x, y, w, h = box
    pix = frame[y:y + h, x:x + w]
    cols = pix[pix[:, :, 3] > 0][:, :3].astype(np.int16)
    if len(cols) == 0:
        return (200, 150, 110)
    lum = cols[:, 0].astype(int) + cols[:, 1] + cols[:, 2]
    # the mid of the lighter half is skin, not the ink
    light = cols[lum >= np.median(lum)]
    return tuple(int(v) for v in np.median(light, axis=0))

def ink_tone(frame, box, skin):
    x, y, w, h = box
    pix = frame[y:y + h, x:x + w]
    cols = pix[pix[:, :, 3] > 0][:, :3].astype(np.int16)
    lum = cols.sum(1)
    dark = cols[lum <= np.percentile(lum, 30)]
    if len(dark) == 0:
        return skin
    return tuple(int(v) for v in np.median(dark, axis=0))

def blink(frame, box):
    """Shut the eyes with a lid in the face's own dark tone. No X."""
    out = frame.copy()
    x, y, w, h = box
    skin = skin_tone(out, box)
    ink = ink_tone(out, box, skin)
    sub = out[y:y + int(h * 0.62), x:x + w]
    lum = sub[:, :, :3].astype(int).sum(2)
    skin_l = sum(skin)
    dark = (sub[:, :, 3] > 0) & (lum < skin_l - 80)
    # two eyes: split the box in half
    mid = w // 2
    for x0, x1 in ((0, mid), (mid, w)):
        eye = dark[:, x0:x1]
        ys, xs = np.where(eye)
        if len(ys) < 2:
            continue
        y_top = ys.min()
        # fill the eye, then a one-pixel lid along its top
        for yy, xx in zip(ys, xs):
            sub[yy, x0 + xx, :3] = skin
        for xx in range(xs.min(), xs.max() + 1):
            sub[y_top, x0 + xx, :3] = ink
            sub[y_top, x0 + xx, 3] = 255
    out[y:y + int(h * 0.62), x:x + w] = sub
    return out

def talk(frame, box):
    """Open the mouth that is already there. Corners stay. No new rectangle."""
    out = frame.copy()
    x, y, w, h = box
    y0 = y + int(h * 0.55)
    sub = out[y0:y + h, x:x + w]
    if sub.shape[0] < 3:
        return out
    skin = np.array(skin_tone(out, box))
    ink = ink_tone(out, box, tuple(skin))
    lum = sub[:, :, :3].astype(int).sum(2)
    # the mouth row is the darkest row in the lower face
    row_score = []
    for i in range(sub.shape[0]):
        row_score.append(lum[i].mean() if (sub[i, :, 3] > 0).any() else 999)
    i = int(np.argmin(row_score))
    # centre of the dark pixels on that row
    dark = np.where(lum[i] < lum[i].mean())[0]
    if len(dark) < 2:
        dark = np.arange(w // 2 - 1, w // 2 + 2)
    c0, c1 = int(dark.min()), int(dark.max())
    # one row of interior under the lip, inset so the corners stay up
    j = min(i + 1, sub.shape[0] - 1)
    a, b = c0 + 1, c1
    if b - a < 2:
        a, b = max(0, w // 2 - 1), min(w, w // 2 + 2)
    for xx in range(a, b):
        sub[j, xx, :3] = ink
        sub[j, xx, 3] = 255
    # a light tooth if the opening is wide enough and a light colour exists
    if b - a >= 3:
        light = skin.copy()
        light = np.clip(light + 30, 0, 255)
        sub[j, (a + b) // 2, :3] = light
    out[y0:y + h, x:x + w] = sub
    return out

def build(who):
    master = np.asarray(Image.open(os.path.join(MASTER, f"{who}.png")).convert("RGBA"))
    pal = np.unique(master[master[:, :, 3] > 0][:, :3], axis=0).astype(np.int32)
    box = BOX[who]
    idles = {}
    for mood, name in zip(MOODS, SRC[who]):
        gen = snap(key_place(os.path.join(IMG, name + ".jpg"), master), pal)
        aligned, (err, (dy, dx)) = align(gen, master, box)
        idles[mood] = paste(master, aligned, box)
        changed = np.any(idles[mood][box[1]:box[1] + box[3], box[0]:box[0] + box[2], :3]
                         != master[box[1]:box[1] + box[3], box[0]:box[0] + box[2], :3], axis=2).sum()
        print(f"  {who} {mood} shift {(dy, dx)} outside {err:.1f} face {int(changed)}")
    frames = {}
    for mood in MOODS:
        idle = idles[mood]
        frames[(mood, "idle")] = idle
        frames[(mood, "talk")] = talk(idle, box)
        frames[(mood, "blink")] = idle.copy() if mood == "warm" else blink(idle, box)
    # body lock: anything outside the box is the even idle, which is the master
    base = frames[("even", "idle")]
    x, y, w, h = box
    keep = np.ones((S, S), bool)
    keep[y:y + h, x:x + w] = False
    for key, pic in frames.items():
        if not np.array_equal(pic[keep], base[keep]):
            # the even idle itself may differ from other moods only inside the box;
            # outside must match the master, so force it
            pic = pic.copy()
            pic[keep] = master[keep]
            frames[key] = pic
    canvas = np.zeros((480, 240, 4), np.uint8)
    bad = []
    for ry, mood in enumerate(MOODS):
        for cx, frame in enumerate(FRAMES):
            pic = frames[(mood, frame)]
            # colours must stay inside the master palette
            cols = pic[pic[:, :, 3] > 0][:, :3]
            extra = [c for c in np.unique(cols, axis=0) if not any(np.array_equal(c, p) for p in pal)]
            if extra:
                # snap the strays (the tooth light)
                frames[(mood, frame)] = snap(pic, pal)
                pic = frames[(mood, frame)]
            canvas[ry * S:(ry + 1) * S, cx * S:(cx + 1) * S] = pic
            n = len(np.unique(pic[pic[:, :, 3] > 0][:, :3], axis=0))
            if n > 15:
                bad.append((mood, frame, n))
    return canvas, frames, bad

def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREVIEW, exist_ok=True)
    order = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan", "colt"]
    strips = []
    for who in order:
        print(who)
        canvas, frames, bad = build(who)
        print("  colours", bad or "ok")
        Image.fromarray(canvas, "RGBA").save(os.path.join(OUT, f"{who}.png"))
        Image.fromarray(canvas, "RGBA").resize((720, 1440), Image.Resampling.NEAREST).save(
            os.path.join(PREVIEW, f"{who}-sheet-x3.png"))
        row = Image.new("RGBA", (S * 6, S), (0, 0, 0, 0))
        for i, mood in enumerate(MOODS):
            row.alpha_composite(Image.fromarray(frames[(mood, "idle")], "RGBA"), (i * S, 0))
        big = row.resize((S * 6 * 3, S * 3), Image.Resampling.NEAREST)
        bg = Image.new("RGB", big.size, (42, 30, 28))
        bg.paste(big, mask=big.split()[-1])
        bg.save(os.path.join(PREVIEW, f"{who}-moods-x3.png"))
        strips.append(bg)
    contact = Image.new("RGB", (strips[0].width, sum(s.height for s in strips)), (28, 20, 18))
    y = 0
    for s in strips:
        contact.paste(s, (0, y))
        y += s.height
    # no mood labels: this is the blind read
    contact.save(os.path.join(PREVIEW, "moods-contact-3x.png"))
    print("contact", contact.size)

if __name__ == "__main__":
    main()
