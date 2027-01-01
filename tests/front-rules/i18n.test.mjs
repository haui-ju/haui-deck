#!/usr/bin/env node
import crypto from "node:crypto";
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
const configTs = ({ locales, main }) =>
  `import { createI18n } from '@haui-ju/i18n';\n\nexport const i18n = createI18n({\n  locales: [${locales.map((l) => `'${l}'`).join(", ")}] as const,\n  defaultLocale: '${main}',\n  loaders,\n});\n`;

function project(i18n = { locales: ["es", "en"], main: "es" }, yamlExtra = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-"));
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml(yamlExtra));
  if (i18n) {
    fs.mkdirSync(path.join(root, "src/i18n"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/i18n/config.ts"), configTs(i18n));
  }
  return root;
}

const setConfig = (root, i18n) => fs.writeFileSync(path.join(root, "src/i18n/config.ts"), configTs(i18n));

const write = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const run = (root, ...args) => spawnSync("node", [SCRIPT, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });
const runInit = (root, ...args) => run(root, "init", ...args);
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
  for (const command of ["check", "status", "generate"]) {
    const result = run(root, command);
    assert.equal(result.status, 1, command);
    assert.match(json(result).errors[0], /"xx".*no es un idioma que exista/);
  }
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/generated.ts")));
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("config inválido: repetidos, defaultLocale fuera de locales, región inexistente, sin config.ts", () => {
  assert.match(json(run(project({ locales: ["es", "es"], main: "es" }), "check")).errors.join(" "), /repetido/);
  assert.match(json(run(project({ locales: ["es", "en"], main: "fr" }), "check")).errors.join(" "), /defaultLocale/);
  assert.match(json(run(project({ locales: ["es", "en-ZZ"], main: "es" }), "check")).errors.join(" "), /región/);
  assert.match(json(run(project(null), "check")).errors.join(" "), /config\.ts no existe.*deck-front-i18n init/);
});

test("locales y defaultLocale deben ser literales", () => {
  const root = project();
  write(root, "src/i18n/config.ts", "const L = ['es'];\nexport const i18n = createI18n({ locales: L, defaultLocale: DEFAULT });\n");
  const errors = json(run(root, "check")).errors.join(" ");
  assert.match(errors, /locales debe ser una lista de textos literales/);
  assert.match(errors, /defaultLocale debe ser un texto literal/);
  write(root, "src/i18n/config.ts", "export const i18n = createI18n({\n  // locales: ['xx'],\n  locales: ['es', 'en'] as const, /* x */\n  defaultLocale: \"es\",\n});\n");
  assert.equal(json(run(root, "check")).errors, undefined);
});

test("con las rutas sin aprobar, init/generate/adopt se niegan y check/status siguen; paths.src manda", () => {
  const blocked = project();
  fs.writeFileSync(path.join(blocked, ".haui-deck/config.yaml"), configYaml({}, {}, false));
  for (const result of [run(blocked, "generate"), run(blocked, "adopt"), runInit(blocked)]) {
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /deck-core-init approve/);
  }
  for (const command of ["check", "status"]) assert.doesNotMatch(run(blocked, command).stderr, /aprobadas/);
  const other = project(null);
  fs.writeFileSync(path.join(other, ".haui-deck/config.yaml"), configYaml({}, { src: "app" }));
  assert.equal(json(runInit(other, "--locales", "es,en", "--default", "es")).files["app/i18n/config.ts"], "created");
  assert.ok(!fs.existsSync(path.join(other, "src")));
});

test("pt-BR y es-PE son válidos", () => {
  assert.equal(json(run(project({ locales: ["es", "pt-BR", "es-PE"], main: "es" }), "check")).errors, undefined);
});

