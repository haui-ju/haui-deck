#!/usr/bin/env node
/**
 * ensure-haui-deck.mjs
 *
 * Orden fijo:
 * 1) Validar qué archivos de contexto existen en la raíz del proyecto
 * 2) Crear .haui-deck/ si falta
 * 3) Escribir config.yaml con version, design, product (solo los documentos que existen), paths (o workspace y packages en Turborepo) y docs
 *
 * No crea DESIGN.md ni PRODUCT.md.
 * paths se detecta del proyecto y queda con approved: false hasta que el usuario lo apruebe; los valores que ya existan se conservan.
 * Con turbo.json en la raíz (Turborepo) no hay paths: se escriben workspace (apps detectadas) y packages (core), también sin aprobar.
 * El código siempre va en src/: si la app (o una app del Turborepo) tiene app/ o pages/ sin src/, se avisa (`srcWarning`) y `approve` se niega.
 * docs.endpoints reemplaza a paths.endpointDocs; el valor antiguo se migra sin perder los comentarios.
 * Las claves que agreguen otras suits (p. ej. libs, catalog) se conservan.
 * No crea index/components/tokens.
 *
 * Usage:
 *   node ensure-haui-deck.mjs [projectRoot]
 *   node ensure-haui-deck.mjs --check [projectRoot]   # dry-run, exit 1 si config desfasada
 *   node ensure-haui-deck.mjs approve [projectRoot]   # paths.approved: true (packages.approved en Turborepo)
 *   node ensure-haui-deck.mjs set <clave> <ruta> [projectRoot]   # guarda una ruta confirmada por el usuario (paths.core, packages.core, docs.endpoints)
 */

import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { CONFIG_FILE, PATH_KEYS, SrcRequiredError, appSrc, configPath as configFile, parseYaml, stringifyYaml, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };

const CONTEXT_FILES = {
  design: "DESIGN.md",
  product: "PRODUCT.md",
};

export function detectContext(root) {
  const found = {};
  for (const [key, file] of Object.entries(CONTEXT_FILES)) {
    const abs = path.join(root, file);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      found[key] = file;
    }
  }
  return found;
}

const OWNED_KEYS = ["version", "design", "product", "paths", "workspace", "packages", "docs"];

const DEFAULT_PACKAGES = { core: "packages/core" };

const DEFAULT_ENDPOINT_DOCS = "docs/endpoints";

const PATH_CANDIDATES = {
  core: ["core"],
  lib: ["lib", "libs"],
  hooks: ["hooks"],
  components: ["components"],
  views: ["views", "pages"],
  store: ["store", "stores"],
};

const HEADER = "# Config de haui-deck. La mantiene /deck-core-init; puedes editarla a mano.\n";

const PACKAGES_NOTE =
  "# Paquetes compartidos del monorepo. /deck-core-init los propuso: revísalos y cambia approved a true\n" +
  "# (o ejecuta /deck-core-init approve). Las carpetas internas de cada app siguen el estándar y están en su tsconfig.\n";

const PATHS_NOTE =
  "# Dónde se guarda cada cosa. /deck-core-init las detectó: revísalas y cambia approved a true\n" +
  "# (o ejecuta /deck-core-init approve). Mientras sea false, las skills que escriben archivos se niegan.\n";

export function detectPaths(root, current = {}) {
  const src = current.src ?? "src";
  const detected = { src };
  for (const [key, names] of Object.entries(PATH_CANDIDATES)) {
    const existing = names.find((name) => fs.existsSync(path.join(root, src, name)));
    detected[key] = current[key] ?? path.posix.join(src, existing ?? names[0]);
  }
  return detected;
}

function mergePaths(root, current) {
  const base = current && typeof current === "object" ? current : {};
  const detected = detectPaths(root, base);
  const complete = PATH_KEYS.every((key) => typeof base[key] === "string" && base[key] !== "");
  const approved = complete && base.approved === true;
  const ordered = { approved };
  for (const key of PATH_KEYS) ordered[key] = detected[key];
  const extra = Object.fromEntries(Object.entries(base).filter(([key]) => key !== "approved" && !PATH_KEYS.includes(key)));
  return { ...ordered, ...extra };
}

function readPackageJson(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  } catch {
    return null;
  }
}

function skipReason(dir) {
  const pkg = readPackageJson(dir);
  if (!pkg) return "sin package.json válido";
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps.next || (deps.react && deps.vite)) return null;
  return "no es Next ni React con Vite";
}

/**
 * Detecta un Turborepo (`turbo.json` en la raíz) y sus apps: carpetas de `apps/*` con `next`, o con `react` y `vite`, en su `package.json`.
 * @returns {{ apps: Record<string, string>, skipped: { dir: string, reason: string }[] } | null} `null` si no es Turborepo.
 */
