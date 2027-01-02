#!/usr/bin/env node
/**
 * F4.83: las skills no escriben ni leen fuera del proyecto siguiendo enlaces simbólicos.
 * `SUIT_DIR=<carpeta suit>` ejecuta las mismas pruebas contra otra copia (por ejemplo la de HEAD, para probar que fallan antes del arreglo).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SUIT = process.env.SUIT_DIR ? path.resolve(process.env.SUIT_DIR) : path.join(repo, "suit");
const load = (rel) => import(pathToFileURL(path.join(SUIT, rel)).href);
const cfg = await load("core/deck-core-init/scripts/haui-config.mjs");
const add = await load("core/deck-core-add/scripts/add.mjs");
const scan = await load("front/deck-front-endpoint/scripts/scan.mjs");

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

const PATHS = "paths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n";
const APPS = "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    ext: apps/ext\npackages:\n  approved: true\n  core: packages/core\ndocs:\n  endpoints: docs/endpoints\n";

/** Fixture: `<tmp>/repo` es el proyecto y `<tmp>/outside` la carpeta hermana donde nada debe aparecer. */
function fixture(config = `version: 1\n${PATHS}`) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "symlinks-"));
  const root = path.join(base, "repo");
  const outside = path.join(base, "outside");
  fs.mkdirSync(root);
  fs.mkdirSync(outside);
  put(root, ".haui-deck/config.yaml", config);
  put(root, "package.json", "{}\n");
  return { base, root, outside };
}
const put = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const link = (root, rel, target) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.symlinkSync(target, path.join(root, rel));
};
const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }) : []);
const env = { ...process.env };
delete env.CLAUDE_PROJECT_DIR;
const cli = (rel, args, root, extra = {}) => spawnSync("node", [path.join(SUIT, rel), ...args], { cwd: root, env: { ...env, ...extra }, encoding: "utf8" });
const refused = (r, outside, pattern = /enlace simbólico/, before = []) => {
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const err = JSON.parse(r.stderr);
  assert.equal(err.ok, false);
  assert.ok(err.nota, "el error lleva nota");
  assert.match(JSON.stringify(err), pattern);
  assert.deepEqual(list(outside), before, "no se escribió nada fuera");
};

test("assertRealInside: rutas nuevas, enlaces internos y enlaces que salen", () => {
  const { root, outside } = fixture();
  put(root, "real/file.txt", "x");
  put(outside, "secret.txt", "s");
  link(root, "inner", "real");
  link(root, "inner-file", "real/file.txt");
  link(root, "out-dir", "../outside");
  link(root, "out-file", "../outside/secret.txt");
  link(root, "dangling", "../outside/nope");
  const ok = (p) => cfg.assertRealInside(root, path.join(root, p), "t");
  ok("new/deep/file.ts");
  ok("real/file.txt");
  ok("inner/file.txt");
  ok("inner-file");
  for (const bad of ["out-dir", "out-dir/new/file.ts", "out-file", "dangling", "dangling/x"]) {
    assert.throws(() => ok(bad), /enlace simbólico/, bad);
  }
});

test("C:foo (unidad de Windows sin barra) se rechaza como ruta relativa", () => {
  assert.throws(() => cfg.assertRelativePath("paths.lib", "C:foo"), /relativa/);
  assert.throws(() => cfg.assertRelativePath("paths.lib", "d:x/y"), /relativa/);
  assert.equal(cfg.assertRelativePath("paths.lib", "src/lib"), "src/lib");
});

test("resolveApp: una app que es un enlace fuera del repo se rechaza (a)", () => {
  const { root, outside } = fixture(APPS);
  put(outside, "ext/package.json", "{}");
  link(root, "apps/ext", "../../outside/ext");
  put(root, "apps/web/package.json", "{}");
  assert.throws(() => cfg.resolveApp(root, { app: "ext" }), /workspace\.apps\.ext.*enlace simbólico/);
  assert.equal(cfg.resolveApp(root, { app: "web" }).name, "web");
});

