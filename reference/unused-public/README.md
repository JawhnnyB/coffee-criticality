# Pictures the game doesn't use, stored 30 November 2026

The owner asked for the images the game isn't using to be stored away. These came out of `public/`, so they no longer ship with the game. Each one keeps its old path under this folder: `public/art/gen/ui/crate.png` is now `reference/unused-public/art/gen/ui/crate.png`. To bring one back, `git mv` it back to the same path under `public/`.

**157 pictures** and one atlas record moved. Nothing was deleted.

## How "not used" was decided

1. **Every path the code can build.** The scan covered every string in `src/` that names a picture: plain paths, and templates such as `` `/art/scenes/${id}.png` ``. For each template, it checked that the filled-in value really occurs in the code. So `plate_${plant.type}` reaches `plate_pwr`, `plate_bwr`, `plate_pebble` and `plate_msr`, but not `plate_pwr@2x` or `plate_rod`.
2. **The tools.** Any picture that a script in `tools/` reads as an input stayed in `public/`, even though the game never shows it. The scene painters, the face tools and the old packers still open them, and moving them would break those tools.
3. **A real crawl.** Before the move, a browser crawl ran through the menu, the paintings viewer, the intro, all nine rooms, 40 stills, a talk with each person, the Academy, the desk apps, the cabinets, the bench and the ending. It requested 141 pictures. None of them is on this list, and nothing failed to load. After the move, the same crawl ran again with no missing files.

## What moved

### `public/art/`: Old room renders, Steam key art and store screenshots (12)

`break`, `control`, `corridor`, `engineering`, `gate`, `maintenance` and `reactor.png` are the old 640×400 room renders. Every room now draws from its own atlas in `art/rooms/<room>/`. `keyart.png` and the four `ss_*.png` are AI-painted store art from before the Steam pause; the game never shows them. (`art/cafe.png` stays: `tools/paintNativeFace.py` reads it.)

<details><summary>Files</summary>

- `break.png`
- `control.png`
- `corridor.png`
- `engineering.png`
- `gate.png`
- `keyart.png`
- `maintenance.png`
- `reactor.png`
- `ss_cafe.png`
- `ss_culture.png`
- `ss_lake.png`
- `ss_peer.png`

</details>

### `public/art/gen/fx/`: Effects (1)

`core_glow.png`: the Cherenkov glow is drawn in code now.

<details><summary>Files</summary>

- `core_glow.png`

</details>

### `public/art/gen/identities/`: AI identity photos of the cast (8)

Photo-style references for each person. Nothing loads them.

<details><summary>Files</summary>

- `elena.jpg`
- `holt.jpg`
- `jordan.jpg`
- `mabel.jpg`
- `marcus.jpg`
- `player.jpg`
- `priya.jpg`
- `tommy.jpg`

</details>

### `public/art/gen/lock/`: Identity-lock extras (5)

`cafe_counter`, `mabel_idle` and the three `wood_tile` sheets. The eight `*_chibi.png` locks stay, because `tools/art101.py` and `tools/packTalk.py` read them.

<details><summary>Files</summary>

- `cafe_counter.png`
- `mabel_idle.png`
- `wood_tile.png`
- `wood_tile_2x2.png`
- `wood_tile_2x2_offset.png`

</details>

### `public/art/gen/portraits/`: The first talk portraits (19)

The first portrait set: `<name>.png`, the `*_talk.jpg` copies, `player_glasses/plain.jpg`, `priya_bust` and `priya_builder`. The talk box uses `art/ui/portraits/` and `art/ui/faces*/`. The eight `*_talk.png` stay, because `tools/paintFace.py` and `tools/packTalk.py` read them.

<details><summary>Files</summary>

- `elena.png`
- `elena_talk.jpg`
- `holt.png`
- `holt_talk.jpg`
- `jordan.png`
- `jordan_talk.jpg`
- `mabel.png`
- `mabel_talk.jpg`
- `marcus.png`
- `marcus_talk.jpg`
- `player.png`
- `player_glasses.jpg`
- `player_plain.jpg`
- `priya.png`
- `priya_builder.png`
- `priya_bust.png`
- `priya_talk.jpg`
- `tommy.png`
- `tommy_talk.jpg`

</details>

### `public/art/gen/props/`: Props no room uses (3)

`cab_dt`, `cab_shuffle` and `microwave`: no room places a prop of these kinds.

<details><summary>Files</summary>

