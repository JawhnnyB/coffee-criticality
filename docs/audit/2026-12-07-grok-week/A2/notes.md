# A2 — Parlor OS contrast

Approach (i). The global tokens in `src/styles.css` `@theme` are unchanged.

`.desk-paper` on the Reactor Design window remaps `--color-fg` to ink `#16110d`, `--color-muted` and `--color-subtle` to wood `#6a4a32`, `--color-good` to leafD `#3d5c44`, and `--color-accent` to copperD `#8a4820`. `.desk-ink` on the unselected scale cards and the dark details block maps those back to colours that pass on `#2a221b` / `#16110d` (subtle and the term buttons use muted `#b5a48c`, because subtle `#8a7864` is 4.42:1 on ink). A paper hover on `.btn-ghost` stays on cream, so the rebuild button is not ink on a dark hover.

Academy and Reactor Control change colour only where those windows use it: subtle becomes muted, leaf becomes leafL `#8cb094`. The Academy kicker (`.teach-meta`) is overridden on the academy stage only. Monitor hour labels are cream and sit on the copperD band. Radiation and NRC links are copperD, still underlined. Mabel's board line is muted `#b5a48c`.

The before shot matches the published failure counts on every window that was under AA. Settings has 84 text items at 1280 (the published before folder, taken on an older commit, had 81); none of them are under AA, and the after count matches this run's before.

After: every window line is `0 under AA` at 1280 and at 390. Text-item counts match the before shot. `page errors: 0`. The board was opened by walking with the arrow keys to MABEL.BOARD and pressing E.
