#!/usr/bin/env node
/**
 * Prepara en una app las APIs del navegador de @haui-ju/web.
 *
 *   init broadcast-channel [--app <nombre>]
 *       crea src/web/broadcast-channel/channels.type.ts y config.ts (new | same | exists: nunca pisa un archivo distinto)
 *       y carga la config: primera línea de src/main.tsx (Vite) o src/instrumentation-client.ts (Next). Idempotente.
 *
 * Sale con 1 si falta el paquete @haui-ju/web (imprime la guía fija), la app no tiene src/, el nombre de la API no existe
 * o el tipo de app no se detecta. En un Turborepo trabaja sobre una app: `--app <nombre>` o el directorio actual.
 * Los textos que ve el usuario (guía y notas) están escritos aquí: la skill los muestra tal cual.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { appSrc, requireApproved, resolveApp, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");
const PACKAGE = "@haui-ju/web";
const APIS = ["broadcast-channel"];
const LOAD_LINE = "import '@web/broadcast-channel/config';";
const LOAD_PATTERN = /@web\/broadcast-channel\/config/;

/** Guía fija cuando falta el paquete; en un Turborepo los comandos llevan `--app <nombre>`. */
const guidePackage = (app) => [
  `Falta el paquete ${PACKAGE} en esta app. Instálalo antes de continuar:`,
  `  1. /deck-core-add web${app ? ` --app ${app}` : ""}`,
  `Luego vuelve a ejecutar /deck-front-web init broadcast-channel${app ? ` --app ${app}` : ""}.`,
];

const WEB_ALIASES = ["web", "broadcast-state", "providers"];

/** Lista completa de alias del estándar, un solo texto fijo. */
const ALIAS_LIST = "@core, @store, @lib, @hooks, @components, @views y, si usas esas carpetas, @i18n, @i18n-app, @web, @providers y @broadcast-state (en un Turborepo @core no va: el core es @repo/core)";

const pathsSnippet = (names) => `"paths": { ${names.map((n) => `"@${n}/*": ["./src/${n}/*"]`).join(", ")} }`;
const viteAliasSnippet = (names) => `resolve: { alias: { ${names.map((n) => `'@${n}': fileURLToPath(new URL('./src/${n}', import.meta.url))`).join(", ")} } }`;

/** Nota fija de alias: en Vite el tsconfig.json es solution-style (solo references) y los paths van en tsconfig.app.json más vite.config.ts. */
function aliasNote(missing, { solution }) {
  const list = missing.map((n) => `@${n}/*`).join(", ");
  if (solution) {
    return `tsconfig.json es solution-style (solo references): declara ${list} en tsconfig.app.json (compilerOptions: ${pathsSnippet(missing)}, con el "./") y en vite.config.ts (${viteAliasSnippet(missing)}, con import { fileURLToPath } from 'node:url'; vitest lee el mismo vite.config.ts): el import de la config y los estados compartidos los usan. Alias del estándar: ${ALIAS_LIST}.`;
  }
  return `Declara ${list} en tsconfig.json (compilerOptions: ${pathsSnippet(missing)}, con el "./"), en el bundler y en vitest: el import de la config y los estados compartidos los usan. Alias del estándar: ${ALIAS_LIST}.`;
}

const NOTES = [
  "Los sharedState van en broadcast-state/ según quién los usa: views/<feature>/broadcast-state/ (una vista), src/broadcast-state/ (2 o más vistas) o packages/common/src/broadcast-state/ (2 o más apps). La vista es el nivel mínimo: nunca dentro de un componente o sección. Cada archivo exporta solo su estado (cartState.ts exporta cartState): se escribe con cartState.set(...).",
  "Declara tus canales en src/web/broadcast-channel/channels.type.ts (completa Channels y Namespaces; conserva el export {}).",
];

const UNKNOWN_API = (name) => `La API "${name ?? ""}" no existe. Soportadas: ${APIS.join(", ")}. Uso: /deck-front-web init broadcast-channel [--app <nombre>]`;

const NO_ENTRY = "No existe src/main.tsx: agrega `import '@web/broadcast-channel/config';` como primera línea del archivo de entrada del navegador.";