test("init crea las plantillas sin pisar lo existente", () => {
  const root = project(null);
  const first = json(runInit(root, "--locales", "es,en", "--default", "es"));
  assert.deepEqual(first.files, {
    "src/i18n/config.ts": "created",
    "src/i18n/locale.map.ts": "created",
    "src/i18n-app/es.locale.ts": "created",
  });
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /locales: \['es', 'en'\] as const,\n {2}defaultLocale: 'es',/);
  assert.match(config, /save: async \(\) => \{\}, \/\/ TODO/);
  assert.match(config, /resolveTimeout: 1_500,\n {2}loadTimeout: 5_000,/);
  assert.match(read(root, "src/i18n/locale.map.ts"), /es: \{ label: 'Español' \},\n {2}en: \{ label: 'English' \},/);
  assert.match(first.next.join(" "), /@haui-ju\/i18n/);
  fs.writeFileSync(path.join(root, "src/i18n/config.ts"), `${config}// mía\n`);
  const again = json(runInit(root, "--locales", "es,en", "--default", "es"));
  assert.equal(again.files["src/i18n/config.ts"], "exists");
  assert.ok(read(root, "src/i18n/config.ts").endsWith("// mía\n"));
  assert.equal(run(root, "check").status, 1);
  assert.equal(json(run(root, "check")).generated, "missing");
});

test("init --next agrega el server action y lo usa como save; locales inválidos no escriben", () => {
  const root = project(null);
  const result = json(runInit(root, "--next"));
  assert.equal(result.files["src/i18n/actions/saveLocale.ts"], "created");
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /import \{ saveLocale \} from '\.\/actions\/saveLocale';/);
  assert.match(config, /export const i18nConfig = \{/);
  assert.match(config, /persist: \{ storage: 'cookie', save: saveLocale \},/);
  assert.match(config, /resolveTimeout: 1_500,/);
  assert.ok(!config.includes("loadTimeout"));
  assert.ok(!config.includes("createI18n"));
  assert.equal(run(root, "check").status, 1);
  assert.equal(json(run(root, "check")).errors, undefined);
  assert.match(read(root, "src/i18n/actions/saveLocale.ts"), /^'use server';/);
  const action = read(root, "src/i18n/actions/saveLocale.ts");
  assert.match(action, /Object\.hasOwn\(loaders, locale\)/);
  assert.match(action, /from '\.\.\/generated'/);
  assert.ok(!action.includes("config"));
  const bad = project(null);
  assert.equal(runInit(bad, "--locales", "es,xx").status, 1);
  assert.ok(!fs.existsSync(path.join(bad, "src/i18n")));
});

test("generate escribe generated.ts con prefijos por carpeta dueña y alias", () => {
  const root = project();
  write(root, "src/i18n-app/es.locale.ts", "export default { app: 'Mi app' } as const;\n");
  write(root, "src/views/billing/invoices/i18n/es.locale.ts", MAIN);
  write(root, "src/views/billing/invoices/components/common/Price/i18n/es.locale.ts", "export default { label: 'Precio' } as const;\n");
  write(root, "src/components/app/LocaleSwitch/i18n/es.locale.ts", "export default { label: 'Idioma' } as const;\n");
  assert.deepEqual(json(run(root, "generate")).written, ["src/i18n/bundles/en.bundle.ts", "src/i18n/generated.ts"]);
  const generated = read(root, "src/i18n/generated.ts");
  assert.match(generated, /^\/\/ Generado por \/deck-front-i18n/);
  assert.match(generated, /import es_app from '@i18n-app\/es\.locale';/);
  assert.match(generated, /import es_billing_invoices from '@views\/billing\/invoices\/i18n\/es\.locale';/);
  assert.match(generated, /'': es_app,/);
  assert.match(generated, /'billing\.invoices': es_billing_invoices,/);
  assert.match(generated, /price: es_price,/);
  assert.match(generated, /localeSwitch: es_localeSwitch,/);
  assert.match(generated, /import \{ loadScopes \} from '@haui-ju\/i18n';/);
  assert.match(generated, /en: \(\) => import\('\.\/bundles\/en\.bundle'\)\.then\(\(module\) => loadScopes\(module\.default\)\),/);
  assert.ok(!generated.includes("@i18n-app/en.locale"));
  assert.match(generated, /locale: 'es' \| 'en';/);
  const bundle = read(root, "src/i18n/bundles/en.bundle.ts");
  assert.match(bundle, /^\/\/ Generado por \/deck-front-i18n\. No modificar\./);
  assert.match(bundle, /import en_app from '@i18n-app\/en\.locale';/);
  assert.match(bundle, /import en_billing_invoices from '@views\/billing\/invoices\/i18n\/en\.locale';/);
  assert.match(bundle, /export default \{\n {2}'': en_app,\n {2}'billing\.invoices': en_billing_invoices,/);
  assert.match(bundle, /price: en_price,/);
  assert.equal(bundle.split("\n").filter((l) => l.includes("//")).length, 1);
  assert.deepEqual(json(run(root, "generate")).written, []);
  const again = read(root, "src/i18n/generated.ts") + bundle;
  fs.rmSync(path.join(root, "src/i18n/bundles"), { recursive: true });
  fs.rmSync(path.join(root, "src/i18n/generated.ts"));
  run(root, "generate");
  assert.equal(read(root, "src/i18n/generated.ts") + read(root, "src/i18n/bundles/en.bundle.ts"), again);
  assert.equal(json(run(root, "status")).generated, "ok");
});

test("un solo idioma: loaders sin loadScopes", () => {
  const root = project({ locales: ["es"], main: "es" });
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  run(root, "generate");
  const generated = read(root, "src/i18n/generated.ts");
  assert.ok(!generated.includes("loadScopes"));
  assert.match(generated, /export const loaders = \{\n {2}es,\n\};/);
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/bundles")));
});

test("status lista como pendiente todo lo del principal y apply genera el idioma, generated.ts y el lock", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.pending), ["title", "welcome", "items"]);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  const en = read(root, `${SCOPE}/en.locale.ts`);
  assert.match(en, /^\/\/ Generado por \/deck-front-i18n/);
  assert.match(en, /as const satisfies Translation<typeof es>/);
  assert.match(en, /'=0': 'No products'/);
  assert.match(read(root, "src/i18n/generated.ts"), /products: es_products,/);
  assert.match(read(root, "src/i18n/generated.ts"), /en: \(\) => import\('\.\/bundles\/en\.bundle'\)/);
  assert.match(read(root, "src/i18n/bundles/en.bundle.ts"), /products: en_products,/);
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

