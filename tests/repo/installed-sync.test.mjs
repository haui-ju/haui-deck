#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const installed = path.join(root, ".claude/skills");

const files = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? files(full, base) : [path.relative(base, full)];
  });

const sources = fs
  .readdirSync(path.join(root, "suit"))
  .flatMap((suit) => fs.readdirSync(path.join(root, "suit", suit)).map((skill) => ({ skill, dir: path.join(root, "suit", suit, skill) })))
  .filter(({ dir }) => fs.existsSync(path.join(dir, "SKILL.md")));

let failed = false;
for (const { skill, dir } of sources) {
  const copy = path.join(installed, skill);
  if (!fs.existsSync(copy)) {
    console.log(`ok - ${skill}: no instalada (se omite)`);
    continue;
  }
  const drift = [];
  const names = new Set([...files(dir), ...files(copy)]);
  for (const name of names) {
    const a = path.join(dir, name);
    const b = path.join(copy, name);
    if (!fs.existsSync(a) || !fs.existsSync(b) || !fs.readFileSync(a).equals(fs.readFileSync(b))) drift.push(name);
  }
  try {
    assert.deepEqual(drift, [], `${skill} difiere del source: ${drift.join(", ")}. Reinstala con npx skills add ./suit/<suit> --skill ${skill} -a claude-code -y`);
    console.log(`ok - ${skill}: la copia instalada coincide con el source`);
  } catch (err) {
    failed = true;
    console.error(`not ok - ${skill}`);
    console.error(err.message);
  }
}
if (failed) process.exitCode = 1;
else console.log("\nAll tests passed");
