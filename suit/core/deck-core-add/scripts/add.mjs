#!/usr/bin/env node
/**
 * Mueve una librería del catálogo del deck (project/libs, manifiesto catalog/<nombre>.json) al proyecto.
 *
 *   list                       librerías disponibles
 *   plan <lib>                 qué archivos se copiarían y qué dependencias faltan; no escribe nada
 *   apply <lib> --install      instala las dependencias que faltan y copia los archivos
 *   apply <lib> --no-install   copia los archivos sin instalar (las dependencias quedan pendientes)
 *
 * Opciones: --source <ruta|url|github:dueño/repo>  --ref <rama o tag>  --force
 * plan y apply exigen que las rutas de .haui-deck/config.yaml (paths) estén aprobadas; src/lib/x del catálogo va a paths.lib, src/hooks a paths.hooks, etc.
 * En un Turborepo (`workspace` en el config) trabajan sobre la app resuelta (--app <nombre> o la carpeta donde se ejecuta): las dependencias
 * se instalan con el directorio de esa app, los archivos de copia van a <carpeta> bajo src/ de la app (una app sin src/ se rechaza con el paso a seguir) y los de core a packages.core/src.
 * El .npmrc, el candado (.haui-deck/libs.lock.json) y el gestor (lockfile) son de la raíz.
 * El catálogo se trae de GitHub bajo demanda (git, solo project/libs) o de una carpeta local. Un archivo editado a mano
 * (hash distinto al registrado en .haui-deck/libs.lock.json) no se pisa salvo con --force.
 */
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { MissingPathError, appSrc, assertRealInside, readConfig, requireApprovedPaths, requirePath, resolveApp, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };

const DEFAULT_SOURCE = "github:haui-ju/haui-deck";
const DEFAULT_REF = "main";
const CATALOG_PATH = "project/libs";
const TOKEN_ENV = "GITHUB_TOKEN";
const SRC_FOLDERS = ["lib", "hooks", "components", "core", "views", "store"];
const LOCK = path.join(".haui-deck", "libs.lock.json");

const LIB_NAME = /^[a-z][a-z0-9-]*$/;
const SKILLS_DIR = path.join(".claude", "skills");

const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

function readJson(file, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

export function parseArgs(argv) {
  const args = { positional: [], flags: {} };
  const valued = new Set(["source", "ref", "manager", "app"]);
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item.startsWith("--")) args.positional.push(item);
    else if (valued.has(item.slice(2))) args.flags[item.slice(2)] = argv[++i];
    else args.flags[item.slice(2)] = true;
  }
  return args;
}

export function catalogUrl(source) {
  if (source.startsWith("github:")) return `https://github.com/${source.slice("github:".length)}.git`;
  return source;
}

export function fetchCatalog(source, ref) {
  if (fs.existsSync(source) && fs.statSync(source).isDirectory()) {
    const nested = path.join(source, CATALOG_PATH);
    const dir = fs.existsSync(nested) ? nested : source;
    return { dir, origin: source, cleanup: () => undefined };
  }
  const url = catalogUrl(source);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "deck-catalog-"));
  const env = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
  try {
    execFileSync("git", ["clone", "--quiet", "--depth", "1", "--branch", ref, "--filter=blob:none", "--sparse", url, tmp], { env, stdio: "pipe" });
    execFileSync("git", ["-C", tmp, "sparse-checkout", "set", CATALOG_PATH], { env, stdio: "pipe" });
  } catch (error) {
    fs.rmSync(tmp, { recursive: true, force: true });
    const detail = String(error.stderr ?? error.message).trim().split("\n").pop();
    throw new Error(`No se pudo traer el catálogo de ${url}@${ref}: ${detail}. Revisa la red y el acceso al repositorio, o usa --source <carpeta local>`);
  }
  return { dir: path.join(tmp, CATALOG_PATH), origin: `${url}@${ref}`, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

export function listLibs(catalogDir) {
  const dir = path.join(catalogDir, "catalog");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => ({ name: file.slice(0, -".json".length), description: readJson(path.join(dir, file)).description ?? "" }));
}

export function destination(file, paths) {
  const [root, folder, ...rest] = file.split("/");
  if (root !== "src") return file;
  if (SRC_FOLDERS.includes(folder)) return path.posix.join(paths[folder], ...rest);
  return path.posix.join(paths.src, folder, ...rest);
}

