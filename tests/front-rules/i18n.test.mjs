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
const SCRIPT = process.env.I18N_SCRIPT_UNDER_TEST ?? path.join(repo, "suit/front/deck-front-i18n/scripts/i18n.mjs");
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
const pkg = (root, deps, dir = ".") => write(root, `${dir}/package.json`, JSON.stringify({ name: "app", dependencies: deps }));
const VITE = { react: "19.3.1", vite: "8.0.0" };
const NEXT = { next: "16.5.3", react: "19.3.1" };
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
  pkg(other, VITE);
  fs.writeFileSync(path.join(other, ".haui-deck/config.yaml"), configYaml({}, { src: "app" }));
  assert.equal(json(runInit(other, "--locales", "es,en", "--default", "es")).files["app/i18n/config.ts"], "created");
  assert.ok(!fs.existsSync(path.join(other, "src")));
});

test("pt-BR y es-PE son válidos", () => {
  assert.equal(json(run(project({ locales: ["es", "pt-BR", "es-PE"], main: "es" }), "check")).errors, undefined);
});

test("init crea las plantillas sin pisar lo existente", () => {
  const root = project(null);
  pkg(root, VITE);
  const first = json(runInit(root, "--locales", "es,en", "--default", "es"));
  assert.deepEqual(first.files, {
    "src/i18n/config.ts": "created",
    "src/i18n/locale.map.ts": "created",
    "src/i18n-app/es.locale.ts": "created",
    "src/i18n/actions/resolveLocale.ts": "created",
    "src/i18n/actions/saveLocale.ts": "created",
    "src/providers/I18nAppProvider.tsx": "created",
  });
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /locales: \['es', 'en'\] as const,\n {2}defaultLocale: 'es',/);
  assert.match(config, /import \{ resolveLocale \} from '\.\/actions\/resolveLocale';/);
  assert.match(config, /import \{ saveLocale \} from '\.\/actions\/saveLocale';/);
  assert.match(config, /resolve: resolveLocale,\n {2}resolveTimeout: 500,\n {2}loadTimeout: 5_000,\n {2}dev: true, \/\/ TODO: leer de tu entorno\n {2}persist: \{ storage: 'cookie', save: saveLocale \},/);
  assert.match(config, /dev: true, \/\/ TODO: leer de tu entorno/);
  const resolveAction = read(root, "src/i18n/actions/resolveLocale.ts");
  assert.match(resolveAction, /^export async function resolveLocale\(\): Promise<string \| undefined> \{\n {2}\/\/ TODO: .*\n {2}return undefined;/);
  assert.ok(!resolveAction.includes("use server"));
  const saveAction = read(root, "src/i18n/actions/saveLocale.ts");
  assert.match(saveAction, /^import \{ LOCALE_MAP \} from '@i18n\/locale\.map';\n\nexport async function saveLocale\(locale: string\): Promise<void> \{\n {2}if \(!Object\.hasOwn\(LOCALE_MAP, locale\)\).*\n {2}\/\/ TODO: /);
  assert.ok(!saveAction.includes("use server"));
  assert.match(read(root, "src/i18n/locale.map.ts"), /es: \{ label: 'Español', lang: 'es', dir: directionOf\('es'\) \},\n {2}en: \{ label: 'English', lang: 'en', dir: directionOf\('en'\) \},/);
  assert.match(first.next.join(" "), /@haui-ju\/i18n/);
  fs.writeFileSync(path.join(root, "src/i18n/config.ts"), `${config}// mía\n`);
  const again = json(runInit(root, "--locales", "es,en", "--default", "es"));
  assert.equal(again.files["src/i18n/config.ts"], "exists");
  assert.ok(read(root, "src/i18n/config.ts").endsWith("// mía\n"));
  assert.equal(run(root, "check").status, 1);
  assert.equal(json(run(root, "check")).generated, "missing");
});

test("init --next (o --routing cookie) agrega el server action y lo usa como save; locales inválidos no escriben", () => {
  const root = project(null);
  pkg(root, NEXT);
  const result = json(runInit(root, "--routing", "cookie"));
  assert.equal(result.files["src/i18n/actions/saveLocale.ts"], "created");
  assert.equal(result.files["src/i18n/actions/resolveLocale.ts"], "created");
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /import \{ saveLocale \} from '\.\/actions\/saveLocale';/);
  assert.match(config, /import \{ resolveLocale \} from '\.\/actions\/resolveLocale';/);
  assert.match(config, /export const i18nConfig = \{/);
  assert.match(config, /resolve: resolveLocale,\n {2}resolveTimeout: 500,\n {2}dev: true, \/\/ TODO: leer de tu entorno\n {2}persist: \{ storage: 'cookie', save: saveLocale \},/);
  assert.match(read(root, "src/i18n/actions/resolveLocale.ts"), /^'use server';\n\nexport async function resolveLocale\(\): Promise<string \| undefined> \{\n {2}\/\/ TODO: .*\n {2}return undefined;/);
  assert.ok(!config.includes("loadTimeout"));
  assert.ok(!config.includes("createI18n"));
  assert.equal(run(root, "check").status, 1);
  assert.equal(json(run(root, "check")).errors, undefined);
  assert.match(read(root, "src/i18n/actions/saveLocale.ts"), /^'use server';/);
  const action = read(root, "src/i18n/actions/saveLocale.ts");
  assert.match(action, /Object\.hasOwn\(LOCALE_MAP, locale\)/);
  assert.match(action, /from '@i18n\/locale\.map'/);
  assert.ok(!action.includes("../"));
  assert.ok(!action.includes("config"));
  const legacy = project(null);
  pkg(legacy, NEXT);
  assert.equal(runInit(legacy, "--next").status, 0);
  assert.equal(read(legacy, "src/i18n/config.ts"), config);
  const bad = project(null);
  pkg(bad, VITE);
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
  assert.match(generated, /en: \(\) => import\('\.\/bundles\/en\.bundle'\)\.then\(module => loadScopes\(module\.default\)\),/);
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
  write(root, "src/b/x/billing/invoices/i18n/es.locale.ts", "export default {\n  total: 'Total',\n} as const;\n");
  const values = { en: { total: "Total" } };
  assert.equal(applyJson(root, { "src/a/billing/invoices/i18n": values, "src/b/x/billing/invoices/i18n": values }).status, 0);
  assert.deepEqual(JSON.parse(read(root, `${LOCK_DIR}/index.json`)), { "src/a/billing/invoices/i18n": "billing-invoices", "src/b/x/billing/invoices/i18n": "billing-invoices-2", [SCOPE]: "views-products" });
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

const STATIC_EXTENSIONS = [...fs.readFileSync(path.join(repo, "project/libs/packages/i18n/src/next/proxy/staticExtensions.ts"), "utf8").matchAll(/^\s+'([a-z0-9]+)',$/gm)].map((match) => match[1]);
const PROXY_MATCHER_LITERAL = `/((?!_next|api|\\\\.well-known|.*\\\\.(?:${STATIC_EXTENSIONS.join("|")})$).*)`;

const NEXT_URL_PROXY = `import { createI18nProxy } from '@haui-ju/i18n/next/proxy';

export const proxy = createI18nProxy({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  persist: 'cookie',
});

export const config = {
  matcher: ['${PROXY_MATCHER_LITERAL}'],
};
`;

test("init en Next sin --routing se niega y no escribe nada; --routing inválido también", () => {
  const root = project(null);
  pkg(root, NEXT);
  const result = runInit(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--routing cookie.*--routing url/);
  assert.equal(runInit(root, "--routing", "otro").status, 1);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("init --routing url genera config con routing, proxy, saveLocale validada y los pasos", () => {
  const root = project(null);
  pkg(root, NEXT);
  write(root, "src/app/layout.tsx", "export default () => null;\n");
  const result = json(runInit(root, "--routing", "url"));
  assert.deepEqual(result.files, {
    "src/i18n/config.ts": "created",
    "src/i18n/locale.map.ts": "created",
    "src/i18n-app/es.locale.ts": "created",
    "src/i18n/actions/saveLocale.ts": "created",
    "src/providers/I18nAppProvider.tsx": "created",
    "src/proxy.ts": "created",
  });
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /import \{ lang \} from 'next\/root-params';/);
  assert.match(config, /persist: \{ storage: 'cookie', save: saveLocale \},\n {2}routing: \{ url: lang, param: 'lang' \},/);
  assert.ok(!config.includes("resolve"));
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/actions/resolveLocale.ts")));
  assert.equal(read(root, "src/proxy.ts"), NEXT_URL_PROXY);
  assert.match(read(root, "src/i18n/actions/saveLocale.ts"), /Object\.hasOwn\(LOCALE_MAP, locale\)/);
  const steps = result.next.join("\n");
  assert.match(steps, /src\/app\/ a src\/app\/\[lang\]\//);
  assert.match(steps, /localeParams\(i18nConfig\)/);
  assert.match(steps, /<html lang=\{i18n\.locale\} dir=\{i18n\.dir\}>/);
  assert.ok(fs.existsSync(path.join(root, "src/app/layout.tsx")));
  assert.equal(json(run(root, "check")).errors, undefined);
  const again = json(runInit(root, "--routing", "url"));
  assert.ok(Object.values(again.files).every((state) => state === "exists"));
});

test("el matcher del proxy de la plantilla es el mismo que i18nMatcher de la librería y escapa bien el punto", () => {
  const root = project(null);
  pkg(root, NEXT);
  write(root, "src/app/layout.tsx", "export default () => null;\n");
  runInit(root, "--routing", "url");
  const proxy = read(root, "src/proxy.ts");
  const literal = /matcher: \['(.*)'\]/.exec(proxy)[1];
  const evaluated = new Function(`return '${literal}'`)();
  assert.equal(evaluated, PROXY_MATCHER_LITERAL.replaceAll("\\\\", "\\"));
  const regex = new RegExp(`^${evaluated}$`);
  assert.ok(regex.test("/user/john.doe") && regex.test("/es/about") && !regex.test("/logo.png") && !regex.test("/.well-known/x"));
});

test("React (Vite) no pregunta el modo; --routing url y --next se rechazan; sin tipo conocido se niega", () => {
  const root = project(null);
  pkg(root, VITE);
  assert.equal(runInit(root, "--routing", "url").status, 1);
  assert.equal(runInit(root, "--next").status, 1);
  assert.ok(!fs.existsSync(path.join(root, "src/i18n")));
  assert.equal(runInit(root).status, 0);
  assert.match(read(root, "src/i18n/config.ts"), /createI18n\(\{/);
  const unknown = project(null);
  assert.match(runInit(unknown).stderr, /next, o react y vite/);
});

test("el proxy desfasado se informa en check y sync (generate/tidy) lo corrige sin tocar el resto", () => {
  const root = project(null);
  pkg(root, NEXT);
  write(root, "src/app/.keep", "");
  runInit(root, "--routing", "url");
  write(root, "src/views/home/i18n/es.locale.ts", MAIN);
  assert.equal(json(run(root, "generate")).written.includes("src/proxy.ts"), false);
  setConfig(root, { locales: ["es", "en", "pt-BR"], main: "es" });
  const check = run(root, "check");
  assert.equal(json(check).proxy, "stale");
  assert.equal(check.status, 1);
  const tidy = json(run(root, "tidy"));
  assert.ok(tidy.written.includes("src/proxy.ts"));
  const proxy = read(root, "src/proxy.ts");
  assert.match(proxy, /locales: \['es', 'en', 'pt-BR'\],\n {2}defaultLocale: 'es',\n {2}persist: 'cookie',/);
  assert.ok(proxy.endsWith(NEXT_URL_PROXY.slice(NEXT_URL_PROXY.indexOf("export const config"))));
  assert.equal(json(run(root, "check")).proxy, "ok");
  write(root, "src/proxy.ts", "export const proxy = () => {};\n");
  assert.equal(json(run(root, "check")).proxy, "invalid");
});

const turboYaml = (approved = true) => `version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    docs: apps/docs\npackages:\n  approved: ${approved}\n`;

function turbo(approved = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-turbo-"));
  write(root, ".haui-deck/config.yaml", turboYaml(approved));
  pkg(root, NEXT, "apps/web");
  pkg(root, VITE, "apps/docs");
  write(root, "apps/web/src/app/.keep", "");
  write(root, "apps/docs/src/.keep", "");
  return root;
}
const runIn = (root, dir, ...args) => spawnSync("node", [SCRIPT, ...args], { cwd: path.join(root, dir), env: { ...process.env, CLAUDE_PROJECT_DIR: "" }, encoding: "utf8" });

test("Turborepo: init con --app o desde la carpeta de la app, cada app con su config y su tipo", () => {
  const root = turbo();
  assert.match(run(root, "init").stderr, /No se sabe en qué app trabajar/);
  assert.equal(run(root, "init", "--app", "nada").status, 1);
  assert.equal(json(run(root, "init", "--app", "web", "--routing", "url")).files["src/proxy.ts"], "created");
  assert.ok(fs.existsSync(path.join(root, "apps/web/src/i18n/config.ts")));
  assert.equal(json(runIn(root, "apps/docs", "init", "--locales", "es,en")).files["src/i18n/config.ts"], "created");
  assert.match(read(root, "apps/docs/src/i18n/config.ts"), /createI18n\(\{/);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("Turborepo: desde apps/web check y apply usan packages.approved, no paths, y el lock va en la raíz por app", () => {
  const root = turbo();
  assert.equal(run(root, "init", "--app", "web", "--routing", "cookie").status, 0);
  write(root, `apps/web/${SCOPE}/es.locale.ts`, MAIN);
  write(root, "translations.json", JSON.stringify({ [SCOPE]: { en: EN } }));
  const file = path.join(root, "translations.json");
  const applied = runIn(root, "apps/web", "apply", file);
  assert.equal(applied.status, 0, applied.stderr);
  assert.equal(runIn(root, "apps/web", "check").status, 0);
  assert.ok(fs.existsSync(path.join(root, ".haui-deck/i18n/web/views-products.lock.json")));
  assert.ok(!fs.existsSync(path.join(root, "apps/web/.haui-deck")));
  assert.ok(fs.existsSync(path.join(root, "apps/web/src/i18n/generated.ts")));
  assert.equal(run(root, "check", "--app", "docs").status, 1);
  assert.match(json(run(root, "check", "--app", "docs")).errors[0], /config\.ts no existe/);
});

test("Turborepo sin packages.approved: init y apply se niegan y piden aprobar", () => {
  const root = turbo(false);
  const result = run(root, "init", "--app", "web", "--routing", "cookie");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /packages.*deck-core-init approve/);
  assert.ok(!fs.existsSync(path.join(root, "apps/web/src/i18n")));
});

test("Turborepo: el config de la raíz gana sobre un .haui-deck suelto dentro de la app y tidy trae su lock", () => {
  const root = turbo();
  run(root, "init", "--app", "web", "--routing", "cookie");
  write(root, `apps/web/${SCOPE}/es.locale.ts`, MAIN);
  write(root, "translations.json", JSON.stringify({ [SCOPE]: { en: EN } }));
  assert.equal(run(root, "apply", "--app", "web", path.join(root, "translations.json")).status, 0);
  const lock = read(root, ".haui-deck/i18n/web/views-products.lock.json");
  fs.rmSync(path.join(root, ".haui-deck/i18n/web"), { recursive: true });
  write(root, "apps/web/.haui-deck/i18n/views-products.lock.json", lock);
  assert.equal(runIn(root, "apps/web", "check").status, 1);
  const tidy = json(runIn(root, "apps/web", "tidy"));
  assert.deepEqual(tidy.migrated, [`${SCOPE}/en`]);
  assert.ok(!fs.existsSync(path.join(root, "apps/web/.haui-deck")));
  assert.equal(runIn(root, "apps/web", "check").status, 0);
  assert.equal(read(root, ".haui-deck/i18n/web/views-products.lock.json"), lock);
});

const turboNoSrc = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-nosrc-"));
  write(root, ".haui-deck/config.yaml", turboYaml());
  pkg(root, NEXT, "apps/web");
  pkg(root, VITE, "apps/docs");
  write(root, "apps/web/app/page.tsx", "export default function Page() { return null; }\n");
  write(root, "apps/docs/src/main.tsx", "export {};\n");
  return root;
};

test("app de Turborepo sin src/: init y check se rechazan con el paso a seguir y no escriben nada", () => {
  const root = turboNoSrc();
  for (const args of [["init", "--app", "web", "--routing", "url"], ["check", "--app", "web"]]) {
    const result = run(root, ...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
    assert.match(result.stderr, /Mueve app\/ \(o pages\/\) a src\/app\//);
    assert.match(result.stderr, /alias del tsconfig/);
  }
  assert.ok(!fs.existsSync(path.join(root, "apps/web/src")));
  assert.ok(!fs.existsSync(path.join(root, "apps/web/i18n")));
  assert.ok(!fs.existsSync(path.join(root, "apps/web/proxy.ts")));
  assert.equal(json(run(root, "init", "--app", "docs", "--locales", "es,en")).files["src/i18n/config.ts"], "created");
});

test("una app normal con app/ en su raíz y sin src/ se rechaza igual", () => {
  const root = project(null);
  pkg(root, NEXT);
  write(root, "app/page.tsx", "export default function Page() { return null; }\n");
  const result = runInit(root, "--routing", "cookie");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Mueve app\/ \(o pages\/\) a src\/app\//);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("check falla si proxy.ts está en la raíz de la app y no en src/", () => {
  const root = turboNoSrc();
  fs.mkdirSync(path.join(root, "apps/web/src/app"), { recursive: true });
  run(root, "init", "--app", "web", "--routing", "url");
  fs.renameSync(path.join(root, "apps/web/src/proxy.ts"), path.join(root, "apps/web/proxy.ts"));
  const check = run(root, "check", "--app", "web");
  assert.equal(check.status, 1);
  assert.equal(json(check).proxy, "misplaced");
  fs.renameSync(path.join(root, "apps/web/proxy.ts"), path.join(root, "apps/web/src/proxy.ts"));
  assert.equal(json(run(root, "check", "--app", "web")).proxy, "ok");
});

test("init sobre una app con config.ts informa conflicts por modo o idiomas distintos y no escribe nada", () => {
  const root = project(null);
  pkg(root, NEXT);
  assert.equal(json(runInit(root, "--routing", "cookie")).conflicts.length, 0);
  const conflicted = runInit(root, "--routing", "url");
  assert.equal(conflicted.status, 1);
  const mode = json(conflicted);
  assert.match(mode.conflicts[0], /^routing: config\.ts está en modo cookie y pediste url/);
  assert.ok(!fs.existsSync(path.join(root, "proxy.ts")) && !fs.existsSync(path.join(root, "src/proxy.ts")));
  assert.equal(mode.files["src/proxy.ts"] ?? mode.files["proxy.ts"], "skipped");
  const locales = json(runInit(root, "--routing", "cookie", "--locales", "es,en,pt-BR"));
  assert.match(locales.conflicts[0], /^locales: config\.ts tiene \[es, en\] y pediste \[es, en, pt-BR\]/);
  const main = json(runInit(root, "--routing", "cookie", "--default", "en"));
  assert.match(main.conflicts[0], /^default: config\.ts tiene "es" y pediste "en"/);
  const same = json(runInit(root, "--routing", "cookie"));
  assert.deepEqual(same.conflicts, []);
  assert.equal(same.files["src/i18n/config.ts"], "exists");
  assert.match(read(root, "src/i18n/config.ts"), /persist: \{ storage: 'cookie'/);
});

test("el generador escribe module => y generated.ts sigue ok tras formatearlo con el prettier del deck", () => {
  const prettier = path.join(repo, "project/libs/node_modules/.bin/prettier");
  if (!fs.existsSync(prettier)) return console.log("  (prettier no instalado: se omite)");
  const root = project(null);
  pkg(root, VITE);
  runInit(root, "--locales", "es,en");
  write(root, SCOPE + "/es.locale.ts", MAIN);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  assert.match(read(root, "src/i18n/generated.ts"), /\.then\(module => loadScopes\(module\.default\)\)/);
  const rc = path.join(repo, "suit/front/deck-front-tooling/assets/files/.prettierrc");
  const formatted = spawnSync(prettier, ["--config", rc, "--write", "src/i18n/generated.ts", "src/i18n/bundles/en.bundle.ts"], { cwd: root, encoding: "utf8" });
  assert.equal(formatted.status, 0, formatted.stderr);
  const check = run(root, "check");
  assert.equal(json(check).generated, "ok", check.stdout);
});

test("paths.src absoluta o con .. se rechaza en init y no escribe fuera del proyecto", () => {
  for (const bad of ["../../etc", "/tmp/fuera"]) {
    const root = project(null, {});
    fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml({}, { src: bad }));
    pkg(root, VITE);
    const result = runInit(root);
    assert.equal(result.status, 1, bad);
    assert.match(result.stderr, /paths\.src/);
  }
});

const PLURAL_MAIN = "export default {\n  files: { '=0': 'Sin archivos', one: '{value} archivo', other: '{value} archivos' },\n  ok: { '!=12': 'No es doce', other: 'x' },\n} as const;\n";
const RU = {
  files: { "=0": "Нет файлов", one: "{value} файл", few: "{value} файла", many: "{value} файлов", other: "{value} файла" },
  ok: { "!=12": "Не двенадцать", other: "x" },
};

function pluralProject(locales) {
  const root = project({ locales, main: "es" });
  write(root, `${SCOPE}/es.locale.ts`, PLURAL_MAIN);
  return root;
}

test("status informa las categorías de plural que exige cada idioma", () => {
  const root = pluralProject(["es", "ru", "en", "ja"]);
  const by = Object.fromEntries(json(run(root, "status")).items.map((i) => [i.locale, i]));
  assert.deepEqual(by.ru.plurals.files, ["one", "few", "many", "other"]);
  assert.deepEqual(by.en.plurals.files, ["one", "other"]);
  assert.deepEqual(by.ja.plurals.files, ["other"]);
  assert.equal(by.ru.plurals.ok, undefined);
});

test("apply acepta es -> ru con todas las categorías de ruso y la regla !=", () => {
  const root = pluralProject(["es", "ru"]);
  const result = applyJson(root, { [SCOPE]: { ru: RU } });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(read(root, `${SCOPE}/ru.locale.ts`), /many: '\{value\} файлов'/);
  assert.equal(run(root, "check").status, 0);
});

test("apply rechaza una traducción con categorías incompletas o que el idioma no usa", () => {
  const root = pluralProject(["es", "ru", "ja"]);
  const missing = applyJson(root, { [SCOPE]: { ru: { ...RU, files: { "=0": "Нет", one: "{value} файл", other: "{value}" } } } });
  assert.equal(missing.status, 1);
  assert.match(json(missing).errors.join("\n"), /files: debe tener las mismas reglas/);
  const extra = applyJson(root, { [SCOPE]: { ja: { files: { "=0": "なし", one: "{value}", other: "{value}" }, ok: RU.ok } } });
  assert.equal(extra.status, 1);
  assert.match(json(extra).errors.join("\n"), /files: debe tener las mismas reglas \(=0, other\)/);
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "ru.locale.ts")));
});

test("una categoría no puede introducir un valor que el original no tiene", () => {
  const root = pluralProject(["es", "ru"]);
  const bad = applyJson(root, { [SCOPE]: { ru: { ...RU, files: { ...RU.files, few: "{count} файла" } } } });
  assert.equal(bad.status, 1);
  assert.match(json(bad).errors.join("\n"), /files\.few: solo puede usar los valores/);
});

test("check con ok: false sale con código 1 y con ok: true con 0", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const failing = run(root, "check");
  assert.equal(json(failing).ok, false);
  assert.equal(failing.status, 1);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  const passing = run(root, "check");
  assert.equal(json(passing).ok, true);
  assert.equal(passing.status, 0);
});

const MAP = "src/i18n/locale.map.ts";

function mappedProject() {
  const root = project(null);
  pkg(root, VITE);
  assert.equal(runInit(root, "--locales", "es,en").status, 0);
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  assert.equal(applyJson(root, { [SCOPE]: { en: EN } }).status, 0);
  return root;
}

test("locale.map.ts: un idioma nuevo en config.ts lo desfasa, check falla y sync lo agrega con su nombre nativo", () => {
  const root = mappedProject();
  assert.equal(json(run(root, "check")).localeMap, "ok");
  const edited = read(root, MAP).replace("label: 'English'", "label: 'English (US)'");
  write(root, MAP, edited);
  setConfig(root, { locales: ["es", "en", "ja", "pt-BR"], main: "es" });
  const stale = run(root, "check");
  assert.equal(stale.status, 1);
  assert.equal(json(stale).localeMap, "stale");
  const tidy = json(run(root, "tidy"));
  assert.ok(tidy.written.includes(MAP));
  const map = read(root, MAP);
  assert.match(map, /label: 'English \(US\)'/);
  assert.match(map, /ja: \{ label: '日本語', lang: 'ja', dir: directionOf\('ja'\) \},/);
  assert.match(map, /'pt-BR': \{ label: 'Português \(Brasil\)', lang: 'pt-BR', dir: directionOf\('pt-BR'\) \},/);
  assert.ok(!map.includes("Japonés"));
  assert.equal(json(run(root, "status")).localeMap, "ok");
});

test("locale.map.ts: un idioma quitado de config.ts se quita del mapa y generate lo deja al día", () => {
  const root = mappedProject();
  setConfig(root, { locales: ["es"], main: "es" });
  assert.equal(json(run(root, "check")).localeMap, "stale");
  assert.ok(json(run(root, "generate")).written.includes(MAP));
  const map = read(root, MAP);
  assert.ok(!map.includes("en:"));
  assert.match(map, /es: \{ label: 'Español'/);
  assert.equal(json(run(root, "check")).localeMap, "ok");
});

test("locale.map.ts: apply también lo sincroniza y una entrada en varias líneas se conserva", () => {
  const root = mappedProject();
  const multi = read(root, MAP).replace("  en: { label: 'English', lang: 'en', dir: directionOf('en') },", "  en: {\n    label: 'English',\n    lang: 'en',\n    dir: directionOf('en'),\n  },");
  write(root, MAP, multi);
  setConfig(root, { locales: ["es", "en", "ja"], main: "es" });
  const result = applyJson(root, { [SCOPE]: { ja: EN } });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const map = read(root, MAP);
  assert.match(map, /en: \{\n {4}label: 'English',\n {4}lang: 'en',\n {4}dir: directionOf\('en'\),\n {2}\},/);
  assert.match(map, /ja: \{ label: '日本語'/);
  assert.equal(json(run(root, "check")).localeMap, "ok");
});

test("init con etiquetas nativas: ja sale como 日本語 y ar como العربية", () => {
  const root = project(null);
  pkg(root, VITE);
  assert.equal(runInit(root, "--locales", "es,ja,ar").status, 0);
  const map = read(root, MAP);
  assert.match(map, /label: '日本語'/);
  assert.match(map, /label: 'العربية'/);
});

const nextConfig = (root, body = "cacheComponents: true") => write(root, "next.config.ts", `import type { NextConfig } from 'next';\n\nconst config: NextConfig = {\n  ${body},\n};\n\nexport default config;\n`);

test("init --routing cookie con cacheComponents: true devuelve el conflicto con las dos salidas y no escribe nada", () => {
  const root = project(null);
  pkg(root, NEXT);
  nextConfig(root);
  const result = runInit(root, "--routing", "cookie");
  assert.equal(result.status, 1);
  const out = json(result);
  assert.match(out.conflicts.join("\n"), /^cacheComponents: next\.config\.ts tiene cacheComponents: true/);
  assert.match(out.next.join("\n"), /Salida 1: .*cacheComponents: false/);
  assert.match(out.next.join("\n"), /Salida 2: usar --routing url/);
  assert.ok(!fs.existsSync(path.join(root, "src/i18n")));
  assert.match(read(root, "next.config.ts"), /cacheComponents: true/);
});

test("init --routing url con cacheComponents: true funciona y no toca next.config.ts", () => {
  const root = project(null);
  pkg(root, NEXT);
  nextConfig(root);
  const result = runInit(root, "--routing", "url");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(json(result).conflicts, []);
  assert.match(read(root, "next.config.ts"), /cacheComponents: true/);
});

test("init --routing cookie --write-next-config deja cacheComponents: false y crea las plantillas", () => {
  const root = project(null);
  pkg(root, NEXT);
  nextConfig(root);
  const result = runInit(root, "--routing", "cookie", "--write-next-config");
  assert.equal(result.status, 0, result.stderr);
  const out = json(result);
  assert.equal(out.files["next.config.ts"], "updated");
  assert.equal(out.files["src/i18n/config.ts"], "created");
  assert.match(read(root, "next.config.ts"), /cacheComponents: false/);
});

test("init --routing cookie sin cacheComponents o con cacheComponents: false no avisa y --write-next-config no toca nada", () => {
  const root = project(null);
  pkg(root, NEXT);
  nextConfig(root, "cacheComponents: false");
  const before = read(root, "next.config.ts");
  const result = runInit(root, "--routing", "cookie", "--write-next-config");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(json(result).files["next.config.ts"], undefined);
  assert.equal(read(root, "next.config.ts"), before);
});

const PROVIDER = "src/providers/I18nAppProvider.tsx";
const asset = (name) => fs.readFileSync(path.join(repo, "suit/front/deck-front-i18n/assets", name), "utf8");

test("init crea I18nAppProvider de React: envuelve I18nProvider con la instancia, y no lo pisa si se editó", () => {
  const root = project(null);
  pkg(root, VITE);
  const out = json(runInit(root, "--locales", "es,en"));
  assert.equal(out.files[PROVIDER], "created");
  const text = read(root, PROVIDER);
  assert.equal(text, asset("I18nAppProvider.react.tsx.tmpl"));
  assert.match(text, /import \{ I18nProvider \} from '@haui-ju\/i18n\/react';\nimport \{ i18n \} from '@i18n\/config';/);
  assert.match(text, /const I18nAppProvider: FC<Props> = \(\{ children \}\) => \(\n {2}<I18nProvider i18n=\{i18n\}>\{children\}<\/I18nProvider>\n\);/);
  assert.ok(!text.includes("broadcast") && !text.includes("use client"));
  const steps = out.next.join("\n");
  assert.match(steps, /"@providers\/\*": \["\.\/src\/providers\/\*"\]/);
  assert.match(steps, /src\/main\.tsx.*<I18nAppProvider>.*@providers\/I18nAppProvider/);
  write(root, PROVIDER, "// mío\n");
  assert.equal(json(runInit(root, "--locales", "es,en")).files[PROVIDER], "exists");
  assert.equal(read(root, PROVIDER), "// mío\n");
});

test("init crea I18nAppProvider de Next (cookie y URL) sin 'use client' y el layout usa @providers/I18nAppProvider", () => {
  for (const mode of ["cookie", "url"]) {
    const root = project(null);
    pkg(root, NEXT);
    write(root, "src/app/layout.tsx", "export default () => null;\n");
    const out = json(runInit(root, "--routing", mode));
    assert.equal(out.files[PROVIDER], "created", mode);
    const text = read(root, PROVIDER);
    assert.equal(text, asset("I18nAppProvider.next.tsx.tmpl"));
    assert.ok(!text.includes("use client") && !text.includes("broadcast"));
    assert.match(text, /type Props = ComponentProps<typeof I18nProvider>;/);
    assert.match(text, /=> <I18nProvider \{\.\.\.props\} \/>;/);
    const steps = out.next.join("\n");
    assert.match(steps, /<I18nAppProvider \{\.\.\.i18n\}>.*@providers\/I18nAppProvider/);
    assert.ok(!steps.includes("<I18nProvider {...i18n}>"));
    assert.match(steps, /alias @providers\/\* → src\/providers\/\*/);
  }
});

const BC_CMD = "add-broadcast-channel";
const emptyHome = () => fs.mkdtempSync(path.join(os.tmpdir(), "i18n-home-"));
const runBc = (root, home, ...args) => spawnSync("node", [SCRIPT, BC_CMD, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, HOME: home }, encoding: "utf8" });
const bcOut = (result) => JSON.parse(result.stdout || result.stderr);

function bcApp(kind, { web = true, skill = true, webConfig = true, home = emptyHome() } = {}) {
  const root = project(null);
  const deps = { ...(kind === "vite" ? VITE : NEXT), ...(web ? { "@haui-ju/web": "1.0.0" } : {}) };
  pkg(root, deps);
  if (kind !== "vite") write(root, "src/app/layout.tsx", "export default () => null;\n");
  assert.equal(runInit(root, ...(kind === "vite" ? [] : ["--routing", kind])).status, 0);
  if (skill) write(root, ".claude/skills/deck-front-web/SKILL.md", "---\nname: deck-front-web\n---\n");
  if (webConfig) write(root, "src/web/broadcast-channel/config.ts", "export {};\n");
  return { root, home };
}

const GUIDE_PACKAGE = [
  "Falta el paquete @haui-ju/web en esta app. Para sincronizar el idioma entre pestañas ejecuta, en orden:",
  "  1. /deck-core-add web (instala el paquete @haui-ju/web)",
  "  2. npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y (instala la skill deck-front-web)",
  "  3. /deck-front-web init broadcast-channel (crea y carga la config de broadcast-channel)",
  "Luego vuelve a ejecutar /deck-front-i18n add-broadcast-channel.",
];

test("add-broadcast-channel: falta @haui-ju/web -> guía fija con los 3 pasos y no cambia nada", () => {
  const { root, home } = bcApp("cookie", { web: false, skill: false, webConfig: false });
  const provider = read(root, PROVIDER);
  const result = runBc(root, home);
  assert.equal(result.status, 1);
  assert.deepEqual(bcOut(result).guide, GUIDE_PACKAGE);
  assert.equal(read(root, PROVIDER), provider);
});

test("add-broadcast-channel: falta la skill -> guía fija desde el paso 2; la skill en ~/.claude/skills también vale", () => {
  const { root, home } = bcApp("cookie", { skill: false, webConfig: false });
  const result = runBc(root, home);
  assert.equal(result.status, 1);
  assert.deepEqual(bcOut(result).guide, [
    "Falta instalar la skill deck-front-web. Para sincronizar el idioma entre pestañas ejecuta, en orden:",
    GUIDE_PACKAGE[2].replace("  2.", "  1."),
    GUIDE_PACKAGE[3].replace("  3.", "  2."),
    GUIDE_PACKAGE[4],
  ]);
  write(home, ".claude/skills/deck-front-web/SKILL.md", "---\nname: deck-front-web\n---\n");
  assert.equal(bcOut(runBc(root, home)).guide[0].startsWith("Falta la config de broadcast-channel"), true);
});

test("add-broadcast-channel: falta src/web/broadcast-channel/config.ts -> guía con el único paso que queda", () => {
  const { root, home } = bcApp("cookie", { webConfig: false });
  const result = runBc(root, home);
  assert.equal(result.status, 1);
  assert.deepEqual(bcOut(result).guide, [
    "Falta la config de broadcast-channel (src/web/broadcast-channel/config.ts). Para sincronizar el idioma entre pestañas ejecuta, en orden:",
    "  1. /deck-front-web init broadcast-channel (crea y carga la config de broadcast-channel)",
    GUIDE_PACKAGE[4],
  ]);
});

test("add-broadcast-channel: sin config.ts de i18n pide init y no escribe nada", () => {
  const root = project(null);
  pkg(root, { ...NEXT, "@haui-ju/web": "1.0.0" });
  const result = runBc(root, emptyHome());
  assert.equal(result.status, 1);
  assert.match(bcOut(result).errors[0], /config\.ts no existe.*\/deck-front-i18n init/);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("add-broadcast-channel en modo URL: texto fijo, exit 0 y no cambia nada (ni con los pasos sin cumplir)", () => {
  const { root, home } = bcApp("url", { web: false, skill: false, webConfig: false });
  const files = [PROVIDER, "src/i18n/config.ts"].map((file) => read(root, file));
  const result = runBc(root, home);
  assert.equal(result.status, 0, result.stderr);
  const out = bcOut(result);
  assert.equal(out.status, "url");
  assert.deepEqual(out.files, {});
  assert.deepEqual(out.notes, ["En modo URL no hay nada que conectar: cada pestaña sigue su URL (/es, /en), así que el idioma no se sincroniza entre pestañas y broadcast no cambia nada. No se modificó ningún archivo."]);
  assert.deepEqual([PROVIDER, "src/i18n/config.ts"].map((file) => read(root, file)), files);
});

test("add-broadcast-channel en Next (cookie): reescribe I18nAppProvider con broadcast y la segunda vez dice ya conectado", () => {
  const { root, home } = bcApp("cookie");
  const result = runBc(root, home);
  assert.equal(result.status, 0, result.stderr);
  const out = bcOut(result);
  assert.equal(out.status, "connected");
  assert.equal(out.files[PROVIDER], "updated");
  const text = read(root, PROVIDER);
  assert.equal(text, asset("I18nAppProvider.next.broadcast.tsx.tmpl"));
  assert.match(text, /^'use client';\n\nimport type \{ ComponentProps, FC \} from 'react';\nimport \{ Broadcast \} from '@haui-ju\/web\/broadcast-channel';/);
  assert.match(text, /type Props = Omit<ComponentProps<typeof I18nProvider>, 'broadcast'>;/);
  assert.match(text, /<I18nProvider \{\.\.\.props\} broadcast=\{Broadcast\} \/>/);
  const again = bcOut(runBc(root, home));
  assert.equal(again.status, "already");
  assert.equal(again.files[PROVIDER], "same");
  assert.deepEqual(again.notes, ["Ya conectado: i18n ya usa broadcast. No se modificó ningún archivo."]);
  assert.equal(read(root, PROVIDER), text);
});

test("add-broadcast-channel en Next con I18nAppProvider editado: se niega con las 4 ediciones y no lo toca", () => {
  const { root, home } = bcApp("cookie");
  const edited = `${read(root, PROVIDER)}\nexport const extra = 1;\n`;
  write(root, PROVIDER, edited);
  const result = runBc(root, home);
  assert.equal(result.status, 1);
  const errors = bcOut(result).errors;
  assert.equal(errors.length, 5);
  assert.match(errors[0], /src\/providers\/I18nAppProvider\.tsx no es la versión de init/);
  assert.match(errors[1], /'use client'; como primera línea/);
  assert.match(errors[2], /import \{ Broadcast \} from '@haui-ju\/web\/broadcast-channel';/);
  assert.match(errors[3], /Omit<ComponentProps<typeof I18nProvider>, 'broadcast'>/);
  assert.match(errors[4], /broadcast=\{Broadcast\}/);
  assert.equal(read(root, PROVIDER), edited);
});

test("add-broadcast-channel en Next sin I18nAppProvider lo crea con broadcast y avisa del layout", () => {
  const { root, home } = bcApp("cookie");
  fs.rmSync(path.join(root, PROVIDER));
  const out = bcOut(runBc(root, home));
  assert.equal(out.files[PROVIDER], "created");
  assert.match(out.notes[0], /<I18nAppProvider \{\.\.\.i18n\}>/);
  assert.equal(read(root, PROVIDER), asset("I18nAppProvider.next.broadcast.tsx.tmpl"));
});

test("add-broadcast-channel en Vite: agrega el import y broadcast: Broadcast a createI18n, y es idempotente", () => {
  const { root, home } = bcApp("vite");
  const result = runBc(root, home);
  assert.equal(result.status, 0, result.stderr);
  const out = bcOut(result);
  assert.equal(out.status, "connected");
  assert.equal(out.files["src/i18n/config.ts"], "updated");
  const config = read(root, "src/i18n/config.ts");
  assert.match(config, /import \{ loaders \} from '\.\/generated';\nimport \{ Broadcast \} from '@haui-ju\/web\/broadcast-channel';\n/);
  assert.match(config, /persist: \{ storage: 'cookie', save: saveLocale \},\n {2}broadcast: Broadcast,\n\}\);\n$/);
  assert.equal(read(root, PROVIDER), asset("I18nAppProvider.react.tsx.tmpl"));
  const again = bcOut(runBc(root, home));
  assert.equal(again.status, "already");
  assert.equal(again.files["src/i18n/config.ts"], "same");
  assert.equal(read(root, "src/i18n/config.ts"), config);
});

test("add-broadcast-channel en Vite: agrega la coma que falta, conserva el resto y completa un import ya puesto", () => {
  const { root, home } = bcApp("vite");
  write(root, "src/i18n/config.ts", "import { createI18n } from '@haui-ju/i18n';\nimport { loaders } from './generated';\n\nexport const i18n = createI18n({\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n  loaders\n});\n");
  assert.equal(runBc(root, home).status, 0);
  assert.equal(read(root, "src/i18n/config.ts"), "import { createI18n } from '@haui-ju/i18n';\nimport { loaders } from './generated';\nimport { Broadcast } from '@haui-ju/web/broadcast-channel';\n\nexport const i18n = createI18n({\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n  loaders,\n  broadcast: Broadcast,\n});\n");
  write(root, "src/i18n/config.ts", "import { createI18n } from '@haui-ju/i18n';\nimport { Broadcast } from '@haui-ju/web/broadcast-channel';\n\nexport const i18n = createI18n({\n  locales: ['es'] as const, // { no cierra\n  defaultLocale: 'es',\n  label: '}',\n});\n");
  assert.equal(runBc(root, home).status, 0);
  assert.match(read(root, "src/i18n/config.ts"), /label: '\}',\n {2}broadcast: Broadcast,\n\}\);\n$/);
  assert.equal(read(root, "src/i18n/config.ts").match(/@haui-ju\/web\/broadcast-channel/g).length, 1);
});

test("add-broadcast-channel en Vite: si no encuentra createI18n({ o ya hay otra opción broadcast, se niega con las 2 ediciones", () => {
  const { root, home } = bcApp("vite");
  for (const body of ["export const i18n = build();\n// createI18n\n", "export const i18n = createI18n({\n  broadcast: mine,\n});\n"]) {
    const text = `import { createI18n } from '@haui-ju/i18n';\n${body}`;
    write(root, "src/i18n/config.ts", text);
    const result = runBc(root, home);
    assert.equal(result.status, 1);
    const errors = bcOut(result).errors;
    assert.equal(errors.length, 3);
    assert.match(errors[0], /No se encontró la llamada createI18n\(\{ \.\.\. \}\) en src\/i18n\/config\.ts/);
    assert.equal(errors[1], "  1. Agrega el import: import { Broadcast } from '@haui-ju/web/broadcast-channel';");
    assert.equal(errors[2], "  2. Agrega la opción a createI18n: broadcast: Broadcast,");
    assert.equal(read(root, "src/i18n/config.ts"), text);
  }
});

test("add-broadcast-channel en Turborepo: --app elige la app y cada una usa su package.json, sus archivos y el proyecto para la skill", () => {
  const root = turbo();
  const home = emptyHome();
  assert.equal(run(root, "init", "--app", "web", "--routing", "cookie").status, 0);
  assert.equal(run(root, "init", "--app", "docs").status, 0);
  const bc = (...args) => spawnSync("node", [SCRIPT, BC_CMD, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: "", HOME: home }, encoding: "utf8" });
  assert.match(bc().stderr, /No se sabe en qué app trabajar/);
  assert.deepEqual(bcOut(bc("--app", "web")).guide, [
    GUIDE_PACKAGE[0],
    "  1. /deck-core-add web --app web (instala el paquete @haui-ju/web)",
    GUIDE_PACKAGE[2],
    "  3. /deck-front-web init broadcast-channel --app web (crea y carga la config de broadcast-channel)",
    "Luego vuelve a ejecutar /deck-front-i18n add-broadcast-channel --app web.",
  ]);
  pkg(root, { ...NEXT, "@haui-ju/web": "1.0.0" }, "apps/web");
  pkg(root, { ...VITE, "@haui-ju/web": "1.0.0" }, "apps/docs");
  assert.equal(bcOut(bc("--app", "web")).guide[0].startsWith("Falta instalar la skill"), true);
  write(root, ".claude/skills/deck-front-web/SKILL.md", "---\nname: deck-front-web\n---\n");
  write(root, "apps/web/src/web/broadcast-channel/config.ts", "export {};\n");
  const web = bc("--app", "web");
  assert.equal(web.status, 0, web.stderr);
  assert.equal(bcOut(web).files["src/providers/I18nAppProvider.tsx"], "updated");
  assert.match(read(root, "apps/web/src/providers/I18nAppProvider.tsx"), /broadcast=\{Broadcast\}/);
  assert.equal(bcOut(bc("--app", "docs")).guide[0].startsWith("Falta la config de broadcast-channel"), true);
  write(root, "apps/docs/src/web/broadcast-channel/config.ts", "export {};\n");
  const docs = spawnSync("node", [SCRIPT, BC_CMD], { cwd: path.join(root, "apps/docs"), env: { ...process.env, CLAUDE_PROJECT_DIR: "", HOME: home }, encoding: "utf8" });
  assert.equal(docs.status, 0, docs.stderr);
  assert.match(read(root, "apps/docs/src/i18n/config.ts"), /broadcast: Broadcast,/);
});

// ---- Endurecimiento (F4.76) ----

const okWith = (result, pattern) => {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const out = json(result);
  assert.equal(out.ok, false);
  assert.ok(out.nota, "el error JSON trae nota");
  if (pattern) assert.match((out.errors ?? []).join(" "), pattern);
  return out;
};

test("F4.76-1 apply: un ámbito fuera del proyecto o no registrado se rechaza y no escribe", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-esc-"));
  const root = path.join(base, "app");
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml());
  write(root, "src/i18n/config.ts", configTs({ locales: ["es", "en"], main: "es" }));
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  write(base, "outside/es.locale.ts", "export default { a: 'x' } as const;\n");
  write(root, "src/other/es.locale.ts", "export default { a: 'x' } as const;\n");
  const result = applyJson(root, { "../outside": { en: { a: "y" } }, "src/other": { en: { a: "y" } }, "src/views/../views/products/i18n": { en: EN } });
  const out = okWith(result, /no es un ámbito de diccionarios/);
  assert.equal(out.errors.length, 3);
  assert.ok(!fs.existsSync(path.join(base, "outside/en.locale.ts")));
  assert.ok(!fs.existsSync(path.join(root, "src/other/en.locale.ts")));
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("F4.76-2 readLocaleFile no ejecuta código: un diccionario con código falla con archivo y línea", () => {
  const root = project();
  const marker = path.join(root, "pwned.txt");
  write(root, `${SCOPE}/es.locale.ts`, `export default {\n  title: 'Hola',\n  evil: this.constructor.constructor('return process')().mainModule,\n} as const;\n`);
  const text = `export default {\n  title: 'Hola',\n  x: (() => { require('fs').writeFileSync(${JSON.stringify(marker)}, '1'); return 'a'; })(),\n} as const;\n`;
  for (const body of [fs.readFileSync(path.join(root, SCOPE, "es.locale.ts"), "utf8"), text]) {
    write(root, `${SCOPE}/es.locale.ts`, body);
    const out = okWith(run(root, "status"), /es\.locale\.ts:3:/);
    assert.ok(out.errors[0].includes("es.locale.ts"));
  }
  assert.ok(!fs.existsSync(marker));
  const tmpl = "export default {\n  title: `Hola ${name}`,\n} as const;\n";
  write(root, `${SCOPE}/es.locale.ts`, tmpl);
  okWith(run(root, "status"), /es\.locale\.ts:2:.*\$\{\}/);
});

test("F4.76-2 el lector acepta literales: comentarios, comas finales, claves con o sin comillas, as const dentro de textos, satisfies", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, [
    "import type { Translation } from '@haui-ju/i18n';",
    "// comentario",
    "export default {",
    "  /* bloque */ title: 'Lee as const aquí',",
    '  "quoted-key": "a \\"b\\" \\u00e9",',
    "  tpl: `línea 1\nlínea 2`,",
        "  items: { '=0': 'Nada', other: '{value} x', },",
    "} as const satisfies Translation<typeof es>;",
  ].join("\n"));
  const statusRun = run(root, "status");
  assert.equal(statusRun.status, 0, statusRun.stdout + statusRun.stderr);
  const items = json(statusRun).items;
  assert.deepEqual(items[0].pending ? Object.keys(items[0].pending) : [], ["title", "quoted-key", "tpl", "items"]);
  assert.equal(items[0].pending.title, "Lee as const aquí");
  assert.equal(items[0].pending["quoted-key"], 'a "b" é');
  assert.equal(items[0].pending.tpl, "línea 1\nlínea 2");
  write(root, `${SCOPE}/es.locale.ts`, "export default { a: 'x' } as const;\nconsole.log(1);\n");
  okWith(run(root, "status"), /es\.locale\.ts:2:/);
  write(root, `${SCOPE}/es.locale.ts`, "export default { a: 3, b: true, c: null };\n");
  okWith(run(root, "status"), /es\.locale\.ts: "a" debe ser un texto/);
});

const bcVite = (config) => {
  const { root, home } = bcApp("vite");
  write(root, "src/i18n/config.ts", config);
  return { root, home };
};

test("F4.76-3 add-broadcast-channel ignora createI18n e import dentro de comentarios", () => {
  const onlyComment = "// export const i18n = createI18n({\n//   locales: ['es'],\n// });\nexport const i18n = build();\n";
  const a = bcVite(onlyComment);
  const failed = runBc(a.root, a.home);
  assert.equal(failed.status, 1);
  assert.match(bcOut(failed).errors.join("\n"), /No se encontró la llamada createI18n/);
  assert.equal(read(a.root, "src/i18n/config.ts"), onlyComment);
  const commentImport = "import { createI18n } from '@haui-ju/i18n';\n// import { Broadcast } from '@haui-ju/web/broadcast-channel';\n\nexport const i18n = createI18n({\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n});\n";
  const b = bcVite(commentImport);
  const done = runBc(b.root, b.home);
  assert.equal(done.status, 0, done.stderr);
  assert.equal(bcOut(done).status, "connected");
  const text = read(b.root, "src/i18n/config.ts");
  assert.match(text, /^import \{ Broadcast \} from '@haui-ju\/web\/broadcast-channel';$/m);
  assert.match(text, /\n  broadcast: Broadcast,\n/);
  const trailing = "import { createI18n } from '@haui-ju/i18n';\nexport const i18n = createI18n({\n  locales: ['es'] as const, // solo es\n  defaultLocale: 'es' // principal\n});\n";
  const c = bcVite(trailing);
  assert.equal(runBc(c.root, c.home).status, 0);
  assert.match(read(c.root, "src/i18n/config.ts"), /defaultLocale: 'es', \/\/ principal\n  broadcast: Broadcast,/);
});

test("F4.76-3 un comentario con routing: no fuerza el modo URL (add-broadcast-channel ni init)", () => {
  const config = "import { createI18n } from '@haui-ju/i18n';\n// routing: { url: lang } (pendiente)\nexport const note = 'routing: x';\nexport const i18n = createI18n({\n  locales: ['es'] as const,\n  defaultLocale: 'es',\n});\n";
  const { root, home } = bcVite(config);
  const out = bcOut(runBc(root, home));
  assert.equal(out.routing, "vite");
  assert.equal(out.status, "connected");
  const other = project(null);
  pkg(other, VITE);
  write(other, "src/i18n/config.ts", config);
  const init = runInit(other, "--locales", "es", "--routing", "cookie");
  assert.doesNotMatch(init.stdout + init.stderr, /modo url/);
});

test("F4.76-4 tidy respalda el diccionario de un idioma que sale del config antes de borrarlo", () => {
  const root = synced();
  const file = path.join(root, SCOPE, "en.locale.ts");
  const edited = `${fs.readFileSync(file, "utf8")}// edición a mano\n`;
  fs.writeFileSync(file, edited);
  setConfig(root, { locales: ["es"], main: "es" });
  const out = json(run(root, "tidy"));
  assert.ok(!fs.existsSync(file));
  assert.equal(out.backedUp.length, 1);
  assert.equal(out.backedUp[0].file, `${SCOPE}/en.locale.ts`);
  assert.match(out.backedUp[0].backup, new RegExp(`^\\.haui-deck/i18n/removed/[^/]+/${SCOPE}/en\\.locale\\.ts$`));
  assert.equal(fs.readFileSync(path.join(root, out.backedUp[0].backup), "utf8"), edited);
  assert.ok(!out.backedUp.some((item) => item.file.includes("bundle")));
});

test("F4.76-5 las guías fijas de Turborepo llevan --app en cada comando", () => {
  const root = turbo();
  const home = emptyHome();
  const init = json(run(root, "init", "--app", "web", "--routing", "cookie"));
  assert.equal(init.app, "web");
  assert.ok(init.next.some((step) => step.includes("/deck-core-add i18n --app web")));
  const bc = (...args) => spawnSync("node", [SCRIPT, BC_CMD, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: "", HOME: home }, encoding: "utf8" });
  pkg(root, { ...NEXT, "@haui-ju/web": "1.0.0" }, "apps/web");
  write(root, ".claude/skills/deck-front-web/SKILL.md", "---\nname: deck-front-web\n---\n");
  const guide = bcOut(bc("--app", "web")).guide.join("\n");
  assert.match(guide, /\/deck-front-web init broadcast-channel --app web /);
  assert.match(guide, /\/deck-front-i18n add-broadcast-channel --app web\.$/);
  const check = json(run(root, "check", "--app", "web"));
  assert.ok(check.warnings.some((w) => w.includes("/deck-core-add i18n --app web")));
});

test("F4.76-6 apply valida la estructura con errores JSON y no escribe nada", () => {
  const root = synced();
  const before = read(root, `${SCOPE}/en.locale.ts`);
  for (const data of [{ [SCOPE]: { en: null } }, { [SCOPE]: "x" }, { [SCOPE]: { en: [] } }, "x", null, []]) {
    const out = okWith(applyJson(root, data));
    assert.ok(out.errors.length);
    assert.doesNotMatch(JSON.stringify(out), /Cannot use/);
  }
  assert.equal(read(root, `${SCOPE}/en.locale.ts`), before);
});

test("F4.76-6 apply con un error de escritura informa lo escrito y deja el lock al día", () => {
  if (process.getuid?.() === 0) return;
  const root = project({ locales: ["es", "en"], main: "es" });
  const second = "src/views/billing/i18n";
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  write(root, `${second}/es.locale.ts`, "export default { pay: 'Pagar' } as const;\n");
  fs.chmodSync(path.join(root, second), 0o555);
  try {
    const out = okWith(applyJson(root, { [SCOPE]: { en: EN }, [second]: { en: { pay: "Pay" } } }), /No se pudo escribir/);
    assert.equal(out.written[0], `${SCOPE}/en.locale.ts`);
    assert.ok(!out.written.includes(`${second}/en.locale.ts`));
    assert.ok(fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
    const lock = fs.readdirSync(path.join(root, ".haui-deck/i18n")).filter((n) => n.endsWith(".lock.json"));
    assert.equal(lock.length, 1);
    fs.chmodSync(path.join(root, second), 0o755);
    const status = json(run(root, "status")).items;
    assert.deepEqual(Object.keys(status.find((i) => i.scope === SCOPE).retranslate), []);
    assert.deepEqual(Object.keys(status.find((i) => i.scope === second).pending), ["pay"]);
  } finally {
    fs.chmodSync(path.join(root, second), 0o755);
  }
});

test("F4.76-7 generated.ts: identificadores únicos y carpetas que no se pueden importar se rechazan", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  write(root, "src/views/foo-bar/i18n/es.locale.ts", "export default { a: 'A' } as const;\n");
  write(root, "src/views/foo_bar/i18n/es.locale.ts", "export default { a: 'B' } as const;\n");
  assert.equal(run(root, "generate").status, 0);
  const generated = read(root, "src/i18n/generated.ts");
  const names = [...generated.matchAll(/^import (\w+) from/gm)].map((m) => m[1]);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.includes("es_foo_bar") && names.includes("es_foo_bar_2"));
  for (const bad of ["it's x", "a';process.exit(1);"]) {
    const dirty = project();
    write(dirty, `src/views/${bad}/i18n/es.locale.ts`, "export default { a: 'A' } as const;\n");
    const out = okWith(run(dirty, "generate"), /no se puede importar de forma segura/);
    assert.ok(out.errors[0].includes(bad));
    assert.ok(!fs.existsSync(path.join(dirty, "src/i18n/generated.ts")));
    okWith(run(dirty, "check"), /no se puede importar de forma segura/);
  }
});

test("F4.76-8 init solo pide instalar @haui-ju/i18n si falta y da /deck-core-add i18n; sync/check/status avisan", () => {
  const missing = project(null);
  pkg(missing, VITE);
  const steps = json(runInit(missing, "--locales", "es,en")).next.join("\n");
  assert.match(steps, /\/deck-core-add i18n /);
  assert.doesNotMatch(steps, /pnpm add/);
  const installed = project(null);
  pkg(installed, { ...VITE, "@haui-ju/i18n": "1.0.0" });
  assert.doesNotMatch(json(runInit(installed, "--locales", "es,en")).next.join("\n"), /Instala el paquete|deck-core-add i18n/);
  for (const command of ["check", "status"]) {
    const warn = json(run(missing, command)).warnings;
    assert.equal(warn.length, 1);
    assert.match(warn[0], /@haui-ju\/i18n.*\/deck-core-add i18n/);
    assert.equal(json(run(installed, command)).warnings, undefined);
  }
});

test("F4.76-9 argumentos inválidos: JSON con uso; package.json null es un error JSON", () => {
  const root = project();
  pkg(root, VITE);
  for (const args of [["init", "--locales"], ["init", "--bogus"], ["check", "--app"], ["init", "--locales", "--default", "es"], ["nada"], []]) {
    const out = okWith(run(root, ...args));
    assert.ok(out.uso, args.join(" "));
  }
  okWith(run(root, "apply"), /archivo/);
  write(root, "package.json", "null");
  okWith(runInit(root, "--locales", "es,en"), /package\.json/);
  okWith(run(root, "add-broadcast-channel"), /package\.json/);
});

test("F4.76-10 init en Turborepo informa la app", () => {
  const root = turbo();
  assert.equal(json(run(root, "init", "--app", "docs")).app, "docs");
  assert.equal(json(runIn(root, "apps/web", "init", "--routing", "cookie")).app, "web");
});

test("F4.76-11 check/status con rutas inválidas informan el error real del config", () => {
  for (const paths of [{ src: "../fuera" }, { src: "/abs" }]) {
    const root = project();
    fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml({}, paths));
    for (const command of ["check", "status"]) {
      const out = okWith(run(root, command), /paths\.src/);
      assert.doesNotMatch(out.errors.join(" "), /ejecuta \/deck-front-i18n init/);
    }
  }
  const missingKeys = project();
  fs.writeFileSync(path.join(missingKeys, ".haui-deck/config.yaml"), "version: 1\npaths:\n  approved: true\n  src: src\n");
  okWith(run(missingKeys, "check"), /Faltan rutas/);
});

test("F4.76-12 todos los fallos del script son JSON con nota", () => {
  const root = project();
  pkg(root, { lodash: "1.0.0" });
  okWith(runInit(root, "--locales", "es,en"), /No se detectó el tipo de app/);
  const next = project(null);
  pkg(next, NEXT);
  okWith(runInit(next, "--routing", "both"), /--routing debe ser cookie o url/);
  okWith(runInit(next), /--routing cookie/);
  const noSrc = project(null);
  pkg(noSrc, NEXT);
  write(noSrc, "app/page.tsx", "export default () => null;\n");
  okWith(run(noSrc, "check"), /no tiene src\//);
  const synced1 = synced();
  okWith(run(synced1, "apply", path.join(synced1, "no-existe.json")), /No se pudo leer/);
  fs.writeFileSync(path.join(synced1, "malo.json"), "{");
  okWith(run(synced1, "apply", path.join(synced1, "malo.json")), /No se pudo leer/);
});

// ---- Ronda 2 (F4.84) ----

/** Mueve el proyecto a `<caja>/app` y crea `<caja>/outside`: todo lo que un enlace simbólico pueda tocar queda dentro de la caja temporal de la prueba. */
function boxed(root) {
  const box = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-box-"));
  const moved = path.join(box, "app");
  fs.renameSync(root, moved);
  fs.mkdirSync(path.join(box, "outside"));
  return { root: moved, outside: path.join(box, "outside") };
}

const refused = (result) => okWith(result, /enlace simbólico/);

test("F4.84-1 apply no escribe sobre un <idioma>.locale.ts que es un enlace simbólico hacia fuera", () => {
  const { root, outside } = boxed(synced());
  const target = path.join(outside, "en.ts");
  const ORIGINAL = "export default { title: 'Original' } as const;\n";
  fs.writeFileSync(target, ORIGINAL);
  fs.rmSync(path.join(root, SCOPE, "en.locale.ts"));
  fs.symlinkSync(target, path.join(root, SCOPE, "en.locale.ts"));
  refused(applyJson(root, { [SCOPE]: { en: EN } }));
  assert.equal(fs.readFileSync(target, "utf8"), ORIGINAL);
});

test("F4.84-1 generate no escribe sobre un generated.ts que es un enlace simbólico hacia fuera", () => {
  const { root, outside } = boxed(synced());
  const target = path.join(outside, "gen.ts");
  fs.writeFileSync(target, "ORIGINAL");
  fs.rmSync(path.join(root, "src/i18n/generated.ts"));
  fs.symlinkSync(target, path.join(root, "src/i18n/generated.ts"));
  refused(run(root, "generate"));
  assert.equal(fs.readFileSync(target, "utf8"), "ORIGINAL");
});

test("F4.84-1 apply no escribe locks por un .haui-deck/i18n que es un enlace simbólico, ni toca los diccionarios", () => {
  const root0 = project();
  write(root0, `${SCOPE}/es.locale.ts`, MAIN);
  const { root, outside } = boxed(root0);
  fs.mkdirSync(path.join(outside, "locks"));
  fs.symlinkSync(path.join(outside, "locks"), path.join(root, ".haui-deck/i18n"));
  refused(applyJson(root, { [SCOPE]: { en: EN } }));
  assert.deepEqual(fs.readdirSync(path.join(outside, "locks")), []);
  assert.ok(!fs.existsSync(path.join(root, SCOPE, "en.locale.ts")));
});

test("F4.84-1 tidy no copia respaldos por un removed que es un enlace simbólico y deja el archivo sin borrar", () => {
  const { root, outside } = boxed(synced());
  write(root, `${SCOPE}/fr.locale.ts`, "export default { title: 'Produits' } as const;\n");
  fs.mkdirSync(path.join(outside, "out"));
  fs.symlinkSync("../../../outside/out", path.join(root, ".haui-deck/i18n/removed"));
  refused(run(root, "tidy"));
  assert.deepEqual(fs.readdirSync(path.join(outside, "out")), []);
  assert.ok(fs.existsSync(path.join(root, SCOPE, "fr.locale.ts")));
});

test("F4.84-1 una carpeta enlazada que apunta dentro del proyecto sigue permitida", () => {
  const { root } = boxed(synced());
  fs.mkdirSync(path.join(root, "real"));
  fs.rmSync(path.join(root, "src/i18n/bundles"), { recursive: true, force: true });
  fs.symlinkSync(path.join(root, "real"), path.join(root, "src/i18n/bundles"));
  assert.equal(run(root, "generate").status, 0);
  assert.ok(fs.existsSync(path.join(root, "real/en.bundle.ts")));
});

const BC_NESTED = "export const i18n = createI18n({\n  label: `a${ `}` }b`,\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n});\n";

test("F4.84-2 add-broadcast-channel entiende plantillas anidadas y el resultado queda balanceado", () => {
  const { root, home } = bcApp("vite");
  write(root, "src/i18n/config.ts", `import { createI18n } from '@haui-ju/i18n';\n\n${BC_NESTED}`);
  const out = bcOut(runBc(root, home));
  assert.equal(out.status, "connected");
  assert.equal(read(root, "src/i18n/config.ts"), `import { createI18n } from '@haui-ju/i18n';\nimport { Broadcast } from '@haui-ju/web/broadcast-channel';\n\n${BC_NESTED.replace("  defaultLocale: 'es',\n", "  defaultLocale: 'es',\n  broadcast: Broadcast,\n")}`);
});

test("F4.84-2 add-broadcast-channel rechaza un config que no se puede leer con seguridad (plantilla sin cerrar)", () => {
  const { root, home } = bcApp("vite");
  const broken = "import { createI18n } from '@haui-ju/i18n';\n\nexport const i18n = createI18n({\n  label: `a${ {,\n  locales: ['es'] as const,\n  defaultLocale: 'es',\n});\n";
  write(root, "src/i18n/config.ts", broken);
  const result = runBc(root, home);
  assert.equal(result.status, 1);
  assert.match(bcOut(result).errors[0], /No se encontró la llamada createI18n/);
  assert.equal(read(root, "src/i18n/config.ts"), broken);
});

test("F4.84-3 locales y defaultLocale se leen del createI18n, no de un señuelo anterior", () => {
  const root = project(null);
  write(root, "src/i18n/config.ts", "const DECOY = { locales: ['fr', 'de'], defaultLocale: 'fr' };\nconst NOTE = \"locales: ['zz'] defaultLocale: 'zz'\";\n// locales: ['yy'], defaultLocale: 'yy'\nexport const i18n = createI18n({\n  persist: { locales: ['xx'], defaultLocale: 'xx' },\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n});\n");
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  assert.deepEqual(json(run(root, "check")).config.locales, ["es", "en"]);
  assert.equal(json(run(root, "check")).config.main, "es");
  assert.equal(run(root, "generate").status, 0);
  assert.ok(fs.existsSync(path.join(root, "src/i18n/bundles/en.bundle.ts")));
  assert.ok(!fs.existsSync(path.join(root, "src/i18n/bundles/fr.bundle.ts")));
});

test("F4.84-3 proxy.ts se reescribe solo en el createI18nProxy, no en un señuelo anterior", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, MAIN);
  const decoy = "const DECOY = { locales: ['zz'], defaultLocale: 'zz' };\n";
  write(root, "src/proxy.ts", `${decoy}export const proxy = createI18nProxy({\n  locales: ['es'],\n  defaultLocale: 'es',\n  persist: 'cookie',\n});\n`);
  assert.equal(run(root, "generate").status, 0);
  const proxy = read(root, "src/proxy.ts");
  assert.ok(proxy.startsWith(decoy), proxy);
  assert.match(proxy, /locales: \['es', 'en'\],\n  defaultLocale: 'es',/);
});

