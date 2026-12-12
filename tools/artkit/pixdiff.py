#!/usr/bin/env python3
"""Which changed PNGs really changed? Compares every modified PNG in the working tree with the same file in a git
revision, pixel by pixel.

    python3 tools/artkit/pixdiff.py            # compare with HEAD
    python3 tools/artkit/pixdiff.py main       # compare with another revision
    python3 tools/artkit/pixdiff.py --fix      # also restore the files whose pixels did not change

Our bake tools rewrite every file they own, even when the picture is the same, so git shows bytes changed where
nothing changed. Before a commit, run this: every file it calls "pixels" must be one you meant to change, and the
"bytes only" files should go back (--fix does that).
"""
import io
import subprocess
import sys

from PIL import Image, ImageChops


def git(*a, binary=False):
    return subprocess.run(['git', *a], check=True, capture_output=True, text=not binary).stdout


def main():
    fix = '--fix' in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    rev = args[0] if args else 'HEAD'
    files = [f for f in git('diff', '--name-only', rev).split('\n') if f.endswith('.png')]
    new = [l[3:] for l in git('status', '--porcelain').split('\n') if l.startswith('??') and l.endswith('.png')]
    same = []
    for f in files:
        try:
            old = Image.open(io.BytesIO(git('show', f'{rev}:{f}', binary=True)))
        except subprocess.CalledProcessError:
            print(f'new       {f}')
            continue
        try:
            cur = Image.open(f)
        except FileNotFoundError:
            print(f'deleted   {f}')
            continue
        if old.size != cur.size:
            print(f'pixels    {f}  size {old.size} -> {cur.size}')
            continue
        diff = ImageChops.difference(old.convert('RGBA'), cur.convert('RGBA'))
        # getbbox() on an RGBA image uses the alpha band. Two opaque pictures
        # differ in colour with alpha still 0, so the box comes back empty.
        box = None
        for band in diff.split():
            bb = band.getbbox()
            if not bb:
                continue
            box = bb if box is None else (
                min(box[0], bb[0]), min(box[1], bb[1]),
                max(box[2], bb[2]), max(box[3], bb[3]),
            )
        if box:
            print(f'pixels    {f}  changed in {box}')
        else:
            print(f'bytes only {f}')
            same.append(f)
    for f in new:
        print(f'untracked {f}')
    if fix and same:
        git('checkout', rev, '--', *same)
        print(f'restored {len(same)} bytes-only files')


if __name__ == '__main__':
    main()