export function readManifest(catalogDir, name) {
  const file = path.join(catalogDir, "catalog", `${name}.json`);
  if (!fs.existsSync(file)) {
    const available = listLibs(catalogDir).map((lib) => lib.name).join(", ") || "ninguna";
    throw new Error(`La librería "${name}" no existe en el catálogo. Disponibles: ${available}`);
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new Error(`catalog/${name}.json no es JSON válido`);
  }
  if (manifest.kind === "package") return { manifest: readPackage(catalogDir, name, manifest), dir: catalogDir };
  const pkg = readJson(path.join(catalogDir, "package.json"));
  const versions = { ...pkg.dependencies, ...pkg.devDependencies };
  const errors = manifestErrors(manifest, catalogDir, versions);
  if (errors.length) throw new Error(`catalog/${name}.json inválido: ${errors.join("; ")}`);
  const pin = (names) => Object.fromEntries((names ?? []).map((dep) => [dep, versions[dep]]));
  return { manifest: { ...manifest, name, dependencies: pin(manifest.dependencies), devDependencies: pin(manifest.devDependencies) }, dir: catalogDir };
}

function readPackage(catalogDir, name, manifest) {
  const file = path.join(catalogDir, "packages", name, "package.json");
  if (typeof manifest.package !== "string") throw new Error(`catalog/${name}.json inválido: package debe ser el nombre del paquete`);
  if (!fs.existsSync(file)) throw new Error(`catalog/${name}.json inválido: no existe packages/${name}/package.json`);
  const errors = notesErrors(manifest);
  if (errors.length) throw new Error(`catalog/${name}.json inválido: ${errors.join("; ")}`);
  const pkg = readJson(file);
  if (pkg.name !== manifest.package) throw new Error(`catalog/${name}.json inválido: packages/${name}/package.json se llama ${pkg.name} y el manifiesto dice ${manifest.package}`);
  const optional = pkg.peerDependenciesMeta ?? {};
  const peers = Object.fromEntries(Object.entries(pkg.peerDependencies ?? {}).filter(([dep]) => !optional[dep]?.optional));
  return { ...manifest, name, version: pkg.version, registry: pkg.publishConfig?.registry, peers, peerRanges: pkg.peerDependencies ?? {}, files: [], dependencies: {}, devDependencies: {} };
}

