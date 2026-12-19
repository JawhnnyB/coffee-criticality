#!/usr/bin/env bash
# Kept for convenience: everything now lives in run.py (search, checks, fixes, retries).
#   ./run_all.sh --doctor | --quick | (nothing) | pwr_core ...
exec python3 "$(dirname "$0")/run.py" "$@"
