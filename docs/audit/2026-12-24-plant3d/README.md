# The plant in 3D: the PWR and the kit (24 December 2026)

Claude, on `c/plant3d`. Asked for by the owner.

| Check | Result |
|---|---|
| `setup.sh` from an empty folder, Linux, Python 3.13 | Works. Blender 5.3.1 module, no window, no graphics card |
| `build.py pwr`: 157 parts, 22 pipes, 4 loops | Every check passed. 44,856 triangles, 1.19 MB |
| Does the checker catch mistakes? | The first build had 18 faults it found by itself: the pressurizer stood inside a pump, and 12 pipe ends stopped 2 to 33 cm short |
| Sizes | 16 with a published source, 11 marked "placed" |
| The viewer at 390x760 and 1280x760 (`viewer.jpg`) | 0 errors, nothing off the side. Opened, came closer, tapped 20 kinds of part |

**Not checked:** a real phone or a graphics card, `setup.sh` on the owner's PC, and the sizes in `SIZES.md` for the other three plants against the page itself. The PWR's sizes were read through a web reader. The pipe sizes agree in three documents, and the steam generator and pump heights agree in two within half a foot.

**Known limits:** opening the vessel leaves two cold nozzles in the air, because the wedge that comes off has them in it. The steam generator shows 14 of its 3,388 tubes.

`pwr-sheet.jpg` is what `build.py pwr --pictures` makes.
