#!/usr/bin/env python3
"""Run the Coffee & Criticality MCNP set, and fix what can be fixed without you.

  python3 run.py --doctor     find MCNP and its data, check everything, run a 1-minute test
  python3 run.py --quick      every input, short (5,000 x 40 cycles): proves the setup, times it
  python3 run.py              the full runs, in run_order.txt order (cheap first)
  python3 run.py pwr_core     only inputs whose name contains "pwr_core"

Options:
  --mcnp PATH        the MCNP executable (else: $MCNP, saved choice, PATH, then a search)
  --xsdir PATH       the xsdir file (else: $DATAPATH, saved choice, near MCNP, then a search)
  --search DIR       extra folder to search (repeatable)
  --tasks N          threads (default: all cores)
  --force            rerun inputs that already finished
  --stall-minutes M  kill a run whose output has not grown for M minutes (default 45)
  --max-hours H      kill a single run after H hours (default: no limit)

What it does on its own:
  - finds MCNP and its xsdir if they are not where expected, and remembers them;
  - checks the data has every table; if not, rewrites the inputs from YOUR xsdir
    (nearest temperature, missing isotopes merged into a neighbour, all logged);
  - runs a short test before the long runs;
  - reads every finished run, and if it failed for a known reason applies a fix and retries:
      missing tables -> rebuild inputs from the xsdir      KOPTS not supported -> drop it
      out of memory  -> half the threads                  crash -> new random seed
      a few lost particles -> allow up to 1000 and flag    source not converged -> double the inactive cycles
      run stalled    -> kill it, retry once
  - gives up on an input after 4 attempts or when the problem is not fixable, and moves on;
  - stops the whole job if MCNP will not start, the disk is nearly full, or three inputs
    in a row fail the same way;
  - Ctrl-C stops cleanly; run it again and it carries on where it stopped.
Everything is logged in runs/run.log and runs/status.json (runs_quick/ for --quick).

It never downloads anything. MCNP and its nuclear data are export-controlled and licensed
through RSICC, so they have to come from your own install.
Standard library only, Python 3.8+.
"""
import argparse
import difflib
import glob
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import time

if sys.version_info < (3, 8):
    sys.exit("Python 3.8 or newer is needed (found %d.%d)." % sys.version_info[:2])

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
CONFIG = os.path.join(HERE, "mcnp_config.json")
EXE_RE = re.compile(r"^(mcnp6(\.\d)?|mcnp6_omp|mcnp6\.mpi|mcnp)$", re.I)
XSDIR_NAMES = ("xsdir", "xsdir_mcnp6.3", "xsdir_mcnp6.2", "xsdir_mcnp6.1")
HOME = os.path.expanduser("~")
SEARCH_ROOTS = ["/opt", "/usr/local", "/usr/share", "/usr/lib", HOME, "/home", "/data", "/scratch",
                "/srv", "/mnt", "/media"]
SKIP_DIRS = {"/proc", "/sys", "/dev", "/run", "/snap", "/var/lib/docker", "/var/lib/containers"}
SKIP_NAMES = {".git", "node_modules", "__pycache__", ".cache", ".npm", ".cargo", ".rustup", "site-packages",
              ".Trash", ".local/share/Trash"}
MAX_ATTEMPTS = 4
FINAL_K = re.compile(r"final estimated combined collision/absorption/track-length keff\s*=\s*([\d.]+)\s+"
                     r"with an estimated standard deviation of\s*([\d.]+)", re.I)


