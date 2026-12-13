# Cold open, the player alone

`public/art/intro/scene-core-alone.png` is `scene_core()` from `tools/artkit/scenes.py` with Priya and her sheet left out. Same room, same crop `(16, 44)`, same 320×180, the player's own walker in the default look (copper hoodie, brown hair, glasses), facing the vessel. No image model. A fresh bake of `scene_core()` matched `scene-core.png` with no pixel difference, so the only change is her 641 pixels.

`BEAT_SCENE` in `src/game/introPaint.ts` is now `["core-alone"]`. Priya's beat still passes `scene="core"`, so she still uses `scene-core.png`.

`rail-x4.png` is the rail, ×4, player only. `priya-spot-x4.png` is the spot she stood, ×4, empty. The `*-before-x4.png` pair is the old picture, same crop.

Cold open from New shift, and Priya's beat via `setRoomIntro("priya", 0)` after `bootPlay` (labelled setup, this screenshot only): `1280-cold-open.png`, `390-cold-open.png`, `1280-priya-beat.png`, `390-priya-beat.png`.
