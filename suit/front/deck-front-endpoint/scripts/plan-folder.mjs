#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MissingPathError } from "./haui-config.mjs";
import { CORE_ALIAS, CORE_PACKAGE, checkApp, coreDirOf, isTurbo, resolveRoot } from "./scan.mjs";

const VERSION = /^(v\d+(\.\d+)?|\d{4}-\d{2}-\d{2})$/;
const FORMATS = {
  file: { responseType: "blob", hook: "mutation" },
  arrow: { responseType: "arraybuffer", hook: "query" },
  parquet: { responseType: "arraybuffer", hook: "query" },
  gzip: { responseType: "arraybuffer", hook: "query" },
  ndjson: { responseType: "text", hook: "query" },
  text: { responseType: "text", hook: "query" },
  html: { responseType: "text", hook: "query" },
  xml: { responseType: "text", hook: "query" },
};
const BY_METHOD = { POST: "create", PUT: "update", PATCH: "update", DELETE: "remove", HEAD: "exists" };

export const kebab = (text) =>
  text
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

const paramName = (segment) => segment.slice(1, -1);
const isParam = (segment) => segment.startsWith("{") && segment.endsWith("}");

const paramWord = (name) => kebab(name.replace(/(_id|Id|-id)$/, "")) || kebab(name);

export function actionOf({ method, endpoint, returns }) {
  const segments = endpoint.split("?")[0].split("/").filter(Boolean);
  const trailingParam = segments.length > 0 && isParam(segments.at(-1));
  if (method === "GET") {
    if (FORMATS[returns]) return returns;
    if (trailingParam) return "detail";
    if (returns === "array") return "list";
    return "single";
  }
  return BY_METHOD[method];
}

export function planFolder({ service, method, endpoint, returns = "object" }) {
  method = method.toUpperCase();
  if (!kebab(String(service ?? ""))) return { error: `el servicio "${service}" no es válido: necesita letras o números` };
  const segments = endpoint.split("?")[0].split("/").filter(Boolean);
  const bad = segments.find((s) => s === "." || s === ".." || /[\\\0]/.test(s));
  if (bad || /\.\.[\\/]|[\\/]\.\.$/.test(String(service))) return { error: `segmento no válido en el endpoint o el servicio ("${bad ?? service}"): no se permiten "." ni ".." ni "\\"` };
  if (segments[0] === "api") segments.shift();
  const versionAt = segments.findIndex((s) => VERSION.test(s));
  const version = versionAt === -1 ? "unversioned" : segments[versionAt];
  const rest = segments.filter((_, i) => i !== versionAt);
  const words = rest.filter((s) => !isParam(s)).map(kebab);
  const params = rest.filter(isParam).map(paramName);
  if (words.length === 0 || words.some((w) => !w)) return { error: "el path no tiene ninguna palabra estática válida (los segmentos solo pueden llevar letras y números)" };
  const action = actionOf({ method, endpoint, returns });
  if (returns === "stream") return { error: "text/event-stream no se genera: no es una petición normal" };
  if (!action) return { error: `método sin acción: ${method} (OPTIONS no se genera)` };
  const [root, ...others] = words;
  const base = [kebab(service), root, version, ...others];
  const format = FORMATS[action];
  const hook = format?.hook ?? (method === "GET" || method === "HEAD" ? "query" : "mutation");
  const responseType = format?.responseType ?? (returns === "blob" ? "blob" : "json");
  const last = params.length ? paramWord(params.at(-1)) : null;
  const many = method === "DELETE" || method === "PATCH" || method === "PUT";
  const alternative = last ? `${action}-by-${last}` : many ? `${action}-many` : `${action}-all`;
  return { base, action, method: method.toLowerCase(), hook, responseType, alternative, params };
}

const folderOf = (plan, name) => `${plan.base.join("/")}/${name}.${plan.method}`;

function readQueriesYaml(dir) {
  const file = path.join(dir, "queries.yml");
  if (!fs.existsSync(file)) return [];
  const entries = [];
  let current = null;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const start = line.match(/^- endpoint:\s*(.+)$/);
    if (start) {
      current = { endpoint: start[1].trim() };
      entries.push(current);
      continue;
    }
    const field = line.match(/^\s+(service|core):\s*(.+)$/);
    if (field && current) current[field[1]] = field[2].trim();
  }
  return entries;
}

/**
 * Decide la carpeta de un endpoint y detecta si ya la usa otro.
 * `existing` = el mismo endpoint ya tiene carpeta (se reusa); `collision` = otro endpoint la ocupa (preguntar).
 */
export function decide({ root, coreDir, service, method, endpoint, returns }) {
  const plan = planFolder({ service, method, endpoint, returns });
  if (plan.error) return plan;
  const key = `${method.toUpperCase()} ${endpoint}`;
  const core = path.resolve(root, coreDir);
  const serviceDir = path.join(core, kebab(service));
  const known = fs.existsSync(serviceDir) ? walkYamls(serviceDir) : [];
  const own = known.find((e) => e.service === service && e.endpoint === key);
  const rel = (name) => path.posix.join(coreDir, folderOf(plan, name));
  if (own) return { ...plan, folder: own.core, existing: true, collision: null };
  const folder = rel(plan.action);
  const taken = known.find((e) => e.core === folder);
  const onDisk = fs.existsSync(path.join(root, folder));
  if (!taken && !onDisk) return { ...plan, folder, existing: false, collision: null };
  return {
    ...plan,
    folder,
    existing: false,
    collision: { with: taken?.endpoint ?? "carpeta sin queries.yml", proposal: rel(plan.alternative) },
  };
}

function walkYamls(dir) {
  const out = readQueriesYaml(dir);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) out.push(...walkYamls(path.join(dir, entry.name)));
  }
  return out;
}

const fail = (payload) => {
  console.error(JSON.stringify({ ok: false, ...payload, nota: "No se generó nada" }));
  process.exit(1);
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) args[argv[i].replace(/^--/, "")] = argv[i + 1];
  return args;
}

/** Desde dónde importan las vistas el core: `@repo/core` en un Turborepo y `@core` en una app normal. */
export const importPrefix = (root) => (isTurbo(root) ? CORE_PACKAGE : CORE_ALIAS);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.service || !args.method || !args.endpoint) {
    fail({ error: "uso: plan-folder.mjs --service <alias> --method <GET|…> --endpoint '/v2/…' [--returns array|object|file|arrow|…] [--core <carpeta>] [--app <nombre>]" });
  }
  try {
    const root = resolveRoot();
    checkApp(root, args.app);
    const coreDir = args.core ?? coreDirOf(root);
    if (path.posix.isAbsolute(coreDir) || path.win32.isAbsolute(coreDir) || coreDir.split(/[\\/]/).includes("..")) throw new Error(`--core "${coreDir}" debe ser relativa a la raíz y sin ".."`);
    const result = decide({ root, coreDir, service: args.service, method: args.method, endpoint: args.endpoint, returns: args.returns });
    if (!result.error) result.import = path.posix.join(importPrefix(root), ...result.base);
    console.log(JSON.stringify(result.error ? { ok: false, ...result, nota: "No se generó nada" } : result, null, 2));
    process.exit(result.error ? 1 : 0);
  } catch (error) {
    if (error instanceof MissingPathError) fail({ missing: error.key, suggestion: error.suggestion, message: error.message });
    fail({ error: String(error?.message ?? error) });
  }
}
