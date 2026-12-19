#!/usr/bin/env bash
# Run the Coffee & Criticality MCNP set.
#
#   ./run_all.sh                 # every input, full histories, in run_order.txt order
#   ./run_all.sh --quick         # short runs (5,000 x 40 cycles) to test the setup and time it
#   ./run_all.sh pwr_core        # only inputs whose name contains "pwr_core"
#   ./run_all.sh --tasks 16      # threads (default: all cores)
#   ./run_all.sh --force         # rerun inputs that already have output
#
# Environment:
#   MCNP      the MCNP executable (default: mcnp6)
#   DATAPATH  the folder holding xsdir and the data (MCNP needs this)
#   KEEP_RUNTPE=1 keeps the runtpe restart files (large); default deletes them
#
# Each run goes in runs/<reactor>/<name>/ (or runs_quick/...), with outp, mctal, meshtal and
# mcnp.log. Then: python3 extract.py

set -u
cd "$(dirname "$0")"
MCNP="${MCNP:-mcnp6}"
TASKS="$(nproc 2>/dev/null || echo 4)"
QUICK=0
FORCE=0
FILTER=""
while [ $# -gt 0 ]; do
  case "$1" in
    --quick) QUICK=1 ;;
    --force) FORCE=1 ;;
    --tasks) TASKS="$2"; shift ;;
    -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
    *) FILTER="$1" ;;
  esac
  shift
done

if ! command -v "$MCNP" >/dev/null 2>&1; then
  echo "Cannot find '$MCNP'. Set MCNP=/path/to/mcnp6 or add it to PATH." >&2
  exit 1
fi
if [ -z "${DATAPATH:-}" ]; then
  echo "DATAPATH is not set. Point it at your MCNP data folder (the one with xsdir)." >&2
  exit 1
fi

ROOT="runs"
[ "$QUICK" = 1 ] && ROOT="runs_quick"
mkdir -p "$ROOT"
LOG="$ROOT/run_all.log"
echo "$(date '+%F %T') start: MCNP=$MCNP TASKS=$TASKS QUICK=$QUICK FILTER='$FILTER'" | tee -a "$LOG"

while read -r rel; do
  case "$rel" in ''|\#*) continue ;; esac
  [ -n "$FILTER" ] && [[ "$rel" != *"$FILTER"* ]] && continue
  inp="inputs/$rel.i"
  [ -f "$inp" ] || { echo "missing $inp" | tee -a "$LOG"; continue; }
  dir="$ROOT/$rel"
  if [ -f "$dir/outp" ] && [ "$FORCE" = 0 ]; then
    echo "skip  $rel (has output; --force to rerun)"
    continue
  fi
  rm -rf "$dir"
  mkdir -p "$dir"
  if [ "$QUICK" = 1 ]; then
    sed -E 's/^kcode .*/kcode 5000 1 10 40/' "$inp" > "$dir/inp"
  else
    cp "$inp" "$dir/inp"
  fi
  t0=$(date +%s)
  ( cd "$dir" && "$MCNP" i=inp tasks "$TASKS" > mcnp.log 2>&1 )
  rc=$?
  t1=$(date +%s)
  [ "${KEEP_RUNTPE:-0}" = 1 ] || rm -f "$dir/runtpe"
  k=$(grep -m1 "final estimated combined collision/absorption/track-length keff" "$dir/outp" 2>/dev/null \
      | sed -E 's/.*keff = *([0-9.]+) with an estimated standard deviation of *([0-9.]+).*/\1 +- \2/')
  if [ -z "$k" ]; then
    status="FAILED (exit $rc): see $dir/mcnp.log and $dir/outp"
  else
    status="k = $k"
  fi
  printf '%s  %-45s %6ss  %s\n' "$(date '+%F %T')" "$rel" "$((t1 - t0))" "$status" | tee -a "$LOG"
done < run_order.txt

echo "$(date '+%F %T') done. Next: python3 extract.py$( [ "$QUICK" = 1 ] && echo ' --runs runs_quick')" | tee -a "$LOG"
