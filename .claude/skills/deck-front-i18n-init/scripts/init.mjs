#!/usr/bin/env node
/**
 * Crea las plantillas de i18n sobre @haui-ju/i18n sin pisar nada. i18n se activa con <src>/i18n/config.ts.
 *
 *   init [--locales es,en] [--default es] [--next]
 *        crea config.ts, locale.map.ts y <src>/i18n-app/<default>.locale.ts
 *        (con --next también actions/saveLocale.ts)
 *
 * Los idiomas se validan antes de escribir: un idioma inexistente o repetido detiene todo.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { requireApprovedPaths } from "./haui-config.mjs";

const APP_DIR = "i18n-app";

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

const quote = (text) => `'${String(text).replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("\n", "\\n")}'`;
const propName = (key) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key));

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
      "Ejecuta generate (o sync) para escribir generated.ts",
    ],
  };
}

function option(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? null : (args[at + 1] ?? null);
}

function main(args) {
  const root = resolveRoot();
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

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
