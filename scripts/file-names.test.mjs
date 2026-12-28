// Windows and Mac treat LoadingPuzzles.tsx and loadingPuzzles.ts as one name. Linux doesn't. That pair broke every Windows
// build in November, and nothing here noticed, because everything here runs on Linux. So this notices.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter((f) => f && existsSync(join(root, f)));
const code = files.filter((f) => /^src\/.*\.(tsx?|mjs|js)$/.test(f));
/** Every group of names that turn into one name on Windows. */
const twins = (list, key) => {
  const by = new Map();
  for (const f of list) by.set(key(f), [...(by.get(key(f)) ?? []), f]);
  return [...by.values()].filter((v) => new Set(v).size > 1);
};

test("no two files differ only by a capital letter", () => {
  assert.deepEqual(twins(files, (f) => f.toLowerCase()), []);
  const stem = (f) => f.replace(/(\.d)?\.(tsx?|mjs|js)$/, "");
  assert.deepEqual(twins(code, (f) => stem(f).toLowerCase()), []);
});

test("no name on the way to a file is one Windows can't write", () => {
  const bad = files.filter((f) => f.split("/").some((p) => /[<>:"\\|?*]|[. ]$/.test(p) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p)));
  assert.deepEqual(bad, []);
});

test("every import spells its file the way the file is spelled", () => {
  const have = new Set(files);
  const wrong = [];
  for (const f of code) {
    for (const [, from] of readFileSync(join(root, f), "utf8").matchAll(/(?:from|import)\s*\(?\s*"((?:\.{1,2}|@)\/[^"?]+)"/g)) {
      const base = normalize(from.startsWith("@/") ? `src/${from.slice(2)}` : join(dirname(f), from)).replaceAll("\\", "/");
      const tries = [base, ...[".ts", ".tsx", ".js", ".mjs", ".json", ".css", "/index.ts", "/index.tsx"].map((e) => base + e)];
      if (tries.some((t) => have.has(t)) || /routeTree\.gen/.test(base)) continue;
      wrong.push(`${f}: ${from}`);
    }
  }
  assert.deepEqual(wrong, []);
});
