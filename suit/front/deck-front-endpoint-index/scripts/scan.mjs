import fs from "node:fs";
import path from "node:path";
import { CONFIG_FILE, readConfig } from "./haui-config.mjs";

export const METHODS = ["get", "post", "put", "patch", "delete"];
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", ".turbo"]);
const SOURCE = /\.(ts|tsx)$/;

export function walk(dir, accept = () => true) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(full, accept);
    return accept(full) ? [full] : [];
  });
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

export function loadConfig(root) {
  const paths = readConfig(root).paths ?? {};
  return { core: paths.core ?? "src/core", endpointDocs: paths.endpointDocs ?? "docs/endpoints" };
}

export const shape = (apiPath) =>
  apiPath
    .split("/")
    .filter(Boolean)
    .map((s) => (s.startsWith("{") ? "*" : s))
    .join("/");

const withoutVersion = (apiPath) => {
  const parts = apiPath.split("/").filter(Boolean);
  while (parts.length && (parts[0] === "api" || /^v\d+$/.test(parts[0]))) parts.shift();
  return parts.join("/");
};

export function scanDocs(docsDir) {
  return walk(docsDir, (f) => /\.(get|post|put|patch|delete)\.md$/.test(f)).map((file) => {
    const rel = path.relative(docsDir, file).split(path.sep);
    const [service, version, ...rest] = rel;
    const last = rest.pop().replace(/\.(get|post|put|patch|delete)\.md$/, "");
    const method = path.basename(file).match(/\.(get|post|put|patch|delete)\.md$/)[1];
    const apiPath = `/${[version === "unversioned" ? null : version, ...rest, last].filter(Boolean).join("/")}`;
    return { doc: rel.join("/"), service, method: method.toUpperCase(), apiPath, key: `${method.toUpperCase()} ${shape(apiPath)}` };
  });
}

const CALL = new RegExp(`\\.(${METHODS.join("|")})\\s*(?:<[^>]*>)?\\(\\s*([\`'"])(\\/[^\`'"]*)\\2`, "g");

export function scanCore(coreDir, root) {
  const files = walk(coreDir, (f) => SOURCE.test(f) && !/\.(test|spec)\./.test(f));
  const calls = [];
  const unrecognized = [];
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(DYNAMIC_CALL)) {
      unrecognized.push(`${path.relative(root, file)}:${text.slice(0, m.index).split("\n").length}`);
    }
    for (const m of text.matchAll(CALL)) {
      const apiPath = m[3].replace(/\$\{[^}]*\}/g, "{param}").split("?")[0];
      calls.push({ file: path.relative(root, file), dir: path.dirname(file), method: m[1].toUpperCase(), apiPath });
    }
  }
  return { files, calls, unrecognized };
}

const DYNAMIC_CALL = new RegExp(`\\bApi\\.(?:${METHODS.join("|")})\\s*(?:<[^>]*>)?\\(\\s*(?![\`'"\\s])`, "g");

const HOOK = /export\s+(?:const|function)\s+(use[A-Z]\w*)/g;

export function hooksIn(dir) {
  return walk(dir, (f) => SOURCE.test(f))
    .filter((f) => path.dirname(f) === dir)
    .flatMap((f) => [...fs.readFileSync(f, "utf8").matchAll(HOOK)].map((m) => m[1]));
}

export function viewsUsing(root, coreDir, hookNames) {
  if (!hookNames.length) return {};
  const used = Object.fromEntries(hookNames.map((h) => [h, new Set()]));
  const files = walk(root, (f) => SOURCE.test(f) && !f.startsWith(`${coreDir}${path.sep}`));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const hook of hookNames) {
      if (new RegExp(`\\b${hook}\\b`).test(text)) used[hook].add(path.relative(root, file));
    }
  }
  return used;
}

