# Part 1 — the card and the seat

Painted in `tools/artkit/scenes.py`. No model. The 3×5 font stamped both lines. Words in the game were not changed. The picture paths gained `?v=w2` so the new sheets load.

## The card (`scene-wing.png`)

It was a 44px banner floating above the hand wheel, wider than the pump, with the player's head cutting the left edge.

It now hangs from the stem, under the wheel: a 31×15 card, "IN" over "SERVICE", with one clear pixel (eight, in fact) between it and each person. The padlock moved to the card's right so it stays visible and off both people.

Crops: [wing-before-x4.png](wing-before-x4.png), [wing-after-x4.png](wing-after-x4.png).

## The seat (`scene-lot.png`)

It was a blue shape painted on the van's side panel, so it read as a sticker.

A rear window is cut into the back of the van body (the cab window stays on the right). The seat is drawn inside that frame, straps and all, and no blue pixel sits outside the glass.

Crops: [lot-before-x4.png](lot-before-x4.png), [lot-after-x4.png](lot-after-x4.png).

## In the game

Labelled setup: `setRoomIntro` at the exchange that names the thing. 1280×720. No page errors.

| Shot | Intro | Exchange | Line |
|---|---|---|---|
| [tommy-card.png](tommy-card.png) | tommy | 1 | "Isolate. Lock. Tag. Try. And there's an IN SERVICE card on the flange." |
| [elena-seat.png](elena-seat.png) | elena | 1 | "There's a child seat in the back of your van." |

The camera still uses only the vertical focus. Both things sit inside that window.

## Pictures that also moved

`intro-you.png` and `intro-lot.png` are the check's composites of these two scenes, so their references moved with the scenes. Nothing else did. `brief.png` was already off and was not touched.

## pixdiff

```
pixels    public/art/intro/scene-lot.png  changed in (50, 37, 88, 55)
pixels    public/art/intro/scene-wing.png  changed in (80, 19, 192, 97)
pixels    reference/intro/intro-lot.png  changed in (82, 46, 120, 64)
pixels    reference/intro/intro-you.png  changed in (112, 15, 224, 90)
pixels    reference/intro/scene-lot.png  changed in (50, 37, 88, 55)
pixels    reference/intro/scene-wing.png  changed in (80, 19, 192, 97)
```

The lot box is the old sticker plus the new window. The wing box is the old banner plus the card on the stem.

`npx tsc --noEmit` exit 0. `npm test`: 594 pass, 0 fail, duration_ms 229986.