test("una traducción con CRLF y separadores Unicode genera un archivo válido", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const tricky = { ...EN, title: "Line1\r\nLine2 \u2028 \u2029 it's" };
  assert.equal(applyJson(root, { [SCOPE]: { en: tricky } }).status, 0);
  const en = read(root, `${SCOPE}/en.locale.ts`);
  assert.match(en, /title: 'Line1\\r\\nLine2 \\u2028 \\u2029 it\\'s'/);
  assert.ok(!en.includes("\r"));
  const check = path.join(root, "check.mjs");
  fs.writeFileSync(check, en.replace(/^import .*$/gm, "").replace(/ as const satisfies.*;/, ";").replace("export default", "globalThis.out ="));
  const syntax = spawnSync("node", ["--check", check], { encoding: "utf8" });
  assert.equal(syntax.status, 0, syntax.stderr);
  assert.equal(run(root, "check").status, 0);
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
  assert.deepEqual(Object.keys(item.retranslate), ["title"]);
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

test("una edición a mano de un idioma generado sale en retranslate, se retraduce en sync y check falla", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Products", "Catalog items"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.retranslate, { title: { value: "Productos", previous: "Catalog items" } });
  assert.deepEqual(Object.keys(item.pending), []);
  assert.equal(run(root, "check").status, 1);
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("{name}, {name}", "{name}"));
  applyJson(root, { [SCOPE]: { en: { welcome: "Hello {name}" } } });
  assert.match(fs.readFileSync(file, "utf8"), /title: 'Catalog items'/);
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].retranslate), ["title"]);
});

test("si cambia el principal y alguien corrigió a mano, sale en retranslate: apply sin valor no lo pisa", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Products", "Catalog items"));
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.retranslate, { title: { value: "Catálogo", previous: "Catalog items" } });
  assert.deepEqual(Object.keys(item.pending), []);
  applyJson(root, { [SCOPE]: { en: {} } });
  assert.match(fs.readFileSync(file, "utf8"), /title: 'Catalog items'/);
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].retranslate), ["title"]);
});