export function detectWorkspace(root) {
  if (!fs.existsSync(path.join(root, "turbo.json"))) return null;
  const apps = {};
  const skipped = [];
  const base = path.join(root, "apps");
  const names = fs.existsSync(base) ? fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];
  for (const name of names) {
    const dir = path.posix.join("apps", name);
    const reason = skipReason(path.join(base, name));
    if (reason) skipped.push({ dir, reason });
    else apps[name] = dir;
  }
  return { apps, skipped };
}

function mergeWorkspace(detected, current) {
  const base = current && typeof current === "object" ? current : {};
  const previous = base.apps && typeof base.apps === "object" ? base.apps : {};
  const apps = Object.fromEntries(Object.keys(detected.apps).map((name) => [name, typeof previous[name] === "string" ? previous[name] : detected.apps[name]]));
  return { ...base, tool: "turborepo", apps };
}

function mergePackages(current) {
  const base = current && typeof current === "object" ? current : {};
  const keys = Object.keys(DEFAULT_PACKAGES);
  const complete = keys.every((key) => typeof base[key] === "string" && base[key] !== "");
  const ordered = { approved: complete && base.approved === true };
  for (const key of keys) ordered[key] = typeof base[key] === "string" && base[key] !== "" ? base[key] : DEFAULT_PACKAGES[key];
  const extra = Object.fromEntries(Object.entries(base).filter(([key]) => key !== "approved" && !keys.includes(key)));
  return { ...ordered, ...extra };
}

function mergeDocs(current, legacy) {
  const base = current && typeof current === "object" ? current : {};
  const endpoints = typeof base.endpoints === "string" && base.endpoints !== "" ? base.endpoints : legacy ?? DEFAULT_ENDPOINT_DOCS;
  return { ...base, endpoints };
}

export function buildConfig(found, extra = {}, root = null) {
  const config = {
    version: 1,
    design: found.design ?? null,
    product: found.product ?? null,
  };
  if (root) {
    const workspace = detectWorkspace(root);
    if (workspace) {
      config.workspace = mergeWorkspace(workspace, extra.workspace);
      config.packages = mergePackages(extra.packages);
    } else {
      config.paths = mergePaths(root, extra.paths);
    }
    const legacy = extra.paths?.endpointDocs;
    config.docs = mergeDocs(extra.docs, typeof legacy === "string" && legacy !== "" ? legacy : null);
  }
  const rest = Object.fromEntries(Object.entries(extra).filter(([key]) => !OWNED_KEYS.includes(key)));
  return { ...config, ...rest };
}

function readPrevious(configPath, text = null) {
  if (text === null && !fs.existsSync(configPath)) return {};
  try {
    return parseYaml(text ?? fs.readFileSync(configPath, "utf8"));
  } catch {
    return {};
  }
}

/**
 * Migra `paths.endpointDocs` a `docs.endpoints` editando el texto, para no perder los comentarios del usuario.
 * Si `docs.endpoints` ya existe, solo quita la clave antigua.
 */
export function migrateEndpointDocs(text) {
  const legacy = /^([ \t]+)endpointDocs:[ \t]*(.*)$/m;
  const block = text.match(/^paths:[ \t]*\n((?:[ \t]+.*\n|[ \t]*\n)*)/m);
  if (!block || !legacy.test(block[1])) return text;
  const line = block[1].match(legacy);
  const without = text.replace(block[0], `paths:\n${block[1].replace(`${line[0]}\n`, "").replace(line[0], "")}`);
  const value = line[2];
  if (/^docs:[ \t]*\n(?:[ \t]+.*\n|[ \t]*\n)*?[ \t]+endpoints:/m.test(without)) return without;
  if (/^docs:[ \t]*$/m.test(without)) return without.replace(/^docs:[ \t]*$/m, `docs:\n  endpoints: ${value}`);
  return `${without.replace(/\n*$/, "\n")}\ndocs:\n  endpoints: ${value}\n`;
}

function render(config) {
  const text = stringifyYaml(config)
    .replace(/^paths:$/m, `${PATHS_NOTE}paths:`)
    .replace(/^packages:$/m, `${PACKAGES_NOTE}packages:`);
  return `${HEADER}${text}`;
}

