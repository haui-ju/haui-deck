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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.resolve(
  __dirname,
  "../../suit/core/deck-core-init/scripts/ensure-haui-deck.mjs",
);
const mod = await import(pathToFileURL(scriptPath).href);
const { detectContext, buildConfig, ensureHauiDeck, approvePaths, detectPaths } = mod;
const { parseYaml, readConfig } = await import(pathToFileURL(path.resolve(__dirname, "../../suit/core/deck-core-init/scripts/haui-config.mjs")).href);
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
    endpointDocs: "docs/endpoints",
  });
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

test("readConfig sin archivo da un objeto vacío", () => {
  assert.deepEqual(readConfig(tmpProject({})), {});
});

if (process.exitCode) {
  console.error("\nFAIL");
  process.exit(1);
}
console.log("\nAll tests passed");
