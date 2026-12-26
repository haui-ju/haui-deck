#!/usr/bin/env node
/**
 * ensure-haui-deck.mjs
 *
 * Orden fijo:
 * 1) Validar qué archivos de contexto existen en la raíz del proyecto
 * 2) Crear .haui-deck/ si falta
 * 3) Escribir config.yaml con version, design, product (solo los documentos que existen) y paths
 *
 * No crea DESIGN.md ni PRODUCT.md.
 * paths se detecta del proyecto y queda con approved: false hasta que el usuario lo apruebe; los valores que ya existan se conservan.
 * Las claves que agreguen otras suits (p. ej. libs, catalog) se conservan.
 * No crea index/components/tokens.
 *
 * Usage:
 *   node ensure-haui-deck.mjs [projectRoot]
 *   node ensure-haui-deck.mjs --check [projectRoot]   # dry-run, exit 1 si config desfasada
 *   node ensure-haui-deck.mjs approve [projectRoot]   # paths.approved: true
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CONFIG_FILE, PATH_KEYS, configPath as configFile, parseYaml, stringifyYaml } from "./haui-config.mjs";

const CONTEXT_FILES = {
  design: "DESIGN.md",
  product: "PRODUCT.md",
};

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

const OWNED_KEYS = ["version", "design", "product", "paths"];

const PATH_CANDIDATES = {
  core: ["core"],
  lib: ["lib", "libs"],
  hooks: ["hooks"],
  components: ["components"],
  views: ["views", "pages"],
  store: ["store", "stores"],
};

const HEADER = "# Config de haui-deck. La mantiene /deck-core-init; puedes editarla a mano.\n";

const PATHS_NOTE =
  "# Dónde se guarda cada cosa. /deck-core-init las detectó: revísalas y cambia approved a true\n" +
  "# (o ejecuta /deck-core-init approve). Mientras sea false, las skills que escriben archivos se niegan.\n";

export function detectPaths(root, current = {}) {
  const src = current.src ?? "src";
  const detected = { src, endpointDocs: current.endpointDocs ?? "docs/endpoints" };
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

export function buildConfig(found, extra = {}, root = null) {
  const config = {
    version: 1,
    design: found.design ?? null,
    product: found.product ?? null,
  };
  if (root) config.paths = mergePaths(root, extra.paths);
  const rest = Object.fromEntries(Object.entries(extra).filter(([key]) => !OWNED_KEYS.includes(key)));
  return { ...config, ...rest };
}

function readPrevious(configPath) {
  if (!fs.existsSync(configPath)) return {};
  try {
    return parseYaml(fs.readFileSync(configPath, "utf8"));
  } catch {
    return {};
  }
}

function render(config) {
  const text = stringifyYaml(config);
  return `${HEADER}${text.replace(/^paths:$/m, `${PATHS_NOTE}paths:`)}`;
}

export function ensureHauiDeck(root, { write = true } = {}) {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error(`project root no existe: ${absRoot}`);
  }

  const found = detectContext(absRoot);
  const dir = path.join(absRoot, ".haui-deck");
  const configPath = configFile(absRoot);
  const previous = readPrevious(configPath);
  const config = buildConfig(found, previous, absRoot);

  const result = {
    root: absRoot,
    found,
    config,
    dir,
    configPath,
    createdDir: false,
    wroteConfig: false,
    legacyJson: fs.existsSync(path.join(dir, "config.json")),
  };

  if (!write) {
    return result;
  }

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    result.createdDir = true;
  }

  const changed = !fs.existsSync(configPath) || JSON.stringify(previous) !== JSON.stringify(config);
  if (changed) {
    fs.writeFileSync(configPath, render(config), "utf8");
    result.wroteConfig = true;
  }

  return result;
}

export function approvePaths(root) {
  const absRoot = path.resolve(root);
  const file = configFile(absRoot);
  if (!fs.existsSync(file)) throw new Error(`falta ${CONFIG_FILE}: ejecuta /deck-core-init primero`);
  const previous = readPrevious(file);
  const paths = previous.paths;
  const missing = PATH_KEYS.filter((key) => !paths || typeof paths[key] !== "string" || paths[key] === "");
  if (missing.length) throw new Error(`faltan rutas en paths: ${missing.join(", ")}; ejecuta /deck-core-init para completarlas`);
  if (paths.approved === true) return { status: "already-approved", paths };
  const text = fs.readFileSync(file, "utf8");
  const edited = text.replace(/^(paths:\n(?:[ \t]*#.*\n|[ \t]*\n)*[ \t]+approved:[ \t]*)false\b/m, "$1true");
  const next = edited !== text ? edited : render({ ...previous, paths: { ...paths, approved: true } });
  fs.writeFileSync(file, next, "utf8");
  return { status: "approved", paths: { ...paths, approved: true } };
}

function main(argv) {
  const check = argv.includes("--check");
  const approve = argv[0] === "approve";
  const args = argv.filter((a) => a !== "--check" && a !== "approve");
  const root = args[0] ?? resolveRoot();

  if (approve) {
    console.log(JSON.stringify(approvePaths(root), null, 2));
    return;
  }

  if (check) {
    const planned = ensureHauiDeck(root, { write: false });
    const configPath = planned.configPath;
    if (!fs.existsSync(configPath)) {
      console.error(`FAIL: falta ${CONFIG_FILE}`);
      process.exit(1);
    }
    const onDisk = parseYaml(fs.readFileSync(configPath, "utf8"));
    const ok =
      onDisk.design === planned.config.design &&
      onDisk.product === planned.config.product;
    if (!ok) {
      console.error("FAIL: config desfasada respecto a DESIGN.md/PRODUCT.md");
      console.error("disk:", onDisk);
      console.error("expected:", planned.config);
      process.exit(1);
    }
    console.log(JSON.stringify({ ok: true, pathsApproved: onDisk.paths?.approved === true, config: onDisk }, null, 2));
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
        pathsApproved: result.config.paths.approved,
        configPath: result.configPath,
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
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
