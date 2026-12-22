import { build } from "/opt/npm-tools/node_modules/esbuild/lib/main.js";
await build({ entryPoints: ["/home/claude/coffee-criticality/src/game/content.ts"], bundle: true, format: "esm", platform: "node", outfile: "/tmp/flow/content.mjs", logLevel: "error" });
const c = await import("/tmp/flow/content.mjs");
const wc = (s) => (s || "").split(/\s+/).filter(Boolean).length;
let ex = 0, w = 0; for (const b of c.INTRO) { ex += b.exchanges.length; w += wc(b.title) + b.exchanges.reduce((a, e) => a + wc(e.line), 0); }
console.log("INTRO beats", c.INTRO.length, "lines", ex, "words", w);
const R = Array.isArray(c.ROOM_INTROS) ? c.ROOM_INTROS : Object.values(c.ROOM_INTROS);
for (const r of R) { const e = r.beat.exchanges; const t = r.talk || r.lines || []; console.log("ROOM", r.id, r.room, "beat lines", e.length, "words", e.reduce((a, x) => a + wc(x.line), 0), "talk", t.length, t.reduce((a, x) => a + wc(x.text), 0)); }
console.log(Object.keys(c).join(" "));