test("un idioma nuevo en el config crea su archivo en cada ámbito y deja generated.ts viejo hasta regenerarlo", () => {
  const root = synced();
  setConfig(root, { locales: ["es", "en", "pt-BR"], main: "es" });
  const report = json(run(root, "status"));
  assert.equal(report.generated, "stale");
  const pt = report.items.find((i) => i.locale === "pt-BR");
  assert.deepEqual(Object.keys(pt.pending), ["title", "welcome", "items"]);
  assert.equal(applyJson(root, { [SCOPE]: { "pt-BR": { title: "Produtos", welcome: "Olá {name}, {name}", items: { "=0": "Sem produtos", "<=10": "{value} produtos" } } } }).status, 0);
  assert.match(read(root, "src/i18n/generated.ts"), /'pt-BR': \(\) => import\('\.\/bundles\/pt-BR\.bundle'\)/);
  assert.match(read(root, "src/i18n/bundles/pt-BR.bundle.ts"), /import pt_BR_products from '@views\/products\/i18n\/pt-BR\.locale';/);
  assert.match(read(root, "src/i18n/generated.ts"), /locale: 'es' \| 'en' \| 'pt-BR';/);
  assert.equal(run(root, "check").status, 0);
});

test("con un solo idioma no hay nada que traducir pero generated.ts se crea con generate", () => {
  const root = project({ locales: ["es"], main: "es" });
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  assert.equal(json(run(root, "status")).generated, "missing");
  assert.equal(run(root, "check").status, 1);
  assert.deepEqual(json(run(root, "generate")).written, ["src/i18n/generated.ts"]);
  assert.equal(run(root, "check").status, 0);
});

test("quitar un idioma del config deja su archivo como huérfano y generated.ts ya no lo carga", () => {
  const root = synced();
  setConfig(root, { locales: ["es"], main: "es" });
  const report = json(run(root, "status"));
  assert.deepEqual(report.orphans, [`${SCOPE}/en.locale.ts`]);
  run(root, "generate");
  assert.ok(!read(root, "src/i18n/generated.ts").includes("en.bundle"));
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/bundles/en.bundle.ts")));
  assert.ok(fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("un bundle ausente o desfasado deja generated en stale y check falla", () => {
  const root = synced();
  const bundle = path.join(root, "src/i18n/bundles/en.bundle.ts");
  assert.ok(fs.existsSync(bundle));
  fs.appendFileSync(bundle, "// a mano\n");
  assert.equal(json(run(root, "status")).generated, "stale");
  assert.equal(run(root, "check").status, 1);
  assert.deepEqual(json(run(root, "generate")).written, ["src/i18n/bundles/en.bundle.ts"]);
  fs.rmSync(bundle);
  assert.equal(json(run(root, "status")).generated, "stale");
  run(root, "generate");
  assert.equal(run(root, "check").status, 0);
});

test("una segunda ejecución de generate produce el mismo texto de generated.ts y de cada bundle", () => {
  const root = synced();
  const files = ["src/i18n/generated.ts", "src/i18n/bundles/en.bundle.ts"];
  const before = files.map((file) => read(root, file));
  assert.deepEqual(json(run(root, "generate")).written, []);
  assert.deepEqual(files.map((file) => read(root, file)), before);
});

test("una corrección a mano que pierde un {valor} se reporta como invalid y check falla", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Hello {name}, {name}", "Hello"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.invalid, ["welcome"]);
  assert.deepEqual(Object.keys(item.retranslate), ["welcome"]);
  const check = run(root, "check");
  assert.equal(check.status, 1);
  assert.deepEqual(json(check).invalid, [{ scope: SCOPE, locale: "en", keys: ["welcome"] }]);
});

test("un idioma que no es el principal ni está en el config se rechaza", () => {
  const root = synced();
  assert.match(json(applyJson(root, { [SCOPE]: { fr: EN } })).errors.join(" "), /"fr" no es un idioma a generar/);
});

const LOCK_DIR = ".haui-deck/i18n";
const LOCK = `${LOCK_DIR}/views-products.lock.json`;
const LEGACY = ".haui-deck/i18n.lock.json";
const lockOf = (root) => JSON.parse(read(root, LOCK));

function withoutLock() {
  const root = synced();
  fs.rmSync(path.join(root, LOCK_DIR), { recursive: true });
  return root;
}

test("sin lock, lo que ya existe en el idioma generado sale en retranslate y check falla", () => {
  const root = withoutLock();
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.retranslate), ["title", "welcome", "items"]);
  assert.equal(item.retranslate.title.previous, "Products");
  assert.deepEqual(item.pending, {});
  const check = run(root, "check");
  assert.equal(check.status, 1);
  assert.equal(json(check).outOfDate, 1);
});

