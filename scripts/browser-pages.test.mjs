// The in-game browser: what an address means, what it refuses, and that no link in the game leaves it by surprise.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-browser-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "pages.mjs");
writeFileSync(entry, [`export * from ${JSON.stringify(join(root, "src/game/browser/pages.ts"))};`, `export { REFS } from ${JSON.stringify(join(root, "src/game/academy/refs.ts"))};`, `export { NRC_ROWS } from ${JSON.stringify(join(root, "src/game/nrcIndex.ts"))};`].join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const P = await import(out);
const F = await import("./fetch-sources.mjs");

test("what you type becomes a page, a website, or a search", () => {
  assert.equal(P.toAddress(""), P.HOME);
  assert.equal(P.toAddress("nrc.gov"), "https://nrc.gov");
  assert.equal(P.toAddress("http://www.nrc.gov/a"), "https://www.nrc.gov/a");
  assert.equal(P.toAddress("50.59"), "cc://search/50.59", "a regulation number is not a website");
  assert.equal(P.toAddress("boron worth"), "cc://search/boron%20worth");
});

test("it opens https pages, and refuses scripts, files and the game itself", () => {
  assert.equal(P.pageOf("https://www.nrc.gov/").kind, "live");
  for (const bad of ["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "not a url"]) assert.equal(P.pageOf(bad).kind, "refused", bad);
  assert.equal(P.pageOf("https://game.example/x", "game.example").kind, "refused");
});

test("every citation has a page in the browser with that page marked, and every source is listed", () => {
  let n = 0;
  for (const key of Object.keys(P.REFS)) {
    assert.match(P.REFS[key].url, /^https:\/\//, key);
    assert.equal(P.refOfUrl(`${P.REFS[key].url}#page=9`), key, "the live page knows which source it is");
    for (const u of P.usesOf(key)) {
      n++;
      const page = P.pageOf(P.citeAddress({ ref: key, page: u.page }));
      assert.deepEqual([page.kind, page.key, page.at], ["source", key, u.page]);
    }
  }
  assert.ok(n >= 90, `${n} citations`);
});

test("search finds regulations, documents and numbers", () => {
  const t = (q) => P.search(q).map((h) => h.title);
  assert.ok(t("operators").includes("10 CFR Part 55"));
  assert.ok(t("xenon").some((x) => /xenon/i.test(x)));
  assert.deepEqual(P.search("zzzz"), []);
  assert.deepEqual(P.search("  "), []);
});

test("the only way out of the game is the button that says so", () => {
  const files = [];
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) && files.push(join(d, e.name))));
  walk(join(root, "src/game"));
  const leaves = files.filter((f) => /target="_blank"|window\.open\(/.test(readFileSync(f, "utf8"))).map((f) => f.slice(root.length + 1));
  assert.deepEqual(leaves, ["src/game/browser/BrowserApp.tsx"]);
});

test("only US government PDFs can be packed with the game", () => {
  const urls = F.urlsFrom(readFileSync(join(root, "src/game/academy/refs.ts"), "utf8"));
  for (const k of F.PACKABLE) {
    assert.equal(urls[k], P.REFS[k].url, k);
    assert.equal(P.REFS[k].kind, "pdf", k);
    assert.match(P.REFS[k].publisher, /^U\.S\. (Department of Energy|Nuclear Regulatory Commission)$/, k);
  }
});

test("every regulation with a link has points, and each point names its section", () => {
  for (const r of P.NRC_ROWS) {
    if (!r.url) continue;
    assert.ok(r.title && r.points.length > 0, r.label);
    for (const [sec, says] of r.points) assert.ok(sec.length > 3 && says.length > 20, `${r.label} ${sec}`);
  }
  assert.ok(P.search("fatigue").some((h) => h.title === "10 CFR Part 26"));
});