# ----------------------------------------------------------------------------------- logging
class Log:
    def __init__(self):
        self.f = None

    def open(self, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        self.f = open(path, "a")

    def __call__(self, msg=""):
        line = time.strftime("%Y-%m-%d %H:%M:%S ") + msg if msg else ""
        print(msg, flush=True)
        if self.f:
            self.f.write(line + "\n")
            self.f.flush()


log = Log()


def load_config():
    try:
        return json.load(open(CONFIG))
    except Exception:
        return {}


def save_config(cfg):
    with open(CONFIG, "w") as f:
        json.dump(cfg, f, indent=1)


# --------------------------------------------------------------------------------- discovery
def _roots(extra, use_defaults=True):
    roots, out = list(extra or []) + (SEARCH_ROOTS if use_defaults else []), []
    for r in roots:
        r = os.path.realpath(r)
        if os.path.isdir(r) and not any(r == o or r.startswith(o + "/") for o in out):
            out = [o for o in out if not o.startswith(r + "/")] + [r]
    return out


def search(match, extra=None, maxdepth=8, budget=120, use_defaults=True):
    """Walk the usual install places (and any --search folders, first) for files that
    match(name, path)."""
    t0, found = time.time(), []
    for root in _roots(extra, use_defaults):
        base = root.rstrip("/").count("/")
        for dirpath, dirnames, filenames in os.walk(root, onerror=lambda e: None):
            if time.time() - t0 > budget:
                return found
            if dirpath.count("/") - base >= maxdepth:
                dirnames[:] = []
            dirnames[:] = [d for d in dirnames if d not in SKIP_NAMES
                           and os.path.join(dirpath, d) not in SKIP_DIRS]
            for fn in filenames:
                p = os.path.join(dirpath, fn)
                try:
                    if match(fn, p):
                        found.append(p)
                except OSError:
                    pass
    return found


def is_exe(p):
    return os.path.isfile(p) and os.access(p, os.X_OK)


def rank_exe(p):
    name = os.path.basename(p).lower()
    ver = re.search(r"6\.(\d)", name + p.lower())
    return (".mpi" in name, -(int(ver.group(1)) if ver else 0), len(p))


def find_mcnp(explicit=None, extra=None, quiet=False):
    say = (lambda m: None) if quiet else log
    cands = []
    for c in (explicit, os.environ.get("MCNP"), load_config().get("mcnp")):
        if c:
            p = shutil.which(c) or c
            if is_exe(p):
                return os.path.realpath(p)
            if c == explicit:
                say(f"  --mcnp {c}: not an executable file")
    for name in ("mcnp6", "mcnp6.3", "mcnp6.2", "mcnp6.1", "MCNP6", "mcnp"):
        p = shutil.which(name)
        if p:
            return os.path.realpath(p)
    say("  MCNP is not on PATH; searching this computer (up to 2 minutes)...")
    match = lambda fn, p: EXE_RE.match(fn) and is_exe(p)   # noqa: E731
    cands = search(match, extra, use_defaults=False) if extra else []
    cands = cands or search(match, extra)
    cands = sorted(set(os.path.realpath(c) for c in cands), key=rank_exe)
    if cands:
        if len(cands) > 1:
            say("  found several; using the first (override with --mcnp):")
            for c in cands[:6]:
                say(f"    {c}")
        return cands[0]
    near = search(lambda fn, p: fn.lower().startswith("mcnp") and is_exe(p), extra, budget=30)
    if near:
        say("  no file named mcnp6 found; executables with similar names:")
        for c in near[:6]:
            say(f"    {c}")
        say("  if one of these is MCNP, pass it with --mcnp PATH")
    return None


def xsdir_ok(p):
    try:
        if not os.path.isfile(p) or os.path.getsize(p) < 10000:
            return False
        with open(p, "r", errors="replace") as f:
            head = f.read(4_000_000)
        return re.search(r"^\s*directory\s*$", head, re.I | re.M) is not None and re.search(r"\b\d{4,6}\.\d\dc\b", head)
    except OSError:
        return False


def rank_xsdir(p):
    try:
        with open(p, "r", errors="replace") as f:
            n = len(re.findall(r"^\s*\d{4,6}\.\d\dc\s", f.read(), re.M))
    except OSError:
        n = 0
    return (-int(os.path.basename(p) == "xsdir"), -n, len(p))


def find_xsdir(explicit=None, mcnp=None, extra=None, quiet=False):
    say = (lambda m: None) if quiet else log
    tries = []
    if explicit:
        tries.append(explicit)
    dp = os.environ.get("DATAPATH")
    if dp:
        tries += [os.path.join(dp, n) for n in XSDIR_NAMES]
    if load_config().get("xsdir"):
        tries.append(load_config()["xsdir"])
    for t in tries:
        if xsdir_ok(t):
            return os.path.realpath(t)
        if t == explicit:
            say(f"  --xsdir {t}: not a readable MCNP xsdir")
    if mcnp:      # data usually sits a few levels above the executable
        up = os.path.dirname(os.path.realpath(mcnp))
        for _ in range(4):
            up = os.path.dirname(up)
            hits = search(lambda fn, p: fn in XSDIR_NAMES and xsdir_ok(p), [up], maxdepth=5, budget=30)
            if hits:
                return sorted(hits, key=rank_xsdir)[0]
    say("  no xsdir in $DATAPATH; searching this computer (up to 2 minutes)...")
    match = lambda fn, p: (fn in XSDIR_NAMES or fn.lower().startswith("xsdir")) and xsdir_ok(p)   # noqa: E731
    hits = search(match, extra, use_defaults=False) if extra else []
    hits = hits or search(match, extra)
    if hits:
        hits = sorted(set(os.path.realpath(h) for h in hits), key=rank_xsdir)
        if len(hits) > 1:
            say("  found several; using the first (override with --xsdir):")
            for h in hits[:6]:
                say(f"    {h}")
        return hits[0]
    return None


# --------------------------------------------------------------------------------- resources
def mem_gb():
    try:
        for ln in open("/proc/meminfo"):
            if ln.startswith("MemAvailable:"):
                return int(ln.split()[1]) / 1048576
    except OSError:
        pass
    return None


def disk_gb(path):
    return shutil.disk_usage(path).free / 1e9


# ----------------------------------------------------------------------------- input editing
def set_kcode(text, n=None, inactive=None, total=None, scale_inactive=None):
    def rep(m):
        t = m.group(0).split()
        nn, k0, ia, tot = t[1], t[2], int(t[3]), int(t[4])
        if scale_inactive:
            add = ia * (scale_inactive - 1)
            ia, tot = ia * scale_inactive, tot + add
        return f"kcode {n or nn} {k0} {inactive if inactive is not None else ia} {total if total is not None else tot}"
    return re.sub(r"(?mi)^kcode .*$", rep, text, count=1)


def drop_card(text, name):
    return re.sub(r"(?mi)^%s\b.*\n" % name, "", text)


def put_card(text, card):
    """Add or replace a one-line data card just before prdmp (the last data card)."""
    name = card.split()[0]
    text = drop_card(text, name)
    return re.sub(r"(?mi)^prdmp", card + "\nprdmp", text, count=1)


def kcode_of(text):
    m = re.search(r"(?mi)^kcode\s+(\d+)\s+\S+\s+(\d+)\s+(\d+)", text)
    return tuple(int(x) for x in m.groups()) if m else None


# ------------------------------------------------------------------------------- run one MCNP
def cpu_seconds(pid):
    """User + system CPU time of a process (all its threads), from /proc. None if unknown."""
    try:
        f = open(f"/proc/{pid}/stat").read().rsplit(")", 1)[1].split()
        return (int(f[11]) + int(f[12])) / os.sysconf("SC_CLK_TCK")
    except Exception:
        return None


def execute(cmd, cwd, env, stall_s, max_s):
    """Run MCNP and watch it. A run is 'stalled' when neither its output nor its CPU time has
    grown for stall_s (output alone can sit in a buffer), or its output has not grown for
    4 x stall_s. Returns (exit code, why) with why in {None, 'stalled', 'timeout'}.
    Ctrl-C kills MCNP and re-raises."""
    logf = os.path.join(cwd, "mcnp.log")
    with open(logf, "w") as lf:
        try:
            p = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=lf, stderr=subprocess.STDOUT,
                                 stdin=subprocess.DEVNULL, start_new_session=True)
        except OSError as e:
            lf.write(f"could not start {cmd[0]}: {e}\n")
            return 127, None
    t0 = time.time()
    size, cpu = -1, -1.0
    last_out = last_cpu = t0
    try:
        while True:
            try:
                return p.wait(timeout=15), None
            except subprocess.TimeoutExpired:
                now = time.time()
                s = sum(os.path.getsize(os.path.join(cwd, f)) for f in ("mcnp.log", "outp")
                        if os.path.exists(os.path.join(cwd, f)))
                c = cpu_seconds(p.pid)
                if s != size:
                    size, last_out = s, now
                if c is None or c > cpu + 1.0:
                    cpu, last_cpu = (c if c is not None else cpu), now
                if c is None:
                    last_cpu = last_out
                if (now - last_out > stall_s and now - last_cpu > stall_s) or now - last_out > 4 * stall_s:
                    _kill(p)
                    return p.returncode, "stalled"
                if max_s and now - t0 > max_s:
                    _kill(p)
                    return p.returncode, "timeout"
    except KeyboardInterrupt:
        _kill(p)
        raise