test("con lock, un cambio del principal sale en retranslate y no en pending", () => {
  const root = synced();
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.retranslate), ["title"]);
  assert.deepEqual(item.pending, {});
});

test("clonar no cambia nada: el hash es del valor, no de los bytes ni del formato", () => {
  const root = synced();
  const es = path.join(root, SCOPE, "es.locale.ts");
  fs.writeFileSync(es, fs.readFileSync(es, "utf8").replaceAll("\n", "\r\n").replaceAll("  ", "\t"));
  const future = new Date(Date.now() + 86400000);
  fs.utimesSync(es, future, future);
  const item = json(run(root, "status")).items[0];
  assert.deepEqual([item.pending, item.retranslate], [{}, {}]);
  assert.equal(run(root, "check").status, 0);
});

test("la fuente es defaultLocale: con pt como principal es y en salen de pt.locale.ts", () => {
  const root = project({ locales: ["pt", "es", "en"], main: "pt" });
  write(root, `${SCOPE}/pt.locale.ts`, "export default {\n  title: 'Produtos',\n} as const;\n");
  write(root, `${SCOPE}/es.locale.ts`, "export default {\n  title: 'Nunca se lee',\n} as const;\n");
  const items = json(run(root, "status")).items;
  assert.deepEqual(items.map((i) => i.locale), ["es", "en"]);
  assert.equal(items[1].pending.title, "Produtos");
  assert.equal(items[0].retranslate.title.value, "Produtos");
});

test("adopt crea el lock sin tocar los idiomas y un cambio posterior sale en retranslate", () => {
  const root = withoutLock();
  const en = read(root, `${SCOPE}/en.locale.ts`);
  const result = run(root, "adopt");
  assert.equal(result.status, 0);
  assert.deepEqual(json(result).adopted, [{ scope: SCOPE, locale: "en", keys: ["title", "welcome", "items"] }]);
  assert.equal(read(root, `${SCOPE}/en.locale.ts`), en);
  assert.match(lockOf(root).locales.en.title, /^[0-9a-f]{8}$/);
  assert.equal(run(root, "check").status, 0);
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.retranslate), ["title"]);
  assert.deepEqual(item.pending, {});
});

test("adopt no hace nada ni reescribe el lock si no hay nada en retranslate", () => {
  const root = synced();
  const lock = read(root, LOCK);
  const result = run(root, "adopt");
  assert.equal(result.status, 0);
  assert.deepEqual(json(result).adopted, []);
  assert.equal(read(root, LOCK), lock);
});

test("retraducir con apply deja su entrada en el lock", () => {
  const root = withoutLock();
  assert.equal(applyJson(root, { [SCOPE]: { en: { ...EN, title: "Items" } } }).status, 0);
  assert.match(read(root, `${SCOPE}/en.locale.ts`), /title: 'Items'/);
  assert.match(lockOf(root).locales.en.title, /^[0-9a-f]{8}$/);
  assert.equal(run(root, "check").status, 0);
});

