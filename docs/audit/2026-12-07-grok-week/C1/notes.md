C1. ΔT with your hands. No model. Drawn by code at 160×90 on PAL, then `pixelize.py plate_dt.png`.

The still shows an operator's hands on a board. The left column has a red band with the level inside it. The right column has a blue band. The round meter between them has a green band and a needle inside that band. No sky, no plume, no digits.

`C1/dt.png` is the old plate on the left and the new one on the right, each at ×3. `pixelize.py --check` reported `plate_dt.png off-palette pixels 0`. `content.ts` now loads `plate_dt.png?v=dt2`.

### Needle, after the next brief

The first needle ran down-left, from the hub (80, 46) to (74, 54), into the cream face. Pillow's arc of 200° to 340°, clockwise from 3 o'clock, is the upper half. The needle now runs from (80, 46) to (78, 34), up into that green arc. `crops/needle.png` is the dial at ×4. The dark stroke is in the green, and the cream below the hub has no stroke. `?v=dt3`. No model.