- `cab_dt.png`
- `cab_shuffle.png`
- `microwave.png`

</details>

### `public/art/gen/sprites/`: Old walker sheets (24)

The `*_idle_24`, `*_loco` and `*_walk` sheets. The walker draws `*_walk4.png`. `*_idle_32`, `*_sit`, `*_up` and `*_side` stay, because the scene painters (`tools/roomkit/scenekit.py`, `tools/artkit/scenes.py`) and the face tools read them.

<details><summary>Files</summary>

- `elena_idle_24.png`
- `elena_loco.png`
- `elena_walk.png`
- `holt_idle_24.png`
- `holt_loco.png`
- `holt_walk.png`
- `jordan_idle_24.png`
- `jordan_loco.png`
- `jordan_walk.png`
- `mabel_idle_24.png`
- `mabel_loco.png`
- `mabel_walk.png`
- `marcus_idle_24.png`
- `marcus_loco.png`
- `marcus_walk.png`
- `player_idle_24.png`
- `player_loco.png`
- `player_walk.png`
- `priya_idle_24.png`
- `priya_loco.png`
- `priya_walk.png`
- `tommy_idle_24.png`
- `tommy_loco.png`
- `tommy_walk.png`

</details>

### `public/art/gen/stills/`: Stills and plates (42)

The 16 `plate_*@2x.png` (no code asks for @2x). The painted `plate_core`, `plate_rod`, `plate_scales` and `term_delay`. The 80×48 and 48×32 placeholders (`bwr`, `msr`, `pebble`, `pwr`, `lake`, `plant`, `culture`, `cafe`, `mural_*`, `window_*`). The seven `thumb_*` the code never asks for. `cutaway_pwr_loop.jpg`, and `control_win.png`, which the control window showed until today (see below). (`plate_cafe.png` stays: `tools/art101.py` makes the café and parlor glimpses from it.)

<details><summary>Files</summary>

- `bwr.png`
- `cafe.png`
- `control_win.png`
- `culture.png`
- `cutaway_pwr_loop.jpg`
- `lake.png`
- `msr.png`
- `mural_catch.png`
- `mural_criticality.png`
- `mural_openmc.png`
- `pebble.png`
- `plant.png`
- `plate_barriers@2x.png`
- `plate_bwr@2x.png`
- `plate_comms@2x.png`
- `plate_core.png`
- `plate_delayed@2x.png`
- `plate_doppler@2x.png`
- `plate_lototo@2x.png`
- `plate_msr@2x.png`
- `plate_pebble@2x.png`
- `plate_period@2x.png`
- `plate_pwr@2x.png`
- `plate_reactivity@2x.png`
- `plate_rod.png`
- `plate_scales.png`
- `plate_six@2x.png`
- `plate_star@2x.png`
- `plate_stop@2x.png`
- `plate_verify@2x.png`
- `plate_xenon@2x.png`
- `pwr.png`
- `term_delay.png`
- `thumb_alara.png`
- `thumb_assembly.png`
- `thumb_culture.png`
- `thumb_dt.png`
- `thumb_export.png`
- `thumb_scales.png`
- `thumb_shuffle.png`
- `window_control.png`
- `window_reactor.png`

</details>

### `public/art/gen/tiles/`: Tiles no floor or wall uses (14)

The 14 `a6_*` tiles: the a6 rooms draw from their atlases, and these were the packer's inputs before that. (`wood_floor.png` stays: `tools/isoBorrowArt.py` reads it.)

<details><summary>Files</summary>

- `a6_carpet.png`
- `a6_check.png`
- `a6_grate.png`
- `a6_grate2.png`
- `a6_slab.png`
- `a6_wall_breakroom.png`
- `a6_wall_cafe.png`
- `a6_wall_control.png`
- `a6_wall_corridor.png`
- `a6_wall_engineering.png`
- `a6_wall_maintenance.png`
- `a6_wall_parlor.png`
- `a6_wall_reactor.png`
- `a6_wood.png`

</details>

### `public/art/gen/ui/`: Interface pictures (27)

Older interface art: the `builder_*` thumbnails, the eight `card_*` and two `lototo_*` cards, `heart_0`–`heart_3` (the talk box uses `heart_on/off`), `arcade_bezel`, `crate`, `site_iso` (the site plan became the mission board), and the `palette` swatches.

<details><summary>Files</summary>