test("F4.84-4 las claves de Object.prototype son claves normales: salen pendientes y apply las escribe", () => {
  const root = project();
  const names = ["constructor", "toString", "valueOf", "hasOwnProperty"];
  write(root, `${SCOPE}/es.locale.ts`, `export default {\n${names.map((n) => `  ${n}: 'T-${n}',`).join("\n")}\n} as const;\n`);
  const item = json(run(root, "status")).items[0];
  assert.deepEqual(Object.keys(item.pending), names);
  assert.deepEqual(Object.keys(item.retranslate), []);
  const en = Object.fromEntries(names.map((n) => [n, `E-${n}`]));
  assert.equal(applyJson(root, { [SCOPE]: { en } }).status, 0);
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].pending), []);
  assert.equal(run(root, "check").status, 0);
  assert.equal(run(root, "adopt").status, 0);
  assert.match(read(root, `${SCOPE}/en.locale.ts`), /constructor: 'E-constructor'/);
});

test("F4.84-4 una clave \"__proto__\" en el diccionario se rechaza con un error claro, no desaparece", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, "export default {\n  title: 'Hola',\n  \"__proto__\": 'x',\n} as const;\n");
  const out = okWith(run(root, "status"), /__proto__/);
  assert.match(out.errors[0], /es\.locale\.ts:3/);
  okWith(applyJson(root, { [SCOPE]: { en: { title: "Hi" } } }), /__proto__/);
});

