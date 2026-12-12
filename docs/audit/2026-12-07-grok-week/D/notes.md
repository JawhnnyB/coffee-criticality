D. The twenty-six parlor icons, drawn in `src/game/icons/glyphs.tsx`. No model.

Each glyph is 16 rows of 16 characters. `.` is empty. Every other character is a colour in `INK`, from `PAL`. At most four fill colours, plus the dark edge `k` (`#16110d`). The sheet `icons.png` draws each icon at 16×16 on the ink tile `#16110d`, then ×8, thirteen across. A crop of each icon is in `crops/<name>.png`.

Order, left to right, top row then bottom: settings, music, design, control, outage, monitor, nightwatch, academy, news, radiation, nrc, results, coremap, cam, catch, fish, plot, horde, delay, golf, rods, pebble, bowl, phys, load, lototo.

The three pairs that used to match:

- Results stays three bars (copper, gold, leaf). CATCH is a round green gauge with one red needle. It is not a chart. Coarse 8×8 outline xor is 21. Crops: `results.png`, `catch.png`.
- Reactor Design stays a gold rod grid. LOAD is a gold arrow, a red drop, and a sky-blue panel. It is not a grid. Outline xor is 25. Crops: `design.png`, `load.png`.
- Plant Monitor is a screen on a stand with a short trend. CORE CAM is a camera body with a red dot on top. Outline xor is 12. Crops: `monitor.png`, `cam.png`.

Radiation is wine `#704060` on goldL `#e8c450`, the whole tile. Three blades and a centre disc. No stem below the symbol. Crop: `radiation.png`.

NRC is a white page with a round gold seal. The top-right corner folds out and the bottom-right corner is cut, so its outline is not the design grid. Coarse xor against design is 2. Main colour is white, not gold. Crop: `nrc.png`.

The other icons, one subject each: settings a steel gear with a gold hub; music a cream cassette; control a lever and a red trip; outage a hook lifting a gold assembly; nightwatch a camera under a cream crescent; academy an open cream book; news a folded paper; coremap a dark rim and bright cells; fish a sky-blue fish; plot axes and a rising line; horde two blobs; delay a green shape; golf a cream flag; rods four steel rods with gold tips; pebble copper dots; bowl pins and a copper ball; phys nested rings; lototo a red padlock with a cream tag.

No icon uses more than four fill colours besides the edge `k`. settings, control, monitor and nightwatch use four fill colours plus `k`.