export function buildIndex(root) {
  const { core, endpointDocs } = loadConfig(root);
  const coreDir = path.resolve(root, core);
  if (!fs.existsSync(coreDir)) throw new Error(`paths.core no existe: ${core}. Créala, o corrige paths.core en ${CONFIG_FILE}`);
  const docsDir = path.resolve(root, endpointDocs);
  const docs = scanDocs(docsDir);
  const { calls, unrecognized } = scanCore(coreDir, root);

  const byKey = new Map(docs.map((d) => [d.key, d]));
  const byUnversioned = new Map(docs.map((d) => [`${d.method} ${shape(withoutVersion(d.apiPath))}`, d]));

  const hooksByDir = new Map();
  const hookDirs = [...new Set(calls.map((c) => c.dir))];
  hookDirs.forEach((dir) => hooksByDir.set(dir, hooksIn(dir)));
  const viewMap = viewsUsing(root, coreDir, [...new Set([...hooksByDir.values()].flat())]);

  const entries = new Map();
  for (const call of calls) {
    const key = `${call.method} ${shape(call.apiPath)}`;
    const doc = byKey.get(key) ?? byUnversioned.get(`${call.method} ${shape(withoutVersion(call.apiPath))}`) ?? null;
    const id = `${call.method} ${call.apiPath}`;
    const entry = entries.get(id) ?? { endpoint: id, doc: doc?.doc ?? null, service: [], hooks: [], views: [] };
    entry.service.push(call.file);
    const hooks = hooksByDir.get(call.dir) ?? [];
    entry.hooks.push(...hooks);
    hooks.forEach((h) => entry.views.push(...(viewMap[h] ?? [])));
    entries.set(id, entry);
  }
  const unique = (list) => [...new Set(list)].sort();
  const items = [...entries.values()]
    .map((e) => ({ ...e, service: unique(e.service), hooks: unique(e.hooks), views: unique(e.views) }))
    .sort((a, b) => a.endpoint.localeCompare(b.endpoint));

  const covered = new Set(items.map((i) => i.doc).filter(Boolean));
  const uncovered = docs.filter((d) => !covered.has(d.doc)).map((d) => ({ endpoint: `${d.method} ${d.apiPath}`, doc: d.doc })).sort((a, b) => a.endpoint.localeCompare(b.endpoint));
  return { items, uncovered, docsDir, unrecognized };
}

const q = (v) => (v === null ? "null" : JSON.stringify(v));
const list = (key, values, pad) => (values.length ? `${pad}${key}:\n${values.map((v) => `${pad}  - ${q(v)}`).join("\n")}\n` : `${pad}${key}: []\n`);

export const HEADER = "# Generado por deck-front-endpoint-index. No editar a mano ni abrir completo: usar endpoint-find.mjs.\n";

export function dumpIndex(items, uncovered) {
  const used = items.map((i) => `- endpoint: ${q(i.endpoint)}\n  doc: ${q(i.doc)}\n${list("service", i.service, "  ")}${list("hooks", i.hooks, "  ")}${list("views", i.views, "  ")}`).join("");
  const free = uncovered.map((u) => `- endpoint: ${q(u.endpoint)}\n  doc: ${q(u.doc)}\n  service: []\n  hooks: []\n  views: []\n`).join("");
  return `${HEADER}${used}${free}`;
}

export function dumpPending(items) {
  return `${HEADER}${items.filter((i) => !i.doc).map((i) => `- endpoint: ${q(i.endpoint)}\n${list("service", i.service, "  ")}`).join("")}`;
}

export function parseIndex(text) {
  const entries = [];
  let item = null;
  let key = null;
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const start = line.match(/^- (\w+):\s*(.*)$/);
    if (start) {
      item = { service: [], hooks: [], views: [] };
      entries.push(item);
      item[start[1]] = JSON.parse(start[2]);
      key = null;
      continue;
    }
    const field = line.match(/^  (\w+):\s*(.*)$/);
    if (field) {
      key = field[1];
      if (field[2] === "[]" ) item[key] = [];
      else if (field[2]) item[key] = JSON.parse(field[2]);
      continue;
    }
    const li = line.match(/^    - (.*)$/);
    if (li && key) item[key].push(JSON.parse(li[1]));
  }
  return entries;
}