test("F4.84-4 una carpeta de ámbito llamada __proto__ genera una clave que no fija el prototipo", () => {
  const root = project();
  write(root, "src/views/__proto__/i18n/es.locale.ts", "export default { title: 'Hola' } as const;\n");
  assert.equal(applyJson(root, { "src/views/__proto__/i18n": { en: { title: "Hi" } } }).status, 0);
  const generated = read(root, "src/i18n/generated.ts");
  assert.match(generated, /\['__proto__'\]: es___proto__,/);
  assert.doesNotMatch(generated, /^\s+__proto__:/m);
  assert.match(read(root, "src/i18n/bundles/en.bundle.ts"), /\['__proto__'\]: en___proto__,/);
});

test("F4.84-5 dos carpetas con el mismo prefijo se rechazan nombrándolas, y check no dice generated: ok", () => {
  for (const [a, b, prefix] of [["src/components/Home/i18n", "src/views/home/i18n", "home"], ["src/views/a.b/i18n", "src/views/a/b/i18n", "a.b"]]) {
    const root = project({ locales: ["es"], main: "es" });
    write(root, `${a}/es.locale.ts`, "export default { title: 'Hola' } as const;\n");
    write(root, `${b}/es.locale.ts`, "export default { title: 'Hola' } as const;\n");
    for (const command of ["check", "generate", "status"]) {
      const out = okWith(run(root, command), new RegExp(`mismo prefijo "${prefix.replace(".", "\\.")}"`));
      assert.ok(out.errors[0].includes(a) && out.errors[0].includes(b), out.errors[0]);
    }
    assert.ok(!fs.existsSync(path.join(root, "src/i18n/generated.ts")));
  }
});

