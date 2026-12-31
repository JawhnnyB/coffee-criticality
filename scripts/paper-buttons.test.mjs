// The ghost and primary buttons are colored for dark panels. On a cream desk their words and edges vanished (31 December
// 2026: "Leave desk" on the bundle, pebble and salt desks). A cream desk that uses them has to say on-paper.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const src = join(fileURLToPath(import.meta.url), "..", "..", "src");
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith(".tsx") ? [join(d, e.name)] : []));

test("a cream desk's buttons can be seen", () => {
  let desks = 0;
  for (const f of files(src)) {
    const s = readFileSync(f, "utf8");
    // The desks' frame: an 8 px dark border round cream.
    for (const m of s.matchAll(/className="([^"]*border-8[^"]*)"[^>]*>/g)) {
      const cream = /bg-\[#f3e6d0\]|background: PAPER/.test(m[0]);
      if (!cream || !/btn-ghost|["`]btn-primary/.test(s)) continue;
      desks++;
      assert.match(m[1], /\bon-paper\b/, f);
    }
  }
  assert.ok(desks >= 3, `${desks} cream desks found`);
  const css = readFileSync(join(src, "styles.css"), "utf8");
  for (const c of ["btn-ghost", "btn-primary"]) assert.match(css, new RegExp(`\\.on-paper \\.${c} \\{[^}]*color: #16110d`));
});
