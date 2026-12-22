# The core in 3D, on the design screens (21 December 2026)

Real clicks and keys at 1280x720, 390x844 and 375x667 (`core3d.mjs`): new shift, desktop, Reactor Design, each of the four types, the full view, sign the unit, the Design window. 66 of 66 checks pass, with no setup hooks.

Found and fixed on the way: Escape in the full view also closed the Design window behind it, which lost a half-built reactor. Views that own the keyboard now say so through `src/game/keyOwner.ts`.

Not tested on a real phone.