const ENDPOINT_DIR = /\.(get|post|put|patch|delete|head)$/;
const RAW_CALL = new RegExp(`\\.(${METHODS.join("|")})\\s*(?:<[^>]*>)?\\(\\s*([\`'"])(\\/[^\`'"]*)\\2`, "g");
const INVALIDATE_IMPORT = /from\s+['"](\.[^'"]*\/invalidate)['"]/g;
const NAMED_EXPORT = /export\s*\{\s*default as (\w+)\s*\}\s*from\s*['"]\.\/([^'"/]+)\//g;
const posix = (p) => p.split(path.sep).join("/");

/** El path tal como se escribe en el service, con `${a.companyId}` → `{companyId}`. */
const namedPath = (raw) => raw.replace(/\$\{([^}]*)\}/g, (_, expr) => `{${expr.trim().split(".").pop()}}`).split("?")[0];

function namesExportedBy(parentDir, folder) {
  const index = path.join(parentDir, "index.ts");
  if (!fs.existsSync(index)) return [];
  return [...fs.readFileSync(index, "utf8").matchAll(NAMED_EXPORT)].filter((m) => m[2] === folder).map((m) => m[1]);
}

/**
 * Una entrada de `queries.yml` por carpeta de endpoint (`list.get`, `create.post`…), agrupadas por su carpeta padre:
 * `endpoint`, `service` (la primera carpeta de `core`), `core`, `invalidates` (los `invalidate.ts` que importa) y `usedBy` (quién importa sus hooks, options o invalidate).
 */
export function buildQueries(root) {
  const { core } = loadConfig(root);
  const coreDir = path.resolve(root, core);
  if (!fs.existsSync(coreDir)) throw new Error(`paths.core no existe: ${core}. Créala, o corrige paths.core en ${CONFIG_FILE}`);
  const files = walk(coreDir, (f) => SOURCE.test(f) && !/\.(test|spec)\./.test(f));
  const byDir = new Map();
  for (const file of files) {
    const dir = path.dirname(file);
    if (!ENDPOINT_DIR.test(path.basename(dir))) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(RAW_CALL)) {
      const entry = byDir.get(dir) ?? { dir, calls: [], invalidates: new Set() };
      entry.calls.push({ method: m[1].toUpperCase(), apiPath: namedPath(m[3]) });
      byDir.set(dir, entry);
    }
    for (const m of text.matchAll(INVALIDATE_IMPORT)) {
      const entry = byDir.get(dir) ?? { dir, calls: [], invalidates: new Set() };
      entry.invalidates.add(path.dirname(path.resolve(dir, m[1])));
      byDir.set(dir, entry);
    }
  }
  const entries = [...byDir.values()].filter((e) => e.calls.length);
  const namesByDir = new Map(entries.map((e) => [e.dir, [...hooksIn(e.dir), ...namesExportedBy(path.dirname(e.dir), path.basename(e.dir))]]));
  const allNames = [...new Set([...namesByDir.values()].flat())];
  const used = viewsUsing(root, coreDir, allNames);
  const unique = (list) => [...new Set(list)].sort();
  const groups = new Map();
  for (const e of entries) {
    const rel = path.relative(coreDir, e.dir).split(path.sep);
    const [first] = e.calls;
    const item = {
      endpoint: `${first.method} ${first.apiPath}`,
      service: rel[0],
      core: posix(path.relative(root, e.dir)),
      invalidates: unique([...e.invalidates].filter((d) => d !== e.dir).map((d) => posix(path.relative(root, d)))),
      usedBy: unique((namesByDir.get(e.dir) ?? []).flatMap((n) => [...(used[n] ?? [])])),
    };
    const parent = path.dirname(e.dir);
    groups.set(parent, [...(groups.get(parent) ?? []), item]);
  }
  return [...groups].map(([dir, items]) => ({ file: path.join(dir, "queries.yml"), items: items.sort((a, b) => a.core.localeCompare(b.core)) }));
}

export function dumpQueries(items, file, root) {
  const lines = [`# ${posix(path.relative(root, file))} — Generado por /deck-front-endpoint-index. No editar a mano.`];
  for (const i of items) {
    lines.push(`- endpoint: ${i.endpoint}`, `  service: ${i.service}`, `  core: ${i.core}`);
    if (i.invalidates.length) lines.push("  invalidates:", ...i.invalidates.map((v) => `    - ${v}`));
    lines.push(i.usedBy.length ? "  usedBy:" : "  usedBy: []", ...i.usedBy.map((v) => `    - ${v}`));
  }
  return `${lines.join("\n")}\n`;
}