test("F4.84-6 un routing anidado no cambia el modo: solo cuenta el primer nivel del config", () => {
  const { root, home } = bcApp("vite");
  write(root, "src/i18n/config.ts", "import { createI18n } from '@haui-ju/i18n';\n\nexport const i18n = createI18n({\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n  persist: { routing: 'x', storage: 'cookie' },\n});\n");
  const out = bcOut(runBc(root, home));
  assert.equal(out.routing, "vite");
  assert.equal(out.status, "connected");
  const url = bcApp("vite");
  write(url.root, "src/i18n/config.ts", "import { createI18n } from '@haui-ju/i18n';\n\nexport const i18n = createI18n({\n  locales: ['es', 'en'] as const,\n  defaultLocale: 'es',\n  routing: { url: lang },\n});\n");
  assert.equal(bcOut(runBc(url.root, url.home)).status, "url");
});

test("F4.84-7 un diccionario con miles de niveles da un error con archivo y línea, no un RangeError", () => {
  for (const [open, close] of [["{a:", "}"], ["[", "]"]]) {
    const root = project();
    write(root, `${SCOPE}/es.locale.ts`, `export default {\n  a: ${open.repeat(6000)}'x'${close.repeat(6000)},\n};\n`);
    const out = okWith(run(root, "check"), /anidado a más de 200 niveles/);
    assert.match(out.errors[0], /es\.locale\.ts:2:/);
    assert.doesNotMatch(out.errors.join(" "), /Maximum call stack/);
  }
});

