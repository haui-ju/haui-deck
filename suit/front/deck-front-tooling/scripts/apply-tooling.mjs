#!/usr/bin/env node
/**
 * Copia assets/files/** al proyecto conservando rutas (el sufijo .tmpl se quita: así el
 * deck no contiene tests ni código que herramientas del proyecto recojan por error) y registra hashes en
 * .haui-deck/tooling.json. Un archivo editado a mano (hash distinto al
 * registrado) se omite salvo --force. Informa las dependencias de desarrollo
 * que el package.json aún no declara.
 *
 * En un Turborepo (`workspace` en .haui-deck/config.yaml) instala en cada app de `workspace.apps` (o solo en `--app <nombre>`);
 * el manifiesto único queda en la raíz con las rutas desde ella (`apps/web/tests/…`) y el resultado se agrupa por app.
 *
 * Exige las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo): /deck-core-init y luego /deck-core-init approve.
 *
 * Usage: node apply-tooling.mjs [projectRoot] [--force] [--app <nombre>]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertRealInside, readConfig, requireApproved, resolveApp, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };

const SOURCE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets/files");
const MANIFEST = path.join(".haui-deck", "tooling.json");
const REQUIRED_DEV_DEPS = ["oxlint", "prettier", "vitest", "oxc-parser", "typescript", "@types/node"];
const TEMPLATE_SUFFIX = ".tmpl";
const ALIASES = ["core", "store", "lib", "hooks", "components", "views"];
const APP_ALIASES = ALIASES.filter((name) => name !== "core");
const OXLINT_FILE = ".oxlintrc.json";

/** Lista completa de alias del estándar, un solo texto fijo. */
const ALIAS_LIST = "@core, @store, @lib, @hooks, @components, @views y, si usas esas carpetas, @i18n, @i18n-app, @web, @providers y @broadcast-state (en un Turborepo @core no va: el core es @repo/core)";

const pathsSnippet = (names) => `"paths": { ${names.map((n) => `"@${n}/*": ["./src/${n}/*"]`).join(", ")} }`;
const viteAliasSnippet = (names) => `resolve: { alias: { ${names.map((n) => `'@${n}': fileURLToPath(new URL('./src/${n}', import.meta.url))`).join(", ")} } }`;

const TURBO_WARNING = (names) => `Sin --app se instala en todas las apps del workspace (${names.join(", ")}). Una app que no usa el deck (p. ej. la docs de create-turbo) queda sin oxc-parser ni vitest y rompe el build de la raíz: para limitarlo ejecuta /deck-front-tooling --app <nombre> (una por vez), o quita la app de workspace.apps en .haui-deck/config.yaml. Las dependencias que falta a cada una están en missingByApp.`;

const OXLINT_NOTE = (deckFile) => `Ya existe ${OXLINT_FILE} (Vite 8 lo trae en su plantilla react-ts) y no es el del deck: no se tocó. Para combinarlos, copia las reglas de ${deckFile} a tu archivo; para reemplazarlo por el del deck, ejecuta /deck-front-tooling --force (pisa también cualquier otro archivo del tooling que hayas editado).`;

const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });
}

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

/** Comprueba, antes de escribir nada, que ningún destino de la app sale del proyecto por un enlace simbólico. */
function assertTargets(appRoot, projectRoot, sourceDir) {
  for (const rel of listFiles(sourceDir)) {
    const target = rel.endsWith(TEMPLATE_SUFFIX) ? rel.slice(0, -TEMPLATE_SUFFIX.length) : rel;
    assertRealInside(projectRoot, path.join(appRoot, target), `tooling: ${target}`);
  }
}

function installInto(appRoot, { manifest, prefix, force, sourceDir, projectRoot }) {
  const results = {};
  for (const rel of listFiles(sourceDir).sort()) {
    const next = fs.readFileSync(path.join(sourceDir, rel), "utf8");
    const target = rel.endsWith(TEMPLATE_SUFFIX) ? rel.slice(0, -TEMPLATE_SUFFIX.length) : rel;
    const dest = path.join(appRoot, target);
    const key = `${prefix}${target.split(path.sep).join("/")}`;
    const nextHash = hash(next);

    if (!fs.existsSync(dest)) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, next, "utf8");
      manifest[key] = nextHash;
      results[key] = "created";
      continue;
    }
    const currentHash = hash(fs.readFileSync(dest, "utf8"));
    if (currentHash === nextHash) {
      manifest[key] = nextHash;
      results[key] = "unchanged";
      continue;
    }
    if (manifest[key] !== currentHash && !force) {
      results[key] = "skipped";
      continue;
    }
    fs.writeFileSync(dest, next, "utf8");
    manifest[key] = nextHash;
    results[key] = "updated";
  }
  return results;
}

