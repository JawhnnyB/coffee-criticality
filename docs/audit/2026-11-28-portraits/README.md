# Talk portraits: do they feel warm and Stardew-like? (28 November 2026)

The owner asked whether the faces in the talk box represent each person's personality and the art style we're aiming for.

`current-cast-4x.png` shows all nine at game size: Mabel, Holt, Elena, Tommy, Marcus / Priya, Jordan, Colt, you.

## What's working

- **Warm palette and outline.** They are warm and friendly: a soft coloured backdrop per person and a chunky brown outline, which matches the chibi sprites in the rooms.
- **Signature details** carry identity:
  - Tommy's hard hat;
  - Marcus's red beard;
  - Priya's bindi and earring;
  - Elena's ponytail and red tie;
  - your glasses.
- **Readability.** They read well small, which matters on the crew page.

## What isn't

- **One template for everyone.** All nine come from one function (`tools/artkit/cast.py face()`). Each has the same head, the same 4×5 dot eyes, the same 1px brows, the same blush, the same smile and the same V-neck. Only the hair, colours and one accessory change.
- **No age.** Mabel (seventy-odd), Holt (mid-fifties), Priya (early forties) and Jordan (late twenties) all have the same round child's face. Holt, who runs the site, reads as a blond boy. The "age" flag adds four pixels.
- **No personality and no mood.** Everyone wears the same sweet closed smile: Marcus ("prickly, hardest on himself"), Tommy ("doesn't smile before ten") and Holt alike. The dialogue already tags every line with a mood (warm, even, wry, soft, tired, ...), but the portraits have only two frames, smile and talk, so the face never changes with what's being said.
- **Not Stardew yet.** Stardew's portraits work through:
  - head-and-shoulders proportions, not chibi;
  - a nose, a jaw and real eyes (whites, iris, lash line);
  - eyebrows that carry the emotion;
  - 4–5 hue-shifted tones lighting skin, hair and cloth as forms;
  - several emotion frames per person.

  Ours sit closer to avatar icons.

## A prototype of the fix (not in the game)

`prototype-mabel-holt-3x.png` shows the current portrait on the left, then a 64×64 prototype in five moods: even, warm, wry, soft, tired. The script is `tools/artkit/portrait64.py`.

At 3× a 64×64 portrait fills the same 192px box the talk box uses now, so the layout wouldn't change. Each face is built for the person:
- **Mabel** has laugh lines, a softer, longer face, the silver bun, and reading glasses on a beaded chain over her cardigan.
- **Holt** has a long face, deep-set eyes, heavier brows, a careful side part greying at the temples, a suit and the maroon tie.

The moods are carried by brows, lids and mouth.

This is a direction to judge, not finished art.

If approved, the work is:
- all nine people in five moods;
- the talk box picking the frame from each line's mood;
- the crew page and the intro using the new faces.