def _kill(p):
    try:
        os.killpg(p.pid, signal.SIGTERM)
        p.wait(timeout=20)
    except Exception:
        try:
            os.killpg(p.pid, signal.SIGKILL)
            p.wait(timeout=20)
        except Exception:
            pass


def classify(outp, mlog, rc, why):
    """Return (kind, detail, flags). kind: ok, stalled, timeout, wont_start, missing_tables,
    xsdir, kopts, lost, memory, input_error, crash."""
    t = (outp + "\n" + mlog).lower()
    flags = []
    lost = re.search(r"(\d+)\s+particles?\s+(?:got\s+)?lost", t)
    if re.search(r"entropy[^\n]{0,120}(?:not|never|did not)[^\n]{0,40}converg", t) or \
            re.search(r"source[^\n]{0,80}(?:has|may) not[^\n]{0,40}converg", t):
        flags.append("source_not_converged")
    m = FINAL_K.search(outp)
    if m:
        if lost:
            flags.append(f"{lost.group(1)}_lost_particles")
        return "ok", f"k = {m.group(1)} +- {m.group(2)}", flags
    lines = t.splitlines()
    fatal = list(dict.fromkeys(ln.strip() for ln in lines if "fatal" in ln))
    near_fatal = "\n".join("\n".join(lines[max(0, i - 2):i + 3]) for i, ln in enumerate(lines) if "fatal" in ln)
    first = "; ".join(fatal[:3])
    if why in ("stalled", "timeout"):
        return why, "no output for too long" if why == "stalled" else "ran past --max-hours", flags
    if not outp.strip() and (rc in (126, 127) or re.search(r"not found|permission denied|cannot execute|"
                                                          r"error while loading shared libraries", t)):
        return "wont_start", mlog.strip()[-300:], flags
    if re.search(r"cross[- ]section tables? (?:are )?missing|tables? missing for|not (?:found )?in (?:the )?xsdir|"
                 r"zaid[^\n]{0,40}not found|no cross[- ]section data", t):
        return "missing_tables", first, flags
    if re.search(r"(?:cannot|can not|unable to|could not) (?:open|find|read)[^\n]{0,60}xsdir|"
                 r"xsdir[^\n]{0,60}(?:not found|does not exist|missing)", t):
        return "xsdir", first, flags
    if "kopts" in near_fatal:
        return "kopts", first, flags
    if lost or "lost particle" in t:
        return "lost", first or "particles got lost", flags
    mem = re.search(r"[^\n]*(?:insufficient (?:virtual )?memory|out of memory|bad_alloc|cannot allocate|"
                    r"memory allocation|severe \(41\))[^\n]*", t)
    if rc in (137, -9) or mem:
        return "memory", mem.group(0).strip() if mem else f"killed (exit {rc}), probably out of memory", flags
    bad = re.search(r"[^\n]*bad trouble[^\n]*", t)
    if bad:
        return "crash", bad.group(0).strip(), flags
    if rc is not None and rc < 0:
        return "crash", f"killed by signal {-rc}", flags
    if fatal:
        return "input_error", first, flags
    return "crash", f"no k-eff and no recognised error (exit {rc})", flags


