#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = path.join(repo, "suit/front/deck-front-i18n/scripts/i18n.mjs");
const SCOPE = "src/views/products/i18n";
const yaml = (i18n) => configYaml({ libs: i18n && { i18n } });

function project(i18n = { locales: ["es", "en"], main: "es" }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-"));
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), yaml(i18n));
  return root;
}

const write = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const run = (root, ...args) => spawnSync("node", [SCRIPT, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });
const json = (result) => JSON.parse(result.stdout || result.stderr);
const applyJson = (root, data) => {
  const file = path.join(root, "translations.json");
  fs.writeFileSync(file, JSON.stringify(data));
  return run(root, "apply", file);
};

const MAIN = "export default {\n  title: 'Productos',\n  welcome: 'Hola {name}, {name}',\n  items: { '=0': 'Sin productos', '<=10': '{value} productos' },\n} as const;\n";
const EN = { title: "Products", welcome: "Hello {name}, {name}", items: { "=0": "No products", "<=10": "{value} products" } };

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

function synced() {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  return root;
}

test("un idioma que no existe detiene todo y no escribe nada", () => {
  const root = project({ locales: ["es", "xx", "en"], main: "es" });
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  for (const command of ["check", "status", "install"]) {
    const result = run(root, command);
    assert.equal(result.status, 1, command);
    assert.match(json(result).errors[0], /"xx".*no es un idioma que exista/);
  }
  assert.ok(!fs.existsSync(path.join(root, "src/lib")));
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("config inválido: repetidos, main fuera de locales, región inexistente, sin libs.i18n", () => {
  assert.match(json(run(project({ locales: ["es", "es"], main: "es" }), "check")).errors.join(" "), /repetido/);
  assert.match(json(run(project({ locales: ["es", "en"], main: "fr" }), "check")).errors.join(" "), /main/);
  assert.match(json(run(project({ locales: ["es", "en-ZZ"], main: "es" }), "check")).errors.join(" "), /región/);
  assert.match(json(run(project(null), "check")).errors.join(" "), /falta libs\.i18n/);
});

test("literals debe ser { allow, ignore } con listas de textos", () => {
  const bad = project({ locales: ["es", "en"], main: "es", literals: { allow: "Rupert", ignore: [1] } });
  const result = run(bad, "check");
  assert.equal(result.status, 1);
  assert.match(json(result).errors.join(" "), /literals\.allow debe ser una lista de textos/);
  assert.match(json(result).errors.join(" "), /literals\.ignore debe ser una lista de textos/);
  assert.match(json(run(project({ locales: ["es"], main: "es", literals: 5 }), "check")).errors.join(" "), /literals debe ser un objeto/);
  const valid = project({ locales: ["es"], main: "es", literals: { allow: ["Rupert"], ignore: ["views/legacy/"] } });
  assert.equal(run(valid, "check").status, 0);
});

test("detect y htmlLang deben ser booleanos", () => {
  const result = run(project({ locales: ["es", "en"], main: "es", detect: "si", htmlLang: 1 }), "check");
  assert.equal(result.status, 1);
  assert.match(json(result).errors.join(" "), /detect debe ser true o false/);
  assert.match(json(result).errors.join(" "), /htmlLang debe ser true o false/);
});

test("install usa paths.lib y paths.hooks; con las rutas sin aprobar, index/install/apply se niegan y check/status siguen", () => {
  const root = project();
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml({ libs: { i18n: { locales: ["es", "en"], main: "es" } } }, { lib: "app/libs", hooks: "app/hooks" }));
  const done = json(run(root, "install"));
  assert.deepEqual(Object.keys(done.files), ["app/libs/i18n/locales.ts"]);
  assert.deepEqual(done.missingLib, ["app/libs/i18n/index.ts", "app/hooks/useT.ts"]);
  const blocked = project();
  fs.writeFileSync(path.join(blocked, ".haui-deck/config.yaml"), configYaml({ libs: { i18n: { locales: ["es", "en"], main: "es" } } }, {}, false));
  for (const command of ["index", "install"]) {
    const result = run(blocked, command);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /deck-core-init approve/);
  }
  assert.ok(!fs.existsSync(path.join(blocked, "src")));
  for (const command of ["check", "status"]) assert.doesNotMatch(run(blocked, command).stderr, /aprobadas/);
});