export function ensureHauiDeck(root, { write = true } = {}) {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error(`project root no existe: ${absRoot}`);
  }

  const found = detectContext(absRoot);
  const dir = path.join(absRoot, ".haui-deck");
  const configPath = configFile(absRoot);
  const original = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : null;
  const migrated = original === null ? null : migrateEndpointDocs(original);
  const previous = readPrevious(configPath, migrated);
  const config = buildConfig(found, previous, absRoot);

  const result = {
    root: absRoot,
    found,
    config,
    dir,
    configPath,
    createdDir: false,
    wroteConfig: false,
    backup: null,
    legacyJson: fs.existsSync(path.join(dir, "config.json")),
    workspace: detectWorkspace(absRoot),
    srcWarning: srcProblem(absRoot, config),
  };

  if (!write) {
    return result;
  }

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    result.createdDir = true;
  }

  if (original !== null && !isYaml(migrated)) {
    result.backup = `${configPath}.bak`;
    fs.copyFileSync(configPath, result.backup);
  }
  if (migrated !== null && migrated !== original && isYaml(migrated)) fs.writeFileSync(configPath, migrated, "utf8");
  const changed = original === null || !isDeepStrictEqual(previous, config);
  if (changed) {
    fs.writeFileSync(configPath, render(config), "utf8");
    result.wroteConfig = true;
  }

  return result;
}

/** Mensaje de `SrcRequiredError` si la app (o alguna app del Turborepo) tiene su código fuera de `src/`; `null` si todo está en orden. */
export function srcProblem(root, config) {
  const dirs = [];
  if (config.workspace) dirs.push(...Object.values(config.workspace.apps ?? {}).map((dir) => path.resolve(root, dir)));
  else dirs.push(root);
  for (const dir of dirs) {
    try {
      appSrc(dir);
    } catch (error) {
      if (error instanceof SrcRequiredError) return error.message;
      throw error;
    }
  }
  return null;
}

function isYaml(text) {
  try {
    parseYaml(text);
    return true;
  } catch {
    return false;
  }
}

/** Bloque que se aprueba: `packages` en un Turborepo y `paths` en una app normal. */
function approvalBlock(previous) {
  return previous.workspace ? "packages" : "paths";
}

export function approvePaths(root) {
  const absRoot = path.resolve(root);
  const file = configFile(absRoot);
  if (!fs.existsSync(file)) throw new Error(`falta ${CONFIG_FILE}: ejecuta /deck-core-init primero`);
  const previous = readPrevious(file);
  const problem = srcProblem(absRoot, previous);
  if (problem) throw new Error(`no se aprueban las rutas: ${problem}`);
  const section = approvalBlock(previous);
  const paths = previous[section];
  const keys = section === "packages" ? Object.keys(DEFAULT_PACKAGES) : PATH_KEYS;
  const missing = keys.filter((key) => !paths || typeof paths[key] !== "string" || paths[key] === "");
  if (missing.length) throw new Error(`faltan rutas en ${section}: ${missing.join(", ")}; ejecuta /deck-core-init para completarlas`);
  if (paths.approved === true) return { status: "already-approved", paths };
  const text = fs.readFileSync(file, "utf8");
  const edited = text.replace(new RegExp(`^(${section}:\\n(?:[ \\t]*#.*\\n|[ \\t]*\\n)*[ \\t]+approved:[ \\t]*)false\\b`, "m"), "$1true");
  const next = edited !== text ? edited : render({ ...previous, [section]: { ...paths, approved: true } });
  fs.writeFileSync(file, next, "utf8");
  return { status: "approved", paths: { ...paths, approved: true } };
}

const SETTABLE = {
  paths: PATH_KEYS,
  packages: Object.keys(DEFAULT_PACKAGES),
  docs: ["endpoints"],
};

function lineOf(section, key, value) {
  return stringifyYaml({ [key]: value }).trimEnd().replace(/^/, section === null ? "" : "  ");
}

function setInText(text, section, key, value) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line === `${section}:`);
  const next = lineOf(section, key, value);
  if (start === -1) return `${text.replace(/\n*$/, "\n")}\n${section}:\n${next}\n`;
  let end = start + 1;
  let last = start;
  while (end < lines.length && (/^[ \t]/.test(lines[end]) || lines[end].trim() === "")) {
    if (lines[end].trim() !== "") last = end;
    end += 1;
  }
  const at = lines.slice(start + 1, last + 1).findIndex((line) => new RegExp(`^[ \\t]+${key}:`).test(line));
  if (at === -1) lines.splice(last + 1, 0, next);
  else lines[start + 1 + at] = next;
  return lines.join("\n");
}

/**
 * Guarda una ruta que el usuario confirmó (`paths.core`, `packages.core`, `docs.endpoints`…) editando solo esa línea, para conservar los comentarios.
 * Rechaza claves desconocidas y rutas vacías, absolutas, con `..` o con caracteres de control (saltos de línea incluidos).
 * `packages.*` solo existe en un Turborepo (con `workspace`). Nunca aprueba: la aprobación es de `approve` (o del usuario al editar el config).
 */