function usesSolutionStyle(appRoot) {
  const file = path.join(appRoot, "tsconfig.json");
  if (!fs.existsSync(file) || !fs.existsSync(path.join(appRoot, "tsconfig.app.json"))) return false;
  const text = fs.readFileSync(file, "utf8");
  return /"references"\s*:/.test(text) && !/"paths"\s*:/.test(text);
}

function aliasWarning(missingAliases, { solution }) {
  const list = missingAliases.map((n) => `@${n}/*`).join(", ");
  if (solution) {
    return `tsconfig.json es solution-style (solo references): los alias van en tsconfig.app.json, que no define ${list}. Agrega en su compilerOptions ${pathsSnippet(missingAliases)} (con el "./") y, en vite.config.ts, ${viteAliasSnippet(missingAliases)} (con import { fileURLToPath } from 'node:url'; vitest lee el mismo vite.config.ts). Alias del estándar: ${ALIAS_LIST}`;
  }
  return `tsconfig.json no define los alias ${list}: agrégalos en compilerOptions ${pathsSnippet(missingAliases)} (con el "./") y defínelos también en el bundler y en vitest. Alias del estándar: ${ALIAS_LIST}`;
}

function checkApp(appRoot, aliases = ALIASES) {
  const pkg = readJson(path.join(appRoot, "package.json"));
  const declared = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = REQUIRED_DEV_DEPS.filter((name) => !(name in declared));
  const solution = usesSolutionStyle(appRoot);
  const tsconfig = path.join(appRoot, solution ? "tsconfig.app.json" : "tsconfig.json");
  const warnings = [];
  const text = fs.existsSync(tsconfig) ? fs.readFileSync(tsconfig, "utf8") : "";
  const missingAliases = aliases.filter((name) => !text.includes(`"@${name}/*"`));
  if (missingAliases.length) warnings.push(aliasWarning(missingAliases, { solution }));
  return { missing, warnings };
}

function oxlintWarnings(results, sourceDir) {
  const skipped = Object.entries(results).some(([key, state]) => state === "skipped" && key.endsWith(OXLINT_FILE));
  return skipped ? [OXLINT_NOTE(path.join(sourceDir, OXLINT_FILE))] : [];
}

export function applyTooling(root, { force = false, sourceDir = SOURCE_DIR, app } = {}) {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error(`project root no existe: ${absRoot}`);
  }
  requireApproved(absRoot);
  const manifestPath = path.join(absRoot, MANIFEST);
  assertRealInside(absRoot, manifestPath, MANIFEST);
  const manifest = readJson(manifestPath);
  const apps = readConfig(absRoot).workspace?.apps;
  const saveManifest = () => {
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  };

  if (!apps) {
    assertTargets(absRoot, absRoot, sourceDir);
    const results = installInto(absRoot, { manifest, prefix: "", force, sourceDir, projectRoot: absRoot });
    saveManifest();
    const checked = checkApp(absRoot);
    return { root: absRoot, results, ...checked, warnings: [...checked.warnings, ...oxlintWarnings(results, sourceDir)] };
  }

  const chosen = app ? [resolveApp(absRoot, { app })] : Object.keys(apps).map((name) => resolveApp(absRoot, { app: name }));
  const byApp = {};
  for (const target of chosen) assertTargets(target.root, absRoot, sourceDir);
  for (const target of chosen) {
    const prefix = `${target.dir}/`;
    const results = installInto(target.root, { manifest, prefix, force, sourceDir, projectRoot: absRoot });
    const checked = checkApp(target.root, APP_ALIASES);
    byApp[target.name] = { root: target.root, results, ...checked, warnings: [...checked.warnings, ...oxlintWarnings(results, sourceDir)] };
  }
  saveManifest();
  const every = Object.keys(apps);
  const missingByApp = Object.fromEntries(Object.entries(byApp).map(([name, item]) => [name, item.missing]));
  return { root: absRoot, ...(!app && every.length > 1 ? { warnings: [TURBO_WARNING(every)] } : {}), missingByApp, apps: byApp };
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    const args = process.argv.slice(2);
    const force = args.includes("--force");
    const at = args.indexOf("--app");
    const app = at === -1 ? undefined : args[at + 1];
    const positional = args.filter((a, i) => !a.startsWith("--") && (at === -1 || i !== at + 1));
    const root = positional[0] ?? resolveRoot();
    console.log(JSON.stringify(applyTooling(root, { force, app }), null, 2));
  } catch (err) {
    console.error(JSON.stringify({ ok: false, errors: [String(err?.message ?? err)], nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
}
