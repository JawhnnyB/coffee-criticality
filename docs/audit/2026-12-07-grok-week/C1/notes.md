C1. ΔT with your hands.

An image model painted the board on 11 December, after the image-tool test in `work/test.png` succeeded. The painting is `reference/painted/plate_dt.png`. `pixelize.py plate_dt.png` box-sampled it to 160×90, snapped it to `PAL`, and wrote `public/art/gen/stills/plate_dt.png` at 320×180. `pixelize.py --check` reported `plate_dt.png off-palette pixels 0`. `content.ts` loads `plate_dt.png?v=dt4`.

The still shows two hands on a board. The left indicator has a red band at the top. The right indicator has a blue band at the top. The round meter between them has a green band across the top and a dark needle from the hub up into that band. The face below the hub is cream. No sky, no plume, no digits. Tesseract found no letters on the source painting.

`C1/dt.png` is the shipped plate at ×3. `crops/needle.png` is the dial at ×4. The dark stroke sits in the green. The cream below the hub has no downward stroke.

The earlier code plate (needle moved by hand, `?v=dt3`) is in git history. This one replaces it.