test("el lock es uno por ámbito: scope, hash de 8 hex, una clave por línea, mismo texto cada vez, e índice", () => {
  const root = synced();
  write(root, "src/views/billing/i18n/es.locale.ts", "export default {\n  total: 'Total',\n} as const;\n");
  assert.equal(applyJson(root, { [SCOPE]: { en: {} }, "src/views/billing/i18n": { en: { total: "Total" } } }).status, 0);
  const first = read(root, LOCK);
  const index = read(root, `${LOCK_DIR}/index.json`);
  assert.equal(applyJson(root, { [SCOPE]: { en: {} } }).status, 0);
  assert.equal(read(root, LOCK), first);
  assert.equal(read(root, `${LOCK_DIR}/index.json`), index);
  assert.deepEqual(JSON.parse(index), { "src/views/billing/i18n": "views-billing", [SCOPE]: "views-products" });
  assert.equal(lockOf(root).scope, SCOPE);
  const rows = first.split("\n").filter((line) => /^ {6}"/.test(line));
  assert.equal(rows.length, 3);
  assert.ok(rows.every((line) => /: "[0-9a-f]{8}",?$/.test(line) || line.includes(": ")));
  assert.deepEqual(fs.readdirSync(path.join(root, LOCK_DIR)).sort(), ["index.json", "views-billing.lock.json", "views-products.lock.json"]);
});

test("dos ámbitos con las mismas dos últimas carpetas no chocan: el segundo lleva -2", () => {
  const root = synced();
  write(root, "src/a/billing/invoices/i18n/es.locale.ts", "export default {\n  total: 'Total',\n} as const;\n");
  write(root, "src/b/billing/invoices/i18n/es.locale.ts", "export default {\n  total: 'Total',\n} as const;\n");
  const values = { en: { total: "Total" } };
  assert.equal(applyJson(root, { "src/a/billing/invoices/i18n": values, "src/b/billing/invoices/i18n": values }).status, 0);
  assert.deepEqual(JSON.parse(read(root, `${LOCK_DIR}/index.json`)), { "src/a/billing/invoices/i18n": "billing-invoices", "src/b/billing/invoices/i18n": "billing-invoices-2", [SCOPE]: "views-products" });
});

test("retranslate lista conflictos e inválidos con su valor anterior y apply los resuelve", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Products", "Catalog items"));
  write(root, `${SCOPE}/es.locale.ts`, MAIN.replace("'Productos'", "'Catálogo'"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.retranslate, { title: { value: "Catálogo", previous: "Catalog items" } });
  assert.equal(applyJson(root, { [SCOPE]: { en: { title: "Catalog" } } }).status, 0);
  assert.match(read(root, `${SCOPE}/en.locale.ts`), /title: 'Catalog'/);
  assert.deepEqual(json(run(root, "status")).items[0].retranslate, {});
  assert.equal(run(root, "check").status, 0);
});

test("retranslate incluye lo sin entrada, lo inválido y lo editado a mano", () => {
  const root = withoutLock();
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].retranslate), ["title", "welcome", "items"]);
  assert.equal(run(root, "adopt").status, 0);
  const file = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Hello {name}, {name}", "Hello"));
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(item.invalid, ["welcome"]);
  assert.deepEqual(Object.keys(item.retranslate), ["welcome"]);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("Hello", "Hello {name}, {name}").replace("Products", "Catalog items"));
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].retranslate), ["title"]);
});

test("tidy migra el lock global viejo: conserva lo que estaba al día, descarta el resto y lo borra", () => {
  const root = synced();
  const sha = (value) => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
  const main = { title: "Productos", welcome: "Hola {name}, {name}" };
  const en = { title: "Products", welcome: "Hello {name}, {name}" };
  const entry = (key) => ({ src: sha(main[key]), out: sha(en[key]) });
  const legacy = { [SCOPE]: { en: { title: entry("title"), welcome: { src: sha(main.welcome), out: sha("otra cosa") } } } };
  fs.rmSync(path.join(root, LOCK_DIR), { recursive: true });
  write(root, LEGACY, JSON.stringify(legacy));
  const result = run(root, "tidy");
  assert.equal(result.status, 0);
  assert.deepEqual(json(result).migrated, [`${SCOPE}/en`]);
  assert.ok(!fs.existsSync(path.join(root, LEGACY)));
  assert.deepEqual(Object.keys(lockOf(root).locales.en), ["title"]);
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].retranslate), ["welcome", "items"]);
});

test("tidy rehace un índice borrado con los mismos nombres y borra el lock de un ámbito que ya no existe", () => {
  const root = synced();
  write(root, "src/views/billing/i18n/es.locale.ts", "export default {\n  total: 'Total',\n} as const;\n");
  assert.equal(applyJson(root, { "src/views/billing/i18n": { en: { total: "Total" } } }).status, 0);
  const index = read(root, `${LOCK_DIR}/index.json`);
  fs.rmSync(path.join(root, LOCK_DIR, "index.json"));
  assert.equal(run(root, "tidy").status, 0);
  assert.equal(read(root, `${LOCK_DIR}/index.json`), index);
  fs.rmSync(path.join(root, "src/views/billing"), { recursive: true });
  assert.equal(run(root, "tidy").status, 0);
  assert.ok(!fs.existsSync(path.join(root, LOCK_DIR, "views-billing.lock.json")));
  assert.deepEqual(JSON.parse(read(root, `${LOCK_DIR}/index.json`)), { [SCOPE]: "views-products" });
});