const versionParts = (text) => {
  const found = /(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/.exec(text);
  if (!found) return null;
  return [Number(found[1]), /^\d+$/.test(found[2] ?? "") ? Number(found[2]) : null, /^\d+$/.test(found[3] ?? "") ? Number(found[3]) : null];
};

const compareVersions = (a, b) => {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
};

function comparatorHolds(version, comparator) {
  const [, operator, text] = /^(\^|~|>=|<=|>|<|=)?\s*(.*)$/.exec(comparator);
  const parts = versionParts(text);
  if (!parts) return true;
  const low = [parts[0], parts[1] ?? 0, parts[2] ?? 0];
  const order = compareVersions(version, low);
  if (operator === ">=") return order >= 0;
  if (operator === ">") return order > 0;
  if (operator === "<=") return compareVersions(version, [parts[0], parts[1] ?? Infinity, parts[2] ?? Infinity]) <= 0;
  if (operator === "<") return order < 0;
  if (operator === "^") return order >= 0 && version[0] === parts[0] && (parts[0] > 0 || version[1] === low[1]);
  if (operator === "~") return order >= 0 && version[0] === parts[0] && version[1] === low[1];
  if (parts[1] === null) return version[0] === parts[0];
  if (parts[2] === null) return version[0] === parts[0] && version[1] === parts[1];
  return order === 0;
}

/** Si `version` (x.y.z) cumple `range` (exacto, ^, ~, >=, <, 19.x, `a || b`, comparadores separados por espacio). Un rango que no entiende lo da por cumplido. */
export function satisfies(version, range) {
  const parts = versionParts(version);
  if (!parts) return true;
  const full = [parts[0], parts[1] ?? 0, parts[2] ?? 0];
  return range.split("||").some((set) => {
    const text = set.trim().replace(/(>=|<=|>|<|=|\^|~)\s+/g, "$1");
    if (text === "" || text === "*") return true;
    return text.split(/\s+/).every((comparator) => comparatorHolds(full, comparator));
  });
}

/** Peers del paquete (también los opcionales) que el proyecto ya declara y no cumplen su rango; toma la versión instalada y, si no, la declarada. */
export function peersOutOfRange(appRoot, ranges, declared) {
  const out = [];
  for (const [name, required] of Object.entries(ranges ?? {})) {
    if (!(name in declared)) continue;
    const installed = readJson(path.join(appRoot, "node_modules", name, "package.json")).version;
    const found = installed ?? declared[name];
    if (!satisfies(found, required)) out.push({ name, required, found });
  }
  return out;
}

/**
 * Si un `.npmrc` ya trae un `_authToken` para el host con valor: un texto, o una variable de entorno que existe.
 * Solo lee para saber si hay token; nunca lo devuelve.
 */
function npmrcHasToken(file, host) {
  if (!fs.existsSync(file)) return false;
  const prefix = `//${host}/:_authToken=`;
  return fs.readFileSync(file, "utf8").split(/\r?\n/).some((line) => {
    if (!line.trim().startsWith(prefix)) return false;
    const value = line.trim().slice(prefix.length).trim();
    const variable = /^\$\{(\w+)\}$/.exec(value);
    if (variable) return Boolean(process.env[variable[1]]);
    return value !== "";
  });
}

function npmrcPlan(root, manifest) {
  const scope = manifest.package.split("/")[0];
  const host = manifest.registry.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const wanted = [`${scope}:registry=${manifest.registry}`, `//${host}/:_authToken=\${${TOKEN_ENV}}`];
  const file = path.join(root, ".npmrc");
  assertRealInside(root, file, ".npmrc");
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/) : [];
  const has = (line) => current.some((item) => item.split("=")[0] === line.split("=")[0]);
  const configured = npmrcHasToken(file, host) || npmrcHasToken(path.join(os.homedir(), ".npmrc"), host);
  const missing = wanted.filter((line) => !has(line) && !(configured && line.includes("_authToken")));
  return { missing, tokenEnv: TOKEN_ENV, tokenSet: Boolean(process.env[TOKEN_ENV]) || configured };
}

function manifestErrors(manifest, dir, versions) {
  const errors = [];
  if (!Array.isArray(manifest.files) || !manifest.files.length) errors.push("files debe ser una lista con al menos un archivo");
  for (const file of manifest.files ?? []) {
    if (typeof file !== "string") errors.push("cada archivo debe ser un texto con su ruta");
    else if (path.isAbsolute(file) || file.split(/[\\/]/).includes("..")) errors.push(`ruta inválida: ${file}`);
    else if (!fs.existsSync(path.join(dir, file))) errors.push(`no existe ${file}`);
  }
  for (const key of ["dependencies", "devDependencies"]) {
    const value = manifest[key] ?? [];
    if (!Array.isArray(value) || value.some((dep) => typeof dep !== "string")) errors.push(`${key} debe ser una lista de nombres de paquete`);
    else value.filter((dep) => !(dep in versions)).forEach((dep) => errors.push(`${dep} no está en el package.json del catálogo`));
  }
  for (const key of ["requires", "needs"]) {
    if (key in manifest && !(Array.isArray(manifest[key]) && manifest[key].every((item) => typeof item === "string"))) errors.push(`${key} debe ser una lista de textos`);
  }
  errors.push(...notesErrors(manifest));
  return errors;
}

/** Una nota es un texto o `{ text, unlessExists?, unlessSkill? }`; `{app}` en el texto se escribe ` --app <nombre>` si hay una app resuelta en un Turborepo y nada si no. Se oculta si la ruta (relativa a la app) existe o si la skill está instalada. */
function notesErrors(manifest) {
  if (!("notes" in manifest)) return [];
  const valid = (note) =>
    typeof note === "string" ||
    (note !== null && typeof note === "object" && !Array.isArray(note) && typeof note.text === "string" &&
      ["unlessExists", "unlessSkill"].every((key) => !(key in note) || (typeof note[key] === "string" && note[key] !== "")) &&
      ![".", ".."].includes(note.unlessSkill));
  return Array.isArray(manifest.notes) && manifest.notes.every(valid) ? [] : ["notes debe ser una lista de textos u objetos { text, unlessExists?, unlessSkill? }"];
}

