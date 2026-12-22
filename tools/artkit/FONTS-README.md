Fonts built from the exact glyphs used in the art.
- CCPixel3x5.ttf — labels, HUD, cabinet text. Caps and digits; lowercase maps to caps.
- CCPixel5x7.ttf — titles and big numbers. Caps and digits only (no punctuation beyond . - & : % /).
1 font pixel = font-size ÷ 10. Use whole multiples: 10, 20, 30 px. Regenerate with `python3 tools/artkit/make_fonts.py fonts`.
For everything people read, use Departure Mono (SIL OFL 1.1, npm `@fontsource/departure-mono`, bundled in `public/fonts/`).
It replaced Pixelify Sans on 22 December 2026: that face's B read as G and its 5 and 2 read as S.
The two fonts above are for signs and titles only. Never set a sentence in the 3x5 face, and nothing under 13 px.