test("install escribe DETECT y HTML_LANG desde el config (true por defecto)", () => {
  const defaults = project();
  run(defaults, "install");
  assert.match(read(defaults, "src/lib/i18n/locales.ts"), /DETECT = true;[\s\S]*HTML_LANG = true;/);
  const off = project({ locales: ["es", "en"], main: "es", detect: false, htmlLang: false });
  run(off, "install");
  assert.match(read(off, "src/lib/i18n/locales.ts"), /DETECT = false;[\s\S]*HTML_LANG = false;/);
});

test("pt-BR y es-PE son válidos", () => {
  assert.equal(run(project({ locales: ["es", "pt-BR", "es-PE"], main: "es" }), "check").status, 0);
});

test("install escribe locales.ts desde el config e indica si falta la librería del catálogo", () => {
  const root = project();
  const first = json(run(root, "install"));
  assert.deepEqual(first.files, { "src/lib/i18n/locales.ts": "created" });
  assert.match(read(root, "src/lib/i18n/locales.ts"), /LOCALES = \['es', 'en'\] as const/);
  assert.match(read(root, "src/lib/i18n/locales.ts"), /MAIN_LOCALE.*'es'/);
  assert.deepEqual(first.missingLib, ["src/lib/i18n/index.ts", "src/hooks/useT.ts"]);
  assert.match(first.next, /\/deck-core-add i18n/);
  assert.equal(json(run(root, "install")).files["src/lib/i18n/locales.ts"], "unchanged");
  write(root, "src/lib/i18n/index.ts", "export {};\n");
  write(root, "src/hooks/useT.ts", "export {};\n");
  const done = json(run(root, "install"));
  assert.deepEqual(done.missingLib, []);
  assert.equal(done.next, null);
});

test("status lista como pendiente todo lo del principal y apply genera el idioma, el index y el lock", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.pending), ["title", "welcome", "items"]);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  const en = read(root, `${SCOPE}/en.locale.ts`);
  assert.match(en, /^\/\/ Generado por \/deck-front-i18n/);
  assert.match(en, /as const satisfies Translation<typeof es>/);
  assert.match(en, /'=0': 'No products'/);
  assert.match(read(root, `${SCOPE}/index.ts`), /I18n\.define\(es, \{\n {2}en: \(\) => import\('\.\/en\.locale'\),\n\}\);/);
  assert.equal(run(root, "check").status, 0);
});

test("apply rechaza una traducción que pierde un {valor} o una regla y no escribe nada", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const bad = { ...EN, welcome: "Hello" };
  const result = applyJson(root, { [SCOPE]: { en: bad } });
  assert.equal(result.status, 1);
  assert.match(json(result).errors.join(" "), /debe conservar los valores \{name\}/);
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
  const noRule = applyJson(root, { [SCOPE]: { en: { ...EN, items: { "=0": "None" } } } });
  assert.match(json(noRule).errors.join(" "), /mismas reglas/);
});

test("apply exige traducir todas las claves pendientes", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const result = applyJson(root, { [SCOPE]: { en: { title: "Products" } } });
  assert.match(json(result).errors.join(" "), /falta la traducción de "welcome"/);
});

test("cuando cambia el principal solo se retraduce la clave cambiada", () => {
  const root = synced();
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.pending), ["title"]);
  assert.equal(run(root, "check").status, 1);
  assert.equal(applyJson(root, { [SCOPE]: { en: { title: "Catalog" } } }).status, 0);
  const en = read(root, `${SCOPE}/en.locale.ts`);
  assert.match(en, /title: 'Catalog'/);
  assert.match(en, /welcome: 'Hello \{name\}, \{name\}'/);
});

test("una clave nueva se agrega y una eliminada se borra sola", () => {
  const root = synced();
  write(root, `${SCOPE}/es.locale.ts`, "export default {\n  title: 'Productos',\n  empty: 'No hay productos',\n} as const;\n");
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.pending), ["empty"]);
  assert.deepEqual(item.removed.sort(), ["items", "welcome"]);
  assert.equal(applyJson(root, { [SCOPE]: { en: { empty: "No products" } } }).status, 0);
  const en = read(root, `${SCOPE}/en.locale.ts`);
  assert.ok(!en.includes("welcome") && en.includes("empty: 'No products'"));
});