def mcnp_cmd(cfg, tasks):
    cmd = [cfg["mcnp"], "i=inp"]
    if os.path.basename(cfg["xsdir"]) != "xsdir":
        cmd.append("xsdir=" + os.path.basename(cfg["xsdir"]))
    if tasks and tasks > 1:
        cmd += ["tasks", str(tasks)]
    return cmd


def mcnp_env(cfg):
    env = dict(os.environ)
    env["DATAPATH"] = os.path.dirname(cfg["xsdir"])
    env.setdefault("FORT_BUFFERED", "false")                 # Intel Fortran: write output as it goes
    env.setdefault("GFORTRAN_UNBUFFERED_PRECONNECTED", "y")  # gfortran: same
    return env


def archive_attempt(d, n):
    keep = [f for f in os.listdir(d) if os.path.isfile(os.path.join(d, f))]
    if not keep:
        return
    a = os.path.join(d, f"attempt{n}")
    os.makedirs(a, exist_ok=True)
    for f in keep:
        if f == "runtpe":
            os.remove(os.path.join(d, f))
        else:
            shutil.move(os.path.join(d, f), os.path.join(a, f))


def regenerate(cfg):
    log(f"  rebuilding all inputs from {cfg['xsdir']} ...")
    r = subprocess.run([sys.executable, os.path.join(HERE, "make_inputs.py"), "--xsdir", cfg["xsdir"]],
                       capture_output=True, text=True)
    for ln in (r.stdout + r.stderr).splitlines():
        if "substitution" in ln or ln.startswith("  ") or "Cannot" in ln or "inputs;" in ln:
            log("    " + ln.strip())
    if r.returncode != 0:
        log("  could not rebuild the inputs:\n" + r.stderr[-800:])
        return False
    cfg["inputs_from_xsdir"] = cfg["xsdir"]
    save_config(cfg)
    return True


