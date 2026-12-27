#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { parseYaml, requireApprovedPaths, stringifyYaml } from "../../suit/core/deck-core-init/scripts/haui-config.mjs";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CANONICAL = "suit/core/deck-core-init/scripts/haui-config.mjs";
const COPIES = [
  "suit/core/deck-core-add/scripts/haui-config.mjs",
  "suit/front/deck-front-i18n/scripts/haui-config.mjs",
  "suit/front/deck-front-i18n-init/scripts/haui-config.mjs",
  "suit/front/deck-front-endpoint-doc/scripts/haui-config.mjs",
  "suit/front/deck-front-endpoint-index/scripts/haui-config.mjs",
  "suit/front/deck-front-endpoint-core/scripts/haui-config.mjs",
  "suit/front/deck-front-endpoint-init/scripts/haui-config.mjs",
  "suit/front/deck-front-view-dictionary/scripts/haui-config.mjs",
];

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

test("parsea mapas anidados, listas, listas en línea, escalares y comentarios", () => {
  const value = parseYaml(`# cabecera
version: 1 # nota
design: null
ok: true
name: "a # b"
single: 'it''s'
catalog:
  source: github:haui-ju/haui-deck
libs:
  i18n:
    locales: [es, en, pt-BR]
    literals:
      allow:
        - uno
        - "@core"
      ignore: []
empty: {}
`);
  assert.deepEqual(value, {
    version: 1,
    design: null,
    ok: true,
    name: "a # b",
    single: "it's",
    catalog: { source: "github:haui-ju/haui-deck" },
    libs: { i18n: { locales: ["es", "en", "pt-BR"], literals: { allow: ["uno", "@core"], ignore: [] } } },
    empty: {},
  });
});

test("una lista puede ir a la misma sangría que su clave", () => {
  assert.deepEqual(parseYaml("a:\n- x\n- y\nb: 1\n"), { a: ["x", "y"], b: 1 });
});

test("un documento vacío es un mapa vacío", () => {
  assert.deepEqual(parseYaml("# solo comentarios\n"), {});
});

test("stringify y parse son inversos, incluido texto que parece otra cosa", () => {
  const value = {
    a: "true",
    b: "123",
    c: "x: y",
    d: "",
    e: "con # numeral",
    f: ["@core", "-x", "plain"],
    g: { h: [], i: {}, j: null, k: 1.5, l: false },
    "clave rara": "ñandú",
  };
  assert.deepEqual(parseYaml(stringifyYaml(value)), value);
});

test("errores con número de línea", () => {
  const cases = [
    ["a: [x", /línea 1.*sin cerrar/],
    ["a:\n\t- b", /línea 2.*tabuladores/],
    ["a: 1\na: 2", /línea 2.*repetida/],
    ["a:\n  - b: c", /línea 2.*listas de mapas/],
    ["a: |\n  x", /línea 1.*no se admite/],
    ["a: {b: 1}", /línea 1.*mapas en línea/],
    ["x", /línea 1.*clave: valor/],
    ["  a: 1", /línea 1.*sin sangría/],
  ];
  for (const [text, message] of cases) assert.throws(() => parseYaml(text), message, text);
});

test("stringify rechaza listas de objetos", () => {
  assert.throws(() => stringifyYaml({ a: [{ b: 1 }] }), /listas de objetos/);
});

test("requireApprovedPaths: sin config, sin aprobar, incompleto y aprobado", () => {
  const dir = (text) => {
    const root = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR ?? "/tmp"), "cfg-"));
    if (text !== null) {
      fs.mkdirSync(path.join(root, ".haui-deck"));
      fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), text);
    }
    return root;
  };
  assert.throws(() => requireApprovedPaths(dir(null)), /deck-core-init/);
  assert.throws(() => requireApprovedPaths(dir(configYaml({}, {}, false))), /no están aprobadas.*lib: src\/lib.*approve/);
  assert.throws(() => requireApprovedPaths(dir("paths:\n  approved: true\n  lib: src/lib\n")), /Faltan rutas.*core/);
  assert.equal(requireApprovedPaths(dir(configYaml())).lib, "src/lib");
});

test("todas las copias de haui-config.mjs son idénticas a la de deck-core-init", () => {
  const original = fs.readFileSync(path.join(repo, CANONICAL), "utf8");
  for (const copy of COPIES) {
    assert.equal(fs.readFileSync(path.join(repo, copy), "utf8"), original, `${copy} difiere: cópiala de ${CANONICAL}`);
  }
});

if (process.exitCode) {
  console.error("\nFAIL");
  process.exit(1);
}
console.log("\nAll tests passed");
