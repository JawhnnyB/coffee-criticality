# The art overhaul: two looks (22 December 2026, Claude, `c/art-overhaul`)

The owner approved the samples, then the overhaul. The rules are in `docs/STYLE-RULES.md`.

- **Faces.** All eight crew and the player, from one script (`tools/artkit/crew_faces.py`): six moods, three frames. Talks, the opening's stills, the badge photo, the builder, the Academy and the day sheet all use them. Elena is pixel for pixel the approved sample. The badge's hoodie and hair colours still work.
- **Reactor cards.** Fuel, a block of it, and the core, in 3D for all four reactors (`scale3dScene.ts`). Shapes follow the OpenMC models: 17x17 with 24 guide tubes, 8x8 with two water rods and a blade at the corner, 5.08 cm graphite blocks with grooves. Colours are the 20 December runs.
- **Plant loops and 26 diagrams.** Recoloured, not redrawn, so no shape moved. The live drawing and its stills share `screenPalette.ts`.

Checked with real clicks at 1440x900 on all four reactors, and the cards at 390x844. No page errors. Not tried on a real phone.

Left for Grok: the arcade, the bench's HOT/COLD drawing, and a sweep (`docs/grok/2026-12-22-arcade.md`).

The old anime faces are still in `public/art/ui/faces/` and nothing uses them. The DS trainer faces are still a choice in Settings.
