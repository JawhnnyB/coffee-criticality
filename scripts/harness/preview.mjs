/**
 * The playable copy: a browser-only build with every path relative, so it runs from any folder (a claude.ai artifact, a zip).
 *   node scripts/harness/preview.mjs <folder with node_modules> <outdir>
 * The first folder is any place where this repo's package.json was installed (npm install --ignore-scripts). Sign-in is
 * stubbed (stubs/auth.tsx). Pictures nothing in the build names are left out and listed.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const H = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(H, "../..");
const [deps, out] = process.argv.slice(2).map((p) => resolve(p));
const req = createRequire(join(deps, "package.json"));
const load = async (n) => {
  const p = join(deps, "node_modules", n);
  const j = JSON.parse(readFileSync(join(p, "package.json"), "utf8"));
  const e = j.exports?.["."]?.import ?? j.exports?.["."]?.default ?? j.exports?.["."] ?? j.exports ?? j.module ?? j.main;
  return import(pathToFileURL(join(p, typeof e === "string" ? e : e.default ?? e.import ?? req.resolve(n))).href);
};
const { build } = await load("vite");
const react = (await load("@vitejs/plugin-react")).default;
const tailwind = (await load("@tailwindcss/vite")).default;
rmSync(out, { recursive: true, force: true });

// Vite wants its page beside its packages, so the page and the source are staged there.
const stage = join(deps, "stage");
rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
cpSync(join(REPO, "src"), join(stage, "src"), { recursive: true });
for (const d of ["docs"]) if (existsSync(join(REPO, d))) cpSync(join(REPO, d), join(stage, d), { recursive: true, filter: (p) => !/docs.audit/.test(p) });
cpSync(join(H, "stubs"), join(stage, "stubs"), { recursive: true });
writeFileSync(join(stage, "entry.tsx"), `import "./src/styles.css";\n${readFileSync(join(H, "entry.tsx"), "utf8")}`);
writeFileSync(join(stage, "index.html"), `<!doctype html><html><body><div id="root"></div><script type="module" src="./entry.tsx"></script></body></html>`);

const DIRS = "art|nightwatch|data|music|sources|fonts";
const relativePaths = (s) => s.replace(new RegExp(`(["'\`(])/(${DIRS})/`, "g"), "$1./$2/").replace(/(["'`(])\/favicon\.svg/g, "$1./favicon.svg");
await build({
  root: stage, base: "./", configFile: false, logLevel: "warn", publicDir: false,
  resolve: { alias: [
    { find: /^@\/lib\/auth\/.*/, replacement: join(stage, "stubs/auth.tsx") },
    { find: /^@tanstack\/react-router$/, replacement: join(stage, "stubs/auth.tsx") },
    { find: /^@\//, replacement: join(stage, "src") + "/" },
  ] },
  plugins: [react(), tailwind()],
  build: {
    outDir: out, emptyOutDir: true, assetsDir: ".", chunkSizeWarningLimit: 4000, modulePreload: { polyfill: false },
    rollupOptions: { external: [/^@tauri-apps\//], output: { entryFileNames: "entry.js", chunkFileNames: "[name]-[hash].js", assetFileNames: (a) => (/\.css$/.test(a.names?.[0] ?? a.name ?? "") ? "app.css" : "[name][extname]") } },
  },
});
for (const f of readdirSync(out)) if (/\.(js|css)$/.test(f)) writeFileSync(join(out, f), relativePaths(readFileSync(join(out, f), "utf8")));
writeFileSync(join(out, "index.html"), readFileSync(join(H, "preview.html"), "utf8"));

// Pictures: everything in public/ that the build names, whole or by a pattern such as `./art/rooms/${room}/p${i}.png`.
const code = readdirSync(out).filter((f) => /\.(js|css|html)$/.test(f)).map((f) => readFileSync(join(out, f), "utf8")).join("\n");
const said = new Set();
const pats = [];
for (const m of code.matchAll(new RegExp(`["'\`(]\\./((?:${DIRS})/[^"'\`)\\s]*)`, "g"))) {
  const p = m[1].split("?")[0];
  if (p.includes("${") || p.endsWith("/")) pats.push(new RegExp("^" + p.replace(/\$\{[^}]*\}?/g, "\u0000").replace(/[.*+?^()|[\]\\{}$]/g, "\\$&").replace(/\u0000/g, ".*") + (p.endsWith("/") || m[1].includes("${") ? ".*" : "") + "$"));
  else said.add(p);
}
const pub = join(REPO, "public");
const left = [];
const walk = (d) => { for (const n of readdirSync(d)) {
  const p = join(d, n), r = relative(pub, p);
  if (statSync(p).isDirectory()) { if (n !== "__grok") walk(p); continue; }
  if (r === "favicon.svg" || said.has(r) || pats.some((x) => x.test(r)) || /^(data|music|sources|fonts)\//.test(r)) { mkdirSync(dirname(join(out, r)), { recursive: true }); cpSync(p, join(out, r)); }
  else left.push(r);
} };
walk(pub);
const lost = [...said].filter((p) => !existsSync(join(pub, p)));
writeFileSync(join(deps, "left-out.txt"), left.join("\n") + "\n");
console.log(`built ${out}; ${left.length} files left out (${join(deps, "left-out.txt")}); named but missing: ${lost.join(" ") || "none"}`);
