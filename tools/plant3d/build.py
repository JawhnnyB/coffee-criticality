#!/usr/bin/env python3
"""
Builds a plant and says whether it hangs together.

    python build.py pwr              build it, check it, write out/pwr.glb and out/pwr.json
    python build.py pwr --pictures   and take pictures of it into out/pwr-*.png (a sheet of all of them in out/pwr-sheet.png)
    python build.py pwr --view       and make out/view, a page to turn it round in: python -m http.server -d out/view 8000
    python build.py pwr --keep       and, when every check passes, copy the model into the game (public/models/)
"""
import importlib
import json
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "plants")]
OUT = HERE / "out"


def view(name, glb, meta):
    """The page in viewer/, the model, and the game's own core for it, in one folder that any web server can show."""
    to = OUT / "view"
    (to / "models").mkdir(parents=True, exist_ok=True)
    for f in (HERE / "viewer").iterdir():
        shutil.copy(f, to / f.name)
    for f in (glb, meta):
        shutil.copy(f, to / "models" / f.name)
    font = HERE.parents[1] / "tools" / "artkit" / "faces" / "departure-mono-400.woff2"
    shutil.copy(font, to / font.name)
    core = json.loads((HERE.parents[1] / "src" / "game" / "core3dData.json").read_text())[name]
    s = core["states"][0]
    (to / "models" / f"{name}-core.json").write_text(json.dumps({"xy": core.get("xy"), "w": core.get("w"), "h": core["h"], "r": s.get("r"), "a": s["a"], "label": s["label"]}))
    known = sorted(f.stem for f in (to / "models").glob("*.glb"))
    (to / "models" / "index.json").write_text(json.dumps(known))
    print(f"  page in {to}")


def main():
    names = [a for a in sys.argv[1:] if not a.startswith("--")] or ["pwr"]
    bad = 0
    for name in names:
        OUT.mkdir(exist_ok=True)
        glb, meta = OUT / f"{name}.glb", OUT / f"{name}.json"
        plant, loops, about = importlib.import_module(name).build()
        plant.export(glb, meta, loops, about)
        import check
        faults = check.run(name, glb, meta)
        bad += len(faults)
        if "--pictures" in sys.argv:
            import pictures
            pictures.take(name, glb, OUT)
        if "--view" in sys.argv:
            view(name, glb, meta)
        if "--keep" in sys.argv and not faults:
            to = HERE.parents[1] / "public" / "models"
            to.mkdir(parents=True, exist_ok=True)
            for f in (glb, meta):
                shutil.copy(f, to / f.name)
            print(f"copied into {to}")
    sys.exit(1 if bad else 0)


main()
