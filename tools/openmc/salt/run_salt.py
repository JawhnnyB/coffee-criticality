#!/usr/bin/env python3
"""The salt runs, one after another. Stop it any time and run it again to carry on.

    python run_salt.py --check     every case with almost no neutrons
    python run_salt.py             everything (or name cases: python run_salt.py strip clean_0)
"""
import json
import os
import sys
import time
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "friday")]
import run_friday as R  # noqa: E402  (its watchdog ends a frozen run and tries again)
import salt  # noqa: E402

quick = "--check" in sys.argv
want = [a for a in sys.argv[1:] if not a.startswith("-")]
out = os.path.join(HERE, "out", *(["check"] if quick else []))
os.makedirs(out, exist_ok=True)
jobs, bad, t0 = [c for c in salt.CASES if not want or any(c.startswith(w) for w in want)], [], time.time()
for i, case in enumerate(jobs, 1):
    js = os.path.join(out, case + ".json")
    if os.path.exists(js) and not quick:
        print(f"{i}/{len(jobs)} {case}: already done", flush=True)
        continue
    code = R.one(os.path.join(HERE, "salt.py"), case, out, quick)
    r = json.load(open(js)) if code == 0 and os.path.exists(js) else None
    if not r:
        bad.append(case)
    k = (r["k"][-1] if isinstance(r["k"], list) else r["k"]) if r else None
    print(f"{time.strftime('%H:%M:%S')} {i}/{len(jobs)} {case}: " + (f"k {k:.5f}, {r['seconds']} s" if r else f"FAILED ({code}), see {case}.log"), flush=True)
if not quick and not want:
    with zipfile.ZipFile(os.path.join(HERE, "salt_results.zip"), "w", zipfile.ZIP_DEFLATED) as z:
        for n in sorted(os.listdir(out)):
            if n.endswith((".json", ".log")):
                z.write(os.path.join(out, n), n)
print(f"{len(jobs) - len(bad)} of {len(jobs)} finished, {(time.time() - t0) / 3600:.2f} h" + (f". Look at: {', '.join(bad)}" if bad else ""), flush=True)
sys.exit(bool(bad))