test("F4.84-8 satisfies: se lee el tipo completo y después solo puede haber espacios, comentarios o ;", () => {
  const dict = (tail) => `export default {a:"x"} ${tail}`;
  const accepted = [
    "satisfies Foo<{a:\";\"}>;\n",
    "satisfies Foo\n",
    "as const satisfies Translation<typeof es> /* fin */ ;\n",
    "satisfies A | B;\n",
    "satisfies Foo<\n  { a: ';' }\n> // comentario\n",
    "satisfies ns.Foo[];",
  ];
  const rejected = ["satisfies Foo\nconsole.log(1)\n", "satisfies Foo; console.log(1)\n", "satisfies Foo Bar\n", "satisfies\n", "satisfies Foo<{a:\";\"}\n"];
  for (const tail of accepted) {
    const root = project();
    write(root, `${SCOPE}/es.locale.ts`, dict(tail));
    assert.equal(run(root, "status").status, 0, tail);
  }
  for (const tail of rejected) {
    const root = project();
    write(root, `${SCOPE}/es.locale.ts`, dict(tail));
    okWith(run(root, "status"), /es\.locale\.ts:\d+:/);
  }
});

test("F4.84-9 add-broadcast-channel conserva los saltos de línea CRLF de config.ts y del provider", () => {
  const { root, home } = bcApp("vite");
  const crlf = read(root, "src/i18n/config.ts").replaceAll("\n", "\r\n");
  write(root, "src/i18n/config.ts", crlf);
  assert.equal(bcOut(runBc(root, home)).status, "connected");
  const config = read(root, "src/i18n/config.ts");
  assert.ok(!/(?<!\r)\n/.test(config), JSON.stringify(config));
  assert.match(config, /broadcast: Broadcast,\r\n\}\);\r\n$/);
  assert.match(config, /from '\.\/generated';\r\nimport \{ Broadcast \}/);
  const next = bcApp("cookie");
  write(next.root, PROVIDER, read(next.root, PROVIDER).replaceAll("\n", "\r\n"));
  assert.equal(bcOut(runBc(next.root, next.home)).status, "connected");
  assert.ok(!/(?<!\r)\n/.test(read(next.root, PROVIDER)));
  assert.match(read(next.root, PROVIDER), /Broadcast/);
});

