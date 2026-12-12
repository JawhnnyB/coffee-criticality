# A1 — break room Look

y0 = 0 for the break room only. The CORE plate is the door strip at room y 0 (box 208,0 64x16, word at 220,5). The Look stays 320x180, padded 16px a side with wall #e7dcc8. The whole sign and its frame are inside the Look.

Newly cut: room rows 180-187. Almost all of that strip is the floor checker. The east bin, box(277, 184, 11, 26), loses its top 4 rows. The rest of the bin was already below both crops. No y0 can keep a frame that starts at y 0 and a bin top at y 184 inside a 180-tall Look.

pixdiff prints pixels for look_breakroom.png only. Pillow getbbox on an RGBA difference uses the alpha band, so two opaque pictures looked unchanged. pixdiff.py now checks every band. Without that, --fix would have restored the cut sign.
