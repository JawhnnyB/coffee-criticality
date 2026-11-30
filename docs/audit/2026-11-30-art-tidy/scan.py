# Which pictures in public/ does the game name? Plain paths and templates in src/, matched against every image file.
#   python3 docs/audit/2026-11-30-art-tidy/scan.py   (writes $SCAN_OUT, default /tmp/scan.json)
import os, re, json, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
IMG = re.compile(r"\.(png|jpe?g|webp|gif|svg|mp4|webm|ico)$", re.I)
pub = os.path.join(ROOT, "public")
images = []
for d, _, fs in os.walk(pub):
    for f in fs:
        if IMG.search(f):
            images.append("/" + os.path.relpath(os.path.join(d, f), pub).replace(os.sep, "/"))
# source text the shipped game can read
SRC_EXT = (".ts", ".tsx", ".js", ".mjs", ".jsx", ".css", ".json", ".html", ".webmanifest")
texts = {}
for base in ["src", "server", "public/data", "public/nightwatch", "public/__grok", "index.html", "vite.config.ts", "vite.desktop.config.ts", "src-tauri"]:
    p = os.path.join(ROOT, base)
    if os.path.isfile(p):
        texts[base] = open(p, encoding="utf8", errors="ignore").read(); continue
    for d, dirs, fs in os.walk(p):
        dirs[:] = [x for x in dirs if x not in ("node_modules", "target", "gen")] if base == "src-tauri" else dirs
        for f in fs:
            if f.endswith(SRC_EXT) and not f.endswith(".test.mjs"):
                fp = os.path.join(d, f)
                texts[os.path.relpath(fp, ROOT)] = open(fp, encoding="utf8", errors="ignore").read()
alltext = "\n".join(texts.values())
# template literals with /art/ etc
tmpl = set()
for m in re.finditer(r"`([^`]*?)`", alltext, re.S):
    s = m.group(1)
    if "${" in s and re.search(r"(art/|nightwatch/|\.png|\.jpg|\.mp4|\.webp)", s):
        tmpl.add(s)
pats = []
for s in tmpl:
    s2 = re.sub(r"\?.*$", "", s.split(")")[0] if s.startswith("url(") else s)
    s2 = s2.replace("url(", "")
    rx = ""
    i = 0
    while i < len(s2):
        if s2.startswith("${", i):
            depth = 0; j = i
            while j < len(s2):
                if s2[j] == "{": depth += 1
                elif s2[j] == "}":
                    depth -= 1
                    if depth == 0: break
                j += 1
            rx += r"[^/]*?"; i = j + 1
        else:
            rx += re.escape(s2[i]); i += 1
    pats.append((s, re.compile(rx + "$")))
res = {}
for im in images:
    why = []
    rel = im.lstrip("/")
    if im in alltext or rel in alltext: why.append("path")
    for s, rx in pats:
        if rx.search(im): why.append("tmpl:" + s[:60])
    bn = os.path.basename(im)
    if not why and re.search(r"[\"'`/]" + re.escape(bn), alltext): why.append("basename")
    if not why:
        stem = os.path.splitext(bn)[0]
        if re.search(r"[\"'`]" + re.escape(stem) + r"[\"'`]", alltext): why.append("stem")
    res[im] = why
json.dump({"images": res, "templates": sorted(tmpl)}, open(os.environ.get("SCAN_OUT", "/tmp/scan.json"), "w"), indent=1)
used = [k for k, v in res.items() if v]
unused = [k for k, v in res.items() if not v]
print("images", len(images), "referenced", len(used), "unreferenced", len(unused))
from collections import Counter
print("by kind:", Counter(v[0].split(":")[0] for v in res.values() if v))
c = Counter(os.path.dirname(k) for k in unused)
for d, n in sorted(c.items()): print(f"  {n:4d} {d}")
