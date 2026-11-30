"""Hand-cleaned Gen 4 talk faces. The PNGs in public/art/ui/faces-gen4/ are the source.

Mabel and Holt start from a traced master in tools/artkit/masters/. Only the eyes,
mouth and blush change between frames. Hair, clothes, props and the outline do not.
"""
import os
from PIL import Image
import numpy as np

REPO = os.environ.get("CC_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
OUT = os.environ.get("GEN4_OUT", os.path.join(REPO, "public/art/ui/faces-gen4"))
S = 80
MOODS = ["even", "warm", "soft", "wry", "sharp", "tired"]
FRAMES = ["idle", "talk", "blink"]

def rgb_of(im):
    return np.asarray(im.convert("RGBA")).copy()

def put(a, x, y, c):
    if 0 <= x < S and 0 <= y < S and a[y, x, 3] > 0:
        a[y, x, 0], a[y, x, 1], a[y, x, 2], a[y, x, 3] = c[0], c[1], c[2], 255

def px(a, pts, c):
    for x, y in pts:
        put(a, x, y, c)

# Colours taken from the quantized masters so a frame stays inside 15.
M_INK = (32, 22, 18)
M_SKIN = (220, 132, 88)
M_SH = (186, 128, 96)
M_RED = (176, 40, 40)
M_W = (236, 220, 196)
M_BL = (210, 120, 110)

H_INK = (28, 20, 18)
H_SKIN = (232, 190, 150)
H_SH = (176, 124, 92)
H_W = (242, 236, 226)
H_IRIS = (48, 96, 72)
H_RED = (168, 48, 56)
H_BL = (200, 110, 100)

def mabel_eyes(a, kind):
    # Lens interiors only. The glasses rims stay where the master painted them.
    if kind == "open":
        return
    skin, ink, white = M_SKIN, M_INK, M_W
    if kind == "shut":
        px(a, [(23, 18), (24, 18), (25, 18), (30, 17), (31, 17), (32, 17)], skin)
        px(a, [(23, 17), (24, 17), (25, 17), (30, 16), (31, 16), (32, 16)], ink)
        return
    if kind == "happy":
        px(a, [(24, 17), (23, 18), (25, 17), (22, 18), (25, 18), (31, 17), (30, 17), (32, 17), (31, 16)], skin)
        px(a, [(23, 17), (25, 17), (24, 18), (30, 16), (32, 16), (31, 17)], ink)
        return
    if kind == "half":
        px(a, [(23, 17), (24, 17), (25, 17), (30, 16), (31, 16), (32, 16)], ink)
        px(a, [(23, 18)], ink)
        px(a, [(24, 18)], white)
        px(a, [(22, 18), (25, 18), (30, 17), (32, 17)], skin)
        px(a, [(31, 17)], white)
        return
    if kind == "slit":
        px(a, [(23, 17), (24, 17), (25, 17), (23, 18), (25, 18)], ink)
        px(a, [(24, 18)], white)
        px(a, [(30, 16), (31, 16), (32, 16), (30, 17), (32, 17)], ink)
        px(a, [(31, 17)], white)
        return
    if kind == "wink":
        px(a, [(23, 18), (24, 18), (25, 18)], skin)
        px(a, [(23, 17), (24, 17), (25, 17)], ink)
        return

def mabel_mouth(a, kind):
    # Lips sit on y=23-26. Draw the mark only. No skin rectangle.
    ink, red, white, skin = M_INK, M_RED, M_W, M_SKIN
    if kind == "smile":
        px(a, [(28, 24), (33, 24)], ink)
        px(a, [(29, 25), (30, 25), (31, 25), (32, 25)], ink)
    elif kind == "flat":
        px(a, [(28, 24), (29, 24), (30, 24), (31, 24), (32, 24), (33, 24)], skin)
        px(a, [(28, 25), (29, 25), (30, 25), (31, 25), (32, 25), (33, 25)], ink)
    elif kind == "frown":
        px(a, [(29, 24), (30, 24), (31, 24), (32, 24)], ink)
        px(a, [(28, 25), (33, 25)], ink)
        px(a, [(29, 25), (30, 25), (31, 25), (32, 25)], skin)
    elif kind == "smirk":
        px(a, [(30, 24), (31, 24), (32, 24)], ink)
        px(a, [(32, 25), (33, 25)], ink)
    elif kind == "open":
        px(a, [(29, 23), (30, 23), (31, 23), (32, 23)], ink)
        px(a, [(29, 24), (32, 24)], ink)
        px(a, [(30, 24), (31, 24)], red)
        px(a, [(29, 25), (30, 25), (31, 25), (32, 25)], ink)
    elif kind == "laugh":
        px(a, [(28, 23), (29, 23), (30, 23), (31, 23), (32, 23), (33, 23)], ink)
        px(a, [(28, 24), (33, 24)], ink)
        px(a, [(29, 24), (30, 24), (32, 24)], red)
        px(a, [(31, 24)], white)
        px(a, [(29, 25), (30, 25), (31, 25), (32, 25)], red)
        px(a, [(28, 25), (33, 25), (29, 26), (30, 26), (31, 26), (32, 26)], ink)
    elif kind == "oh":
        px(a, [(30, 23), (31, 23)], ink)
        px(a, [(29, 24), (32, 24)], ink)
        px(a, [(30, 24), (31, 24)], red)
        px(a, [(30, 25), (31, 25)], ink)

def mabel_blush(a):
    px(a, [(25, 21), (26, 21), (34, 21), (35, 21)], M_BL)

def paint_mabel(master, mood, frame):
    a = master.copy()
    if mood == "warm" and frame == "blink":
        frame = "idle"
    talk = frame == "talk"
    blink = frame == "blink"
    if mood == "even" and frame == "idle":
        return a
    if mood == "warm":
        mabel_eyes(a, "happy")
        mabel_blush(a)
        mabel_mouth(a, "laugh" if talk else "open")
    elif mood == "soft":
        mabel_eyes(a, "shut" if blink else "half")
        mabel_blush(a)
        if talk:
            mabel_mouth(a, "oh")
    elif mood == "wry":
        mabel_eyes(a, "shut" if blink else "wink")
        mabel_mouth(a, "oh" if talk else "smirk")
    elif mood == "sharp":
        mabel_eyes(a, "shut" if blink else "slit")
        mabel_mouth(a, "oh" if talk else "frown")
    elif mood == "tired":
        mabel_eyes(a, "shut" if blink else "half")
        px(a, [(24, 19), (31, 19)], M_SH)
        mabel_mouth(a, "oh" if talk else "flat")
    else:
        mabel_eyes(a, "shut" if blink else "open")
        if talk:
            mabel_mouth(a, "oh")
    return a

def holt_eyes(a, kind):
    skin, ink, white, iris, shade = H_SKIN, H_INK, H_W, H_IRIS, H_SH
    if kind == "open":
        return
    if kind == "shut":
        px(a, [(30, 17), (38, 17), (37, 17)], shade)
        px(a, [(29, 16), (30, 16), (31, 16), (36, 16), (37, 16), (38, 16)], ink)
        return
    if kind == "happy":
        px(a, [(30, 16), (29, 17), (31, 17), (32, 16), (37, 16), (36, 17), (38, 17), (39, 17)], skin)
        px(a, [(29, 16), (31, 16), (30, 17), (36, 16), (38, 16), (37, 17)], ink)
        return
    if kind == "half":
        px(a, [(30, 17)], iris)
        px(a, [(29, 17), (31, 17)], shade)
        px(a, [(38, 16)], ink)
        px(a, [(38, 17)], white)
        px(a, [(37, 17)], shade)
        return
    if kind == "slit":
        px(a, [(30, 17)], white)
        px(a, [(29, 17), (31, 17)], ink)
        px(a, [(29, 16), (30, 16), (31, 16), (36, 16), (37, 16), (38, 16), (39, 16)], ink)
        px(a, [(38, 17)], white)
        px(a, [(37, 17), (39, 17)], ink)
        return
    if kind == "wink":
        px(a, [(30, 17)], shade)
        px(a, [(29, 16), (30, 16), (31, 16)], ink)
        return

def holt_mouth(a, kind):
    # The lip line is y=25, the smile highlight sits on y=24.
    ink, red, white, skin = H_INK, H_RED, H_W, H_SKIN
    if kind == "smile":
        px(a, [(33, 24), (39, 24)], ink)
        px(a, [(34, 25), (35, 25), (36, 25), (37, 25), (38, 25)], ink)
    elif kind == "flat":
        px(a, [(34, 24), (35, 24), (36, 24)], skin)
        px(a, [(33, 25), (34, 25), (35, 25), (36, 25), (37, 25), (38, 25), (39, 25)], ink)
    elif kind == "frown":
        px(a, [(34, 25), (35, 25), (36, 25), (37, 25)], skin)
        px(a, [(34, 24), (35, 24), (36, 24), (37, 24)], ink)
        px(a, [(33, 25), (38, 25)], ink)
    elif kind == "smirk":
        px(a, [(34, 24)], skin)
        px(a, [(36, 24), (37, 24), (38, 24)], ink)
        px(a, [(38, 25)], ink)
    elif kind == "open":
        px(a, [(34, 24), (35, 24), (36, 24), (37, 24)], ink)
        px(a, [(34, 25), (37, 25)], ink)
        px(a, [(35, 25), (36, 25)], red)
        px(a, [(34, 26), (35, 26), (36, 26), (37, 26)], ink)
    elif kind == "laugh":
        px(a, [(33, 24), (34, 24), (35, 24), (36, 24), (37, 24), (38, 24)], ink)
        px(a, [(33, 25), (38, 25)], ink)
        px(a, [(34, 25), (35, 25), (37, 25)], red)
        px(a, [(36, 25)], white)
        px(a, [(34, 26), (35, 26), (36, 26), (37, 26)], red)
        px(a, [(33, 26), (38, 26), (34, 27), (35, 27), (36, 27), (37, 27)], ink)
    elif kind == "oh":
        px(a, [(35, 24), (36, 24)], ink)
        px(a, [(34, 25), (37, 25)], ink)
        px(a, [(35, 25), (36, 25)], red)
        px(a, [(35, 26), (36, 26)], ink)

def holt_blush(a):
    px(a, [(31, 19), (32, 19), (40, 19), (41, 20)], H_BL)

def paint_holt(master, mood, frame):
    a = master.copy()
    if mood == "warm" and frame == "blink":
        frame = "idle"
    talk = frame == "talk"
    blink = frame == "blink"
    if mood == "even" and frame == "idle":
        return a
    if mood == "warm":
        holt_eyes(a, "happy")
        holt_blush(a)
        holt_mouth(a, "laugh" if talk else "open")
    elif mood == "soft":
        holt_eyes(a, "shut" if blink else "half")
        holt_blush(a)
        if talk:
            holt_mouth(a, "oh")
        else:
            holt_mouth(a, "smile")
    elif mood == "wry":
        holt_eyes(a, "shut" if blink else "wink")
        holt_mouth(a, "oh" if talk else "smirk")
    elif mood == "sharp":
        holt_eyes(a, "shut" if blink else "slit")
        holt_mouth(a, "oh" if talk else "frown")
    elif mood == "tired":
        holt_eyes(a, "shut" if blink else "half")
        px(a, [(30, 18), (38, 18)], H_SH)
        holt_mouth(a, "oh" if talk else "flat")
    else:
        holt_eyes(a, "shut" if blink else "open")
        if talk:
            holt_mouth(a, "oh")
    return a

def eye_at(a, x, y, kind, ink, skin, white):
    if kind == "open":
        return
    if kind == "shut":
        px(a, [(x - 1, y), (x, y), (x + 1, y)], ink)
        px(a, [(x - 1, y + 1), (x, y + 1), (x + 1, y + 1)], skin)
    elif kind == "happy":
        px(a, [(x, y), (x - 1, y + 1), (x + 1, y + 1)], skin)
        px(a, [(x - 1, y), (x + 1, y), (x, y + 1)], ink)
    elif kind == "half":
        px(a, [(x - 1, y), (x, y), (x + 1, y)], ink)
        px(a, [(x, y + 1)], skin)
        px(a, [(x - 1, y + 1), (x + 1, y + 1)], skin)
    elif kind == "slit":
        px(a, [(x - 1, y), (x, y), (x + 1, y), (x - 1, y + 1), (x + 1, y + 1)], ink)
        px(a, [(x, y + 1)], skin)
    elif kind == "wink":
        px(a, [(x - 1, y), (x, y), (x + 1, y)], ink)
        px(a, [(x - 1, y + 1), (x, y + 1), (x + 1, y + 1)], skin)

def mouth_at(a, x, y, kind, ink, red, white, skin):
    if kind == "smile":
        px(a, [(x - 2, y), (x + 2, y)], ink)
        px(a, [(x - 1, y + 1), (x, y + 1), (x + 1, y + 1)], ink)
    elif kind == "flat":
        px(a, [(x - 2, y), (x - 1, y), (x, y), (x + 1, y)], ink)
    elif kind == "frown":
        px(a, [(x - 1, y), (x, y), (x + 1, y)], ink)
        px(a, [(x - 2, y + 1), (x + 2, y + 1)], ink)
        px(a, [(x - 1, y + 1), (x, y + 1), (x + 1, y + 1)], skin)
    elif kind == "smirk":
        px(a, [(x - 1, y), (x, y), (x + 1, y + 1), (x + 2, y + 1)], ink)
    elif kind == "open":
        px(a, [(x - 2, y), (x - 1, y), (x, y), (x + 1, y)], ink)
        px(a, [(x - 2, y + 1), (x + 2, y + 1), (x - 1, y + 2), (x, y + 2), (x + 1, y + 2)], ink)
        px(a, [(x - 1, y + 1), (x + 1, y + 1)], red)
        px(a, [(x, y + 1)], white)
    elif kind == "laugh":
        px(a, [(x - 2, y), (x - 1, y), (x, y), (x + 1, y), (x + 2, y)], ink)
        px(a, [(x - 2, y + 1), (x + 2, y + 1), (x - 2, y + 2), (x + 2, y + 2)], ink)
        px(a, [(x - 1, y + 1), (x + 1, y + 1), (x - 1, y + 2), (x + 1, y + 2)], red)
        px(a, [(x, y + 1)], white)
        px(a, [(x - 1, y + 3), (x, y + 3), (x + 1, y + 3)], ink)
    elif kind == "oh":
        px(a, [(x - 1, y), (x, y), (x + 1, y), (x - 1, y + 2), (x, y + 2), (x + 1, y + 2)], ink)
        px(a, [(x - 1, y + 1), (x + 1, y + 1)], ink)
        px(a, [(x, y + 1)], red)

def paint_cast(master, mood, frame, spec):
    a = master.copy()
    if mood == "warm" and frame == "blink":
        frame = "idle"
    talk = frame == "talk"
    blink = frame == "blink"
    ink, skin, white = spec["ink"], spec["skin"], spec["white"]
    red, blush = spec["red"], spec["blush"]
    L, R, M = spec["L"], spec["R"], spec["M"]
    if mood == "even" and frame == "idle":
        return a
    if mood == "warm":
        eye_at(a, *L, "happy", ink, skin, white)
        eye_at(a, *R, "happy", ink, skin, white)
        px(a, [spec["bL"], spec["bR"]], blush)
        mouth_at(a, *M, "laugh" if talk else "open", ink, red, white, skin)
    elif mood == "soft":
        eye_at(a, *L, "shut" if blink else "half", ink, skin, white)
        eye_at(a, *R, "shut" if blink else "half", ink, skin, white)
        px(a, [spec["bL"], spec["bR"]], blush)
        if talk:
            mouth_at(a, *M, "oh", ink, red, white, skin)
        else:
            mouth_at(a, *M, "smile", ink, red, white, skin)
    elif mood == "wry":
        eye_at(a, *L, "shut" if blink else "wink", ink, skin, white)
        eye_at(a, *R, "shut" if blink else "open", ink, skin, white)
        px(a, [(R[0], R[1] - 2)], ink)
        mouth_at(a, *M, "oh" if talk else "smirk", ink, red, white, skin)
    elif mood == "sharp":
        eye_at(a, *L, "shut" if blink else "slit", ink, skin, white)
        eye_at(a, *R, "shut" if blink else "slit", ink, skin, white)
        px(a, [(L[0] - 1, L[1] - 1), (R[0] + 1, R[1] - 1)], ink)
        mouth_at(a, *M, "oh" if talk else "frown", ink, red, white, skin)
    elif mood == "tired":
        eye_at(a, *L, "shut" if blink else "half", ink, skin, white)
        eye_at(a, *R, "shut" if blink else "half", ink, skin, white)
        px(a, [(L[0], L[1] + 2), (R[0], R[1] + 2)], spec["bag"])
        mouth_at(a, *M, "oh" if talk else "flat", ink, red, white, skin)
    else:
        eye_at(a, *L, "shut" if blink else "open", ink, skin, white)
        eye_at(a, *R, "shut" if blink else "open", ink, skin, white)
        if talk:
            mouth_at(a, *M, "oh", ink, red, white, skin)
    return a

# Anchors are the pupil and the lip centre on each quantized master.
CAST = {
    "elena": dict(ink=(58, 36, 24), skin=(224, 168, 120), white=(244, 236, 216),
                  red=(200, 64, 64), blush=(224, 152, 136), bag=(192, 136, 80),
                  L=(36, 19), R=(42, 19), M=(38, 25), bL=(33, 22), bR=(44, 22),
                  box=(30, 16, 18, 16)),
    "tommy": dict(ink=(42, 24, 16), skin=(224, 168, 120), white=(239, 226, 196),
                  red=(168, 72, 56), blush=(192, 136, 80), bag=(90, 64, 48),
                  L=(31, 20), R=(37, 19), M=(34, 26), bL=(29, 23), bR=(39, 23),
                  box=(27, 16, 16, 16)),
    "marcus": dict(ink=(58, 34, 24), skin=(240, 196, 152), white=(244, 236, 216),
                   red=(160, 64, 56), blush=(212, 156, 112), bag=(192, 100, 58),
                   L=(38, 18), R=(44, 18), M=(40, 24), bL=(35, 21), bR=(46, 21),
                   box=(33, 15, 16, 14)),
    "priya": dict(ink=(26, 16, 12), skin=(201, 142, 98), white=(224, 176, 136),
                  red=(192, 64, 48), blush=(208, 128, 112), bag=(168, 112, 74),
                  L=(32, 20), R=(38, 20), M=(35, 26), bL=(29, 23), bR=(40, 23),
                  box=(27, 17, 16, 14)),
    "jordan": dict(ink=(42, 24, 16), skin=(232, 168, 80), white=(244, 236, 216),
                   red=(192, 80, 64), blush=(224, 152, 128), bag=(184, 128, 80),
                   L=(31, 22), R=(36, 23), M=(34, 28), bL=(28, 25), bR=(39, 26),
                   box=(26, 19, 16, 14)),
    "colt": dict(ink=(42, 32, 28), skin=(245, 201, 160), white=(244, 246, 248),
                 red=(160, 72, 64), blush=(224, 160, 144), bag=(144, 136, 128),
                 L=(24, 16), R=(30, 16), M=(28, 23), bL=(22, 19), bR=(33, 19),
                 box=(20, 13, 16, 14)),
}

def paint_one(who):
    spec = CAST[who]
    def painter(master, mood, frame):
        return paint_cast(master, mood, frame, spec)
    return painter

def sheet(master_path, painter):
    master = rgb_of(Image.open(master_path))
    canvas = np.zeros((480, 240, 4), np.uint8)
    frames = {}
    for ry, mood in enumerate(MOODS):
        for cx, frame in enumerate(FRAMES):
            pic = painter(master, mood, frame)
            frames[(mood, frame)] = pic
            canvas[ry * 80:(ry + 1) * 80, cx * 80:(cx + 1) * 80] = pic
    return canvas, frames

def colors_ok(canvas):
    bad = []
    for ry in range(6):
        for cx in range(3):
            f = canvas[ry * 80:(ry + 1) * 80, cx * 80:(cx + 1) * 80]
            n = len(np.unique(f[f[..., 3] > 0][:, :3], axis=0))
            if n > 15:
                bad.append((MOODS[ry], FRAMES[cx], n))
    return bad

def outside(frames, boxes):
    base = frames[("even", "idle")]
    keep = np.ones(base.shape[:2], dtype=bool)
    for x, y, w, h in boxes:
        keep[y:y + h, x:x + w] = False
    bad = []
    for key, pic in frames.items():
        if not np.array_equal(pic[keep], base[keep]):
            bad.append(key)
    return bad

def main():
    os.makedirs(OUT, exist_ok=True)
    preview = os.path.join(REPO, "docs/audit/2026-11-29-talk-faces")
    os.makedirs(preview, exist_ok=True)
    root = os.path.join(os.path.dirname(__file__), "masters")
    masters = {
        "mabel": (os.path.join(root, "mabel.png"), paint_mabel, [(20, 14, 20, 16), (21, 19, 18, 9)]),
        "holt": (os.path.join(root, "holt.png"), paint_holt, [(26, 13, 20, 16), (26, 19, 18, 10)]),
    }
    for who, spec in CAST.items():
        masters[who] = (os.path.join(root, f"{who}.png"), paint_one(who), [spec["box"]])
    for who, (path, painter, boxes) in masters.items():
        canvas, frames = sheet(path, painter)
        moved = outside(frames, boxes)
        print(who, "colour breaks", colors_ok(canvas) or "none", "outside moved", moved or "none")
        Image.fromarray(canvas, "RGBA").save(os.path.join(OUT, f"{who}.png"))
        Image.fromarray(canvas, "RGBA").resize((240 * 3, 480 * 3), Image.Resampling.NEAREST).save(
            os.path.join(preview, f"{who}-sheet-x3.png")
        )
        for mood in MOODS:
            pic = Image.fromarray(frames[(mood, "idle")], "RGBA")
            pic.resize((160, 160), Image.Resampling.NEAREST).save(
                os.path.join(preview, f"{who}-{mood}-idle-2x.png")
            )
        strip = Image.new("RGBA", (80 * 6, 80), (28, 18, 16, 255))
        for i, mood in enumerate(MOODS):
            strip.alpha_composite(Image.fromarray(frames[(mood, "idle")], "RGBA"), (i * 80, 0))
        strip.resize((80 * 6 * 3, 80 * 3), Image.Resampling.NEAREST).save(
            os.path.join(preview, f"{who}-moods-x3.png")
        )

if __name__ == "__main__":
    main()
