#!/usr/bin/env node
/**
 * Copia assets/rules/*.md a <proyecto>/.claude/rules/ y registra su hash en
 * .claude/rules/.haui-deck.json. Una regla editada a mano (hash distinto al
 * registrado) se omite salvo --force.
 *
 * En un Turborepo (`workspace` en .haui-deck/config.yaml) los `paths:` de cada regla se reescriben: `src/**` pasa a
 * `<app>/src/**` por cada app de `workspace.apps` más `<packages.core>/src/**`, y `src/core/**` a `<packages.core>/src/**`.
 * Las reglas son de la raíz del proyecto, no de una app: se instalan en `<raíz>/.claude/rules/`.
 *
 * Usage: node apply-rules.mjs [projectRoot] [--force]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MissingPathError, readConfig, requirePath } from "./haui-config.mjs";

const SOURCE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../assets/rules",
);
const MANIFEST = ".haui-deck.json";

const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

function readManifest(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

const FRONTMATTER = /^---\n(paths:\n(?:  - '.*'\n)+)---\n/;

/**
 * En un Turborepo reescribe los `paths:` de una regla con el prefijo de las apps y el core de `packages`; en una app normal la devuelve igual.
 * @throws {MissingPathError} si hay `workspace` y falta `packages.core`.
 */
export function scopeRule(root, text) {
  const apps = readConfig(root).workspace?.apps;
  const match = text.match(FRONTMATTER);
  if (!apps || !match) return text;
  const core = path.relative(path.resolve(root), requirePath(root, "core")).split(path.sep).join("/");
  const dirs = Object.values(apps);
  const globs = [];
  for (const [, entry] of match[1].matchAll(/^ {2}- '(.*)'$/gm)) {
    if (entry.startsWith("src/core/")) globs.push(`${core}/src/${entry.slice("src/core/".length)}`);
    else if (entry.startsWith("src/")) globs.push(...dirs.map((dir) => `${dir}/${entry}`), `${core}/src/${entry.slice("src/".length)}`);
  }
  const lines = [...new Set(globs)].map((glob) => `  - '${glob}'\n`).join("");
  return `---\npaths:\n${lines}---\n${text.slice(match[0].length)}`;
}

export function applyRules(root, { force = false, sourceDir = SOURCE_DIR } = {}) {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error(`project root no existe: ${absRoot}`);
  }
  const sources = fs
    .readdirSync(sourceDir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((name) => [name, scopeRule(absRoot, fs.readFileSync(path.join(sourceDir, name), "utf8"))]);
  const targetDir = path.join(absRoot, ".claude", "rules");
  const manifestPath = path.join(targetDir, MANIFEST);
  fs.mkdirSync(targetDir, { recursive: true });
  const manifest = readManifest(manifestPath);

  const results = {};
  for (const [name, next] of sources) {
    const dest = path.join(targetDir, name);
    const nextHash = hash(next);

    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, next, "utf8");
      manifest[name] = nextHash;
      results[name] = "created";
      continue;
    }
    const current = fs.readFileSync(dest, "utf8");
    const currentHash = hash(current);
    if (currentHash === nextHash) {
      manifest[name] = nextHash;
      results[name] = "unchanged";
      continue;
    }
    const editedLocally = manifest[name] !== currentHash;
    if (editedLocally && !force) {
      results[name] = "skipped";
      continue;
    }
    fs.writeFileSync(dest, next, "utf8");
    manifest[name] = nextHash;
    results[name] = "updated";
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return { root: absRoot, targetDir, results };
}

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

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    const args = process.argv.slice(2);
    const force = args.includes("--force");
    const root = args.find((a) => !a.startsWith("--")) ?? resolveRoot();
    console.log(JSON.stringify(applyRules(root, { force }), null, 2));
  } catch (err) {
    if (err instanceof MissingPathError) console.error(JSON.stringify({ missing: err.key, suggestion: err.suggestion, message: err.message }));
    else console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
