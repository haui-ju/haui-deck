#!/usr/bin/env node
/**
 * docs/avances.md es un documento de lectura: cada bloque va precedido de un marcador y debe ser
 * copia exacta de su fuente.
 *   <!-- src: ruta -->   el archivo completo
 *   <!-- tree: ruta -->  el árbol de carpetas (tests/docs/tree.mjs)
 * Y cada enlace relativo del documento debe apuntar a algo que existe.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { renderTree } from "./tree.mjs";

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

const blocks = [...text.matchAll(/<!-- (src|tree): ([^\n]+?) -->\n```[a-z]*\n([\s\S]*?)\n```/g)].map((m) => ({
  kind: m[1],
  rel: m[2],
  body: m[3],
}));

test("el documento tiene bloques verificables", () => {
  assert.ok(blocks.length >= 20, `solo ${blocks.length} bloques`);
});

test("cada bloque src es copia exacta del archivo", () => {
  const drift = blocks
    .filter((b) => b.kind === "src")
    .filter((b) => fs.readFileSync(path.join(repo, b.rel), "utf8").replace(/\n$/, "") !== b.body)
    .map((b) => b.rel);
  assert.deepEqual(drift, []);
});

test("cada bloque tree coincide con las carpetas reales", () => {
  const drift = blocks
    .filter((b) => b.kind === "tree")
    .filter((b) => renderTree(path.join(repo, b.rel)) !== b.body)
    .map((b) => b.rel);
  assert.deepEqual(drift, []);
});

test("los enlaces relativos existen", () => {
  const broken = [...text.matchAll(/\]\((\.\.?\/[^)#\s]+)(?:#[^)]*)?\)/g)]
    .map((m) => m[1])
    .filter((link) => !fs.existsSync(path.resolve(path.dirname(docPath), link)));
  assert.deepEqual([...new Set(broken)], []);
});

if (!process.exitCode) console.log("\nAll tests passed");