- `arcade_bezel.png`
- `builder_bwr.jpg`
- `builder_bwr.png`
- `builder_msr.jpg`
- `builder_msr.png`
- `builder_pebble.jpg`
- `builder_pebble.png`
- `builder_pwr.jpg`
- `builder_pwr.png`
- `card_dose_lie.png`
- `card_dose_ok.png`
- `card_sign_lie.png`
- `card_sign_ok.png`
- `card_tag_lie.png`
- `card_tag_ok.png`
- `card_valve_lie.png`
- `card_valve_ok.png`
- `crate.png`
- `heart_0.png`
- `heart_1.png`
- `heart_2.png`
- `heart_3.png`
- `lototo_lie.png`
- `lototo_ok.png`
- `palette.png`
- `palette_4x.png`
- `site_iso.png`

</details>

### `public/art/rooms/cafe/`: The café's old atlas (1)

`atlas.png` and `atlas.json`: the café now draws from `candy.png` (`tools/roomkit/cafe_candy.py`).

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json` (the atlas record that goes with it)

</details>

### `public/art/rooms/control/`: The control room's old atlas (1)

`atlas.png` and `atlas.json`: the control room now draws from `candy.png` (`tools/roomkit/control_candy.py`), 30 November 2026.

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json`

</details>

### `public/art/rooms/corridor/`: The corridor's old atlas (1)

`atlas.png` and `atlas.json`: the corridor now draws from `candy.png` (`tools/roomkit/corridor_candy.py`), 2 December 2026. `shell.png` and `p0`–`p5` stay in `public/`, because `roomArt.ts` still names them.

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json`

</details>

### `public/art/rooms/engineering/`: The engineering office's old atlas (1)

`atlas.png` and `atlas.json`: engineering now draws from `candy.png` (`tools/roomkit/engineering_candy.py`), 2 December 2026. `shell.png` and the stamp sheets stay in `public/`, because `roomArt.ts` still names them.

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json`

</details>

### `public/art/rooms/breakroom/`: The break room's old atlas (1)

`atlas.png` and `atlas.json`: the break room now draws from `candy.png` (`tools/roomkit/breakroom_candy.py`), 2 December 2026. `shell.png` and the stamp sheets stay in `public/`, because `roomArt.ts` still names them.

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json`

</details>

### `public/art/rooms/parlor/`: The parlor's old atlas (1)

`atlas.png` and `atlas.json`: the parlor now draws from `candy.png` (`tools/roomkit/parlor_candy.py`), 2 December 2026. `shell.png` and the stamp sheets stay in `public/`, because `roomArt.ts` still names them.

<details><summary>Files</summary>

- `atlas.png`
- `atlas.json`

</details>

### `public/art/ui/`: The old menu (1)

`menu.png`: the menu draws `menu-scene.png`, `menu-parts.png` and `menu-chips.png`.

<details><summary>Files</summary>

- `menu.png`

</details>

## Pictures put back in their right place in the same change

- **Delayed neutrons.** The still and the desk's term card for "delayed" and "β" now show `plate_delayed.png`, drawn for that topic in `tools/drawPillarH.py` (prompt burst now, a delayed neutron after a wait). Before, they borrowed the reactor-period graph.
- **Control glass.** The corridor window onto Control now shows `control_plate.png`, the control room with Board A. Before, it showed `control_win.png`, a 48×32 downscale that read as noise at full screen.

## Note for whoever runs the old tools

Some old generators still write a few of these files back into `public/` when they run:
- `tools/drawPillarH.py` writes the `@2x` plates;
- `tools/palette.py` writes `palette*.png`;
- `tools/art101.py` writes `wood_floor`, `lototo_*` and `builder_*`;
- `tools/packCampus.py` writes `microwave` and `wood_floor`;
- `tools/packTalk.py` writes `priya_builder`.

If they reappear, they are still unused, and they can come back here.

## Room plates stored 6 December 2026 (6)

The full-screen Look no longer uses an 80×48 plate. It uses `look_*.png`, a 320×180 window of the room's own pixels. These six plates were only those Looks, so they left `public/`. The reactor and maintenance room cards still use `reactor_plate.png` and `maintenance_plate.png`, and those two stay. The 48×32 glimpses stay too: the room cards and the site map use them. `tools/artkit/scenes.py` no longer writes these six.

<details><summary>Files</summary>

- `cafe_plate.png`
- `control_plate.png`
- `corridor_plate.png`
- `engineering_plate.png`
- `breakroom_plate.png`
- `gate_plate.png`

</details>
