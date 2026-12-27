#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readConfig } from "./haui-config.mjs";

const camel = (words) => words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join("");
const pascal = (text) => text.split("_").map((w) => w[0] + w.slice(1).toLowerCase()).join("");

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

const humanize = (key) => key[0].toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1").toLowerCase();

export function renderDictionary({ constant, type, keys, hasUnknown, importFrom, viewName, existing }) {
  const base = keyBase(viewName, constant);
  const all = hasUnknown ? [...keys, "unknown"] : keys;
  const prefix = `${constant}_VIEW`;
  const viewType = `${type}View`;
  const lines = all.map((key) => `  [${constant}.${key}]: { i18nLabel: '${viewName}.${base}.${key}' },`);
  const block =
    `export const ${prefix} = {\n${lines.join("\n")}\n} satisfies Record<${type}, ${viewType}>;\n`;
  const head =
    `import { ${constant}, type ${type} } from '${importFrom}';\n\n` +
    `interface ${viewType} {\n  i18nLabel: string;\n  // TODO: icon, tone\n}\n\n`;
  if (existing === undefined) return `${head}${block}`;
  if (existing.includes(`export const ${prefix}`)) return existing;
  const merged = existing.replace(/^(import [^\n]*\n)/, `$1import { ${constant}, type ${type} } from '${importFrom}';\n`);
  return `${merged}\ninterface ${viewType} {\n  i18nLabel: string;\n}\n\n${block}`;
}

/** Claves `i18n` nuevas (sin el prefijo de la vista, que lo pone el ámbito) y su texto inicial. */
export function i18nEntries({ constant, keys, hasUnknown, viewName }) {
  const base = keyBase(viewName, constant);
  const all = hasUnknown ? [...keys, "unknown"] : keys;
  return all.map((key) => [`${base}.${key}`, humanize(key)]);
}

function addKeys(file, entries) {
  const exists = fs.existsSync(file);
  const text = exists ? fs.readFileSync(file, "utf8") : "export default {\n} as const;\n";
  const missing = entries.filter(([key]) => !text.includes(`'${key}'`));
  if (!missing.length) return [];
  const add = missing.map(([key, value]) => `  '${key}': '${value}',\n`).join("");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text.replace(/\} as const;\s*$/, `${add}} as const;\n`));
  return missing.map(([key]) => key);
}

function localesOf(root) {
  const config = path.join(root, "src/i18n/config.ts");
  if (!fs.existsSync(config)) return [];
  const match = fs.readFileSync(config, "utf8").match(/locales:\s*\[([^\]]*)\]/);
  return match ? [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
}

export function run({ root, view, coreFile, importFrom }) {
  const paths = readConfig(root).paths ?? {};
  const viewsDir = paths.views ?? "src/views";
  const viewName = path.basename(view);
  const viewDir = path.join(root, viewsDir, view);
  if (!fs.existsSync(viewDir)) throw new Error(`la vista no existe: ${path.join(viewsDir, view)}`);
  const parsed = parseCoreDictionary(fs.readFileSync(path.join(root, coreFile), "utf8"));
  const file = path.join(viewDir, "dictionary.tsx");
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
  const next = renderDictionary({ ...parsed, importFrom, viewName, existing });
  const changed = next !== existing;
  if (changed) fs.writeFileSync(file, next);
  const entries = i18nEntries({ ...parsed, viewName });
  const locales = localesOf(root);
  const i18n = Object.fromEntries(locales.map((l) => [l, addKeys(path.join(viewDir, "i18n", `${l}.locale.ts`), entries)]));
  return { file: path.relative(root, file), changed, constant: `${parsed.constant}_VIEW`, i18nKeys: entries.map(([k]) => k), i18nAdded: i18n, i18nSkipped: locales.length === 0 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = {};
  for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
  if (!args.view || !args.core || !args.import) {
    console.error("uso: view-dictionary.mjs --view <carpeta de views> --core <ruta del dictionary.ts del core> --import <alias del core, p. ej. @core/config/company/v2/plants>");
    process.exit(2);
  }
  try {
    console.log(JSON.stringify(run({ root: process.cwd(), view: args.view, coreFile: args.core, importFrom: args.import }), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