test("tidy borra los idiomas que ya no están en el config, los quita del lock y regenera generated.ts", () => {
  const root = synced();
  setConfig(root, { locales: ["es"], main: "es" });
  const result = run(root, "tidy");
  assert.equal(result.status, 0);
  assert.deepEqual(json(result).deleted, [`${SCOPE}/en.locale.ts`, "src/i18n/bundles/en.bundle.ts"]);
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/bundles/en.bundle.ts")));
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
  assert.ok(!read(root, "src/i18n/generated.ts").includes("en.bundle"));
  assert.ok(!fs.existsSync(path.join(root, LOCK)));
  assert.deepEqual(json(run(root, "status")).orphans, []);
  assert.equal(run(root, "check").status, 0);
});

test("tidy con un config inválido no borra ni escribe nada", () => {
  const root = synced();
  setConfig(root, { locales: ["es"], main: "en" });
  const result = run(root, "tidy");
  assert.equal(result.status, 1);
  assert.match(json(result).errors.join(" "), /defaultLocale/);
  assert.ok(fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("tidy sin nada que limpiar no escribe y exige las rutas aprobadas", () => {
  const root = synced();
  assert.deepEqual(json(run(root, "tidy")), { deleted: [], promoted: [], migrated: [], written: [] });
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml({}, {}, false));
  assert.notEqual(run(root, "tidy").status, 0);
});

test("cambiar el defaultLocale: el nuevo principal queda como diccionario propio y el anterior se regenera desde él", () => {
  const root = synced();
  const en = path.join(root, SCOPE, "en.locale.ts");
  fs.writeFileSync(en, fs.readFileSync(en, "utf8").replace("Products", "Catalog items"));
  setConfig(root, { locales: ["es", "en"], main: "en" });
  const result = run(root, "tidy");
  assert.equal(result.status, 0);
  assert.deepEqual(json(result).promoted, [`${SCOPE}/en.locale.ts`]);
  const plain = read(root, `${SCOPE}/en.locale.ts`);
  assert.ok(!plain.includes("Generado por") && !plain.includes("satisfies") && !plain.includes("import type"));
  assert.match(plain, /title: 'Catalog items'/);
  assert.ok(!fs.existsSync(path.join(root, LOCK)));
  const item = json(run(root, "status")).items[0];
  assert.equal(item.locale, "es");
  assert.deepEqual(Object.keys(item.retranslate), ["title", "welcome", "items"]);
  assert.equal(item.retranslate.title.value, "Catalog items");
  assert.equal(applyJson(root, { [SCOPE]: { es: { title: "Catálogo", welcome: "Hola {name}, {name}", items: { "=0": "Sin productos", "<=10": "{value} productos" } } } }).status, 0);
  const es = read(root, `${SCOPE}/es.locale.ts`);
  assert.match(es, /^\/\/ Generado por \/deck-front-i18n/);
  assert.match(es, /satisfies Translation<typeof en>/);
  assert.match(es, /title: 'Catálogo'/);
  assert.match(read(root, "src/i18n/generated.ts"), /en: en_products,|const en = \{/);
  assert.equal(run(root, "check").status, 0);
});

test("cambiar el defaultLocale con los otros idiomas desincronizados los deja al día con el nuevo principal", () => {
  const root = synced();
  setConfig(root, { locales: ["es", "en"], main: "en" });
  write(root, `${SCOPE}/en.locale.ts`, "export default {\n  title: 'Catalog',\n  welcome: 'Hi {name}',\n  items: { '=0': 'None', other: '{value} items' },\n  extra: 'Extra',\n} as const;\n");
  assert.equal(run(root, "tidy").status, 0);
  const item = json(run(root, "status")).items[0];
  const todo = [...Object.keys(item.pending), ...Object.keys(item.retranslate)].sort();
  assert.deepEqual(todo, ["extra", "items", "title", "welcome"]);
  assert.equal(run(root, "check").status, 1);
});

if (!process.exitCode) console.log("\nAll tests passed");
