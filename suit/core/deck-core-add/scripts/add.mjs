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
 * El catálogo se trae de GitHub bajo demanda (git, solo project/libs) o de una carpeta local. Un archivo editado a mano
 * (hash distinto al registrado en .haui-deck/libs.lock.json) no se pisa salvo con --force.
 */
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readConfig, requireApprovedPaths } from "./haui-config.mjs";

const DEFAULT_SOURCE = "github:haui-ju/haui-deck";
const DEFAULT_REF = "main";
const CATALOG_PATH = "project/libs";
const SRC_FOLDERS = ["lib", "hooks", "components", "core", "views", "store"];
const LOCK = path.join(".haui-deck", "libs.lock.json");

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
  const valued = new Set(["source", "ref", "manager"]);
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
  const pkg = readJson(path.join(catalogDir, "package.json"));
  const versions = { ...pkg.dependencies, ...pkg.devDependencies };
  const errors = manifestErrors(manifest, catalogDir, versions);
  if (errors.length) throw new Error(`catalog/${name}.json inválido: ${errors.join("; ")}`);
  const pin = (names) => Object.fromEntries((names ?? []).map((dep) => [dep, versions[dep]]));
  return { manifest: { ...manifest, name, dependencies: pin(manifest.dependencies), devDependencies: pin(manifest.devDependencies) }, dir: catalogDir };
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
  for (const key of ["requires", "needs", "notes"]) {
    if (key in manifest && !(Array.isArray(manifest[key]) && manifest[key].every((item) => typeof item === "string"))) errors.push(`${key} debe ser una lista de textos`);
  }
  return errors;
}

export function detectManager(root, forced) {
  if (forced) return forced;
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

export function installCommands(manager, dependencies, devDependencies) {
  const spec = (map) => Object.entries(map).map(([name, range]) => `${name}@${range}`);
  const commands = [];
  if (Object.keys(dependencies).length) commands.push([...INSTALL[manager].prod, ...spec(dependencies)]);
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

export function planLib(root, config, catalogDir, name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const { manifest, dir } = readManifest(catalogDir, name);
  const lock = readJson(path.join(root, LOCK))[name];
  const pkg = readJson(path.join(root, "package.json"));
  const declared = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = (map) => Object.fromEntries(Object.entries(map ?? {}).filter(([dep]) => !(dep in declared)));
  const files = manifest.files.map((file) => {
    const to = destination(file, config);
    const content = fs.readFileSync(path.join(dir, file), "utf8");
    return { to, content, state: fileState(root, to, content, lock) };
  });
  const required = (manifest.requires ?? []).flatMap((other) => planLib(root, config, catalogDir, other, seen));
  const own = {
    name,
    version: manifest.version,
    description: manifest.description,
    files,
    dependencies: missing(manifest.dependencies),
    devDependencies: missing(manifest.devDependencies),
    needs: (manifest.needs ?? []).filter((need) => !fs.existsSync(path.join(root, need))),
    notes: manifest.notes ?? [],
  };
  return [...required, own];
}

function describePlan(plan) {
  return plan.map(({ files, ...rest }) => ({ ...rest, files: files.map(({ to, state }) => ({ to, state })) }));
}

export function applyPlan(root, plan, { install, force, manager, dryRun }) {
  const missingDeps = plan.some((lib) => Object.keys(lib.dependencies).length || Object.keys(lib.devDependencies).length);
  if (missingDeps && install === undefined) {
    throw new Error("Faltan dependencias: pide la aprobación del usuario y ejecuta con --install (instalar y copiar) o --no-install (solo copiar)");
  }
  const lock = readJson(path.join(root, LOCK));
  const results = [];
  for (const lib of plan) {
    const commands = install ? installCommands(manager, lib.dependencies, lib.devDependencies) : [];
    for (const command of commands) if (!dryRun) execFileSync(command[0], command.slice(1), { cwd: root, stdio: "inherit" });
    const states = {};
    const entry = (lock[lib.name] = { version: lib.version, files: lock[lib.name]?.files ?? {} });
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
      installed: install ? commands.map((command) => command.join(" ")) : [],
      pendingDependencies: install ? {} : { ...lib.dependencies, ...lib.devDependencies },
      needs: lib.needs,
      notes: lib.notes,
    });
  }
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
  const config = command === "list" ? {} : requireApprovedPaths(root);
  const catalog = fetchCatalog(source, ref);
  try {
    if (command === "list") return console.log(JSON.stringify({ origin: catalog.origin, libs: listLibs(catalog.dir) }, null, 2));
    const plan = planLib(root, config, catalog.dir, name);
    const manager = detectManager(root, flags.manager);
    if (command === "plan") return console.log(JSON.stringify({ origin: catalog.origin, manager, libs: describePlan(plan) }, null, 2));
    if (flags.install && flags["no-install"]) throw new Error("Usa --install o --no-install, no ambos");
    const install = flags.install ? true : flags["no-install"] ? false : undefined;
    const results = applyPlan(root, plan, { install, force: Boolean(flags.force), manager, dryRun: process.env.DECK_ADD_DRY_RUN === "1" });
    console.log(JSON.stringify({ origin: catalog.origin, manager, libs: results }, null, 2));
  } finally {
    catalog.cleanup();
  }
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