test("F4.84-10 las claves sin comillas pueden ser identificadores Unicode; getters y métodos se rechazan con un mensaje claro", () => {
  const root = project();
  write(root, `${SCOPE}/es.locale.ts`, "export default {\n  ñandú: 'x',\n  año: { one: 'a', other: 'b' },\n  𠮷: 'y',\n  $ok_1: 'z',\n} as const;\n");
  assert.deepEqual(Object.keys(json(run(root, "status")).items[0].pending), ["ñandú", "año", "𠮷", "$ok_1"]);
  for (const [body, message] of [["get foo() { return 'x'; }", /getter, un setter o un método/], ["foo() { return 'x'; }", /getter, un setter o un método/], ["foo", /propiedad abreviada/], ["async foo() {}", /getter, un setter o un método/]]) {
    write(root, `${SCOPE}/es.locale.ts`, `export default {\n  ${body},\n};\n`);
    okWith(run(root, "status"), message);
  }
});

const VITE_APP_TSCONFIG = '{\n  "compilerOptions": {},\n  "include": ["src"]\n}\n';
const VITE_SOLUTION = '{\n  "files": [],\n  "references": [\n    { "path": "./tsconfig.app.json" },\n    { "path": "./tsconfig.node.json" }\n  ]\n}\n';

test("F4.87-1 --write-next-config también apaga partialPrefetching (exige cacheComponents) y los textos de las salidas lo mencionan", () => {
  const root = project(null);
  pkg(root, NEXT);
  nextConfig(root, "cacheComponents: true,\n  partialPrefetching: true");
  const blocked = json(runInit(root, "--routing", "cookie"));
  assert.match(blocked.next.join("\n"), /partialPrefetching/);
  assert.match(read(root, "next.config.ts"), /partialPrefetching: true/);
  const result = runInit(root, "--routing", "cookie", "--write-next-config");
  assert.equal(result.status, 0, result.stderr);
  const text = read(root, "next.config.ts");
  assert.match(text, /cacheComponents: false/);
  assert.match(text, /partialPrefetching: false/);
  assert.ok(!/:\s*true/.test(text));
});

