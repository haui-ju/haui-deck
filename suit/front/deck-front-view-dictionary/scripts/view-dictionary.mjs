#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MissingPathError, assertRealInside, assertRelativePath, readConfig, requireApprovedPaths, resolveApp } from "./haui-config.mjs";

const APP_VIEWS = "src/views";

const camel = (words) => words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join("");

/** Texto como literal TS entre comillas simples: escapa `\\`, `'`, saltos de línea y los separadores de línea unicode. */
export const tsString = (text) =>
  `'${String(text).replace(/[\\'\n\r\u2028\u2029]/g, (c) => ({ "\\": "\\\\", "'": "\\'", "\n": "\\n", "\r": "\\r", "\u2028": "\\u2028", "\u2029": "\\u2029" })[c])}'`;

const SPECIFIER = /^(@[A-Za-z0-9._~-]+\/)?[A-Za-z0-9._~@-]+(\/[A-Za-z0-9._~@\-[\]]+)*$/;

/** Especificador de módulo del import: solo caracteres de ruta de paquete o alias; sin comillas, `;`, espacios ni saltos de línea. */
export function assertSpecifier(value) {
  const text = String(value ?? "");
  if (!SPECIFIER.test(text) || text.split("/").includes("..")) {
    throw new Error(`--import "${text}" no es un especificador de módulo válido (p. ej. @core/config/company/v2/plants): solo letras, números, . _ ~ - @ y /`);
  }
  return text;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;

/** Lee un `dictionary.ts` del core: nombre de la constante pública, tipo y valores conocidos. */
export function parseCoreDictionary(source) {
  const definitions = source.match(/const DEFINITIONS = \{([\s\S]*?)\} as const;/);
  if (!definitions) throw new Error("el dictionary.ts del core no tiene `const DEFINITIONS = { … } as const`");
  const keys = [...definitions[1].matchAll(/^\s*([A-Za-z_][\w]*)\s*:/gm)].map((m) => m[1]);
  const constant = source.match(/export const ([A-Z][A-Z0-9_]*) = \{\s*\.\.\.\(/);
  const type = source.match(/export type (\w+) = \w+Known \| 'unknown'/);
  if (!constant || !type) throw new Error("no se encontró `export const X = { …, unknown }` ni `export type X = XKnown | 'unknown'`");
  return { constant: constant[1], type: type[1], keys, hasUnknown: /unknown: 'unknown'/.test(source) };
}

/** Prefijo de las claves: la carpeta de la vista sin la primera palabra de la constante si repite a la vista (`plants` + `PLANT_STATUS` → `status`). */
export function keyBase(viewName, constant) {
  const words = constant.toLowerCase().split("_");
  const singular = viewName.replace(/s$/, "");
  if (words.length > 1 && (words[0] === viewName || words[0] === singular)) words.shift();
  return camel(words);
}

export const humanize = (key) => {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
};

export function renderDictionary({ constant, type, keys, hasUnknown, importFrom, viewName, existing }) {
  if (!IDENT.test(constant) || !IDENT.test(type) || !keys.every((k) => IDENT.test(k))) throw new Error("el dictionary del core tiene nombres que no son identificadores válidos");
  const base = keyBase(viewName, constant);
  const all = hasUnknown ? [...keys, "unknown"] : keys;
  const prefix = `${constant}_VIEW`;
  const viewType = `${type}View`;
  const lines = all.map((key) => `  [${constant}.${key}]: { i18nLabel: ${tsString(`${viewName}.${base}.${key}`)} },`);
  const block =
    `export const ${prefix} = {\n${lines.join("\n")}\n} satisfies Record<${type}, ${viewType}>;\n`;
  const head =
    `import { ${constant}, type ${type} } from ${tsString(importFrom)};\n\n` +
    `interface ${viewType} {\n  i18nLabel: string;\n  // TODO: icon, tone\n}\n\n`;
  if (existing === undefined) return `${head}${block}`;
  if (existing.includes(`export const ${prefix}`)) return existing;
  const merged = existing.replace(/^(import [^\n]*\n)/, `$1import { ${constant}, type ${type} } from ${tsString(importFrom)};\n`);
  return `${merged}\ninterface ${viewType} {\n  i18nLabel: string;\n}\n\n${block}`;
}

/** Claves `i18n` nuevas (sin el prefijo de la vista, que lo pone el ámbito) y su texto inicial. */
export function i18nEntries({ constant, keys, hasUnknown, viewName }) {
  const base = keyBase(viewName, constant);
  const all = hasUnknown ? [...keys, "unknown"] : keys;
  return all.map((key) => [`${base}.${key}`, humanize(key)]);
}

function addKeys(file, entries, root) {
  assertRealInside(root, file, "el diccionario de la vista");
  const exists = fs.existsSync(file);
  const text = exists ? fs.readFileSync(file, "utf8") : "export default {\n} as const;\n";
  const missing = entries.filter(([key]) => !text.includes(tsString(key)));
  if (!missing.length) return [];
  const add = missing.map(([key, value]) => `  ${tsString(key)}: ${tsString(value)},\n`).join("");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text.replace(/\} as const;\s*$/, `${add}} as const;\n`));
  return missing.map(([key]) => key);
}

function localesOf(appRoot) {
  const config = path.join(appRoot, "src/i18n/config.ts");
  if (!fs.existsSync(config)) return [];
  const match = fs.readFileSync(config, "utf8").match(/locales:\s*\[([^\]]*)\]/);
  return match ? [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((l) => /^[A-Za-z0-9_-]+$/.test(l)) : [];
}

/** Carpeta de las vistas de la app: `paths.views` en una app normal; en un Turborepo la estándar de la app (`src/views`, su alias está en el tsconfig de la app). */
function viewsDirOf(root, target) {
  if (target.name) return path.join(target.root, APP_VIEWS);
  return path.join(root, assertRelativePath("paths.views", readConfig(root).paths?.views ?? APP_VIEWS));
}

const inside = (base, target) => {
  const rel = path.relative(base, target);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

/** Aprobación de rutas: `packages.approved` en un Turborepo y `paths.approved` en una app normal. */
function requireApproved(root) {
  const config = readConfig(root);
  if (!config.workspace) return requireApprovedPaths(root);
  if (config.packages?.approved !== true) {
    throw new Error("Las rutas de packages en .haui-deck/config.yaml aún no están aprobadas. Revísalas y cambia \"packages.approved\" a true, o ejecuta /deck-core-init approve");
  }
  return config.packages;
}

/** La vista: una ruta relativa dentro de la carpeta de vistas aprobada, sin `..` ni rutas absolutas, y que no salga por un enlace simbólico. */
function resolveView(viewsDir, view) {
  const text = String(view ?? "");
  if (text.trim() === "" || path.posix.isAbsolute(text) || path.win32.isAbsolute(text) || text.split(/[\\/]/).some((s) => s === ".." || s === "." || s === "") || text.includes("\0")) {
    throw new Error(`--view "${text}" no es válida: debe ser una carpeta relativa dentro de las vistas (p. ej. plants), sin "..", "." ni rutas absolutas`);
  }
  const viewDir = path.resolve(viewsDir, text);
  if (!inside(path.resolve(viewsDir), viewDir)) throw new Error(`--view "${text}" sale de la carpeta de vistas: no se escribe fuera de ella`);
  if (fs.existsSync(viewDir) && !inside(fs.realpathSync(viewsDir), fs.realpathSync(viewDir))) throw new Error(`--view "${text}" apunta fuera de la carpeta de vistas (enlace simbólico)`);
  return viewDir;
}

export function run({ root, view, coreFile, importFrom, app, cwd = process.cwd() }) {
  requireApproved(root);
  const target = resolveApp(root, { cwd, app });
  const viewsDir = viewsDirOf(root, target);
  const viewDir = resolveView(viewsDir, view);
  const viewName = path.basename(viewDir);
  assertSpecifier(importFrom);
  if (!fs.existsSync(viewDir)) throw new Error(`la vista no existe: ${path.relative(root, viewDir)}`);
  const coreAbs = path.resolve(root, coreFile);
  if (!inside(path.resolve(root), coreAbs)) throw new Error(`--core "${coreFile}" sale del proyecto`);
  assertRealInside(root, coreAbs, "--core");
  const parsed = parseCoreDictionary(fs.readFileSync(coreAbs, "utf8"));
  const file = path.join(viewDir, "dictionary.tsx");
  assertRealInside(root, file, "dictionary.tsx");
  const localeFiles = localesOf(target.root).map((l) => path.join(viewDir, "i18n", `${l}.locale.ts`));
  for (const localeFile of localeFiles) assertRealInside(root, localeFile, "el diccionario de la vista");
  assertRealInside(root, path.join(viewDir, "i18n"), "la carpeta i18n de la vista");
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
  const next = renderDictionary({ ...parsed, importFrom, viewName, existing });
  const changed = next !== existing;
  if (changed) fs.writeFileSync(file, next);
  const entries = i18nEntries({ ...parsed, viewName });
  const locales = localesOf(target.root);
  const i18n = Object.fromEntries(locales.map((l) => [l, addKeys(path.join(viewDir, "i18n", `${l}.locale.ts`), entries, root)]));
  return { app: target.name, file: path.relative(root, file), changed, constant: `${parsed.constant}_VIEW`, i18nKeys: entries.map(([k]) => k), i18nAdded: i18n, i18nSkipped: locales.length === 0 };
}

function findRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, ".haui-deck"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(start);
    dir = parent;
  }
}

const fail = (payload) => {
  console.error(JSON.stringify({ ok: false, ...payload, nota: "No se modificó nada" }));
  process.exit(1);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = {};
  for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
  if (!args.view || !args.core || !args.import) {
    fail({ error: "uso: view-dictionary.mjs --view <carpeta de views> --core <ruta del dictionary.ts del core> --import <alias del core, p. ej. @core/config/company/v2/plants> [--app <nombre>]" });
  }
  try {
    const root = process.env.CLAUDE_PROJECT_DIR ? path.resolve(process.env.CLAUDE_PROJECT_DIR) : findRoot(process.cwd());
    console.log(JSON.stringify(run({ root, view: args.view, coreFile: args.core, importFrom: args.import, app: args.app }), null, 2));
  } catch (error) {
    if (error instanceof MissingPathError) fail({ missing: error.key, suggestion: error.suggestion, message: error.message });
    fail({ error: String(error?.message ?? error) });
  }
}
