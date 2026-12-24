import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["nightwatch/model.ts", "nightwatch/nightCoach.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);
const SITES = ["pwr", "bwr", "pebble", "msr"];

const coach = (n) => {
  const open = n.events.filter((e) => W.isLive(n, e));
  return W.nightCoachLine({
    night: n.night,
    minute: n.minute,
    tablet: n.tablet,
    oddityHere: W.oddityOn(n, n.camera) !== null,
    liveHere: W.liveOn(n, n.camera) !== null,
    named: open.some((e) => W.isBlind(e.def) && n.minute >= e.start + 6),
    flashing: open.some((e) => W.onBoard(n, e)),
    falseReports: n.falseReports,
  });
};

test("night 1 is a gull, a door only a camera sees, and a pump the board feels; it teaches one thing at a time", () => {
  for (const site of SITES) {
    const n = W.newNight(site, 1);
    assert.deepEqual(n.events.map((e) => [e.def.id, e.start]), [["lhra-door", 60], ["feed-pump", 215]]);
    assert.equal(n.oddities[0].def.id, "gull");
    const at = (minute, tablet, camera) => coach(Object.assign(n, { minute, tablet, camera }));
    const said = [];
    const see = (line, want) => {
      assert.ok(line && line.toLowerCase().includes(want), `${want}: ${line}`);
      said.push(line);
    };
    see(at(2, false, "turbine"), "pick up the tablet");
    see(at(20, true, "intake"), "leave it");
    assert.ok(!W.radio(n).some((l) => l.includes("looked wrong")));
    see(at(67, false, "turbine"), "jordan named");
    assert.ok(W.radio(n).some((l) => l.includes("aux corridor looked wrong")));
    see(at(68, true, "aux"), "at risk");
    n.events[0].caughtAt = 69;
    assert.equal(at(120, false, "turbine"), null);
    see(at(225, false, "turbine"), "red window");
    see(at(225, true, "yard"), "flashes");
    for (const line of said) assert.ok(line.length <= 80 && !line.includes("!"), line);
    const later = W.newNight(site, 2);
    later.minute = 10;
    assert.equal(coach(later), null);
    assert.ok(W.newNight(site, 1, undefined, 1).events.map((e) => e.def.id).join() !== "lhra-door,feed-pump", "stood again, it is a different night");
  }
});
