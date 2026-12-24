#!/usr/bin/env node
/**
 * Packs the public-domain documents the game cites, so the in-game browser opens them with no internet and no site
 * that refuses to be framed. Run it on a machine that can reach nrc.gov, osti.gov and energy.gov:
 *   node scripts/fetch-sources.mjs            (all of them)
 *   node scripts/fetch-sources.mjs DOE1 DOE2  (only these)
 * It writes public/sources/<KEY>.pdf and public/sources/index.json, which the browser reads.
 *
 * Only documents written by the US government are on the list. Plant UFSARs, the IAEA report, the INL and MIT reports
 * and Wikipedia belong to someone else: the browser links to those and never packs them.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const PACKABLE = ["DOE1", "DOE2", "WTSM21", "WTSM21B", "WTSM22", "WTSM32", "WTSM81", "HRTD14", "SFP"];
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The addresses live in refs.ts; read them there so there is one list. */
export function urlsFrom(source) {
  const out = {};
  for (const k of PACKABLE) {
    const at = source.search(new RegExp(`^  ${k}: \\{`, "m"));
    const url = at < 0 ? null : /url: "([^"]+)"/.exec(source.slice(at))?.[1];
    if (!url) throw new Error(`no address for ${k} in refs.ts`);
    out[k] = url;
  }
  return out;
}

async function main(want) {
  const urls = urlsFrom(readFileSync(join(root, "src/game/academy/refs.ts"), "utf8"));
  const dir = process.env.SOURCES_DIR ?? join(root, "public/sources");
  mkdirSync(dir, { recursive: true });
  const index = JSON.parse(readFileSync(join(root, "public/sources/index.json"), "utf8"));
  let bad = 0;
  for (const k of want.length ? want : PACKABLE) {
    if (!urls[k]) {
      console.log(`${k}: not on the public-domain list, skipped`);
      bad++;
      continue;
    }
    try {
      const r = await fetch(process.env.SOURCES_BASE ? `${process.env.SOURCES_BASE}/${k}` : urls[k]);
      const body = Buffer.from(await r.arrayBuffer());
      if (!r.ok || body.subarray(0, 5).toString() !== "%PDF-") throw new Error(`HTTP ${r.status}, not a PDF`);
      writeFileSync(join(dir, `${k}.pdf`), body);
      index[k] = `${k}.pdf`;
      console.log(`${k}: ${(body.length / 1e6).toFixed(1)} MB`);
    } catch (e) {
      console.log(`${k}: failed, ${e.message}`);
      bad++;
    }
  }
  writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2) + "\n");
  process.exit(bad ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main(process.argv.slice(2));
