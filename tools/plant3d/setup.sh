#!/usr/bin/env bash
# Puts Blender's Python module in tools/plant3d/.venv. No admin rights, nothing outside this folder but uv's own cache.
# Blender itself does not need to be installed. About 450 MB to download, once.
set -euo pipefail
cd "$(dirname "$0")"
if command -v uv >/dev/null; then UV=uv; else
  python3 -m venv .venv-uv && .venv-uv/bin/pip -q install uv && UV=.venv-uv/bin/uv
fi
"$UV" venv -q --python 3.13 .venv            # bpy 5.3 needs exactly Python 3.13; uv fetches it if it is missing
"$UV" pip install -q --python .venv/bin/python "bpy==5.3.1" numpy
if ! .venv/bin/python -c "import bpy; print('Blender', bpy.app.version_string, 'is ready')"; then
  echo "Blender's module is in, but a system library is missing. On Ubuntu or Debian this is usually enough:"
  echo "  sudo apt install libxrender1 libxi6 libxkbcommon0 libsm6 libgl1 libegl1 libxxf86vm1 libxfixes3"
  exit 1
fi
.venv/bin/python build.py pwr --view
echo
echo "To look at it:  $(pwd)/.venv/bin/python -m http.server -d $(pwd)/out/view 8000   then open http://localhost:8000"
