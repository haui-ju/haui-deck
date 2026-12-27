#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dir = path.join(root, "docs/usage");
const docs = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));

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

const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");

test("los docs de uso existen", () => {
  for (const f of ["core.usage.md", "endpoint.usage.md", "components.usage.md", "i18n.usage.md"]) assert.ok(docs.includes(f), f);
});

test("ningún bloque de código queda abierto", () => {
  for (const f of docs) {
    const fences = read(f).split("\n").filter((l) => /^```/.test(l)).length;
    assert.equal(fences % 2, 0, `${f}: bloques sin cerrar`);
  }
});

test("los enlaces relativos entre docs existen", () => {
  const broken = [];
  for (const f of docs) {
    for (const m of read(f).matchAll(/\]\((?!https?:|#)([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (!fs.existsSync(path.resolve(dir, m[1]))) broken.push(`${f} → ${m[1]}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("las rutas del core llevan el servicio como primera carpeta", () => {
  for (const f of ["core.usage.md", "endpoint.usage.md", "components.usage.md"]) {
    assert.doesNotMatch(read(f), /core\/(company|users)\/v\d/, f);
    assert.doesNotMatch(read(f), /@core\/(company|users)\//, f);
  }
});

test("ninguna fila de «Para decidir» queda en Abierto", () => {
  assert.doesNotMatch(read("core.usage.md"), /\| Abierto \|/);
});
