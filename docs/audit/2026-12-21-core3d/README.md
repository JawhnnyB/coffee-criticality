# The core in 3D, in the Academy (21 December 2026)

Real keys and clicks at 1280x720, 390x844 and 375x667 (`core3d.mjs`): 30 of 30 checks pass. The only setup hooks are `bootPlay` and `setAcademy`. Unit tests: 599 pass (`scripts/core3d.test.mjs` is new). A clean `npm ci`, `tsc --noEmit` and `vite build` pass; three.js sits in its own 515 kB file (136 kB zipped), loaded only when the view opens.

Not tested on a real phone.
