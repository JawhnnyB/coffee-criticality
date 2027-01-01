#!/usr/bin/env python3
"""Fuel for two Friday desks: the BWR bundle bench and the pebble pass desk.

    python run_friday.py --check     every kind of case with almost no neutrons
    python run_friday.py             everything, in order; stop it any time and run it again to carry on
    python run_friday.py bundle      only the bundle (or: pebble)

Use the openmc-env of the first runs, with OPENMC_CROSS_SECTIONS set. A case that stops using the processor is ended and tried again with
other random numbers: big runs on this PC have frozen that way before.
"""
import json
import os
import subprocess
import sys
import time
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
TICK = os.sysconf("SC_CLK_TCK")


def cpu(pid):
    """Processor seconds used by a process and everything it started."""
    total = 0.0
    for p in subprocess.run(["ps", "-o", "pid=", "--ppid", str(pid)], capture_output=True, text=True).stdout.split():
        total += cpu(p)
    try:
        f = open(f"/proc/{pid}/stat").read().rsplit(")", 1)[1].split()
        return total + (int(f[11]) + int(f[12]) + int(f[13]) + int(f[14])) / TICK
    except OSError:
        return total


def one(script, case, out, quick=False):
    log = os.path.join(out, case + ".log")
    for seed in (1, 101, 201):
        env = dict(os.environ, CC_OUT=out, CC_SEED=str(seed), **({"CC_QUICK": "1"} if quick else {}))
        with open(log, "a") as f:
            p = subprocess.Popen([sys.executable, "-u", "-W", "ignore", os.path.join(HERE, script), case], stdout=f, stderr=subprocess.STDOUT, env=env)
            used, slow = cpu(p.pid), 0
            try:
                while True:
                    try:
                        code = p.wait(60)
                        break
                    except subprocess.TimeoutExpired:
                        now = cpu(p.pid)
                        slow = slow + 1 if now - used < 90 else 0       # a frozen run keeps one thread of sixteen spinning: 60 s a minute
                        used = now
                        if slow >= 8:
                            subprocess.run(["pkill", "-P", str(p.pid)])
                            p.kill()
                            p.wait()
                            code = "stuck"
                            break
            except KeyboardInterrupt:
                subprocess.run(["pkill", "-P", str(p.pid)])
                p.terminate()
                raise
        if code != "stuck":
            return code
        print(f"  {case}: stuck with seed {seed}", flush=True)
    return "stuck"


def main():
    import bundle
    import pebble
    want = [a for a in sys.argv[1:] if not a.startswith("-")]
    jobs = [("bundle.py", c) for c in bundle.CASES] + [("pebble.py", c) for c in pebble.CASES]
    if want:
        jobs = [j for j in jobs if any(j[0].startswith(w) or j[1].startswith(w) for w in want)]
    out, quick = os.path.join(HERE, "out"), "--check" in sys.argv
    if quick:
        out = os.path.join(HERE, "out", "check")
        jobs = [("bundle.py", c) for c in ("fresh_low_v40", "check_v70", "low_v40", "low_v40_nogad", "top_v70")] + \
               [("pebble.py", c) for c in ("first_cold", "peb_burn", "peb_45_all", "core_15x90")]
    os.makedirs(out, exist_ok=True)
    t0, bad = time.time(), []
    for i, (script, case) in enumerate(jobs, 1):
        js = os.path.join(out, case + ".json")
        if os.path.exists(js) and not quick:
            print(f"{i}/{len(jobs)} {case}: already done", flush=True)
            continue
        code = one(script, case, out, quick)
        r = json.load(open(js)) if code == 0 and os.path.exists(js) else None
        if not r:
            bad.append(case)
        k = (r["k"][-1] if isinstance(r["k"], list) else r["k"]) if r else None
        print(f"{time.strftime('%H:%M:%S')} {i}/{len(jobs)} {case}: " + (f"k {k:.5f}, {r['seconds']} s" if r else f"FAILED ({code}), see {case}.log"), flush=True)
    if not quick:
        with zipfile.ZipFile(os.path.join(HERE, "friday_results.zip"), "w", zipfile.ZIP_DEFLATED) as z:
            for n in sorted(os.listdir(out)):
                if n.endswith((".json", ".log")):
                    z.write(os.path.join(out, n), n)
    print(f"{len(jobs) - len(bad)} of {len(jobs)} finished, {(time.time() - t0) / 3600:.2f} h" + (f". Look at: {', '.join(bad)}" if bad else ""), flush=True)
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