function option(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? null : (args[at + 1] ?? null);
}


function readPackage(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    return null;
  }
}

/** `next`, `vite` (react con vite) o null según el package.json de la app. */
function detectType(pkg) {
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  if ("next" in deps) return "next";
  if ("react" in deps && "vite" in deps) return "vite";
  return null;
}

/** tsconfig.json solo con `references` (Vite): los paths se declaran en tsconfig.app.json. */
function isSolutionStyle(root) {
  const file = path.join(root, "tsconfig.json");
  if (!fs.existsSync(file) || !fs.existsSync(path.join(root, "tsconfig.app.json"))) return false;
  const text = fs.readFileSync(file, "utf8");
  return /"references"\s*:/.test(text) && !/"paths"\s*:/.test(text);
}

const fail = (payload) => {
  console.error(JSON.stringify({ ok: false, ...payload, nota: "No se modificó nada" }, null, 2));
  process.exit(1);
};

/** Escribe un archivo nuevo o informa: new (creado), same (idéntico) o exists (distinto: no se pisa). */
function ensureFile(file, text) {
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return "new";
  }
  return fs.readFileSync(file, "utf8") === text ? "same" : "exists";
}

/** Carga la config: import como primera línea del archivo de entrada del navegador. */
function loadConfig(root, src, type) {
  const rel = path.posix.join(src, type === "next" ? "instrumentation-client.ts" : "main.tsx");
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    if (type === "vite") return { file: rel, status: "missing", note: NO_ENTRY };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${LOAD_LINE}\n`);
    return { file: rel, status: "new" };
  }
  const text = fs.readFileSync(file, "utf8");
  if (LOAD_PATTERN.test(text)) return { file: rel, status: "same" };
  fs.writeFileSync(file, `${LOAD_LINE}\n${text}`);
  return { file: rel, status: "added" };
}

function initBroadcast(ctx) {
  const pkg = readPackage(ctx.root);
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const type = detectType(pkg);
  if (!type) fail({ errors: ["No se detectó el tipo de app: su package.json debe tener next, o react y vite"] });
  if (!(PACKAGE in deps)) fail({ errors: [`${PACKAGE} no está en el package.json de la app`], guide: guidePackage(ctx.name) });
  const dir = path.posix.join(ctx.src, "web", "broadcast-channel");
  const files = {};
  for (const name of ["channels.type.ts", "config.ts"]) {
    const text = fs.readFileSync(path.join(ASSETS, `${name}.tmpl`), "utf8");
    files[path.posix.join(dir, name)] = ensureFile(path.join(ctx.root, dir, name), text);
  }
  const load = loadConfig(ctx.root, ctx.src, type);
  const solution = isSolutionStyle(ctx.root);
  const tsconfig = path.join(ctx.root, solution ? "tsconfig.app.json" : "tsconfig.json");
  const tsText = fs.existsSync(tsconfig) ? fs.readFileSync(tsconfig, "utf8") : "";
  const missingAliases = WEB_ALIASES.filter((name) => !tsText.includes(`"@${name}/*"`));
  const notes = [...(missingAliases.length ? [aliasNote(missingAliases, { solution })] : []), ...NOTES];
  if (load.note) notes.unshift(load.note);
  const { note, ...loaded } = load;
  console.log(JSON.stringify({ ok: true, app: ctx.name, type, files, load: loaded, notes }, null, 2));
}

/** App sobre la que se trabaja, con sus rutas aprobadas y su carpeta de código. */
function context(root, args) {
  const target = resolveApp(root, { app: option(args, "--app") ?? undefined });
  requireApproved(root);
  return { root: target.root, name: target.name, src: appSrc(target.root) };
}

function main(argv) {
  const [command, api, ...args] = argv;
  if (command !== "init") {
    fail({ errors: ["Uso: web.mjs init broadcast-channel [--app <nombre>]"] });
  }
  if (!APIS.includes(api ?? "")) fail({ errors: [UNKNOWN_API(api)] });
  const ctx = context(resolveRoot(), args);
  if (api === "broadcast-channel") initBroadcast(ctx);
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(JSON.stringify({ ok: false, errors: [String(err?.message ?? err)], nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
}
