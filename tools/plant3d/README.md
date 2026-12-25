# The plant round the core, in 3D

Python scripts that build each reactor plant as a 3D model the game can load. They run inside Blender's own engine, without opening Blender. The PWR is done and is the pattern for the other three.

```bash
tools/plant3d/setup.sh                      # once: gets Blender's Python module, builds the PWR, makes a page to look at it
cd tools/plant3d
.venv/bin/python build.py pwr --view        # build, check, and refresh the page in out/view
.venv/bin/python build.py pwr --pictures    # and take pictures: out/pwr-sheet.png
```

| File | What it is |
|---|---|
| `kit.py` | The building blocks: turned shapes, pipes between nozzles, sizes with sources |
| `plants/pwr.py` | The PWR. Copy its shape for the next plant |
| `SIZES.md` | Published sizes for the other three, and what still has to be looked up |
| `check.py` | Opens the finished file and measures it: pipes joined, loops closed, nothing running through anything, every size sourced, small enough for a phone |
| `pictures.py` | Six views and a sheet. Uses a graphics card if there is one |
| `viewer/` | The page: turn it, open it, color it by temperature, watch the flow, tap a part |

## Why scripts, and not a 3D generator

AI tools that turn a picture into a 3D shape make things that look right and do not connect. That was the trouble with the first camera pictures: turbines with no pipes. Here a pipe can only be made from one nozzle to another, and a separate script measures the finished file.

**Blender's MCP server** lets Claude work in an open Blender window. It is not needed here. It is good for shaping one thing by eye. It runs code the model writes with no safeguards of its own, so save first and watch it.

## What the model is not

A teaching model. Main sizes are published. Where things stand, and small details, are marked "placed" in the file, and the game must never print those as numbers.
