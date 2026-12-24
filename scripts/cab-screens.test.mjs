#!/usr/bin/env node
// The parlor cabinet screens are painted by tools/artkit/cab_screens.py.
// The same pixels twice (prop and pN), and only colours from the screens table.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("cabinet screens match the painter", () => {
  const r = spawnSync("python3", ["tools/artkit/cab_screens.py", "--check"], { encoding: "utf8", cwd: root });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
