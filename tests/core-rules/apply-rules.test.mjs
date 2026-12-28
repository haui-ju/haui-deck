#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CORE = path.join(repo, "suit/core/deck-core-rules/scripts/apply-rules.mjs");
const FRONT = path.join(repo, "suit/front/deck-front-rules/scripts/apply-rules.mjs");
const run = (script, root) => JSON.parse(spawnSync("node", [script, root], { encoding: "utf8" }).stdout);

function test(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    console.error(`not ok - ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test("deck-core-rules instala architecture-base.md y es idempotente", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "core-rules-"));
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "created" });
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "unchanged" });
});

test("core y front comparten .claude/rules y el manifiesto sin pisarse", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "core-front-"));
  run(CORE, root);
  const front = run(FRONT, root).results;
  assert.equal(front["architecture.md"], "created");
  assert.ok(!("architecture-base.md" in front));
  assert.equal(run(CORE, root).results["architecture-base.md"], "unchanged");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, ".claude/rules/.haui-deck.json"), "utf8"));
  assert.ok(manifest["architecture-base.md"] && manifest["architecture.md"]);
});

test("apply-rules.mjs de core y de front son idénticos", () => {
  assert.equal(fs.readFileSync(CORE, "utf8"), fs.readFileSync(FRONT, "utf8"));
});

test("la regla base no menciona React, componentes de vista ni core de front", () => {
  const text = fs.readFileSync(path.join(repo, "suit/core/deck-core-rules/assets/rules/architecture-base.md"), "utf8");
  assert.doesNotMatch(text, /views\/|components\/app|useQuery|React Query/);
});