test("F4.87-2 React: con tsconfig.json de tipo solución el alias va en tsconfig.app.json, con el snippet exacto de paths y resolve.alias", () => {
  const root = project(null);
  pkg(root, VITE);
  write(root, "tsconfig.json", VITE_SOLUTION);
  write(root, "tsconfig.app.json", VITE_APP_TSCONFIG);
  write(root, "tsconfig.node.json", '{\n  "include": ["vite.config.ts"]\n}\n');
  const steps = json(runInit(root, "--locales", "es,en")).next.join("\n");
  assert.match(steps, /en tsconfig\.app\.json \(el tsconfig\.json de esta app es de tipo solución.*TS2307\) y en vite\.config\.ts/);
  assert.match(steps, /En tsconfig\.app\.json, dentro de compilerOptions:\n {4}"paths": \{\n {6}"@i18n\/\*": \["\.\/src\/i18n\/\*"\],\n {6}"@i18n-app\/\*": \["\.\/src\/i18n-app\/\*"\],\n {6}"@providers\/\*": \["\.\/src\/providers\/\*"\]\n {4}\}/);
  assert.match(steps, /resolve: \{\n {6}alias: \{\n {8}'@i18n': fileURLToPath\(new URL\('\.\/src\/i18n', import\.meta\.url\)\),\n {8}'@i18n-app': .*\n {8}'@providers': .*,\n {6}\},\n {4}\}/);
  assert.match(steps, /import \{ fileURLToPath \} from 'node:url'/);
});

