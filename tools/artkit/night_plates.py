#!/usr/bin/env python3
"""
Night Watch camera pictures: full-size originals in, game-size files out.

  python3 tools/artkit/night_plates.py ORIGINALS_DIR LOOPS_FIRST_DIR LOOPS_SECOND_DIR

ORIGINALS_DIR is public/nightwatch/originals on g/image-originals (Grok Imagine, 1792x1008).
LOOPS_FIRST_DIR is public/nightwatch/loops at d8872aaf; LOOPS_SECOND_DIR is the same folder at the branch tip.
Pictures in reference/night-cameras/repairs/ replace the original of the same name: those are Claude's repairs in code.

Every picture of one camera gets the same lift, so a problem never gives itself away by brightness.
Loops are cut to the part where nothing drifts, then cross-faded so the last frame meets the first.
"""
import os
import subprocess
import sys

import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, "public", "nightwatch", "plates")
LOOP_OUT = os.path.join(ROOT, "public", "nightwatch", "loops")
FIX = os.path.join(ROOT, "reference", "night-cameras", "repairs")

# camera -> every picture taken by it, the normal one first
CAMERAS = {
    "pwr-1-containment": ["f-seal", "f-rcphot", "f-insul"],
    "pwr-2-pressurizer": ["f-porv", "f-heaters", "f-ladder"],
    "pwr-3-msiv": ["f-dump", "f-tube", "f-deadmon", "f-valveshut", "f-packing"],
    "pwr-4-turbine": ["f-pump", "f-heaterlost", "f-sticker", "f-tag", "o-cup"],
    "pwr-5-corridor": ["pwr-5-corridor-valve", "f-valve14", "f-door", "f-boots", "f-dilution", "f-radwaste", "f-bus", "o-chair", "o-hat", "o-cat", "o-figure"],
    "pwr-6-pool": ["f-bag", "f-sheet", "f-level", "f-poolhaze", "o-glove"],
    "pwr-7-yard": ["f-arc", "f-linedown", "f-xfmr", "o-fog", "o-deer"],
    "pwr-8-intake": ["f-leaves", "f-jelly", "o-gull"],
    "bwr-1-drywell": ["f-recirc-seal", "f-dw-floor", "f-recirc-oil"],
    "bwr-2-torus": ["f-srv-weep", "f-srv-seat", "f-torus-warm"],
    "bwr-3-tunnel": ["f-msl-rad", "f-tunnel-rad", "f-tunnel-flow", "o-moth"],
    "pebble-1-cavity": ["f-cavity-hot", "f-cavity-rad"],
    "pebble-2-blower": ["f-blower-vib", "f-blower-hot", "f-moisture", "f-tube-weep"],
    "pebble-3-discharge": ["f-pebble-jam", "f-discharge-bridge", "f-pebble-dust"],
    "salt-1-cell": ["f-cell-heater", "f-trace-out", "f-cell-band"],
    "salt-2-freeze": ["f-freeze-air", "f-fan-down", "f-plug-warm"],
    "salt-3-offgas": ["f-offgas-press", "f-bed-rad", "f-bed-plug"],
}
DESK = ["desk-night", "desk-dawn", "desk-trip"]

# loop -> (which folder, first frame, last frame, frames of cross-fade, camera)
LOOPS = {
    "pwr-6-pool": (2, 0, 144, 18, "pwr-6-pool"),
    "pwr-8-intake": (1, 0, 120, 18, "pwr-8-intake"),
    "bwr-2-torus": (1, 0, 144, 18, "bwr-2-torus"),
    "pwr-5-corridor": (1, 0, 144, 6, "pwr-5-corridor"),
    "f-packing": (1, 0, 84, 18, "pwr-3-msiv"),
    "f-poolhaze": (1, 0, 66, 18, "pwr-6-pool"),
    "f-rcphot": (1, 0, 144, 18, "pwr-1-containment"),
    "f-arc": (2, 0, 144, 6, "pwr-7-yard"),
    "f-seal": (2, 0, 144, 18, "pwr-1-containment"),
    "f-recirc-seal": (2, 0, 144, 18, "bwr-1-drywell"),
}


def picture(src, name):
    fixed = os.path.join(FIX, name + ".jpg")
    img = cv2.imread(fixed if os.path.exists(fixed) else os.path.join(src, name + ".jpg"))
    if img is None:
        raise SystemExit("missing picture " + name)
    return cv2.resize(img, (960, 540), interpolation=cv2.INTER_AREA)


def lift(img):
    """Lookup table for one camera. A bright corridor stays as it is; a dark room comes up enough for a phone."""
    g = 1.0 if img.mean() > 60 else 0.78
    return np.array([min(255, round(((v / 255) ** g) * 255)) for v in range(256)], np.uint8)


def webp(name, img, q=80):
    cv2.imwrite(os.path.join(OUT, name + ".webp"), img, [cv2.IMWRITE_WEBP_QUALITY, q])


def loop(path, a, b, fade, lut, dest):
    cap = cv2.VideoCapture(path)
    frames = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        frames.append(cv2.LUT(cv2.resize(f, (960, 540), interpolation=cv2.INTER_AREA), lut))
    frames = frames[a : b + 1]
    k = len(frames) - fade
    p = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "960x540", "-r", "24", "-i", "-", "-an",
         "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest],
        stdin=subprocess.PIPE,
    )
    for i in range(k):
        f = cv2.addWeighted(frames[i], i / fade, frames[k + i], 1 - i / fade, 0) if i < fade else frames[i]
        p.stdin.write(cv2.cvtColor(f, cv2.COLOR_BGR2RGB).tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg failed on " + dest)


def main():
    src, one, two = sys.argv[1:4]
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(LOOP_OUT, exist_ok=True)
    luts = {}
    for cam, more in CAMERAS.items():
        base = picture(src, cam)
        luts[cam] = lift(base)
        webp(cam, cv2.LUT(base, luts[cam]))
        for name in more:
            webp(name, cv2.LUT(picture(src, name), luts[cam]))
    for name in DESK:
        webp(name, picture(src, name), 84)
    for name, (folder, a, b, fade, cam) in LOOPS.items():
        loop(os.path.join(one if folder == 1 else two, name + ".mp4"), a, b, fade, luts[cam], os.path.join(LOOP_OUT, name + ".mp4"))


if __name__ == "__main__":
    main()
