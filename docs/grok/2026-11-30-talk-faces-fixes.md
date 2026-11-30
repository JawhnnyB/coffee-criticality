# Review of PR #30 (talk faces, Gen 4 set) and the fix brief for Grok, 30 November 2026

Reviewed by C at `2a3b4b2` on `g/talk-faces`. Evidence is in `docs/review/2026-11-30-talk-faces/`:
- `moods-contact-3x.png`: all eight people, six moods, idle frame, at 3×;
- `moods-closeup-6x.png`: the 24×24 around each face, at 6×.

## What is right (keep it)

- **The masters.** All eight read as our people at a glance:
  - Mabel's kettle and cardigan;
  - Holt's clipboard;
  - Colt's hard hat under his arm;
  - Elena's clipboard and reflective band;
  - Tommy's hard hat, wrench and brass padlock;
  - Marcus's rust sweater and tablet;
  - Priya's rolled blueprint and teal earring;
  - Jordan's bowling shirt with the teal stripe, and his coffee.

  They share one DS trainer-card style, with outlines and cel shading. This is a real step up from both earlier sets.
- **The contract.** Every sheet is 240×480 with at most 15 colours per frame and no half-transparent pixels. Every pixel that changes between frames sits inside a box of about 12×12 around the face, so bodies, hair and props are identical in every frame and nothing jitters.
- **The process.** Mabel and Holt were shown first. The tests were adjusted, there is an audit folder with talk-box screenshots, the AI disclosure is recorded, and the PR goes into `c/social`.

## What has to change before the DS set can be the default

The owner's complaint was that faces showed no emotion. At a glance, the six moods don't read yet.

1. **Warm eyes are ✕ shapes.** On every sheet, the "happy closed arcs (^ ^)" came out as a checkerboard ✕, which in cartoon language means knocked out. The warm mouth is a dark red rectangle, which reads as shock.
   - Fix: closed eyes as an upturned arc, 4–5 px wide, with a lid line in the darkest skin tone, and the brows raised 1 px.
   - Fix: the mouth as an open smile curve, corners up, with a light interior or a one-row tooth line, and the cheeks lifted with 2 px of blush.
2. **The moods are 1-px black strokes pasted over the master's painted eyes.** So "even" (the model's own face, with shading, an iris and a highlight) and the other five look like two different styles. Sharp and tired are hard to tell apart.
   - Fix: draw every mood in the master's own face colours: the lash line in the darkest skin or outline tone, the dark iris with one highlight as in "even", and the mouth line in the lip shadow. Keep brows 2 px thick.
   - Sharp: brows angled hard into the nose, lower lids raised, mouth corners down.
   - Tired: heavy upper lids covering half the iris, a 1-px bag, brows sloping outward, mouth flat and slightly open.
   - Soft: inner brow ends up, eyes half-lidded but the iris showing, a small closed smile, blush.
   - Wry: one brow up, the other eye narrowed, a one-sided smirk. Mabel's wry has a dark diagonal stroke across her cheek, which reads as a scar.
3. **Skin took the clothing palette.** Snapping to each person's sprite colours tinted the skin:
   - Mabel is orange;
   - Elena is mustard (her jacket);
   - Jordan is yellow-orange (his shirt);
   - Priya has saturated red-orange patches on her face and hand, which read as a rash or sunburn.

   Fix: before snapping the rest, reserve a 3–4 tone skin ramp per person (outline, shadow, mid, light) that is not shared with the clothes. Repaint Priya's skin as an even deep-brown ramp. Holt and Colt are fine.
4. **Small props from the brief that dropped out:**
   - Holt's tie reads black; it should be maroon `#a82a3a`.
   - Marcus's tablet is dark; show the trend line.
   - Jordan's lane-two pin is missing.

## How to use the image model this time

Last time the model drew only the neutral master and the moods were hand-placed. Let the model draw the expressions too, and keep the no-jitter contract:

1. Take each master as the image-to-image reference: same pose, framing, magenta background. Ask for the same person with each of the six expressions.
2. Key, scale and snap each result to the person's locked palette (with the reserved skin ramp from item 3).
3. Paste **only the face box** (about 14×14 around the eyes, brows and mouth) onto the untouched master. Hair, body and prop stay the master's pixels in all 18 frames.
4. Make the talk frame (mouth open) and the blink frame (eyes shut) from each mood's idle by changing only the mouth or the eyes, as now.
5. Clean by hand at 80×80, with no stray single pixels.

If the moods still don't read at 160 px, tighten the crop so the head is about a third of the frame, as the original brief said (now it is nearer a quarter). That redoes the masters, so try 1–3 first.

## Check

- The tests stay green: 240×480, ≤15 colours, and only the face box changes.
- **A blind read.** Show `moods-contact-3x.png`, rebuilt from the new sheets with the mood labels hidden, to the owner (or to your own vision model with no labels). For each person, at least 5 of the 6 moods should be named correctly.
- Talk-box screenshots at 1100×720 and 390×844 in warm, sharp and tired, as before, in `docs/audit/2026-11-30-talk-faces/`.
- Update the AI disclosure entry: the moods are now model-drawn too.

Anime stays the default until the owner picks. Push to `g/talk-faces` and the PR updates itself.
