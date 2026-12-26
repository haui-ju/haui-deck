#!/usr/bin/env node
/**
 * docs/avances.md es una instantánea de lectura (anterior a F4.15): ya no se compara con archivos,
 * pero cada enlace relativo del documento debe apuntar a algo que existe.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const docPath = path.join(repo, "docs/avances.md");
const text = fs.readFileSync(docPath, "utf8");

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

test("los enlaces relativos existen", () => {
  const broken = [...text.matchAll(/\]\((\.\.?\/[^)#\s]+)(?:#[^)]*)?\)/g)]
    .map((m) => m[1])
    .filter((link) => !fs.existsSync(path.resolve(path.dirname(docPath), link)));
  assert.deepEqual([...new Set(broken)], []);
});

if (!process.exitCode) console.log("\nAll tests passed");
