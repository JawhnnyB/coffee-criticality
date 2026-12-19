#!/usr/bin/env python3
"""Self-test for run.py's failure handling. Needs no MCNP: it builds a fake MCNP that fails
on purpose, and a fake data library with different file and table names and some isotopes
missing, hidden in a folder that is not on PATH. Works on a copy of this folder in /tmp,
so your inputs and runs are not touched. Takes 2-3 minutes.

  python3 tests/selftest.py
"""
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FAKE_MCNP = r'''#!/usr/bin/env python3
import os, re, sys, time, hashlib
args = sys.argv[1:]
inp = next(a[2:] for a in args if a.startswith("i="))
xs = next((a[6:] for a in args if a.startswith("xsdir=")), "xsdir")
tasks = int(args[args.index("tasks") + 1]) if "tasks" in args else 1
text = open(inp).read()
name = re.search(r"Deck: (\S+)", text).group(1)
def out(s): print(s, flush=True)
def die(msg, rc=1):
    open("outp", "w").write(" fatal error.  " + msg + "\n"); out(" fatal error.  " + msg); sys.exit(rc)
if os.environ.get("FAKE_FAIL_ALL") and "pwr_pin_e31_hzp" not in name:
    die("surface 99 not defined in cell 3")
if os.environ.get("FAKE_MISSING_ONCE") and not os.path.exists(os.environ["FAKE_MISSING_ONCE"]):
    open(os.environ["FAKE_MISSING_ONCE"], "w").write("x")
    die("cross-section tables missing for zaid = 92235.99c")
xsp = os.path.join(os.environ.get("DATAPATH", "."), xs)
if not os.path.exists(xsp):
    die("cannot open file xsdir " + xsp)
have = set(ln.split()[0] for ln in open(xsp) if re.match(r"^\S+\.\d\d[ct]\s", ln))
for card in re.split(r"\n(?!     )", text):
    t = card.replace("\n", " ").split()
    if t and re.match(r"^m\d+$", t[0]):
        for z in t[1::2]:
            if z not in have: die(f"cross-section tables missing for zaid = {z}")
    if t and re.match(r"^mt\d+$", t[0]):
        for z in t[1:]:
            if z not in have: die(f"cross-section tables missing for zaid = {z}")
has = lambda c: re.search(r"(?mi)^" + c + r"\b", text) is not None
inactive = int(re.search(r"(?mi)^kcode\s+\d+\s+\S+\s+(\d+)", text).group(1))
if "pwr_assy_e16" in name and not has("lost"):
    out("  warning.  10 particles got lost."); die("10 particles got lost.")
if "pwr_assy_e24" in name and tasks > 2:
    out("forrtl: severe (41): insufficient virtual memory"); sys.exit(41)
if "pwr_assy_e31_rodded" in name and not has("rand"):
    out(" bad trouble in subroutine hstory of mcrun"); sys.exit(1)
if "pwr_pin_e31_hfp" in name and not has("rand"):
    time.sleep(10000)
if has("kopts") and "pwr_core" in name:
    die("kopts card is not recognized")
if "bwr_assy_hot_v00" in name:
    die("surface 99 not defined in cell 3")
for c in range(1, 4):
    out(f" cycle {c}  ctm = {c * 0.01:.2f}"); time.sleep(0.01)
k = 0.9 + int(hashlib.md5(name.encode()).hexdigest()[:4], 16) / 65535 * 0.3
o = []
if "pwr_assy_e31_hzp" in name and inactive < 60:
    o.append(" warning.  the shannon entropy of the fission source distribution has not converged.")
if "pwr_assy_e16" in name:
    o.append("  warning.  3 particles got lost.")
o.append(f" the final estimated combined collision/absorption/track-length keff = {k:.5f} with an estimated standard deviation of 0.00041")
open("outp", "w").write("\n".join(o) + "\n")
'''

results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(f"{'PASS' if cond else 'FAIL'}  {name}" + (f"   ({detail})" if detail and not cond else ""), flush=True)


