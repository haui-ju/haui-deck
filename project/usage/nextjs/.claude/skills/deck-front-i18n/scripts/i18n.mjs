#!/usr/bin/env node
/**
 * Mantiene los diccionarios i18n a partir del idioma por defecto. i18n se activa con <src>/i18n/config.ts:
 * de ahí se leen `locales` y `defaultLocale` (solo literales).
 *
 *   init [--locales es,en] [--default es] [--next]
 *                      crea config.ts, locale.map.ts y <src>/i18n-app/<default>.locale.ts sin pisar nada
 *                      (con --next también actions/saveLocale.ts); corre antes de validar el config
 *   check              valida el config y el estado; sale con 1 y sin tocar nada si hay un error
 *   status             JSON con lo pendiente por ámbito e idioma (claves nuevas o cambiadas, sobrantes, conflictos,
 *                      traducciones con valores perdidos, `unverified`: existen pero no están en el lock, `retranslate`: lo que
 *                      `sync` retraduce sin preguntar = conflictos + edited + unverified + invalid, con el valor anterior), el estado de generated.ts y los idiomas huérfanos
 *   adopt              crea en el lock las claves `unverified` (traducciones que existen pero que no se pueden verificar)
 *                      sin traducir ni tocar los idiomas (toma la traducción actual como al día)
 *   tidy               limpia sin preguntar: borra los idiomas que ya no están en `locales`, deja el idioma por defecto
 *                      como diccionario propio si venía generado (cambio de defaultLocale), quita del lock lo que ya no
 *                      aplica y regenera generated.ts
 *   generate           regenera <src>/i18n/generated.ts (determinista; no traduce)
 *   apply <archivo>    escribe las traducciones (JSON { "<ámbito>": { "<idioma>": { clave: valor } } }), valida que
 *                      conserven los {valores} y las reglas, actualiza el lock y generated.ts
 *
 * Todos los comandos validan primero el config: un idioma inexistente detiene todo antes de escribir.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { CONFIG_FILE, readConfig, requireApprovedPaths } from "./haui-config.mjs";

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", ".claude", ".haui-deck", "docs"]);
const APP_DIR = "i18n-app";
const RULE_KEY = /^(<=|>=|=|<|>)-?\d+(\.\d+)?$/;
const PLACEHOLDER = /\{(\w+)\}/g;
const HEADER = "// Generado por /deck-front-i18n. No modificar: sync lo sobrescribe desde el idioma por defecto.";

function findUp(start, marker) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, marker))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function resolveRoot(start = process.cwd()) {
  if (process.env.CLAUDE_PROJECT_DIR) return path.resolve(process.env.CLAUDE_PROJECT_DIR);
  return findUp(start, ".haui-deck") ?? findUp(start, ".git") ?? path.resolve(start);
}

const hash = (value) => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");

const CONFIG_TS = "i18n/config.ts";

function srcOf(root) {
  try {
    const src = readConfig(root).paths?.src;
    return typeof src === "string" && src ? src : "src";
  } catch {
    return "src";
  }
}

function readLiterals(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
  const list = /\blocales\s*:\s*\[([^\]]*)\]/.exec(clean)?.[1];
  const items = list === undefined ? null : [...list.matchAll(/\s*(['"])([^'"]*)\1\s*(,|$)/g)];
  const locales = items && items.map((m) => m[0]).join("").length === list.length ? items.map((m) => m[2]) : null;
  const defaultLocale = /\bdefaultLocale\s*:\s*(['"])([^'"]*)\1/.exec(clean)?.[2] ?? null;
  return { locales, defaultLocale };
}

export function validateLocales(locales, main, label = "") {
  const errors = [];
  if (!Array.isArray(locales) || !locales.length) errors.push(`${label}locales debe ser una lista con al menos un idioma`);
  else {
    const names = new Intl.DisplayNames(["en"], { type: "language" });
    const regions = new Intl.DisplayNames(["en"], { type: "region" });
    const seen = new Set();
    for (const code of locales) {
      if (seen.has(code)) errors.push(`el idioma "${code}" está repetido`);
      seen.add(code);
      errors.push(...localeErrors(code, names, regions));
    }
  }
  if (!main || !locales?.includes(main)) errors.push(`${label}defaultLocale ("${main}") debe estar en locales`);
  return errors;
}

export function validateConfig(root) {
  const src = srcOf(root);
  const file = path.join(root, src, CONFIG_TS);
  const rel = `${src}/${CONFIG_TS}`;
  if (!fs.existsSync(file)) return { errors: [`${rel} no existe: i18n se activa con ese archivo (ejecuta /deck-front-i18n init)`] };
  const { locales, defaultLocale } = readLiterals(fs.readFileSync(file, "utf8"));
  const errors = [];
  if (!locales) errors.push(`${rel}: locales debe ser una lista de textos literales (p. ej. ['es', 'en'] as const)`);
  if (!defaultLocale) errors.push(`${rel}: defaultLocale debe ser un texto literal (p. ej. 'es')`);
  if (!errors.length) errors.push(...validateLocales(locales, defaultLocale));
  return { errors, locales, main: defaultLocale, src };
}

function localeErrors(code, names, regions) {
  if (typeof code !== "string" || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) {
    return [`"${code}" no es un código de idioma válido (usa por ejemplo "es", "en" o "pt-BR")`];
  }
  const [language, ...rest] = code.split("-");
  const region = rest.find((part) => /^[A-Za-z]{2}$/.test(part));
  const errors = [];
  if (names.of(language) === language) errors.push(`"${language}" (en "${code}") no es un idioma que exista`);
  const regionName = region && regions.of(region.toUpperCase());
  if (region && (regionName === region.toUpperCase() || regionName === "Unknown Region")) errors.push(`"${region}" (en "${code}") no es una región que exista`);
  return errors;
}

export function readLocaleFile(file) {
  const text = fs.readFileSync(file, "utf8");
  const code = text
    .replace(/^\s*import type .*$/gm, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/export default/, "result =")
    .replace(/\s+as const[\s\S]*$/, "");
  return vm.runInNewContext(code, { result: undefined }, { timeout: 1000 });
}

function walk(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else found.push(full);
  }
  return found;
}

export function findScopes(root, config) {
  const base = path.join(root, config.src);
  if (!fs.existsSync(base)) return [];
  return walk(base)
    .filter((file) => path.basename(file) === `${config.main}.locale.ts`)
    .map((file) => path.dirname(file))
    .filter((dir) => {
      const rel = path.relative(base, dir).split(path.sep).join("/");
      return rel === APP_DIR || (path.basename(dir) === "i18n" && rel !== "i18n");
    })
    .sort();
}

const camel = (name) => name.charAt(0).toLowerCase() + name.slice(1);

export function scopeInfo(root, config, dir) {
  const rel = path.relative(path.join(root, config.src), dir).split(path.sep).join("/");
  const segments = rel.split("/");
  if (rel === APP_DIR) return { dir, prefix: "", alias: `@${APP_DIR}` };
  const owner = segments.slice(0, -1);
  const component = owner.lastIndexOf("components");
  const prefix = component === -1 ? owner.slice(1).join(".") : camel(owner[owner.length - 1]);
  return { dir, prefix, alias: `@${segments[0]}/${segments.slice(1).join("/")}` };
}

export function scopeInfos(root, config) {
  return findScopes(root, config).map((dir) => scopeInfo(root, config, dir));
}

const placeholders = (text) => [...new Set([...String(text).matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();

export function shapeErrors(key, mainValue, value) {
  if (typeof mainValue === "string") {
    if (typeof value !== "string") return [`${key}: debe ser un texto`];
    const want = placeholders(mainValue).join(",");
    return placeholders(value).join(",") === want ? [] : [`${key}: debe conservar los valores {${want.replaceAll(",", "}, {")}}`];
  }
  if (typeof value !== "object" || value === null) return [`${key}: debe ser un objeto con las mismas reglas`];
  const errors = [];
  const wantKeys = Object.keys(mainValue).sort().join("|");
  if (Object.keys(value).sort().join("|") !== wantKeys) errors.push(`${key}: debe tener las mismas reglas (${Object.keys(mainValue).join(", ")})`);
  for (const rule of Object.keys(mainValue)) {
    if (typeof value[rule] === "string") errors.push(...shapeErrors(`${key}.${rule}`, mainValue[rule], value[rule]));
  }
  return errors;
}

const lockPath = (root) => path.join(root, ".haui-deck", "i18n.lock.json");

export function lockText(lock) {
  const scopes = Object.keys(lock).sort().map((scope) => {
    const locales = Object.keys(lock[scope]).sort().map((locale) => {
      const rows = Object.entries(lock[scope][locale]).map(([key, entry]) => `      ${JSON.stringify(key)}: ${JSON.stringify(entry)}`);
      return `    ${JSON.stringify(locale)}: ${rows.length ? `{\n${rows.join(",\n")}\n    }` : "{}"}`;
    });
    return `  ${JSON.stringify(scope)}: ${locales.length ? `{\n${locales.join(",\n")}\n  }` : "{}"}`;
  });
  return scopes.length ? `{\n${scopes.join(",\n")}\n}\n` : "{}\n";
}

function writeLock(root, lock) {
  fs.mkdirSync(path.dirname(lockPath(root)), { recursive: true });
  fs.writeFileSync(lockPath(root), lockText(lock), "utf8");
}

function readLock(root) {
  try {
    return JSON.parse(fs.readFileSync(lockPath(root), "utf8"));
  } catch {
    return {};
  }
}

export function status(root, config) {
  const lock = readLock(root);
  const report = [];
  for (const dir of findScopes(root, config)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    const mainDict = readLocaleFile(path.join(dir, `${config.main}.locale.ts`));
    for (const locale of config.locales.filter((l) => l !== config.main)) {
      const file = path.join(dir, `${locale}.locale.ts`);
      const current = fs.existsSync(file) ? readLocaleFile(file) : {};
      const entries = lock[scope]?.[locale] ?? {};
      const item = { scope, locale, pending: {}, unverified: {}, retranslate: {}, removed: [], conflicts: [], edited: [], invalid: [] };
      for (const [key, value] of Object.entries(mainDict)) {
        const entry = entries[key]?.out === null ? undefined : entries[key];
        const cur = current[key];
        if (cur === undefined) item.pending[key] = value;
        else if (entry && entry.src !== hash(value)) {
          if (hash(cur) === entry.out) item.pending[key] = value;
          else item.conflicts.push(key);
        } else if (entry && entry.out !== null && hash(cur) !== entry.out) item.edited.push(key);
        else if (!entry && shapeErrors(key, value, cur).length) item.pending[key] = value;
        else if (!entry) item.unverified[key] = value;
        const checked = cur !== undefined && !(key in item.pending) && !item.conflicts.includes(key);
        if (checked && shapeErrors(key, value, cur).length) item.invalid.push(key);
      }
      item.removed = Object.keys(current).filter((key) => !(key in mainDict));
      for (const key of [...item.conflicts, ...item.edited, ...Object.keys(item.unverified), ...item.invalid]) {
        if (!(key in item.pending) && !(key in item.retranslate)) item.retranslate[key] = { value: mainDict[key], previous: current[key] };
      }
      report.push(item);
    }
  }
  return report;
}

const quote = (text) => `'${String(text).replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("\n", "\\n")}'`;
const propName = (key) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key));

function serialize(dict) {
  const lines = Object.entries(dict).map(([key, value]) => {
    if (typeof value === "string") return `  ${propName(key)}: ${quote(value)},`;
    const inner = Object.entries(value).map(([rule, text]) => `    ${propName(rule)}: ${quote(text)},`);
    return `  ${propName(key)}: {\n${inner.join("\n")}\n  },`;
  });
  return lines.join("\n");
}

const ident = (text) => text.replace(/\W/g, "_");
const GENERATED_HEADER = "// Generado por /deck-front-i18n. No modificar.";

export function generatedText(root, config) {
  const scopes = scopeInfos(root, config).sort((a, b) => a.prefix.localeCompare(b.prefix));
  const name = (locale, scope) => `${ident(locale)}_${scope.prefix === "" ? "app" : ident(scope.prefix)}`;
  const main = ident(config.main);
  const others = config.locales.filter((l) => l !== config.main);
  const imports = scopes.map((scope) => ({ line: `import ${name(config.main, scope)} from '${scope.alias}/${config.main}.locale';`, key: scope.alias }));
  imports.sort((a, b) => a.key.localeCompare(b.key));
  const head = [GENERATED_HEADER];
  if (others.length) head.push("import { loadScopes } from '@haui-ju/i18n';");
  head.push(...imports.map((i) => i.line));
  const entries = scopes.map((scope) => `  ${propName(scope.prefix)}: ${name(config.main, scope)},`);
  const mainBlock = `const ${main} = {\n${entries.join("\n")}\n};`;
  const loaderLines = others.map((locale) => {
    const inner = scopes.map((scope) => `      ${propName(scope.prefix)}: () => import('${scope.alias}/${locale}.locale'),`);
    return `  ${propName(locale)}: () =>\n    loadScopes({\n${inner.join("\n")}\n    }),`;
  });
  const mainKey = main === config.main ? `  ${main},` : `  ${propName(config.main)}: ${main},`;
  const loaders = `export const loaders = {\n${[mainKey, ...loaderLines].join("\n")}\n};`;
  const union = config.locales.map(quote).join(" | ");
  const register = `declare module '@haui-ju/i18n' {\n  interface Register {\n    scopes: typeof ${main};\n    locale: ${union};\n  }\n}`;
  return `${head.join("\n")}\n\n${mainBlock}\n\n${loaders}\n\n${register}\n`;
}

const generatedPath = (root, config) => path.join(root, config.src, "i18n/generated.ts");

export function generatedState(root, config) {
  const file = generatedPath(root, config);
  if (!fs.existsSync(file)) return "missing";
  return fs.readFileSync(file, "utf8") === generatedText(root, config) ? "ok" : "stale";
}

export function writeGenerated(root, config) {
  const state = generatedState(root, config);
  if (state !== "ok") fs.writeFileSync(generatedPath(root, config), generatedText(root, config), "utf8");
  return state === "ok" ? [] : [`${config.src}/i18n/generated.ts`];
}

export function scopeReport(root, config) {
  const orphans = [];
  for (const dir of findScopes(root, config)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    for (const name of fs.readdirSync(dir)) {
      const locale = /^(.+)\.locale\.ts$/.exec(name)?.[1];
      if (locale && !config.locales.includes(locale)) orphans.push(`${scope}/${name}`);
    }
  }
  return { generated: generatedState(root, config), orphans };
}

export function apply(root, config, translations) {
  const errors = [];
  const plan = [];
  const current = status(root, config);
  for (const [scope, locales] of Object.entries(translations)) {
    const dir = path.join(root, scope);
    const mainFile = path.join(dir, `${config.main}.locale.ts`);
    if (!fs.existsSync(mainFile)) {
      errors.push(`${scope}: no existe ${config.main}.locale.ts`);
      continue;
    }
    const mainDict = readLocaleFile(mainFile);
    for (const [locale, values] of Object.entries(locales)) {
      if (!config.locales.includes(locale) || locale === config.main) {
        errors.push(`${scope}: "${locale}" no es un idioma a generar`);
        continue;
      }
      const item = current.find((c) => c.scope === scope && c.locale === locale);
      for (const key of Object.keys(item?.pending ?? {})) {
        if (!(key in values)) errors.push(`${scope}/${locale}: falta la traducción de "${key}"`);
      }
      for (const [key, value] of Object.entries(values)) {
        if (!(key in mainDict)) errors.push(`${scope}/${locale}: "${key}" no existe en ${config.main}`);
        else errors.push(...shapeErrors(`${scope}/${locale}.${key}`, mainDict[key], value));
      }
      plan.push({ dir, scope, locale, values, mainDict, item });
    }
  }
  if (errors.length) return { ok: false, errors };

  const lock = readLock(root);
  const written = [];
  for (const { dir, scope, locale, values, mainDict, item } of plan) {
    const file = path.join(dir, `${locale}.locale.ts`);
    const existing = fs.existsSync(file) ? readLocaleFile(file) : {};
    const next = {};
    const entries = (lock[scope] ??= {})[locale] ?? {};
    const lockNext = {};
    for (const [key, value] of Object.entries(mainDict)) {
      const keep = key in existing && !(key in values) && !(item?.pending && key in item.pending);
      const out = keep ? existing[key] : (values[key] ?? existing[key]);
      next[key] = out;
      const frozen = (item?.conflicts.includes(key) || item?.edited.includes(key)) && !(key in values);
      if (frozen) lockNext[key] = entries[key];
      else lockNext[key] = { src: hash(value), out: hash(out) };
    }
    const text = `${HEADER}\nimport type { Translation } from '@haui-ju/i18n';\nimport type ${config.main} from './${config.main}.locale';\n\nexport default {\n${serialize(next)}\n} as const satisfies Translation<typeof ${config.main}>;\n`;
    fs.writeFileSync(file, text, "utf8");
    lock[scope][locale] = lockNext;
    written.push(path.relative(root, file).split(path.sep).join("/"));
  }
  for (const scope of Object.keys(lock)) {
    if (!fs.existsSync(path.join(root, scope, `${config.main}.locale.ts`))) delete lock[scope];
  }
  writeLock(root, lock);
  written.push(...writeGenerated(root, config));
  return { ok: true, written };
}

export function tidy(root, config) {
  const rel = (file) => path.relative(root, file).split(path.sep).join("/");
  const deleted = [];
  for (const orphan of scopeReport(root, config).orphans) {
    fs.rmSync(path.join(root, orphan));
    deleted.push(orphan);
  }
  const promoted = [];
  const lock = readLock(root);
  let lockChanged = false;
  for (const dir of findScopes(root, config)) {
    const file = path.join(dir, `${config.main}.locale.ts`);
    if (fs.readFileSync(file, "utf8").startsWith("// Generado por /deck-front-i18n")) {
      fs.writeFileSync(file, `export default {\n${serialize(readLocaleFile(file))}\n} as const;\n`, "utf8");
      promoted.push(rel(file));
    }
  }
  for (const [scope, locales] of Object.entries(lock)) {
    for (const locale of Object.keys(locales)) {
      if (locale !== config.main && config.locales.includes(locale)) continue;
      delete locales[locale];
      lockChanged = true;
    }
    if (!Object.keys(locales).length) delete lock[scope];
  }
  if (lockChanged) writeLock(root, lock);
  return { deleted, promoted, written: writeGenerated(root, config) };
}

export function adopt(root, config) {
  const lock = readLock(root);
  const adopted = [];
  for (const item of status(root, config)) {
    const keys = Object.keys(item.unverified);
    if (!keys.length) continue;
    const mainDict = readLocaleFile(path.join(root, item.scope, `${config.main}.locale.ts`));
    const current = readLocaleFile(path.join(root, item.scope, `${item.locale}.locale.ts`));
    const entries = lock[item.scope]?.[item.locale] ?? {};
    const next = {};
    for (const [key, value] of Object.entries(mainDict)) {
      if (key in item.unverified) next[key] = { src: hash(value), out: hash(current[key]) };
      else if (entries[key]) next[key] = entries[key];
    }
    (lock[item.scope] ??= {})[item.locale] = next;
    adopted.push({ scope: item.scope, locale: item.locale, keys });
  }
  if (adopted.length) writeLock(root, lock);
  return { ok: true, adopted };
}

const viteTemplate = (config) => `import { createI18n } from '@haui-ju/i18n';
import { loaders } from './generated';

export const i18n = createI18n({
  locales: [${config.locales.map(quote).join(", ")}] as const,
  defaultLocale: ${quote(config.main)},
  loaders,
  resolve: async () => undefined, // TODO: leer el idioma del usuario en tu backend
  persist: {
    storage: 'cookie',
    save: async () => {}, // TODO: guardar el idioma en tu backend
  },
});
`;

const nextTemplate = (config) => `import type { Config } from '@haui-ju/i18n';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: [${config.locales.map(quote).join(", ")}] as const,
  defaultLocale: ${quote(config.main)},
  loaders,
  resolve: async () => undefined, // TODO: leer el idioma del usuario en tu backend
  persist: { storage: 'cookie', save: saveLocale },
} as const satisfies Config;
`;

const configTemplate = (config, next) => (next ? nextTemplate(config) : viteTemplate(config));

const ACTION_TEMPLATE = `'use server';

export async function saveLocale(locale: string) {
  // TODO: guardar el idioma en tu backend
  void locale;
}
`;

const label = (code) => {
  const name = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const mapTemplate = (config) => `import type { Locale } from '@haui-ju/i18n';

interface LocaleInfo {
  label: string;
}

const LOCALE_MAP: Record<Locale, LocaleInfo> = {
${config.locales.map((code) => `  ${propName(code)}: { label: ${quote(label(code))} },`).join("\n")}
};

export const mapLocale = (locale: Locale) => ({ locale, ...LOCALE_MAP[locale] });

export const mapLocales = (locales: readonly Locale[]) => locales.map(mapLocale);
`;

export function init(root, config, next) {
  const files = {
    [`${config.src}/i18n/config.ts`]: configTemplate(config, next),
    [`${config.src}/i18n/locale.map.ts`]: mapTemplate(config),
    [`${config.src}/${APP_DIR}/${config.main}.locale.ts`]: "export default {} as const;\n",
    ...(next ? { [`${config.src}/i18n/actions/saveLocale.ts`]: ACTION_TEMPLATE } : {}),
  };
  const result = {};
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(root, rel);
    if (fs.existsSync(file)) {
      result[rel] = "exists";
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text, "utf8");
    result[rel] = "created";
  }
  return {
    files: result,
    next: [
      "Instala el paquete con tu gestor (p. ej. pnpm add @haui-ju/i18n; necesita el .npmrc de GitHub Packages) con aprobación del usuario",
      `Declara los alias @i18n/* → ${config.src}/i18n/* y @i18n-app/* → ${config.src}/${APP_DIR}/* en tsconfig y en el bundler`,
      "Ejecuta /deck-front-i18n (sync) para escribir generated.ts y traducir",
    ],
  };
}

function option(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? null : (args[at + 1] ?? null);
}

function runInit(root, args) {
  const paths = requireApprovedPaths(root);
  const locales = (option(args, "--locales") ?? "es,en").split(",").map((l) => l.trim());
  const main = option(args, "--default") ?? locales[0];
  const errors = validateLocales(locales, main, "--");
  if (errors.length) {
    console.error(JSON.stringify({ ok: false, errors, nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify(init(root, { locales, main, src: paths.src }, args.includes("--next")), null, 2));
}

function main(argv) {
  const [command, ...rest] = argv;
  const root = resolveRoot();
  if (command === "init") return runInit(root, rest);
  const { errors, locales, main: mainLocale, src } = validateConfig(root);
  if (errors.length) {
    console.error(JSON.stringify({ ok: false, errors, nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
  const config = { locales, main: mainLocale, src };
  if (command === "check") {
    const items = status(root, config);
    const outOfDate = items.filter((i) => Object.keys(i.pending).length || Object.keys(i.retranslate).length || i.removed.length);
    const { generated, orphans } = scopeReport(root, config);
    const invalid = items.filter((i) => i.invalid.length).map((i) => ({ scope: i.scope, locale: i.locale, keys: i.invalid }));
    const unverified = items.filter((i) => Object.keys(i.unverified).length).map((i) => ({ scope: i.scope, locale: i.locale, keys: Object.keys(i.unverified) }));
    const failing = outOfDate.length || generated !== "ok";
    console.log(JSON.stringify({ ok: !failing, config, scopes: findScopes(root, config).length, outOfDate: outOfDate.length, invalid, unverified, generated, orphans }, null, 2));
    process.exit(failing ? 1 : 0);
  }
  if (command === "status") return console.log(JSON.stringify({ config, items: status(root, config), ...scopeReport(root, config) }, null, 2));
  if (["generate", "apply", "adopt", "tidy"].includes(command)) requireApprovedPaths(root);
  if (command === "tidy") return console.log(JSON.stringify(tidy(root, config), null, 2));
  if (command === "adopt") return console.log(JSON.stringify(adopt(root, config), null, 2));
  if (command === "generate") return console.log(JSON.stringify({ written: writeGenerated(root, config) }, null, 2));
  if (command === "apply") {
    const result = apply(root, config, JSON.parse(fs.readFileSync(rest[0], "utf8")));
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.ok ? 0 : 1);
  }
  console.error("Uso: i18n.mjs check | status | generate | adopt | tidy | apply <archivo.json> | init [--locales es,en] [--default es] [--next]");
  process.exit(1);
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