test("F4.87-2 React: sin tsconfig de tipo solución el alias va en tsconfig.json; un tsconfig.json con comentarios también se detecta", () => {
  const plain = project(null);
  pkg(plain, VITE);
  write(plain, "tsconfig.json", '{\n  "compilerOptions": {},\n  "include": ["src"]\n}\n');
  const steps = json(runInit(plain, "--locales", "es,en")).next.join("\n");
  assert.match(steps, /en tsconfig\.json y en vite\.config\.ts/);
  assert.match(steps, /En tsconfig\.json, dentro de compilerOptions:/);
  assert.ok(!steps.includes("tipo solución"));
  const commented = project(null);
  pkg(commented, VITE);
  write(commented, "tsconfig.json", '// plantilla\n{\n  "files": [], /* solución */\n  "references": [{ "path": "./tsconfig.web.json" }]\n}\n');
  write(commented, "tsconfig.web.json", VITE_APP_TSCONFIG);
  assert.match(json(runInit(commented, "--locales", "es,en")).next.join("\n"), /En tsconfig\.web\.json, dentro de compilerOptions:/);
});

test("F4.87-3 en Turborepo todo comando de las guías lleva --app y la raíz sin --app da un comando exacto por app", () => {
  const root = turbo();
  const bcRoot = spawnSync("node", [SCRIPT, BC_CMD, "--app", "docs"], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: "", HOME: emptyHome() }, encoding: "utf8" });
  assert.equal(bcRoot.status, 1);
  const message = bcOut(bcRoot).errors[0];
  assert.match(message, /\/deck-front-i18n init --app docs y vuelve a ejecutar \/deck-front-i18n add-broadcast-channel --app docs/);
  const init = json(run(root, "init", "--app", "docs"));
  assert.ok(init.next.some((step) => step.startsWith("Ejecuta /deck-front-i18n --app docs (sync)")));
  assert.ok(!init.next.some((step) => /\/deck-front-i18n (?!.*--app)/.test(step)));
  const bare = run(root, "add-broadcast-channel");
  assert.equal(bare.status, 1);
  const text = json(bare).errors[0];
  assert.match(text, /No se sabe en qué app trabajar \(apps: web, docs\)/);
  assert.match(text, /\n {2}\/deck-front-i18n add-broadcast-channel --app web\n {2}\/deck-front-i18n add-broadcast-channel --app docs$/);
  const bareInit = json(run(root, "init", "--routing", "url")).errors[0];
  assert.match(bareInit, /\n {2}\/deck-front-i18n init --routing url --app web\n {2}\/deck-front-i18n init --routing url --app docs$/);
  assert.match(json(run(root, "check")).errors[0], /\n {2}\/deck-front-i18n check --app web\n/);
  const sync = json(run(root, "generate")).errors[0];
  assert.match(sync, /\/deck-front-i18n generate --app docs/);
  const noConfig = json(run(root, "check", "--app", "web")).errors[0];
  assert.match(noConfig, /\(ejecuta \/deck-front-i18n init --app web\)/);
});

test("F4.87-3 los conflictos de init en Turborepo llevan --app", () => {
  const root = turbo();
  assert.equal(run(root, "init", "--app", "docs", "--locales", "es,en").status, 0);
  const again = run(root, "init", "--app", "docs", "--locales", "es,fr");
  assert.equal(again.status, 1);
  assert.match(json(again).conflicts.join("\n"), /ejecuta \/deck-front-i18n --app docs/);
});

test("F4.87-4 plantillas que cumplen los tests de arquitectura: saveLocale con alias, un solo export de locale.map, provider con printWidth 100", () => {
  for (const mode of ["vite", "cookie", "url"]) {
    const root = project(null);
    pkg(root, mode === "vite" ? VITE : NEXT);
    write(root, "src/app/layout.tsx", "export default () => null;\n");
    const args = mode === "vite" ? ["--locales", "es,en"] : ["--routing", mode];
    assert.equal(runInit(root, ...args).status, 0, mode);
    const save = read(root, "src/i18n/actions/saveLocale.ts");
    assert.match(save, /import \{ LOCALE_MAP \} from '@i18n\/locale\.map';/, mode);
    assert.ok(!save.includes("'../") && !save.includes("'./"), mode);
    const map = read(root, "src/i18n/locale.map.ts");
    assert.deepEqual([...map.matchAll(/^export /gm)].length, 1, mode);
    assert.match(map, /^export const LOCALE_MAP: Record<Locale, \{ label: string; lang: string; dir: Direction \}> = \{$/m);
    assert.ok(!/mapLocale/.test(map) && !map.includes("interface"), mode);
  }
  for (const name of ["I18nAppProvider.react.tsx.tmpl", "I18nAppProvider.next.tsx.tmpl", "I18nAppProvider.next.broadcast.tsx.tmpl"]) {
    const long = asset(name).split("\n").filter((line) => line.length > 100);
    assert.deepEqual(long, [], name);
  }
});

test("F4.87-4 las plantillas pasan prettier --check con el .prettierrc del deck (si está instalado)", () => {
  const prettier = path.join(repo, "project/libs/node_modules/.bin/prettier");
  if (!fs.existsSync(prettier)) return console.log("  (prettier no instalado: se omite)");
  const root = project(null);
  pkg(root, VITE);
  assert.equal(runInit(root, "--locales", "es,en").status, 0);
  const rc = path.join(repo, "suit/front/deck-front-tooling/assets/files/.prettierrc");
  const files = ["src/providers/I18nAppProvider.tsx", "src/i18n/config.ts", "src/i18n/locale.map.ts", "src/i18n/actions/saveLocale.ts", "src/i18n/actions/resolveLocale.ts"];
  const checked = spawnSync(prettier, ["--config", rc, "--check", ...files], { cwd: root, encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
});