def run_one(rel, cfg, opt, state):
    root = opt.root
    d = os.path.join(root, rel)
    src = os.path.join(HERE, "inputs", rel + ".i")
    st = {"deck": rel, "attempts": [], "fixes": [], "flags": []}
    if not os.path.exists(src):
        st.update(state="failed", reason="input file missing")
        return st
    os.makedirs(d, exist_ok=True)
    if os.path.exists(os.path.join(d, "outp")) and FINAL_K.search(open(os.path.join(d, "outp"), errors="replace").read()) \
            and not opt.force:
        st.update(state="done_before")
        return st
    text = open(src).read()
    if opt.quick:
        text = set_kcode(text, n=5000, inactive=10, total=40)
    tasks = opt.tasks
    applied = set()
    n_prev = len([x for x in os.listdir(d) if x.startswith("attempt")])
    for attempt in range(1, MAX_ATTEMPTS + 1):
        if disk_gb(root) < 1.0:
            st.update(state="failed", reason="disk nearly full")
            state["abort"] = "the disk has less than 1 GB free; free some space and run again"
            return st
        archive_attempt(d, n_prev + attempt - 1)
        with open(os.path.join(d, "inp"), "w") as f:
            f.write(text)
        t0 = time.time()
        rc, why = execute(mcnp_cmd(cfg, tasks), d, mcnp_env(cfg), opt.stall_minutes * 60,
                          opt.max_hours * 3600 if opt.max_hours else None)
        secs = round(time.time() - t0)
        outp = open(os.path.join(d, "outp"), errors="replace").read() if os.path.exists(os.path.join(d, "outp")) else ""
        mlog = open(os.path.join(d, "mcnp.log"), errors="replace").read()
        kind, detail, flags = classify(outp, mlog, rc, why)
        if opt.quick:      # short runs never settle the source; that is expected
            flags = [f for f in flags if f != "source_not_converged"]
        st["attempts"].append({"n": attempt, "kind": kind, "detail": detail[:300], "seconds": secs, "tasks": tasks})
        if os.path.exists(os.path.join(d, "runtpe")) and not os.environ.get("KEEP_RUNTPE"):
            os.remove(os.path.join(d, "runtpe"))
        if kind == "ok":
            if "source_not_converged" in flags and not opt.quick and "entropy" not in applied \
                    and attempt < MAX_ATTEMPTS:
                applied.add("entropy")
                text = set_kcode(text, scale_inactive=2)
                st["fixes"].append("doubled the inactive cycles (fission source had not settled)")
                log(f"    {detail}, but the fission source had not settled: doubling inactive cycles and rerunning")
                continue
            st.update(state="flagged" if flags else "ok", result=detail, flags=flags, seconds=secs)
            return st
        log(f"    attempt {attempt}: {kind}: {detail[:160]}")
        # ---- choose a fix
        fix = None
        if kind == "wont_start":
            state["abort"] = f"MCNP would not start: {detail}"
            st.update(state="failed", reason=detail)
            return st
        if kind == "missing_tables" and "tables" not in applied:
            applied.add("tables")
            if not regenerate(cfg):
                state["abort"] = "the inputs could not be rebuilt from your xsdir"
                st.update(state="failed", reason=detail)
                return st
            text = open(src).read()
            if opt.quick:
                text = set_kcode(text, n=5000, inactive=10, total=40)
            fix = "rebuilt the inputs from your xsdir"
        elif kind == "xsdir" and "xsdir" not in applied:
            applied.add("xsdir")
            state["abort"] = (f"MCNP could not open the xsdir ({cfg['xsdir']}). Check that DATAPATH "
                              "points at the data folder and the paths inside xsdir are right.")
            st.update(state="failed", reason=detail)
            return st
        elif kind == "kopts" and "kopts" not in applied:
            applied.add("kopts")
            text = drop_card(text, "kopts")
            fix = "removed KOPTS (this MCNP does not support kinetics output)"
        elif kind == "lost" and "lost" not in applied:
            applied.add("lost")
            text = put_card(text, "lost 1000 10")
            fix = "allowed up to 1000 lost particles (result will be flagged)"
        elif kind == "memory" and tasks > 1:
            tasks = max(1, tasks // 2)
            fix = f"cut threads to {tasks} (out of memory)"
        elif kind in ("crash", "stalled", "timeout") and kind not in applied:
            applied.add(kind)
            seed = 2 * (int(time.time()) % 10_000_000) + 1
            text = put_card(text, f"rand seed={seed}")
            fix = f"new random seed after a {kind}"
        if fix is None:
            reason = {"lost": "particles still get lost: a geometry problem. Send me this run folder.",
                      "input_error": "MCNP rejected the input. Send me this run folder.",
                      "missing_tables": "tables still missing after rebuilding from your xsdir.",
                      "memory": "out of memory even on one thread."}.get(kind, f"{kind} again after a retry")
            st.update(state="failed", reason=f"{reason} ({detail[:160]})")
            return st
        st["fixes"].append(fix)
        log(f"    fix: {fix}; retrying")
    st.update(state="failed", reason=f"still failing after {MAX_ATTEMPTS} attempts")
    return st


# ------------------------------------------------------------------------------------ doctor
def doctor(opt, cfg, run_smoke=True):
    ok = True
    log("Checking the setup")
    log(f"  Python {sys.version.split()[0]}: ok")
    if not os.path.isdir(os.path.join(HERE, "inputs")) or not os.path.exists(os.path.join(HERE, "run_order.txt")):
        log("  inputs missing: writing them")
        subprocess.run([sys.executable, os.path.join(HERE, "make_inputs.py")], check=False, capture_output=True)
    mcnp = find_mcnp(opt.mcnp, opt.search)
    if not mcnp:
        log("  MCNP: NOT FOUND. Install MCNP6 (from RSICC), then pass --mcnp /path/to/mcnp6 or add it to PATH.")
        return False
    log(f"  MCNP: {mcnp}")
    xsdir = find_xsdir(opt.xsdir, mcnp, opt.search)
    if not xsdir:
        log("  nuclear data (xsdir): NOT FOUND. It comes with MCNP; pass --xsdir /path/to/xsdir "
            "or set DATAPATH to the data folder.")
        return False
    log(f"  xsdir: {xsdir}")
    cfg.update(mcnp=mcnp, xsdir=xsdir)
    save_config(cfg)
    from check_xsdir import scan
    missing, far, n = scan(xsdir)
    if missing:
        log(f"  {len(missing)} tables the inputs use are not in this xsdir (e.g. {sorted(missing)[:3]})")
        if not regenerate(cfg):
            return False
        missing, far, n = scan(xsdir)
        if missing:
            log(f"  still missing after rebuilding: {sorted(missing)[:8]}")
            return False
    log(f"  nuclear data: all tables for {n} inputs present" + (f" ({len(far)} more than 100 K from the "
                                                                 "material temperature; nearest available)"
                                                                 if far else ""))
    cores = os.cpu_count() or 1
    m, dk = mem_gb(), disk_gb(HERE)
    log(f"  cores {cores}, free memory {m:.1f} GB, free disk {dk:.0f} GB" if m else f"  cores {cores}, free disk {dk:.0f} GB")
    if m is not None and m < 3:
        log("  warning: under 3 GB free memory; the full cores may need --tasks 1 or 2")
    if dk < 5:
        log("  warning: under 5 GB free disk")
        ok = dk >= 1
    stamp = cfg.get("test_ok", {})
    if not run_smoke or (stamp.get("mcnp") == mcnp and stamp.get("xsdir") == xsdir
                         and time.time() - stamp.get("time", 0) < 7 * 86400 and not opt.doctor):
        if run_smoke:
            log("  test run: passed before with this MCNP and data (python3 run.py --doctor reruns it)")
        return ok
    log("  test run: PWR pin cell, 2,000 x 20 cycles ...")
    d = os.path.join(opt.root, "_test")
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    text = set_kcode(open(os.path.join(HERE, "inputs", "pwr", "pwr_pin_e31_hzp.i")).read(), n=2000, inactive=5, total=20)
    open(os.path.join(d, "inp"), "w").write(text)
    t0 = time.time()
    for attempt in (1, 2):
        rc, why = execute(mcnp_cmd(cfg, min(2, opt.tasks)), d, mcnp_env(cfg), 600, 1200)
        outp = open(os.path.join(d, "outp"), errors="replace").read() if os.path.exists(os.path.join(d, "outp")) else ""
        kind, detail, flags = classify(outp, open(os.path.join(d, "mcnp.log"), errors="replace").read(), rc, why)
        if kind == "missing_tables" and attempt == 1 and regenerate(cfg):
            text = set_kcode(open(os.path.join(HERE, "inputs", "pwr", "pwr_pin_e31_hzp.i")).read(),
                             n=2000, inactive=5, total=20)
            archive_attempt(d, 1)
            open(os.path.join(d, "inp"), "w").write(text)
            continue
        if kind == "kopts" and attempt == 1:
            continue
        break
    if kind != "ok":
        if kind == "wont_start":
            cfg.pop("mcnp", None)       # do not remember an MCNP that will not run
            save_config(cfg)
        log(f"  test run FAILED: {kind}: {detail[:300]}")
        log(f"  look at {d}/mcnp.log and {d}/outp")
        return False
    log(f"  test run ok in {time.time() - t0:.0f} s: {detail}")
    cfg["test_ok"] = {"mcnp": mcnp, "xsdir": xsdir, "time": time.time()}
    save_config(cfg)
    return ok


# -------------------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("filter", nargs="?", default="")
    ap.add_argument("--doctor", action="store_true")
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--mcnp")
    ap.add_argument("--xsdir")
    ap.add_argument("--search", action="append")
    ap.add_argument("--tasks", type=int, default=os.cpu_count() or 1)
    ap.add_argument("--stall-minutes", type=float, default=45)
    ap.add_argument("--max-hours", type=float, default=0)
    opt = ap.parse_args()

    def stop(signum, frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGINT, signal.default_int_handler)   # also when started in the background
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGHUP, stop)
    opt.root = os.path.join(HERE, "runs_quick" if opt.quick else "runs")
    os.makedirs(opt.root, exist_ok=True)
    log.open(os.path.join(opt.root, "run.log"))
    lock = os.path.join(opt.root, ".lock")
    if os.path.exists(lock):
        try:
            pid = int(open(lock).read())
            os.kill(pid, 0)
            sys.exit(f"Another run.py (pid {pid}) is already running in this folder.")
        except (ValueError, ProcessLookupError, PermissionError):
            pass
    open(lock, "w").write(str(os.getpid()))
    try:
        cfg = load_config()
        good = doctor(opt, cfg, run_smoke=True)
        if opt.doctor or not good:
            log("Setup looks good. Next: python3 run.py --quick" if good else "Fix the problem above, then run again.")
            sys.exit(0 if good else 1)
        order = [ln.strip() for ln in open(os.path.join(HERE, "run_order.txt"))
                 if ln.strip() and not ln.startswith("#")]
        todo = [r for r in order if opt.filter in r]
        if not todo:
            close = difflib.get_close_matches(opt.filter, order, n=5, cutoff=0.3)
            sys.exit(f"No input matches '{opt.filter}'." + (f" Did you mean: {', '.join(close)}?" if close else ""))
        status_path = os.path.join(opt.root, "status.json")
        status = json.load(open(status_path)) if os.path.exists(status_path) else {}
        state, streak, t_all = {}, [], time.time()
        log(f"Running {len(todo)} inputs ({'quick' if opt.quick else 'full'}), {opt.tasks} threads. Ctrl-C stops; "
            "run again to carry on.")
        for i, rel in enumerate(todo, 1):
            log(f"[{i}/{len(todo)}] {rel}")
            try:
                st = run_one(rel, cfg, opt, state)
            except KeyboardInterrupt:
                raise
            except Exception as e:      # a bug in this script must not stop the whole set
                import traceback
                log(traceback.format_exc())
                st = {"deck": rel, "state": "failed", "attempts": [{"kind": "runner_error", "detail": str(e)}],
                      "reason": f"run.py error ({e}); send me runs/run.log", "flags": []}
            if st["state"] == "done_before":
                log("    already done (use --force to rerun)")
                continue
            status[rel] = st
            json.dump(status, open(status_path, "w"), indent=1)
            log(f"    {st['state'].upper()}: {st.get('result') or st.get('reason')}"
                + (f"  [{', '.join(st['flags'])}]" if st.get("flags") else "")
                + (f"  ({st['seconds']} s)" if st.get("seconds") else ""))
            if "abort" in state:
                log(f"STOPPING: {state['abort']}")
                break
            kinds = [a["kind"] for a in st["attempts"]]
            streak = (streak + [kinds[-1]]) if st["state"] == "failed" and kinds else []
            if len(streak) >= 3 and len(set(streak[-3:])) == 1:
                log(f"STOPPING: three inputs in a row failed the same way ({streak[-1]}). "
                    "Something in the setup is wrong; see the run folders above.")
                break
        summary(status, opt, time.time() - t_all)
    except KeyboardInterrupt:
        log("\nStopped. Run the same command again to carry on; finished inputs are kept.")
        sys.exit(130)
    finally:
        try:
            os.remove(lock)
        except OSError:
            pass


def summary(status, opt, secs):
    ok = [k for k, v in status.items() if v["state"] == "ok"]
    fl = [k for k, v in status.items() if v["state"] == "flagged"]
    fa = [k for k, v in status.items() if v["state"] == "failed"]
    log("")
    took = f"{secs / 3600:.1f} h" if secs >= 3600 else f"{secs / 60:.0f} min"
    log(f"Done in {took}: {len(ok)} ok, {len(fl)} flagged, {len(fa)} failed")
    for k in fl:
        log(f"  flagged {k}: {', '.join(status[k]['flags'])}")
    for k in fa:
        log(f"  FAILED  {k}: {status[k].get('reason')}")
    if opt.quick:
        tot = 0.0
        for k, v in status.items():
            if v["state"] in ("ok", "flagged") and v.get("seconds"):
                full = kcode_of(open(os.path.join(HERE, "inputs", k + ".i")).read())
                if full:
                    tot += v["seconds"] * (full[0] * full[2]) / (5000 * 40)
        if tot:
            log(f"Estimated time for the full runs at these settings: about {tot / 3600:.0f} hours.")
        log("Next: python3 run.py   (then python3 extract.py)")
    else:
        log("Next: python3 extract.py")


if __name__ == "__main__":
    main()
