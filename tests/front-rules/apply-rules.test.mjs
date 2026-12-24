#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mod = await import(
  pathToFileURL(path.resolve(here, "../../suit/front/deck-front-rules/scripts/apply-rules.mjs")).href
);
const { applyRules } = mod;

function fixture(files) {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), "rules-src-"));
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(src, n), b);
  return { src, root: fs.mkdtempSync(path.join(os.tmpdir(), "rules-proj-")) };
}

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

test("crea las reglas y vuelve unchanged al re-ejecutar", () => {
  const { src, root } = fixture({ "a.md": "# a\n", "b.md": "# b\n" });
  assert.deepEqual(applyRules(root, { sourceDir: src }).results, { "a.md": "created", "b.md": "created" });
  assert.deepEqual(applyRules(root, { sourceDir: src }).results, { "a.md": "unchanged", "b.md": "unchanged" });
});

test("actualiza una regla sin cambios locales cuando el deck cambia", () => {
  const { src, root } = fixture({ "a.md": "v1\n" });
  applyRules(root, { sourceDir: src });
  fs.writeFileSync(path.join(src, "a.md"), "v2\n");
  assert.equal(applyRules(root, { sourceDir: src }).results["a.md"], "updated");
  assert.equal(fs.readFileSync(path.join(root, ".claude/rules/a.md"), "utf8"), "v2\n");
});

test("omite una regla editada a mano salvo --force", () => {
  const { src, root } = fixture({ "a.md": "v1\n" });
  applyRules(root, { sourceDir: src });
  const dest = path.join(root, ".claude/rules/a.md");
  fs.writeFileSync(dest, "mio\n");
  fs.writeFileSync(path.join(src, "a.md"), "v2\n");
  assert.equal(applyRules(root, { sourceDir: src }).results["a.md"], "skipped");
  assert.equal(fs.readFileSync(dest, "utf8"), "mio\n");
  assert.equal(applyRules(root, { sourceDir: src, force: true }).results["a.md"], "updated");
});

test("no pisa un archivo preexistente que el deck nunca instaló", () => {
  const { src, root } = fixture({ "a.md": "deck\n" });
  fs.mkdirSync(path.join(root, ".claude/rules"), { recursive: true });
  fs.writeFileSync(path.join(root, ".claude/rules/a.md"), "previo\n");
  assert.equal(applyRules(root, { sourceDir: src }).results["a.md"], "skipped");
});

test("falla si la raíz no existe", () => {
  assert.throws(() => applyRules("/no/existe/xyz"));
});

if (!process.exitCode) console.log("\nAll tests passed");
