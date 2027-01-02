#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { MissingPathError, endpointDocs, parseYaml, requireApprovedPaths, requirePath, resolveApp, stringifyYaml } from "../../suit/core/deck-core-init/scripts/haui-config.mjs";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CANONICAL = "suit/core/deck-core-init/scripts/haui-config.mjs";
const COPIES = [
  "suit/core/deck-core-add/scripts/haui-config.mjs",
  "suit/core/deck-core-rules/scripts/haui-config.mjs",
  "suit/front/deck-front-rules/scripts/haui-config.mjs",
  "suit/front/deck-front-tooling/scripts/haui-config.mjs",
  "suit/front/deck-front-i18n/scripts/haui-config.mjs",
  "suit/front/deck-front-web/scripts/haui-config.mjs",
  "suit/front/deck-front-endpoint/scripts/haui-config.mjs",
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

const projectWith = (text) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "haui-config-"));
  if (text !== null) {
    fs.mkdirSync(path.join(root, ".haui-deck"));
    fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), text);
  }
  return root;
};
const TURBO = "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    comercial: apps/comercial\npackages:\n  approved: false\n  core: packages/core\n";

test("app normal: resolveApp devuelve la raíz y requirePath lee paths", () => {
  const root = projectWith(configYaml());
  assert.deepEqual(resolveApp(root, { cwd: path.join(root, "src") }), { name: null, dir: ".", root });
  assert.equal(requirePath(root, "core"), path.join(root, "src/core"));
});

test("Turborepo: resolveApp con --app, desde la raíz sin --app y desde una carpeta de la app", () => {
  const root = projectWith(TURBO);
  assert.deepEqual(resolveApp(root, { cwd: root, app: "comercial" }), { name: "comercial", dir: "apps/comercial", root: path.join(root, "apps/comercial") });
  assert.throws(() => resolveApp(root, { cwd: root }), /web, comercial.*--app/);
  assert.equal(resolveApp(root, { cwd: path.join(root, "apps/web/src/views") }).name, "web");
  assert.equal(resolveApp(root, { cwd: path.join(root, "apps/web"), app: "comercial" }).name, "comercial");
  assert.throws(() => resolveApp(root, { cwd: path.join(root, "apps/webx") }), /--app/);
});

test("Turborepo: app inexistente lista las apps", () => {
  const root = projectWith(TURBO);
  assert.throws(() => resolveApp(root, { cwd: root, app: "nada" }), /"nada".*web, comercial/);
  assert.throws(() => requirePath(root, "core", { app: "nada" }), /"nada"/);
});

test("Turborepo: requirePath lee packages", () => {
  const root = projectWith(TURBO);
  assert.equal(requirePath(root, "core", { app: "web" }), path.join(root, "packages/core"));
});

test("requirePath con clave faltante lanza MissingPathError con la sugerencia", () => {
  const turbo = projectWith(TURBO);
  const error = (() => {
    try {
      requirePath(turbo, "ui");
    } catch (e) {
      return e;
    }
  })();
  assert.ok(error instanceof MissingPathError);
  assert.equal(error.key, "ui");
  assert.equal(error.suggestion, "packages/ui");
  assert.match(error.message, /set packages\.ui/);
  const normal = projectWith("paths:\n  src: app\n");
  assert.throws(() => requirePath(normal, "hooks"), (e) => e.suggestion === "app/hooks");
  assert.throws(() => requirePath(projectWith(null), "core"), (e) => e.suggestion === "src/core");
});

test("endpointDocs: config nueva, antigua y vacía", () => {
  assert.equal(endpointDocs(projectWith("docs:\n  endpoints: docs/api\npaths:\n  endpointDocs: viejo\n")), "docs/api");
  assert.equal(endpointDocs(projectWith("paths:\n  endpointDocs: viejo\n")), "viejo");
  assert.equal(endpointDocs(projectWith("version: 1\n")), "docs/endpoints");
  assert.equal(endpointDocs(projectWith(null)), "docs/endpoints");
});

test("requireApprovedPaths ya no exige endpointDocs", () => {
  const root = projectWith("paths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n");
  assert.equal(requireApprovedPaths(root).core, "src/core");
});

test("todas las copias de haui-config.mjs son idénticas a la de deck-core-init", () => {
  const original = fs.readFileSync(path.join(repo, CANONICAL), "utf8");
  for (const copy of COPIES) {
    assert.equal(fs.readFileSync(path.join(repo, copy), "utf8"), original, `${copy} difiere: cópiala de ${CANONICAL}`);
  }
});

test("workspace.apps con ruta absoluta o con .. se rechaza (no se escribe fuera del repo)", () => {
  for (const bad of ["../x", "/tmp/x", "apps/../../x", "C:\\x"]) {
    const root = projectWith(`version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: ${JSON.stringify(bad)}\npackages:\n  approved: true\n  core: packages/core\n`);
    assert.throws(() => resolveApp(root, { cwd: root, app: "web" }), /workspace\.apps\.web.*(relativa|\.\.)/, bad);
    assert.throws(() => resolveApp(root, { cwd: root }), /workspace\.apps\.web/, bad);
  }
  const root = projectWith("version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: 5\n");
  assert.throws(() => resolveApp(root, { app: "web" }), /workspace\.apps\.web/);
});


if (process.exitCode) {
  console.error("\nFAIL");
  process.exit(1);
}
console.log("\nAll tests passed");
