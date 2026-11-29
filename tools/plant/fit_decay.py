"""Fits Way-Wigner decay heat (one year at power) to a sum of exponentials, so the plant model can carry decay heat
as a few first-order groups that follow any power history. Prints the TypeScript table and the worst fit error.

    python3 tools/plant/fit_decay.py
"""
import numpy as np
from scipy.optimize import nnls

YEAR = 365 * 86400.0


def way_wigner(t, T=YEAR):
    return 0.0622 * (t ** -0.2 - (t + T) ** -0.2)


# Half-lives from 1.5 s to 60 days, log spaced. Groups longer than a few months would not reach equilibrium in one
# year at power, so they are left out; the fit range stops at 30 days for the same reason.
half = np.geomspace(1.5, 60 * 86400.0, 11)
lam = np.log(2) / half
t = np.geomspace(1.0, 30 * 86400.0, 400)
target = way_wigner(t)
# Relative error is what matters (decay heat spans three decades), so weight each row by 1/target.
A = np.exp(-np.outer(t, lam)) / target[:, None]
a, _ = nnls(A, np.ones_like(t))
fit = np.exp(-np.outer(t, lam)) @ a
rel = fit / target - 1
keep = a > 0
print("// fitted by tools/plant/fit_decay.py: Way-Wigner, one year at power, 1 s to 30 days")
print("export const DECAY_GROUPS = [")
for h, l, c in zip(half[keep], lam[keep], a[keep]):
    print(f"  {{ halfLife: {h:.4g}, lambda: {l:.6g}, a: {c:.6g} }},")
print("] as const;")
print(f"// sum a = {a.sum():.5f}; worst relative error {np.abs(rel).max()*100:.2f}% over 1 s..30 d")
for tt in [1, 10, 60, 600, 3600, 36000, 86400, 10 * 86400, 30 * 86400]:
    f = np.exp(-lam * tt) @ a
    print(f"// t={tt:>8} s  fit {f:.5f}  WW {way_wigner(tt):.5f}  {100*(f/way_wigner(tt)-1):+.2f}%")