test("una corrección manual se respeta y se informa como edited", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Products", "Catalog items"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.edited, ["title"]);
  assert.deepEqual(Object.keys(item.pending), []);
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("{name}, {name}", "{name}"));
  applyJson(root, { [SCOPE]: { en: { welcome: "Hello {name}" } } });
  assert.match(fs.readFileSync(file, "utf8"), /title: 'Catalog items'/);
  assert.deepEqual(json(run(root, "status")).items[0].edited, ["title"]);
});

test("si cambia el principal y alguien corrigió a mano, es un conflicto: no se pisa", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Products", "Catalog items"));
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.conflicts, ["title"]);
  assert.deepEqual(Object.keys(item.pending), []);
  applyJson(root, { [SCOPE]: { en: {} } });
  assert.match(fs.readFileSync(file, "utf8"), /title: 'Catalog items'/);
  assert.deepEqual(json(run(root, "status")).items[0].conflicts, ["title"]);
});

test("un idioma nuevo en el config crea su archivo en cada ámbito", () => {
  const root = synced();
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), yaml({ locales: ["es", "en", "pt-BR"], main: "es" }));
  const items = json(run(root, "status")).items;
  const pt = items.find((i) => i.locale === "pt-BR");
  assert.deepEqual(Object.keys(pt.pending), ["title", "welcome", "items"]);
  assert.equal(applyJson(root, { [SCOPE]: { "pt-BR": { title: "Produtos", welcome: "Olá {name}, {name}", items: { "=0": "Sem produtos", "<=10": "{value} produtos" } } } }).status, 0);
  assert.match(read(root, `${SCOPE}/index.ts`), /'pt-BR': \(\) => import\('\.\/pt-BR\.locale'\)/);
});

test("con un solo idioma no hay nada que traducir pero el index.ts se crea con el comando index", () => {
  const root = project({ locales: ["es"], main: "es" });
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const before = json(run(root, "status"));
  assert.deepEqual(before.indexes, [{ scope: SCOPE, state: "missing" }]);
  assert.equal(run(root, "check").status, 1);
  assert.deepEqual(json(run(root, "index")).written, [`${SCOPE}/index.ts`]);
  assert.match(read(root, `${SCOPE}/index.ts`), /export const i18n = I18n\.define\(es\);/);
  assert.equal(run(root, "check").status, 0);
  assert.deepEqual(json(run(root, "index")).written, []);
});

test("agregar un idioma deja el index viejo hasta regenerarlo", () => {
  const root = synced();
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), yaml({ locales: ["es", "en", "pt-BR"], main: "es" }));
  assert.deepEqual(json(run(root, "status")).indexes, [{ scope: SCOPE, state: "stale" }]);
  run(root, "index");
  assert.match(read(root, `${SCOPE}/index.ts`), /'pt-BR': \(\) => import\('\.\/pt-BR\.locale'\)/);
});

test("quitar un idioma del config deja su archivo como huérfano y regenera el index", () => {
  const root = synced();
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), yaml({ locales: ["es"], main: "es" }));
  const report = json(run(root, "status"));
  assert.deepEqual(report.orphans, [`${SCOPE}/en.locale.ts`]);
  run(root, "index");
  assert.ok(!read(root, `${SCOPE}/index.ts`).includes("en.locale"));
  assert.ok(fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("una corrección a mano que pierde un {valor} se reporta como invalid y check falla", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Hello {name}, {name}", "Hello"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.invalid, ["welcome"]);
  assert.deepEqual(item.edited, ["welcome"]);
  const check = run(root, "check");
  assert.equal(check.status, 1);
  assert.deepEqual(json(check).invalid, [{ scope: SCOPE, locale: "en", keys: ["welcome"] }]);
});

test("un idioma que no es el principal ni está en el config se rechaza", () => {
  const root = synced();
  assert.match(json(applyJson(root, { [SCOPE]: { fr: EN } })).errors.join(" "), /"fr" no es un idioma a generar/);
});

if (!process.exitCode) console.log("\nAll tests passed");
