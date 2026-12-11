D. The twenty-six parlor icons are filled pictures. No model.

`AppGlyph` keeps a 16-row list of 16-character strings. `.` is empty. Every other character is a colour in `INK`, taken from `PAL`. One `rect` per run of the same colour. The svg is 32 by 32 and the viewBox stays `0 0 16 16`. At most four colours, plus the dark edge `k` (`#16110d`). Light sits on the upper left. The sheet `icons.png` is those icons at 32 by 32, then times four, on the ink tile, thirteen across.

Order, left to right, top row then bottom: settings, music, design, control, outage, monitor, nightwatch, academy, news, radiation, nrc, results, coremap, cam, catch, fish, plot, horde, delay, golf, rods, pebble, bowl, phys, load, lototo.

Subjects: settings a steel gear with a cream highlight and a gold hub; music a cream cassette; design a gold rod grid; control a steel lever beside a red trip; outage a hook lifting a gold assembly; monitor a screen with a rising line; nightwatch a camera under a cream crescent; academy an open cream book; news a folded white paper; radiation the wine trefoil on goldL, full tile; nrc a page with a round gold seal; results three bars; coremap a dark rim and bright cells; cam a camera with a red dot; catch stacked bars; fish a sky-blue fish; plot axes and a rising trend; horde two blobs; delay falling green bars; golf a cream flag on a green pole; rods four steel rods with gold tips; pebble copper dots; bowl three cream pins and a copper ball; phys nested circles; load a gold and green checker; lototo a red padlock with a cream tag.

No two icons share an outline. Several share a main colour, because the palette has fewer colours than there are icons. The closest silhouettes (coarse 8 by 8 xor) are listed below. None are the same picture.

settings: main s, colours Gls, edge k
music: main c, colours c, edge k
design: main g, colours g, edge k
control: main c, colours clrs, edge k
outage: main g, colours gl, edge k
monitor: main l, colours Gflr, edge k
nightwatch: main l, colours Gcls, edge k
academy: main c, colours c, edge k
news: main p, colours p, edge k
radiation: main G, colours Gw, edge k
nrc: main p, colours Gp, edge k
results: main a, colours afg, edge k
coremap: main d, colours Gdr, edge k
cam: main l, colours lrs, edge k
catch: main c, colours acn, edge k
fish: main b, colours bp, edge k
plot: main c, colours cfgr, edge k
horde: main r, colours nr, edge k
delay: main f, colours f, edge k
golf: main f, colours fp, edge k
rods: main s, colours gs, edge k
pebble: main a, colours a, edge k
bowl: main p, colours np, edge k
phys: main g, colours bgr, edge k
load: main g, colours fg, edge k
lototo: main r, colours clr, edge k