def main():
    tmp = tempfile.mkdtemp(prefix="cc_mcnp_selftest_")
    work = os.path.join(tmp, "set")
    shutil.copytree(SRC, work, ignore=shutil.ignore_patterns("runs", "runs_quick", "results", "mcnp_config.json",
                                                             "__pycache__", "*.zip"))
    fake = os.path.join(tmp, "fakeroot", "opt", "MCNP")
    os.makedirs(os.path.join(fake, "bin"))
    os.makedirs(os.path.join(fake, "MCNP_DATA"))
    exe = os.path.join(fake, "bin", "mcnp6")
    open(exe, "w").write(FAKE_MCNP)
    os.chmod(exe, 0o755)
    sys.path.insert(0, work)
    from gen.common import MASS, K_B
    lines = ["atomic weight ratios", "directory"]
    for (z, a) in sorted(set(MASS) - {(6, 0), (8, 17), (50, 115)}):
        for T, suf in [(293.6, "00c"), (600, "01c"), (900, "02c"), (1200, "03c")]:
            lines.append(f"{z * 1000 + a}.{suf} {MASS[(z, a)]:.4f} x/{z * 1000 + a}.{suf} 0 1 1 9 0 0 {K_B * T:.4E}")
    for T, n in [(294, 40), (550, 45), (600, 46), (800, 48)]:
        lines.append(f"h-h2o.{n}t 0.999 x/h 0 1 1 9 0 0 {K_B * T:.4E}")
    for T, n in [(296, 40), (800, 45), (1000, 46), (1200, 47)]:
        lines.append(f"c-graphite.{n}t 11.9 x/c 0 1 1 9 0 0 {K_B * T:.4E}")
    open(os.path.join(fake, "MCNP_DATA", "xsdir_mcnp6.2"), "w").write("\n".join(lines) + "\n" + "c\n" * 4000)
    env = {k: v for k, v in os.environ.items() if k not in ("MCNP", "DATAPATH")}
    env["PATH"] = "/usr/bin:/bin"
    search = ["--search", os.path.join(tmp, "fakeroot")]

    def run(*args, extra_env=None, timeout=600):
        e = dict(env, **(extra_env or {}))
        r = subprocess.run([sys.executable, os.path.join(work, "run.py"), *args], cwd=work, env=e,
                           capture_output=True, text=True, timeout=timeout)
        return r.returncode, r.stdout + r.stderr

    def status(root="runs_quick"):
        return json.load(open(os.path.join(work, root, "status.json")))

    print(f"working copy: {work}")
    rc, out = run("--doctor", *search)
    check("finds MCNP that is not on PATH", "MCNP: " + exe in out, out[-400:])
    check("finds xsdir under another name, without DATAPATH", "xsdir_mcnp6.2" in out, out[-400:])
    check("sees the tables do not match and rebuilds the inputs", "rebuilding all inputs" in out, out[-400:])
    subs = open(os.path.join(work, "inputs", "substitutions.txt")).read()
    check("records nuclide substitutions", "8017" in subs and "6000" in subs and "50115" in subs, subs)
    check("test run passes", rc == 0 and "test run ok" in out, out[-400:])

    rc, out = run("--quick", "--tasks", "4", "--stall-minutes", "0.1")
    st = status()
    check("lost particles: allowed, rerun, flagged", st["pwr/pwr_assy_e16_hzp"]["state"] == "flagged")
    check("out of memory: threads halved, rerun ok", st["pwr/pwr_assy_e24_hzp"]["state"] == "ok"
          and st["pwr/pwr_assy_e24_hzp"]["attempts"][-1]["tasks"] == 2)
    check("crash: new seed, rerun ok", st["pwr/pwr_assy_e31_rodded_hzp"]["state"] == "ok")
    check("stalled run: killed, rerun ok", st["pwr/pwr_pin_e31_hfp"]["state"] == "ok"
          and st["pwr/pwr_pin_e31_hfp"]["attempts"][0]["kind"] == "stalled")
    check("KOPTS rejected: removed, rerun ok", st["pwr/pwr_core_hzp_aro"]["state"] == "ok"
          and "KOPTS" in " ".join(st["pwr/pwr_core_hzp_aro"]["fixes"]))
    check("bad input: fails once, no retry loop, run carries on",
          st["bwr/bwr_assy_hot_v00"]["state"] == "failed" and len(st["bwr/bwr_assy_hot_v00"]["attempts"]) == 1)
    check("all other inputs finished", sum(v["state"] in ("ok", "flagged") for v in st.values()) == 53,
          f"{sum(v['state'] in ('ok', 'flagged') for v in st.values())} finished")

    rc, out = run("pwr_assy_e31_hzp", "--tasks", "2")
    st = status("runs")
    kc = [ln for ln in open(os.path.join(work, "runs", "pwr", "pwr_assy_e31_hzp", "inp")) if ln.startswith("kcode")]
    check("unsettled source: inactive cycles doubled, rerun ok",
          st["pwr/pwr_assy_e31_hzp"]["state"] == "ok" and kc and kc[0].split()[3] == "80", kc)

    p = subprocess.Popen([sys.executable, os.path.join(work, "run.py"), "pwr_pin_e31_hfp", "--stall-minutes", "5"],
                         cwd=work, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    time.sleep(8)
    p.send_signal(signal.SIGTERM)
    out = p.communicate(timeout=60)[0]
    left = subprocess.run(["pgrep", "-f", exe], capture_output=True, text=True).stdout.strip()
    check("stop signal: stops cleanly, kills MCNP, removes the lock",
          "Stopped" in out and not left and not os.path.exists(os.path.join(work, "runs", ".lock")), out[-300:])
    rc, out = run("pwr_pin_e31_hfp", "--stall-minutes", "0.1")
    check("run again: carries on and finishes", "OK:" in out, out[-300:])

    rc, out = run("--quick", "--force", "bwr_core", extra_env={"FAKE_FAIL_ALL": "1"})
    check("three identical failures in a row: stops the job", "STOPPING: three inputs in a row" in out, out[-400:])

    marker = os.path.join(tmp, "missing_once")
    rc, out = run("--quick", "--force", "msr_core_base", extra_env={"FAKE_MISSING_ONCE": marker})
    check("tables missing mid-run: rebuilds inputs, rerun ok", "rebuilt the inputs" in out and "OK:" in out, out[-400:])

    bad = os.path.join(tmp, "broken_mcnp6")
    open(bad, "w").write("#!/nonexistent/interpreter\n")
    os.chmod(bad, 0o755)
    rc, out = run("--doctor", "--mcnp", bad)
    cfg = json.load(open(os.path.join(work, "mcnp_config.json")))
    check("MCNP that will not start: stops before the long runs, not remembered",
          rc != 0 and "wont_start" in out and cfg.get("mcnp") is None, out[-300:])

    rc, out = run("pwr_cor_hzp_ar", "--mcnp", exe)
    check("mistyped input name: suggests the closest", "Did you mean" in out, out[-200:])

    rc2 = subprocess.run([sys.executable, os.path.join(work, "extract.py"), "--runs", os.path.join(work, "runs_quick")],
                         cwd=work, capture_output=True, text=True)
    check("extract.py reads the runs", rc2.returncode == 0 and os.path.exists(os.path.join(work, "results", "game_data.json")),
          rc2.stderr[-300:])

    n_ok = sum(ok for _, ok in results)
    print(f"\n{n_ok} of {len(results)} checks passed")
    shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(0 if n_ok == len(results) else 1)


if __name__ == "__main__":
    main()
