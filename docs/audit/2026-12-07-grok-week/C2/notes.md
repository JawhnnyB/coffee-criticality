C2. Fuel as a map. No model. `shuffleModel.ts` was not edited.

`node tools/artkit/shuffle_plate.mjs` printed:

```
Fq 1.479
rim share 0.375
passes true
```

The map in `map.json` is the brief's loading: twice-burned on the rim, a fresh ring, once-burned in the centre. Each cell is `fuel_F.png`, `fuel_1.png` or `fuel_2.png` on `heat()` from `FuelShuffle.tsx`, snapped to `PAL` with cherenkov left out. The rim cells land on leaf and woodL. The inside lands on bad. The F, 1 and 2 marks are the 3×5 font. No other words.

`plate_shuffle.png` is 320×180, nearest ×2 from a 160×90 drawing, and it is taken out of `PLATES` so pixelize cannot overwrite it. `reference/painted/plate_shuffle.png` is left where it was.
