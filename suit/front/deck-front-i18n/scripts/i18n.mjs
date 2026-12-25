#!/usr/bin/env node
/**
 * Mantiene los diccionarios i18n a partir del idioma principal (libs.i18n en .haui-deck/config.json).
 *
 *   check              valida el config y el estado; sale con 1 y sin tocar nada si hay un error
 *   status             JSON con lo pendiente por ámbito e idioma (claves nuevas o cambiadas, sobrantes, conflictos,
 *                      traducciones con valores perdidos), los index.ts que faltan o están viejos y los idiomas huérfanos
 *   index              regenera los index.ts de cada ámbito (determinista; no traduce)
 *   apply <archivo>    escribe las traducciones (JSON { "<ámbito>": { "<idioma>": { clave: valor } } }), valida que
 *                      conserven los {valores} y las reglas, actualiza el lock y el index.ts de cada ámbito
 *   install [--force]  copia lib/i18n y hooks/useT al proyecto, escribe lib/i18n/locales.ts desde el config e informa
 *                      las dependencias que faltan (zustand, react, react-dom) y avisa si falta el tooling del que
 *                      depende el test de textos literales
 *
 * Todos los comandos validan primero el config: un idioma inexistente detiene todo antes de escribir.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", ".claude", ".haui-deck", "docs"]);
const RULE_KEY = /^(<=|>=|=|<|>)-?\d+(\.\d+)?$/;
const PLACEHOLDER = /\{(\w+)\}/g;
const HEADER = "// Generado por /deck-front-i18n. No modificar: las correcciones a mano se respetan.";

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

export function validateConfig(root) {
  const file = path.join(root, ".haui-deck", "config.json");
  if (!fs.existsSync(file)) return { errors: [".haui-deck/config.json no existe: ejecuta /deck-core-init"] };
  let config;
  try {
    config = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return { errors: [".haui-deck/config.json no es JSON válido"] };
  }
  const i18n = config.libs?.i18n;
  if (!i18n) return { errors: ['falta libs.i18n en .haui-deck/config.json (p. ej. { "libs": { "i18n": { "locales": ["es", "en"], "main": "es" } } })'] };
  const errors = [];
  const { locales, main } = i18n;
  if (!Array.isArray(locales) || !locales.length) errors.push("libs.i18n.locales debe ser una lista con al menos un idioma");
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
  if (!main || !locales?.includes(main)) errors.push(`libs.i18n.main ("${main}") debe estar en libs.i18n.locales`);
  for (const flag of ["detect", "htmlLang"]) {
    if (flag in i18n && typeof i18n[flag] !== "boolean") errors.push(`libs.i18n.${flag} debe ser true o false`);
  }
  errors.push(...literalErrors(i18n.literals));
  return { errors, locales, main, detect: i18n.detect !== false, htmlLang: i18n.htmlLang !== false };
}

function literalErrors(literals) {
  if (literals === undefined) return [];
  if (typeof literals !== "object" || literals === null) return ["libs.i18n.literals debe ser un objeto { allow, ignore }"];
  return ["allow", "ignore"]
    .filter((key) => key in literals && !(Array.isArray(literals[key]) && literals[key].every((item) => typeof item === "string")))
    .map((key) => `libs.i18n.literals.${key} debe ser una lista de textos`);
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

export function findScopes(root, main) {
  return walk(root)
    .filter((file) => file.endsWith(`${path.sep}i18n${path.sep}${main}.locale.ts`))
    .map((file) => path.dirname(file))
    .sort();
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
  for (const dir of findScopes(root, config.main)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    const mainDict = readLocaleFile(path.join(dir, `${config.main}.locale.ts`));
    for (const locale of config.locales.filter((l) => l !== config.main)) {
      const file = path.join(dir, `${locale}.locale.ts`);
      const current = fs.existsSync(file) ? readLocaleFile(file) : {};
      const entries = lock[scope]?.[locale] ?? {};
      const item = { scope, locale, pending: {}, removed: [], conflicts: [], edited: [], invalid: [] };
      for (const [key, value] of Object.entries(mainDict)) {
        const entry = entries[key];
        const cur = current[key];
        if (cur === undefined) item.pending[key] = value;
        else if (entry && entry.src !== hash(value)) {
          if (hash(cur) === entry.out) item.pending[key] = value;
          else item.conflicts.push(key);
        } else if (entry && entry.out !== null && hash(cur) !== entry.out) item.edited.push(key);
        else if (!entry && shapeErrors(key, value, cur).length) item.pending[key] = value;
        const checked = cur !== undefined && !(key in item.pending) && !item.conflicts.includes(key);
        if (checked && shapeErrors(key, value, cur).length) item.invalid.push(key);
      }
      item.removed = Object.keys(current).filter((key) => !(key in mainDict));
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

function indexText(config) {
  const others = config.locales.filter((l) => l !== config.main);
  const loaders = others.map((l) => `  ${propName(l)}: () => import('./${l}.locale'),`).join("\n");
  const body = others.length ? `I18n.define(${config.main}, {\n${loaders}\n});` : `I18n.define(${config.main});`;
  return `import { I18n } from '@lib/i18n';\nimport ${config.main} from './${config.main}.locale';\n\nexport const i18n = ${body}\n`;
}

function writeIndex(dir, config) {
  fs.writeFileSync(path.join(dir, "index.ts"), indexText(config), "utf8");
}

export function scopeReport(root, config) {
  const indexes = [];
  const orphans = [];
  for (const dir of findScopes(root, config.main)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    const file = path.join(dir, "index.ts");
    if (!fs.existsSync(file)) indexes.push({ scope, state: "missing" });
    else if (fs.readFileSync(file, "utf8") !== indexText(config)) indexes.push({ scope, state: "stale" });
    for (const name of fs.readdirSync(dir)) {
      const locale = /^(.+)\.locale\.ts$/.exec(name)?.[1];
      if (locale && !config.locales.includes(locale)) orphans.push(`${scope}/${name}`);
    }
  }
  return { indexes, orphans };
}

export function writeIndexes(root, config) {
  const written = [];
  for (const { scope } of scopeReport(root, config).indexes) {
    writeIndex(path.join(root, scope), config);
    written.push(`${scope}/index.ts`);
  }
  return written;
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
      const manual = keep && !entries[key];
      if (frozen) lockNext[key] = entries[key];
      else if (manual) lockNext[key] = { src: hash(value), out: null };
      else lockNext[key] = { src: hash(value), out: hash(out) };
    }
    const text = `${HEADER}\nimport type { Translation } from '@lib/i18n';\nimport type ${config.main} from './${config.main}.locale';\n\nexport default {\n${serialize(next)}\n} as const satisfies Translation<typeof ${config.main}>;\n`;
    fs.writeFileSync(file, text, "utf8");
    lock[scope][locale] = lockNext;
    written.push(path.relative(root, file).split(path.sep).join("/"));
  }
  for (const scope of new Set(plan.map((p) => p.scope))) writeIndex(path.join(root, scope), config);
  for (const scope of Object.keys(lock)) {
    if (!fs.existsSync(path.join(root, scope, `${config.main}.locale.ts`))) delete lock[scope];
  }
  fs.mkdirSync(path.dirname(lockPath(root)), { recursive: true });
  fs.writeFileSync(lockPath(root), `${JSON.stringify(lock, null, 2)}\n`, "utf8");
  return { ok: true, written };
}

export function missingDependencies(root) {
  let pkg = {};
  try {
    pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    pkg = {};
  }
  const declared = { ...pkg.dependencies, ...pkg.devDependencies };
  return ["zustand", "react", "react-dom"].filter((name) => !(name in declared));
}

export function install(root, config, { force = false, src = "src" } = {}) {
  const results = {};
  const copy = (from, to) => {
    const next = fs.readFileSync(path.join(ASSETS, from), "utf8");
    const dest = path.join(root, src, to);
    const prev = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : null;
    const key = path.posix.join(src, to);
    if (prev === next) results[key] = "unchanged";
    else if (prev !== null && !force) results[key] = "skipped";
    else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, next, "utf8");
      results[key] = prev === null ? "created" : "updated";
    }
  };
  copy("lib/i18n/index.ts.tmpl", "lib/i18n/index.ts");
  copy("lib/i18n/i18n.type.ts.tmpl", "lib/i18n/i18n.type.ts");
  copy("lib/i18n/__test__/I18n.test.ts.tmpl", "lib/i18n/__test__/I18n.test.ts");
  copy("hooks/useT.ts.tmpl", "hooks/useT.ts");
  copy("hooks/__test__/useT.test.ts.tmpl", "hooks/__test__/useT.test.ts");
  copy("tests/architecture/i18n-literals.test.ts.tmpl", "../tests/architecture/i18n-literals.test.ts");
  copy("tests/architecture/i18n-scope.test.ts.tmpl", "../tests/architecture/i18n-scope.test.ts");
  copy("hooks/__test__/useT.test.ts.tmpl", "hooks/__test__/useT.test.ts");
  const locales = `export const LOCALES = [${config.locales.map(quote).join(", ")}] as const;\n\nexport const MAIN_LOCALE: (typeof LOCALES)[number] = ${quote(config.main)};\n\nexport const DETECT = ${config.detect};\n\nexport const HTML_LANG = ${config.htmlLang};\n`;
  const dest = path.join(root, src, "lib/i18n/locales.ts");
  const prev = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : null;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (prev !== locales) fs.writeFileSync(dest, locales, "utf8");
  results[path.posix.join(src, "lib/i18n/locales.ts")] = prev === null ? "created" : prev === locales ? "unchanged" : "updated";
  const warnings = [];
  if (!fs.existsSync(path.join(root, "tests/architecture/support.ts"))) {
    warnings.push("falta tests/architecture/support.ts: ejecuta /deck-front-tooling para que el test de textos literales (i18n-literals) pueda correr");
  }
  return { files: results, missing: missingDependencies(root), warnings };
}

function main(argv) {
  const [command, ...rest] = argv;
  const root = resolveRoot();
  const { errors, locales, main: mainLocale, detect, htmlLang } = validateConfig(root);
  if (errors.length) {
    console.error(JSON.stringify({ ok: false, errors, nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
  const config = { locales, main: mainLocale, detect, htmlLang };
  if (command === "check") {
    const items = status(root, config);
    const outOfDate = items.filter((i) => Object.keys(i.pending).length || i.removed.length || i.conflicts.length || i.invalid.length);
    const { indexes, orphans } = scopeReport(root, config);
    const invalid = items.filter((i) => i.invalid.length).map((i) => ({ scope: i.scope, locale: i.locale, keys: i.invalid }));
    const failing = outOfDate.length || indexes.length;
    console.log(JSON.stringify({ ok: !failing, config, scopes: findScopes(root, mainLocale).length, outOfDate: outOfDate.length, invalid, indexes, orphans }, null, 2));
    process.exit(failing ? 1 : 0);
  }
  if (command === "status") return console.log(JSON.stringify({ config, items: status(root, config), ...scopeReport(root, config) }, null, 2));
  if (command === "index") return console.log(JSON.stringify({ written: writeIndexes(root, config) }, null, 2));
  if (command === "install") return console.log(JSON.stringify(install(root, config, { force: rest.includes("--force") }), null, 2));
  if (command === "apply") {
    const result = apply(root, config, JSON.parse(fs.readFileSync(rest[0], "utf8")));
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.ok ? 0 : 1);
  }
  console.error("Uso: i18n.mjs check | status | index | apply <archivo.json> | install [--force]");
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