/** Si la skill está instalada en `.claude/skills/` del proyecto, de la app (Turborepo) o en `~/.claude/skills/`. */
function skillInstalled(name, ...roots) {
  if (!/^[\w.-]+$/.test(name) || name === "." || name === "..") return false;
  return [...roots, os.homedir()].some((dir) => fs.existsSync(path.join(dir, SKILLS_DIR, name)));
}

/** Textos de las notas que aún aplican según el estado real de la app. */
export function activeNotes(notes, { root, appRoot, app }) {
  const render = (text) => text.replaceAll("{app}", app ? ` --app ${app}` : "");
  return (notes ?? []).flatMap((note) => {
    if (typeof note === "string") return [render(note)];
    if (note.unlessExists && !path.isAbsolute(note.unlessExists) && !note.unlessExists.split(/[\\/]/).includes("..") && fs.existsSync(path.join(appRoot, note.unlessExists))) return [];
    if (note.unlessSkill && skillInstalled(note.unlessSkill, root, appRoot)) return [];
    return [render(note.text)];
  });
}

export function detectManager(root, forced) {
  if (forced !== undefined) {
    if (typeof forced !== "string" || !Object.hasOwn(INSTALL, forced)) throw new Error(`Gestor no soportado: ${typeof forced === "string" ? `"${forced}"` : "falta el valor de --manager"}. Usa ${Object.keys(INSTALL).join(", ")}`);
    return forced;
  }
  if (fs.existsSync(path.join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (fs.existsSync(path.join(root, "yarn.lock"))) return "yarn";
  if (fs.existsSync(path.join(root, "bun.lock")) || fs.existsSync(path.join(root, "bun.lockb"))) return "bun";
  return "npm";
}

const INSTALL = {
  pnpm: { prod: ["pnpm", "add"], dev: ["pnpm", "add", "-D"] },
  yarn: { prod: ["yarn", "add"], dev: ["yarn", "add", "-D"] },
  bun: { prod: ["bun", "add"], dev: ["bun", "add", "-d"] },
  npm: { prod: ["npm", "install"], dev: ["npm", "install", "--save-dev"] },
};

const EXACT = { pnpm: "--save-exact", yarn: "--exact", bun: "--exact", npm: "--save-exact" };

export function installCommands(manager, dependencies, devDependencies, exact = false) {
  const spec = (map) => Object.entries(map).map(([name, range]) => `${name}@${range}`);
  const commands = [];
  const flag = exact ? [EXACT[manager]] : [];
  if (Object.keys(dependencies).length) commands.push([...INSTALL[manager].prod, ...flag, ...spec(dependencies)]);
  if (Object.keys(devDependencies).length) commands.push([...INSTALL[manager].dev, ...spec(devDependencies)]);
  return commands;
}

function fileState(root, rel, content, lock) {
  const dest = path.join(root, rel);
  if (!fs.existsSync(dest)) return "new";
  const current = fs.readFileSync(dest, "utf8");
  if (current === content) return "same";
  if (lock?.files?.[rel] === hash(current)) return "update";
  return lock?.files?.[rel] ? "edited" : "exists";
}

/**
 * Rutas de una app de Turborepo: las carpetas estándar bajo `<app>/src` y el core del paquete compartido (`packages.core/src`).
 * El core se resuelve al usarlo: si falta `packages.core` o no está aprobado, falla entonces (y solo si una librería lo necesita).
 */
export function appPaths(root, target) {
  const src = path.posix.join(target.dir, appSrc(path.resolve(root, target.dir)));
  const paths = { src };
  for (const folder of SRC_FOLDERS.filter((name) => name !== "core")) paths[folder] = path.posix.join(src, folder);
  Object.defineProperty(paths, "core", {
    enumerable: true,
    get() {
      const packages = readConfig(root).packages;
      if (packages?.approved !== true) throw new Error("Las rutas de packages en .haui-deck/config.yaml aún no están aprobadas. Revísalas y cambia \"packages.approved\" a true, o ejecuta /deck-core-init approve");
      return path.posix.join(path.relative(path.resolve(root), requirePath(root, "core")).split(path.sep).join("/"), "src");
    },
  });
  return paths;
}

/** Clave de una librería en el candado: su nombre, y en un Turborepo `<app>:<nombre>` porque cada app copia la suya. */
const lockKey = (name, appName) => (appName ? `${appName}:${name}` : name);

export function planLib(root, config, catalogDir, name, seen = new Set(), app = { name: null, root }) {
  const appRoot = app.root;
  if (seen.has(name)) return [];
  seen.add(name);
  const { manifest, dir } = readManifest(catalogDir, name);
  const lock = readJson(path.join(root, LOCK))[lockKey(name, app.name)];
  const pkg = readJson(path.join(appRoot, "package.json"));
  const declared = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = (map) => Object.fromEntries(Object.entries(map ?? {}).filter(([dep]) => !(dep in declared)));
  const paths = manifest.files.length && typeof config === "function" ? config() : config;
  const files = manifest.files.map((file) => {
    const to = destination(file, paths);
    const content = fs.readFileSync(path.join(dir, file), "utf8");
    return { to, content, state: fileState(root, to, content, lock) };
  });
  const required = (manifest.requires ?? []).flatMap((other) => planLib(root, config, catalogDir, other, seen, app));
  const own = {
    name,
    version: manifest.version,
    description: manifest.description,
    files,
    dependencies: missing(manifest.dependencies),
    devDependencies: missing(manifest.devDependencies),
    peers: missing(manifest.peers),
    needs: (manifest.needs ?? []).filter((need) => !fs.existsSync(path.join(appRoot, need))),
    notes: activeNotes(manifest.notes, { root, appRoot, app: app.name }),
  };
  if (manifest.kind === "package") {
    own.kind = "package";
    own.package = manifest.package;
    own.registry = manifest.registry;
    own.dependencies = declared[manifest.package] === manifest.version ? {} : { [manifest.package]: manifest.version };
    own.npmrc = npmrcPlan(root, manifest);
    own.peersOutOfRange = peersOutOfRange(appRoot, manifest.peerRanges, declared);
    for (const peer of own.peersOutOfRange) own.notes = [...own.notes, `${peer.name} ${peer.found} del proyecto no cumple el rango ${peer.required} que declara ${manifest.package}: actualízalo o ajusta el paquete antes de seguir`];
    if (!own.npmrc.tokenSet) own.notes = [...own.notes, `Falta ${TOKEN_ENV} en el entorno o un _authToken en tu .npmrc (token con permiso read:packages): sin él la instalación falla`];
  }
  return [...required, own];
}

function describePlan(plan) {
  return plan.map(({ files, ...rest }) => ({ ...rest, files: files.map(({ to, state }) => ({ to, state })) }));
}

function writeNpmrc(root, lines) {
  if (!lines.length) return [];
  const file = path.join(root, ".npmrc");
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const separator = current === "" || current.endsWith("\n") ? "" : "\n";
  fs.writeFileSync(file, `${current}${separator}${lines.join("\n")}\n`, "utf8");
  return lines;
}

export function applyPlan(root, plan, { install, force, manager, dryRun, app = { name: null, root } }) {
  const appRoot = app.root;
  const missingDeps = plan.some((lib) => Object.keys(lib.dependencies).length || Object.keys(lib.devDependencies).length || Object.keys(lib.peers).length);
  if (missingDeps && install === undefined) {
    throw new Error("Faltan dependencias: pide la aprobación del usuario y ejecuta con --install (instalar y copiar) o --no-install (solo copiar)");
  }
  for (const lib of plan) for (const file of lib.files) assertRealInside(root, path.join(root, file.to), file.to);
  assertRealInside(root, path.join(root, ".npmrc"), ".npmrc");
  assertRealInside(root, path.join(root, LOCK), LOCK);
  const lock = readJson(path.join(root, LOCK));
  const results = [];
  for (const lib of plan) {
    const npmrcWritten = install && lib.kind === "package" ? writeNpmrc(root, lib.npmrc.missing) : [];
    const commands = install ? [...installCommands(manager, lib.dependencies, lib.devDependencies, lib.kind === "package"), ...installCommands(manager, lib.peers, {})] : [];
    for (const command of commands) if (!dryRun) execFileSync(command[0], command.slice(1), { cwd: appRoot, stdio: "inherit" });
    const states = {};
    const key = lockKey(lib.name, app.name);
    const pending = !install && (Object.keys(lib.dependencies).length || Object.keys(lib.devDependencies).length || Object.keys(lib.peers).length);
    const entry = (lock[key] = { version: lib.version, ...(pending ? { installed: false } : {}), ...(lib.kind === "package" ? { package: lib.package } : {}), files: lock[key]?.files ?? {} });
    for (const file of lib.files) {
      const dest = path.join(root, file.to);
      const writable = ["new", "update"].includes(file.state) || (force && file.state !== "same");
      if (writable) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, file.content, "utf8");
      }
      const final = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : file.content;
      if (writable || file.state === "same") entry.files[file.to] = hash(final);
      states[file.to] = writable ? (file.state === "new" ? "created" : "updated") : file.state === "same" ? "unchanged" : "skipped";
    }
    entry.files = Object.fromEntries(Object.entries(entry.files).filter(([file]) => lib.files.some((item) => item.to === file)));
    results.push({
      name: lib.name,
      files: states,
      ...(lib.kind === "package" ? { package: lib.package, npmrcWritten } : {}),
      installed: install ? commands.map((command) => command.join(" ")) : [],
      pendingDependencies: install ? {} : { ...lib.dependencies, ...lib.devDependencies, ...lib.peers },
      needs: lib.needs,
      notes: lib.notes,
    });
  }
  assertRealInside(root, path.join(root, LOCK), LOCK);
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  fs.writeFileSync(path.join(root, LOCK), `${JSON.stringify(lock, null, 2)}\n`, "utf8");
  return results;
}

