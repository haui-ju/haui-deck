#!/usr/bin/env node
/**
 * Tests for suit/core/deck-core-init/scripts/ensure-haui-deck.mjs
 * En tests/ del repo — no se instala con la skill.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.resolve(
  __dirname,
  "../../suit/core/deck-core-init/scripts/ensure-haui-deck.mjs",
);
const mod = await import(pathToFileURL(scriptPath).href);
const { detectContext, buildConfig, ensureHauiDeck, approvePaths, detectPaths, setPath, migrateEndpointDocs } = mod;
const { parseYaml, readConfig, resolveRoot, requireApprovedPaths, requirePath } = await import(pathToFileURL(path.resolve(__dirname, "../../suit/core/deck-core-init/scripts/haui-config.mjs")).href);
const cfgFile = (root) => path.join(root, ".haui-deck", "config.yaml");
const readCfg = (root) => parseYaml(fs.readFileSync(cfgFile(root), "utf8"));

function tmpProject(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "haui-deck-"));
  for (const [name, body] of Object.entries(files)) {
    fs.writeFileSync(path.join(root, name), body, "utf8");
  }
  return root;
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

test("detecta solo DESIGN.md", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  const found = detectContext(root);
  assert.deepEqual(found, { design: "DESIGN.md" });
  assert.deepEqual(buildConfig(found), { version: 1, design: "DESIGN.md", product: null });
});

test("detecta DESIGN + PRODUCT", () => {
  const root = tmpProject({
    "DESIGN.md": "# d\n",
    "PRODUCT.md": "# p\n",
  });
  const found = detectContext(root);
  assert.deepEqual(found, { design: "DESIGN.md", product: "PRODUCT.md" });
});

test("sin MD → nulls", () => {
  const root = tmpProject({});
  const found = detectContext(root);
  assert.deepEqual(found, {});
  assert.deepEqual(buildConfig(found), {
    version: 1,
    design: null,
    product: null,
  });
});

test("crea carpeta y config enrutado", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  const r1 = ensureHauiDeck(root);
  assert.equal(r1.createdDir, true);
  assert.equal(r1.wroteConfig, true);
  assert.ok(fs.existsSync(path.join(root, ".haui-deck")));
  const cfg = readCfg(root);
  assert.equal(cfg.design, "DESIGN.md");
  assert.equal(cfg.product, null);

  const r2 = ensureHauiDeck(root);
  assert.equal(r2.createdDir, false);
  assert.equal(r2.wroteConfig, false);
});

test("carpeta vacía existente → escribe config", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  fs.mkdirSync(path.join(root, ".haui-deck"));
  const r = ensureHauiDeck(root);
  assert.equal(r.createdDir, false);
  assert.equal(r.wroteConfig, true);
  assert.ok(fs.existsSync(cfgFile(root)));
});

test("actualiza config si aparece PRODUCT.md después", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  ensureHauiDeck(root);
  fs.writeFileSync(path.join(root, "PRODUCT.md"), "# p\n");
  const r = ensureHauiDeck(root);
  assert.equal(r.wroteConfig, true);
  assert.equal(readCfg(root).product, "PRODUCT.md");
});

test("re-run sin cambios → wroteConfig false", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  ensureHauiDeck(root);
  const r = ensureHauiDeck(root);
  assert.equal(r.createdDir, false);
  assert.equal(r.wroteConfig, false);
  assert.equal(r.config.design, "DESIGN.md");
});

test("conserva las claves que agregan otras suits y sus comentarios si nada cambia", () => {
  const root = tmpProject({ "DESIGN.md": "# d\n" });
  ensureHauiDeck(root);
  fs.appendFileSync(cfgFile(root), "\n# mi nota\ncatalog:\n  ref: dev\nlibs:\n  i18n:\n    locales: [es, en]\n    main: es\n");
  const r = ensureHauiDeck(root);
  assert.equal(r.wroteConfig, false);
  assert.match(fs.readFileSync(cfgFile(root), "utf8"), /# mi nota/);
  assert.deepEqual(r.config.libs.i18n.locales, ["es", "en"]);
  assert.equal(r.config.catalog.ref, "dev");
});

test("al crear detecta paths y los deja sin aprobar", () => {
  const root = tmpProject({});
  fs.mkdirSync(path.join(root, "src/libs"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/stores"), { recursive: true });
  const { config } = ensureHauiDeck(root);
  assert.deepEqual(config.paths, {
    approved: false,
    src: "src",
    core: "src/core",
    lib: "src/libs",
    hooks: "src/hooks",
    components: "src/components",
    views: "src/views",
    store: "src/stores",
  });
  assert.deepEqual(config.docs, { endpoints: "docs/endpoints" });
  assert.match(fs.readFileSync(cfgFile(root), "utf8"), /# Dónde se guarda cada cosa/);
});

test("una ruta editada a mano se conserva y completar rutas faltantes quita la aprobación", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  approvePaths(root);
  assert.equal(readCfg(root).paths.approved, true);
  const cfg = readCfg(root);
  cfg.paths.lib = "src/shared/lib";
  fs.writeFileSync(cfgFile(root), `paths:\n${Object.entries(cfg.paths).map(([k, v]) => `  ${k}: ${v}`).join("\n")}\n`);
  assert.equal(ensureHauiDeck(root).wroteConfig, true);
  assert.equal(readCfg(root).paths.lib, "src/shared/lib");
  assert.equal(readCfg(root).paths.approved, true);
  fs.writeFileSync(cfgFile(root), "paths:\n  approved: true\n  lib: src/shared/lib\n");
  const after = ensureHauiDeck(root).config.paths;
  assert.equal(after.approved, false);
  assert.equal(after.lib, "src/shared/lib");
  assert.equal(after.core, "src/core");
});

test("approve cambia solo approved y conserva los comentarios", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  const before = fs.readFileSync(cfgFile(root), "utf8");
  assert.equal(approvePaths(root).status, "approved");
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before.replace("approved: false", "approved: true"));
  assert.equal(approvePaths(root).status, "already-approved");
});

test("approve sin config falla y no crea nada", () => {
  const root = tmpProject({});
  assert.throws(() => approvePaths(root), /deck-core-init/);
  assert.ok(!fs.existsSync(path.join(root, ".haui-deck")));
});

test("avisa si queda un config.json antiguo y no lo lee", () => {
  const root = tmpProject({});
  fs.mkdirSync(path.join(root, ".haui-deck"));
  fs.writeFileSync(path.join(root, ".haui-deck/config.json"), JSON.stringify({ design: "X.md" }));
  const r = ensureHauiDeck(root);
  assert.equal(r.legacyJson, true);
  assert.equal(r.config.design, null);
});

test("detectPaths usa los valores dados como base", () => {
  const root = tmpProject({});
  assert.equal(detectPaths(root, { src: "app/src" }).core, "app/src/core");
});

function turboProject() {
  const root = tmpProject({ "turbo.json": "{}\n" });
  const app = (name, pkg) => {
    fs.mkdirSync(path.join(root, "apps", name), { recursive: true });
    if (pkg) fs.writeFileSync(path.join(root, "apps", name, "package.json"), JSON.stringify(pkg));
  };
  app("web", { dependencies: { next: "15" } });
  app("admin", { dependencies: { react: "19" }, devDependencies: { vite: "7" } });
  app("blog", { dependencies: { vue: "3" } });
  app("vacia");
  return root;
}

test("Turborepo: escribe workspace, packages y docs en vez de paths; omite las apps no soportadas", () => {
  const root = turboProject();
  const r = ensureHauiDeck(root);
  assert.deepEqual(r.config.workspace, { tool: "turborepo", apps: { admin: "apps/admin", web: "apps/web" } });
  assert.deepEqual(r.config.packages, { approved: false, core: "packages/core" });
  assert.deepEqual(r.config.docs, { endpoints: "docs/endpoints" });
  assert.equal(r.config.paths, undefined);
  assert.deepEqual(r.workspace.skipped.map((s) => s.dir), ["apps/blog", "apps/vacia"]);
  assert.ok(r.workspace.skipped.every((s) => s.reason));
  assert.match(fs.readFileSync(cfgFile(root), "utf8"), /# Paquetes compartidos/);
  assert.equal(ensureHauiDeck(root).wroteConfig, false);
});

test("Turborepo: approve aprueba packages y conserva los comentarios", () => {
  const root = turboProject();
  ensureHauiDeck(root);
  const before = fs.readFileSync(cfgFile(root), "utf8");
  assert.equal(approvePaths(root).status, "approved");
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before.replace("approved: false", "approved: true"));
  assert.equal(ensureHauiDeck(root).config.packages.approved, true);
});

test("Turborepo: conserva la ruta de core editada; set no aprueba y approve sí", () => {
  const root = turboProject();
  ensureHauiDeck(root);
  setPath(root, "packages.core", "packages/nucleo");
  const r = ensureHauiDeck(root);
  assert.equal(r.wroteConfig, false);
  assert.deepEqual(r.config.packages, { approved: false, core: "packages/nucleo" });
  approvePaths(root);
  assert.deepEqual(ensureHauiDeck(root).config.packages, { approved: true, core: "packages/nucleo" });
});

test("migra paths.endpointDocs a docs.endpoints conservando los comentarios", () => {
  const root = tmpProject({});
  fs.mkdirSync(path.join(root, ".haui-deck"));
  fs.writeFileSync(cfgFile(root), "# mi nota\nversion: 1\ndesign: null\nproduct: null\npaths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n  endpointDocs: docs/api # fichas\ncatalog:\n  ref: dev\n");
  const r = ensureHauiDeck(root);
  const text = fs.readFileSync(cfgFile(root), "utf8");
  assert.equal(r.wroteConfig, false);
  assert.match(text, /# mi nota/);
  assert.doesNotMatch(text, /endpointDocs/);
  assert.match(text, /docs:\n {2}endpoints: docs\/api # fichas/);
  assert.equal(readCfg(root).docs.endpoints, "docs/api");
  assert.equal(readCfg(root).paths.approved, true);
  assert.equal(readCfg(root).catalog.ref, "dev");
});

test("migrateEndpointDocs no pisa un docs.endpoints existente ni toca un config sin la clave antigua", () => {
  const both = "paths:\n  endpointDocs: a\ndocs:\n  endpoints: b\n";
  assert.equal(migrateEndpointDocs(both), "paths:\ndocs:\n  endpoints: b\n");
  assert.equal(migrateEndpointDocs("paths:\n  core: src/core\n"), "paths:\n  core: src/core\n");
  assert.equal(migrateEndpointDocs("paths:\n  endpointDocs: a\ndocs:\n"), "paths:\ndocs:\n  endpoints: a\n");
});

test("set guarda una ruta conservando los comentarios y agrega la clave si falta", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  fs.appendFileSync(cfgFile(root), "# mi nota\ncatalog:\n  ref: dev\n");
  const before = fs.readFileSync(cfgFile(root), "utf8");
  assert.equal(setPath(root, "paths.core", "lib/core/").path, "lib/core");
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before.replace("core: src/core", "core: lib/core"));
  setPath(root, "docs.endpoints", "docs/api");
  assert.equal(readCfg(root).docs.endpoints, "docs/api");
  assert.equal(readCfg(root).catalog.ref, "dev");
  fs.writeFileSync(cfgFile(root), "paths:\n  approved: false\n");
  setPath(root, "paths.lib", "src/lib");
  assert.deepEqual(readCfg(root).paths, { approved: false, lib: "src/lib" });
});

test("set rechaza claves desconocidas, rutas absolutas o con .. y falta de config", () => {
  const root = tmpProject({});
  assert.throws(() => setPath(root, "paths.core", "src/core"), /deck-core-init/);
  ensureHauiDeck(root);
  assert.throws(() => setPath(root, "paths.nada", "x"), /desconocida/);
  assert.throws(() => setPath(root, "libs.i18n", "x"), /desconocida/);
  assert.throws(() => setPath(root, "paths.core", "/abs/core"), /relativa/);
  assert.throws(() => setPath(root, "paths.core", "C:\\x"), /relativa/);
  assert.throws(() => setPath(root, "paths.core", "../core"), /\.\./);
  assert.throws(() => setPath(root, "paths.core", "a/../../b"), /\.\./);
  assert.throws(() => setPath(root, "paths.core", ""), /falta la ruta/);
});

test("readConfig sin archivo da un objeto vacío", () => {
  assert.deepEqual(readConfig(tmpProject({})), {});
});

const mkdir = (root, ...dirs) => dirs.forEach((dir) => fs.mkdirSync(path.join(root, dir), { recursive: true }));

function withoutProjectDir(fn) {
  const saved = process.env.CLAUDE_PROJECT_DIR;
  delete process.env.CLAUDE_PROJECT_DIR;
  try {
    fn();
  } finally {
    if (saved !== undefined) process.env.CLAUDE_PROJECT_DIR = saved;
  }
}

test("resolveRoot: un proyecto nuevo sin .git dentro de otro con .haui-deck no escribe en el ancestro", () => {
  withoutProjectDir(() => {
    const outer = tmpProject({ "package.json": "{}" });
    mkdir(outer, ".haui-deck", "nuevo/src");
    fs.writeFileSync(path.join(outer, "nuevo/package.json"), "{}");
    assert.equal(resolveRoot(path.join(outer, "nuevo/src")), path.join(outer, "nuevo"));
    assert.equal(resolveRoot(outer), outer);
  });
});

test("resolveRoot: sube al .haui-deck de la raíz, se detiene en .git y reconoce un workspace", () => {
  withoutProjectDir(() => {
    const app = tmpProject({ "package.json": "{}" });
    mkdir(app, ".haui-deck", "src/views");
    assert.equal(resolveRoot(path.join(app, "src/views")), app);
    const repo = tmpProject({});
    mkdir(repo, ".haui-deck", "sub/.git", "sub/src");
    assert.equal(resolveRoot(path.join(repo, "sub/src")), path.join(repo, "sub"));
    const mono = tmpProject({ "turbo.json": "{}" });
    mkdir(mono, ".haui-deck", "apps/web/src");
    fs.writeFileSync(path.join(mono, "apps/web/package.json"), "{}");
    assert.equal(resolveRoot(path.join(mono, "apps/web/src")), mono);
    const fresh = tmpProject({ "turbo.json": "{}" });
    mkdir(fresh, "apps/web");
    fs.writeFileSync(path.join(fresh, "apps/web/package.json"), "{}");
    assert.equal(resolveRoot(path.join(fresh, "apps/web")), fresh);
    const plain = tmpProject({ "package.json": "{}" });
    mkdir(plain, "src/a");
    assert.equal(resolveRoot(path.join(plain, "src/a")), plain);
  });
});

test("un config.yaml que no se puede leer se copia a config.yaml.bak antes de sobrescribirlo", () => {
  const root = tmpProject({});
  mkdir(root, ".haui-deck");
  const broken = "version: 1\npaths: [\n  src: src\n\tmal\n";
  fs.writeFileSync(cfgFile(root), broken);
  const result = ensureHauiDeck(root);
  assert.equal(result.backup, `${cfgFile(root)}.bak`);
  assert.equal(fs.readFileSync(`${cfgFile(root)}.bak`, "utf8"), broken);
  assert.equal(readCfg(root).version, 1);
  const again = ensureHauiDeck(root);
  assert.equal(again.backup, null);
});

test("set paths.* en un Turborepo da un error claro y no toca el config", () => {
  const root = tmpProject({ "turbo.json": "{}" });
  mkdir(root, "apps/web");
  fs.writeFileSync(path.join(root, "apps/web/package.json"), JSON.stringify({ dependencies: { next: "16.0.0" } }));
  ensureHauiDeck(root);
  const before = fs.readFileSync(cfgFile(root), "utf8");
  assert.throws(() => setPath(root, "paths.lib", "src/lib"), /Turborepo.*packages\.core/);
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before);
  assert.equal(setPath(root, "packages.core", "packages/shared").status, "set");
});

test("paths escritas a mano absolutas o con .. se rechazan al leerlas", () => {
  for (const bad of ["../../etc", "/etc", "src/../../x", "C:\\x"]) {
    const root = tmpProject({});
    mkdir(root, ".haui-deck");
    const lines = ["approved: true", "src: src", "core: src/core", `lib: ${JSON.stringify(bad)}`, "hooks: src/hooks", "components: src/components", "views: src/views", "store: src/store"];
    fs.writeFileSync(cfgFile(root), `version: 1\npaths:\n${lines.map((line) => `  ${line}`).join("\n")}\n`);
    assert.throws(() => requireApprovedPaths(root), /paths\.lib.*(relativa|\.\.)/, bad);
    assert.throws(() => requirePath(root, "lib"), /paths\.lib/, bad);
  }
});

test("una app con app/ en su raíz y sin src/ avisa con srcWarning y approve se niega", () => {
  const root = tmpProject({});
  mkdir(root, "app");
  const result = ensureHauiDeck(root);
  assert.match(result.srcWarning, /no tiene src\/ y el código siempre va en src\//);
  assert.throws(() => approvePaths(root), /no se aprueban las rutas: .*no tiene src\//);
  assert.equal(readCfg(root).paths.approved, false);
  mkdir(root, "src");
  assert.equal(ensureHauiDeck(root).srcWarning, null);
  assert.equal(approvePaths(root).status, "approved");
});

test("en un Turborepo approve se niega si una app no tiene src/", () => {
  const root = tmpProject({ "turbo.json": "{}" });
  mkdir(root, "apps/web/app", "apps/docs/src");
  fs.writeFileSync(path.join(root, "apps/web/package.json"), JSON.stringify({ dependencies: { next: "16.5.3" } }));
  fs.writeFileSync(path.join(root, "apps/docs/package.json"), JSON.stringify({ dependencies: { next: "16.5.3" } }));
  assert.match(ensureHauiDeck(root).srcWarning, /apps\/web/);
  assert.throws(() => approvePaths(root), /no se aprueban las rutas/);
});

const cli = (args, root) => spawnSync("node", [scriptPath, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });

test("set rechaza saltos de línea y caracteres de control en la ruta", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  const before = fs.readFileSync(cfgFile(root), "utf8");
  for (const bad of ["a\nb: c", "a\rb", "a\u0000b", "a\tb"]) {
    assert.throws(() => setPath(root, "paths.lib", bad), /control/, JSON.stringify(bad));
  }
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before);
});

test("set packages.* sin workspace se rechaza y no crea el bloque packages; en Turborepo nunca aprueba", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  const before = fs.readFileSync(cfgFile(root), "utf8");
  assert.throws(() => setPath(root, "packages.core", "x"), /solo aplica en un Turborepo/);
  assert.equal(fs.readFileSync(cfgFile(root), "utf8"), before);
  assert.ok(!("packages" in readCfg(root)));
  const turbo = tmpProject({ "turbo.json": "{}" });
  ensureHauiDeck(turbo);
  setPath(turbo, "packages.core", "packages/otro");
  assert.equal(readCfg(turbo).packages.approved, false);
  assert.equal(readCfg(turbo).packages.core, "packages/otro");
});

test("set en CLI: error de control en JSON y exit 1", () => {
  const root = tmpProject({});
  ensureHauiDeck(root);
  const result = cli(["set", "paths.lib", "a\nb: c"], root);
  assert.equal(result.status, 1);
  const error = JSON.parse(result.stderr);
  assert.equal(error.ok, false);
  assert.match(error.errors[0], /control/);
});

test("los errores de la CLI (approve sin config, clave desconocida) salen como JSON", () => {
  const root = tmpProject({});
  for (const args of [["approve"], ["set", "nada.x", "y"]]) {
    const result = cli(args, root);
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stderr).ok, false);
  }
});

test("--check: config escrita a mano sin design/product avisa y no falla; desfasada sí falla (JSON)", () => {
  const root = tmpProject({});
  mkdir(root, ".haui-deck");
  fs.writeFileSync(cfgFile(root), "version: 1\npaths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n");
  const ok = cli(["--check"], root);
  assert.equal(ok.status, 0, ok.stderr);
  const out = JSON.parse(ok.stdout);
  assert.equal(out.ok, true);
  assert.equal(out.warnings.length, 2);
  assert.match(out.warnings.join("\n"), /design.*no configurado/);
  fs.writeFileSync(path.join(root, "DESIGN.md"), "# d\n");
  fs.writeFileSync(cfgFile(root), "version: 1\ndesign: null\nproduct: null\n");
  const stale = cli(["--check"], root);
  assert.equal(stale.status, 1);
  const error = JSON.parse(stale.stderr);
  assert.equal(error.ok, false);
  assert.match(error.errors[0], /desfasada.*DESIGN\.md/);
  const none = tmpProject({});
  const missing = cli(["--check"], none);
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stderr).ok, false);
});


if (process.exitCode) {
  console.error("\nFAIL");
  process.exit(1);
}
console.log("\nAll tests passed");