test("scan.appsOf valida la ruta de cada app (a)", () => {
  const { root } = fixture(APPS);
  link(root, "apps/ext", "../../outside/ext");
  assert.throws(() => scan.appsOf(root), /workspace\.apps\.ext/);
  const bad = fixture(APPS.replace("apps/ext", "../fuera"));
  assert.throws(() => scan.appsOf(bad.root), /no puede salir/);
  const drive = fixture(APPS.replace("apps/ext", "C:ext"));
  assert.throws(() => scan.appsOf(drive.root), /relativa/);
});

test("apply-tooling: --app con enlace fuera del repo no escribe (a)", () => {
  const { root, outside } = fixture(APPS);
  put(outside, "ext/package.json", "{}");
  link(root, "apps/ext", "../../outside/ext");
  put(root, "apps/web/package.json", "{}");
  const r = cli("front/deck-front-tooling/scripts/apply-tooling.mjs", [root, "--app", "ext"], root);
  refused(r, outside, undefined, ["ext", "ext/package.json"]);
});

test("apply-tooling: una carpeta interna enlazada fuera no se escribe y no se toca nada (a)", () => {
  const { root, outside } = fixture(`version: 1\n${PATHS}`);
  link(root, "tests", "../outside");
  const r = cli("front/deck-front-tooling/scripts/apply-tooling.mjs", [root], root);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(JSON.parse(r.stderr).nota);
  assert.deepEqual(list(outside), []);
  assert.equal(fs.existsSync(path.join(root, ".prettierrc")), false, "nada se escribió en el repo");
});

const CORE_DICT = "const DEFINITIONS = {\n  active: 1,\n} as const;\n\nexport type PlantStatusKnown = keyof typeof DEFINITIONS;\n\nexport type PlantStatus = PlantStatusKnown | 'unknown';\n\nexport const PLANT_STATUS = {\n  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {\n    [K in PlantStatusKnown]: K;\n  }),\n  unknown: 'unknown',\n} as const;\n";
function viewFixture() {
  const f = fixture();
  put(f.root, "src/core/plants/dictionary.ts", CORE_DICT);
  put(f.root, "src/views/plants/index.tsx", "export default 1;\n");
  put(f.root, "src/i18n/config.ts", "export default { locales: ['es'] as const };\n");
  return f;
}
const VD = "front/deck-front-view-dictionary/scripts/view-dictionary.mjs";
const vdArgs = ["--view", "plants", "--core", "src/core/plants/dictionary.ts", "--import", "@core/plants"];

test("view-dictionary: views/<vista>/i18n enlazada fuera no escribe locales (b)", () => {
  const { root, outside } = viewFixture();
  link(root, "src/views/plants/i18n", "../../../../outside");
  refused(cli(VD, vdArgs, root, { CLAUDE_PROJECT_DIR: root }), outside);
  assert.equal(fs.existsSync(path.join(root, "src/views/plants/dictionary.tsx")), false, "tampoco se escribió el diccionario");
});

test("view-dictionary: dictionary.tsx enlazado a un archivo fuera no se sobrescribe (b)", () => {
  const { root, outside } = viewFixture();
  put(outside, "dict.txt", "intacto");
  link(root, "src/views/plants/dictionary.tsx", "../../../../outside/dict.txt");
  refused(cli(VD, vdArgs, root, { CLAUDE_PROJECT_DIR: root }), outside, undefined, ["dict.txt"]);
  assert.equal(fs.readFileSync(path.join(outside, "dict.txt"), "utf8"), "intacto");
});

test("view-dictionary: --core enlazado fuera del proyecto no se lee (b)", () => {
  const { root, outside } = viewFixture();
  fs.rmSync(path.join(root, "src/core/plants/dictionary.ts"));
  put(outside, "core.ts", CORE_DICT);
  link(root, "src/core/plants/dictionary.ts", "../../../../outside/core.ts");
  refused(cli(VD, vdArgs, root, { CLAUDE_PROJECT_DIR: root }), outside, /enlace simbólico|--core/, ["core.ts"]);
  assert.equal(fs.existsSync(path.join(root, "src/views/plants/dictionary.tsx")), false);
});