function main(argv) {
  const { positional, flags } = parseArgs(argv);
  const [command, name] = positional;
  const root = resolveRoot();
  const settings = readConfig(root).catalog ?? {};
  const source = flags.source ?? process.env.DECK_CATALOG ?? settings.source ?? DEFAULT_SOURCE;
  const ref = flags.ref ?? settings.ref ?? DEFAULT_REF;
  if (!["list", "plan", "apply"].includes(command) || (command !== "list" && !name)) {
    throw new Error("Uso: add.mjs list | plan <lib> | apply <lib> (--install | --no-install) [--force] [--source …] [--ref …]");
  }
  if (command !== "list") {
    if (!LIB_NAME.test(name)) throw new Error(`Nombre de librería inválido "${name}": usa minúsculas, números y guiones (${LIB_NAME.source}). Mira las disponibles con add.mjs list`);
    if ("manager" in flags) detectManager(root, flags.manager ?? null);
  }
  const app = command === "list" ? { name: null, dir: ".", root } : resolveApp(root, { app: flags.app });
  if (command !== "list") appSrc(app.root);
  const config = () => (app.name ? appPaths(root, app) : requireApprovedPaths(root));
  const catalog = fetchCatalog(source, ref);
  try {
    if (command === "list") {
      const libs = listLibs(catalog.dir);
      const message = libs.length ? undefined : "No hay librerías en el catálogo";
      return console.log(JSON.stringify({ origin: catalog.origin, libs, ...(message && { message }) }, null, 2));
    }
    const plan = planLib(root, config, catalog.dir, name, new Set(), app);
    const manager = detectManager(root, flags.manager);
    if (command === "plan") return console.log(JSON.stringify({ origin: catalog.origin, ...(app.name && { app: app.name }), manager, libs: describePlan(plan) }, null, 2));
    if (flags.install && flags["no-install"]) throw new Error("Usa --install o --no-install, no ambos");
    const install = flags.install ? true : flags["no-install"] ? false : undefined;
    const results = applyPlan(root, plan, { install, force: Boolean(flags.force), manager, dryRun: process.env.DECK_ADD_DRY_RUN === "1", app });
    console.log(JSON.stringify({ origin: catalog.origin, ...(app.name && { app: app.name }), manager, libs: results }, null, 2));
  } finally {
    catalog.cleanup();
  }
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    if (err instanceof MissingPathError) console.error(JSON.stringify({ missing: err.key, suggestion: err.suggestion, message: err.message }));
    else console.error(JSON.stringify({ ok: false, errors: [String(err?.message ?? err)] }, null, 2));
    process.exit(1);
  }
}