Closest outlines:
(0, 'coremap', 'load', 'd', 'g')
(0, 'design', 'nrc', 'g', 'p')
(1, 'monitor', 'news', 'l', 'p')
(2, 'design', 'monitor', 'g', 'l')
(2, 'monitor', 'nrc', 'l', 'p')
(2, 'music', 'coremap', 'c', 'd')
(2, 'music', 'load', 'c', 'g')
(2, 'music', 'monitor', 'c', 'l')
(3, 'design', 'news', 'g', 'p')
(3, 'music', 'news', 'c', 'p')
(3, 'news', 'coremap', 'p', 'd')
(3, 'news', 'load', 'p', 'g')
(3, 'news', 'nrc', 'p', 'p')
(4, 'monitor', 'coremap', 'l', 'd')
(4, 'monitor', 'load', 'l', 'g')
(4, 'music', 'design', 'c', 'g')
(4, 'music', 'nrc', 'c', 'p')
(5, 'cam', 'lototo', 'l', 'r')
(5, 'coremap', 'phys', 'd', 'g')
(5, 'phys', 'load', 'g', 'g')
(6, 'bowl', 'load', 'p', 'g')
(6, 'cam', 'horde', 'l', 'r')
(6, 'catch', 'horde', 'c', 'r')
(6, 'coremap', 'bowl', 'd', 'p')
(6, 'design', 'coremap', 'g', 'd')
(6, 'design', 'load', 'g', 'g')
(6, 'nrc', 'coremap', 'p', 'd')
(6, 'nrc', 'load', 'p', 'g')
(7, 'catch', 'plot', 'c', 'c')
(7, 'design', 'delay', 'g', 'f')
(7, 'music', 'phys', 'c', 'g')
(7, 'nrc', 'delay', 'p', 'f')
(7, 'results', 'pebble', 'a', 'a')
(8, 'cam', 'catch', 'l', 'c')
(8, 'cam', 'load', 'l', 'g')
(8, 'coremap', 'cam', 'd', 'l')
(8, 'horde', 'pebble', 'r', 'a')
(8, 'music', 'bowl', 'c', 'p')
(8, 'news', 'phys', 'p', 'g')
(9, 'cam', 'phys', 'l', 'g')
(9, 'cam', 'plot', 'l', 'c')
(9, 'monitor', 'delay', 'l', 'f')
(9, 'monitor', 'phys', 'l', 'g')
(9, 'news', 'bowl', 'p', 'p')
(9, 'pebble', 'phys', 'a', 'g')
(9, 'results', 'horde', 'a', 'r')
(10, 'academy', 'nrc', 'c', 'p')
(10, 'academy', 'pebble', 'c', 'a')
(10, 'cam', 'bowl', 'l', 'p')
(10, 'cam', 'pebble', 'l', 'a')
(10, 'coremap', 'horde', 'd', 'r')
(10, 'coremap', 'pebble', 'd', 'a')
(10, 'design', 'academy', 'g', 'c')
(10, 'fish', 'horde', 'b', 'r')
(10, 'horde', 'load', 'r', 'g')
(10, 'monitor', 'bowl', 'l', 'p')
(10, 'music', 'cam', 'c', 'l')
(10, 'news', 'delay', 'p', 'f')
(10, 'pebble', 'load', 'a', 'g')
(11, 'bowl', 'phys', 'p', 'g')
(11, 'coremap', 'lototo', 'd', 'r')
(11, 'design', 'phys', 'g', 'g')
(11, 'horde', 'lototo', 'r', 'r')
(11, 'horde', 'phys', 'r', 'g')
(11, 'load', 'lototo', 'g', 'r')
(11, 'monitor', 'lototo', 'l', 'r')
(11, 'music', 'delay', 'c', 'f')
(11, 'music', 'lototo', 'c', 'r')
(11, 'news', 'cam', 'p', 'l')
(11, 'nightwatch', 'fish', 'l', 'b')
(11, 'nrc', 'phys', 'p', 'g')
(11, 'plot', 'horde', 'c', 'r')
(11, 'results', 'cam', 'a', 'l')
(11, 'results', 'catch', 'a', 'c')
(12, 'cam', 'fish', 'l', 'b')
(12, 'catch', 'fish', 'c', 'b')
(12, 'catch', 'golf', 'c', 'f')
(12, 'catch', 'pebble', 'c', 'a')
(12, 'design', 'bowl', 'g', 'p')
(12, 'fish', 'pebble', 'b', 'a')
(12, 'horde', 'bowl', 'r', 'p')
(12, 'monitor', 'academy', 'l', 'c')
(12, 'monitor', 'cam', 'l', 'l')
(12, 'music', 'horde', 'c', 'r')
(12, 'music', 'pebble', 'c', 'a')
(12, 'news', 'lototo', 'p', 'r')
(12, 'nightwatch', 'lototo', 'l', 'r')
(12, 'nrc', 'bowl', 'p', 'p')
(12, 'phys', 'lototo', 'g', 'r')
(12, 'settings', 'academy', 's', 'c')
(13, 'academy', 'news', 'c', 'p')
(13, 'bowl', 'lototo', 'p', 'r')
(13, 'catch', 'lototo', 'c', 'r')
(13, 'control', 'lototo', 'c', 'r')
(13, 'control', 'news', 'c', 'p')
(13, 'coremap', 'delay', 'd', 'f')
(13, 'coremap', 'plot', 'd', 'c')
(13, 'delay', 'bowl', 'f', 'p')
(13, 'delay', 'load', 'f', 'g')
(13, 'design', 'lototo', 'g', 'r')
(13, 'news', 'horde', 'p', 'r')
(13, 'news', 'pebble', 'p', 'a')
(13, 'nightwatch', 'cam', 'l', 'l')
(13, 'nightwatch', 'catch', 'l', 'c')
(13, 'nightwatch', 'golf', 'l', 'f')
(13, 'nrc', 'lototo', 'p', 'r')
(13, 'outage', 'golf', 'g', 'f')
(13, 'plot', 'golf', 'c', 'f')
(13, 'plot', 'load', 'c', 'g')
(13, 'plot', 'pebble', 'c', 'a')
(13, 'results', 'coremap', 'a', 'd')
(13, 'results', 'load', 'a', 'g')
(14, 'academy', 'horde', 'c', 'r')
(14, 'cam', 'golf', 'l', 'f')
(14, 'catch', 'load', 'c', 'g')
(14, 'catch', 'rods', 'c', 's')
(14, 'control', 'cam', 'c', 'l')
(14, 'control', 'monitor', 'c', 'l')
(14, 'control', 'nrc', 'c', 'p')
(14, 'coremap', 'catch', 'd', 'c')
(14, 'coremap', 'fish', 'd', 'b')
(14, 'design', 'cam', 'g', 'l')
(14, 'design', 'control', 'g', 'c')
(14, 'fish', 'bowl', 'b', 'p')
(14, 'fish', 'load', 'b', 'g')
(14, 'golf', 'bowl', 'f', 'p')
(14, 'monitor', 'horde', 'l', 'r')
(14, 'monitor', 'pebble', 'l', 'a')
(14, 'music', 'academy', 'c', 'c')
(14, 'nrc', 'cam', 'p', 'l')
(14, 'plot', 'lototo', 'c', 'r')
(14, 'results', 'phys', 'a', 'g')
(14, 'results', 'plot', 'a', 'c')
(14, 'settings', 'design', 's', 'g')
(14, 'settings', 'nrc', 's', 'p')
(15, 'academy', 'phys', 'c', 'g')
(15, 'catch', 'phys', 'c', 'g')
(15, 'control', 'outage', 'c', 'g')
(15, 'control', 'results', 'c', 'a')
(15, 'fish', 'phys', 'b', 'g')
(15, 'fish', 'plot', 'b', 'c')
(15, 'monitor', 'nightwatch', 'l', 'l')
(15, 'music', 'plot', 'c', 'c')
(15, 'music', 'results', 'c', 'a')
(15, 'nightwatch', 'bowl', 'l', 'p')
(15, 'nightwatch', 'horde', 'l', 'r')
(15, 'pebble', 'lototo', 'a', 'r')
(15, 'plot', 'bowl', 'c', 'p')
(15, 'results', 'fish', 'a', 'b')
(15, 'results', 'rods', 'a', 's')
(16, 'academy', 'cam', 'c', 'l')
(16, 'academy', 'coremap', 'c', 'd')
(16, 'academy', 'load', 'c', 'g')
(16, 'cam', 'rods', 'l', 's')
(16, 'control', 'coremap', 'c', 'd')
(16, 'control', 'load', 'c', 'g')
(16, 'control', 'pebble', 'c', 'a')
(16, 'design', 'horde', 'g', 'r')
(16, 'design', 'pebble', 'g', 'a')
(16, 'fish', 'golf', 'b', 'f')
(16, 'horde', 'golf', 'r', 'f')
(16, 'horde', 'rods', 'r', 's')
(16, 'music', 'catch', 'c', 'c')
(16, 'music', 'control', 'c', 'c')
(16, 'music', 'fish', 'c', 'b')
(16, 'news', 'plot', 'p', 'c')
(16, 'news', 'results', 'p', 'a')
(16, 'nightwatch', 'delay', 'l', 'f')
(16, 'nightwatch', 'news', 'l', 'p')
(16, 'nightwatch', 'plot', 'l', 'c')
(16, 'nrc', 'horde', 'p', 'r')
(16, 'nrc', 'pebble', 'p', 'a')
(16, 'pebble', 'bowl', 'a', 'p')
(16, 'plot', 'phys', 'c', 'g')
(16, 'results', 'lototo', 'a', 'r')
(16, 'settings', 'control', 's', 'c')
(16, 'settings', 'monitor', 's', 'l')
(17, 'academy', 'delay', 'c', 'f')
(17, 'academy', 'lototo', 'c', 'r')
(17, 'academy', 'results', 'c', 'a')
(17, 'control', 'phys', 'c', 'g')
(17, 'design', 'nightwatch', 'g', 'l')
(17, 'fish', 'delay', 'b', 'f')
(17, 'fish', 'lototo', 'b', 'r')
(17, 'golf', 'lototo', 'f', 'r')
(17, 'monitor', 'plot', 'l', 'c')
(17, 'monitor', 'results', 'l', 'a')
(17, 'music', 'nightwatch', 'c', 'l')
(17, 'news', 'catch', 'p', 'c')
(17, 'news', 'fish', 'p', 'b')
(17, 'nightwatch', 'coremap', 'l', 'd')
(17, 'nightwatch', 'load', 'l', 'g')
(17, 'nightwatch', 'nrc', 'l', 'p')
(17, 'outage', 'cam', 'g', 'l')
(17, 'plot', 'rods', 'c', 's')
(17, 'settings', 'lototo', 's', 'r')
(17, 'settings', 'news', 's', 'p')