test("view-dictionary: un enlace que queda dentro del proyecto sigue permitido (b)", () => {
  const { root } = viewFixture();
  put(root, "shared/es.locale.ts", "export default {\n} as const;\n");
  fs.mkdirSync(path.join(root, "src/views/plants/i18n"), { recursive: true });
  link(root, "src/views/plants/i18n/es.locale.ts", "../../../../shared/es.locale.ts");
  const r = cli(VD, vdArgs, root, { CLAUDE_PROJECT_DIR: root });
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(path.join(root, "shared/es.locale.ts"), "utf8"), /status\.active/);
});

test("make-endpoint-doc: docs/endpoints/<servicio> enlazado fuera no escribe (c)", () => {
  const { root, outside } = fixture();
  put(root, "spec.json", JSON.stringify({ openapi: "3.0.0", paths: { "/v1/users": { get: { responses: { 200: { description: "ok" } } } } } }));
  link(root, "docs/endpoints/evil", "../../../outside");
  const r = cli("front/deck-front-endpoint/scripts/make-endpoint-doc.mjs", ["--url", "spec.json", "--service", "evil", "--endpoint", "/v1/users"], root);
  refused(r, outside);
});

test("make-endpoint-doc: un servicio normal sigue escribiendo (c)", () => {
  const { root } = fixture();
  put(root, "spec.json", JSON.stringify({ openapi: "3.0.0", paths: { "/v1/users": { get: { responses: { 200: { description: "ok" } } } } } }));
  const r = cli("front/deck-front-endpoint/scripts/make-endpoint-doc.mjs", ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users"], root);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(root, "docs/endpoints/api/v1/users.get.md")));
});

test("add: unlessSkill con . o .. no oculta la nota ni actúa de oráculo (d)", () => {
  const { root } = fixture();
  fs.mkdirSync(path.join(root, ".claude/skills"), { recursive: true });
  for (const name of [".", ".."]) {
    assert.deepEqual(add.activeNotes([{ text: "guía", unlessSkill: name }], { root, appRoot: root }), ["guía"], name);
  }
});

const ADD = "core/deck-core-add/scripts/add.mjs";
function catalogDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "symlinks-cat-"));
  put(dir, "package.json", "{}");
  put(dir, "catalog/x.json", JSON.stringify({ version: 1, files: ["src/lib/x/a.ts"] }));
  put(dir, "src/lib/x/a.ts", "export const a = 1;\n");
  return dir;
}

test("add: un destino bajo una carpeta enlazada fuera no se escribe (a)", () => {
  const { root, outside } = fixture();
  link(root, "src/lib/x", "../../../outside");
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  const r = cli(ADD, ["apply", "x", "--no-install", "--source", catalogDir()], root, { CLAUDE_PROJECT_DIR: root, DECK_ADD_DRY_RUN: "1" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /enlace simbólico/);
  assert.deepEqual(list(outside), []);
});

test("add: un destino enlazado dentro del proyecto sigue permitido", () => {
  const { root } = fixture();
  fs.mkdirSync(path.join(root, "shared"));
  link(root, "src/lib/x", "../../shared");
  const r = cli(ADD, ["apply", "x", "--no-install", "--source", catalogDir()], root, { CLAUDE_PROJECT_DIR: root, DECK_ADD_DRY_RUN: "1" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(root, "shared/a.ts")));
});

test("C:foo en workspace.apps y en paths se rechaza (e)", () => {
  const { root } = fixture(APPS.replace("apps/ext", "C:ext"));
  assert.throws(() => cfg.resolveApp(root, { app: "web" }), /relativa/);
});

if (process.exitCode) {
  console.error("\nFAIL");
  process.exit(1);
}
console.log("\nAll tests passed");