export function setPath(root, dotted, value) {
  const absRoot = path.resolve(root);
  const file = configFile(absRoot);
  if (!fs.existsSync(file)) throw new Error(`falta ${CONFIG_FILE}: ejecuta /deck-core-init primero`);
  const [section, key, ...rest] = String(dotted).split(".");
  if (rest.length || !SETTABLE[section]?.includes(key)) {
    const valid = Object.entries(SETTABLE).flatMap(([name, keys]) => keys.map((k) => `${name}.${k}`));
    throw new Error(`clave desconocida "${dotted}": usa una de ${valid.join(", ")}`);
  }
  const previous = readPrevious(file);
  const workspace = section === "paths" && previous.workspace;
  if (section === "packages" && !previous.workspace) throw new Error(`"${dotted}" solo aplica en un Turborepo (falta workspace en ${CONFIG_FILE}): en una app normal usa paths.<clave>`);
  if (workspace) throw new Error(`"${dotted}" no aplica en un Turborepo (hay workspace en ${CONFIG_FILE}): usa packages.core; las carpetas internas de cada app siguen el estándar`);
  const text = String(value ?? "");
  if (text.trim() === "") throw new Error("falta la ruta");
  if (/[\u0000-\u001f\u007f]/.test(text)) throw new Error("la ruta no puede tener saltos de línea ni caracteres de control");
  if (path.posix.isAbsolute(text) || path.win32.isAbsolute(text)) throw new Error(`la ruta debe ser relativa a la raíz: "${text}"`);
  if (text.split(/[\\/]/).includes("..")) throw new Error(`la ruta no puede salir de la raíz (..): "${text}"`);
  const clean = path.posix.normalize(text.replaceAll("\\", "/")).replace(/\/$/, "");
  const next = setInText(fs.readFileSync(file, "utf8"), section, key, clean);
  if (!isYaml(next)) throw new Error(`no se pudo editar ${CONFIG_FILE}: corrígelo a mano`);
  fs.writeFileSync(file, next, "utf8");
  return { status: "set", key: dotted, path: clean };
}

function fail(errors, extra = {}) {
  console.error(JSON.stringify({ ok: false, errors, ...extra }, null, 2));
  process.exit(1);
}

function main(argv) {
  const check = argv.includes("--check");
  const approve = argv[0] === "approve";
  const set = argv[0] === "set";
  const args = argv.filter((a) => a !== "--check" && a !== "approve" && a !== "set");
  const root = (set ? args[2] : args[0]) ?? resolveRoot();

  if (set) {
    console.log(JSON.stringify(setPath(root, args[0], args[1]), null, 2));
    return;
  }

  if (approve) {
    console.log(JSON.stringify(approvePaths(root), null, 2));
    return;
  }

  if (check) {
    const planned = ensureHauiDeck(root, { write: false });
    const configPath = planned.configPath;
    if (!fs.existsSync(configPath)) {
      fail([`falta ${CONFIG_FILE}: ejecuta /deck-core-init primero`]);
    }
    const onDisk = parseYaml(fs.readFileSync(configPath, "utf8"));
    const warnings = [];
    const stale = [];
    for (const key of ["design", "product"]) {
      if (!(key in onDisk)) warnings.push(`${CONFIG_FILE} no tiene "${key}" (no configurado): ejecuta /deck-core-init para agregarlo`);
      else if (onDisk[key] !== planned.config[key]) stale.push(key);
    }
    if (stale.length) {
      fail([`config desfasada respecto a ${stale.map((key) => CONTEXT_FILES[key]).join("/")}`], { disk: onDisk, expected: planned.config });
    }
    console.log(JSON.stringify({ ok: true, pathsApproved: (onDisk.packages ?? onDisk.paths)?.approved === true, ...(warnings.length && { warnings }), config: onDisk }, null, 2));
    return;
  }

  const result = ensureHauiDeck(root, { write: true });
  const status = result.createdDir
    ? "created"
    : result.wroteConfig
      ? "updated"
      : "unchanged";
  console.log(
    JSON.stringify(
      {
        status,
        createdDir: result.createdDir,
        wroteConfig: result.wroteConfig,
        found: result.found,
        config: result.config,
        pathsApproved: (result.config.packages ?? result.config.paths).approved,
        workspace: result.workspace,
        configPath: result.configPath,
        backup: result.backup,
        srcWarning: result.srcWarning,
        legacyJson: result.legacyJson,
      },
      null,
      2,
    ),
  );
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    fail([String(err?.message ?? err)]);
  }
}