tsc (`tsc.txt`), the ten errors that were already there, none in `glyphs.tsx`:

```
src/game/GameApp.tsx(1295,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1314,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1334,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1351,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1368,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1387,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1406,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1425,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1444,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
src/game/GameApp.tsx(1461,22): error TS7006: Parameter 'score' implicitly has an 'any' type.
```

Tests (`tests.txt`), the tail:

```
  type: 'test'
  ...
1..558
# tests 558
# suites 0
# pass 558
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 210145.615025
EXIT:0
```

Parlor contrast (`after/contrast.txt`):

```
desk-1280: 9 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
start-1280: 28 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-settings-1280: 84 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-music-1280: 14 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-design-1280: 52 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-control-1280: 40 text items, 0 under AA, 11 over a picture, 0 in an SVG drawing
win-monitor-1280: 43 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-nightwatch-1280: 34 text items, 0 under AA, 24 over a picture, 0 in an SVG drawing
win-academy-1280: 88 text items, 0 under AA, 0 over a picture, 11 in an SVG drawing
win-news-1280: 7 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-radiation-1280: 28 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-nrc-1280: 92 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-results-1280: 26 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-coremap-1280: 41 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
win-cam-1280: 7 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
home-390: 30 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-settings-390: 83 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-music-390: 13 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-design-390: 51 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-control-390: 39 text items, 0 under AA, 11 over a picture, 0 in an SVG drawing
app-monitor-390: 42 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-nightwatch-390: 33 text items, 0 under AA, 24 over a picture, 0 in an SVG drawing
app-academy-390: 87 text items, 0 under AA, 0 over a picture, 11 in an SVG drawing
app-news-390: 6 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-radiation-390: 27 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-nrc-390: 91 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-results-390: 25 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-coremap-390: 40 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
app-cam-390: 6 text items, 0 under AA, 0 over a picture, 0 in an SVG drawing
page errors: 0
```

### Redraw, after the next brief

Four icons changed. Crops of all twenty-six are `crops/<id>.png`, each the 16×16 glyph at ×4 on the ink tile. The sheet `icons.png` was drawn again.

- radiation: the stem is gone. Three blades and a centre disc, wine on goldL, no other colour. See `crops/radiation.png`.
- catch: a copper basket and one falling block, not a bar chart. Results stays the three bars. See `crops/catch.png` and `crops/results.png`.
- load: one gold bundle in a dark core, and a hand at the corner, not a rod grid. Design stays the grid. See `crops/load.png` and `crops/design.png`.
- cam: a round gold lens and a red tally, not a second screen. Monitor stays the rectangular trend. See `crops/cam.png` and `crops/monitor.png`.

No model.
