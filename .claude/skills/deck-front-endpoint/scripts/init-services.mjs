#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configPath, parseYaml, readConfig, stringifyYaml } from "./haui-config.mjs";
import { isTurbo, requireApproved, resolveRoot } from "./scan.mjs";

const SECRET = /^(key|token|apikey|api_key|access_token|secret|password|auth)$/i;
const CANDIDATES = ["/openapi.json", "/api-json", "/swagger.json", "/v3/api-docs"];

const isLink = (text) => /^https?:\/\//.test(text) || /\.(json|ya?ml)$/i.test(text);

/** Separa los argumentos en pares { alias?, link }: `alias link`, `link` solo o un JSON `{ alias: link }`. */
export function parseTokens(tokens) {
  const joined = tokens.join(" ").trim();
  if (joined.startsWith("{")) {
    let parsed;
    try {
      parsed = JSON.parse(joined);
    } catch (error) {
      throw new Error(`el JSON de entrada no es válido (${error.message}): usa { "alias": "enlace" }`);
    }
    return Object.entries(parsed).map(([alias, link]) => {
      if (typeof link !== "string" || !isLink(link)) throw new Error(`el enlace de "${alias}" debe ser una URL http(s) o un archivo .json/.yaml`);
      return { alias, link };
    });
  }
  const pairs = [];
  let alias;
  for (const token of tokens.flatMap((t) => t.split(/\s*\n\s*/)).filter(Boolean)) {
    if (isLink(token)) {
      pairs.push({ alias, link: token });
      alias = undefined;
    } else {
      if (alias) throw new Error(`"${alias}" y "${token}" son dos alias seguidos: cada alias necesita su enlace (URL http(s) o archivo .json/.yaml)`);
      alias = token;
    }
  }
  if (alias) throw new Error(`el alias "${alias}" no tiene enlace: pasa una URL http(s) o un archivo .json/.yaml`);
  return pairs;
}

const clean = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Alias propuesto: último segmento del path antes de `docs`/del archivo; si no hay, el host sin `api.`/`www.`; si no, el título. */
export function proposeAlias(link, title) {
  if (/^https?:\/\//.test(link)) {
    const url = new URL(link);
    const segments = url.pathname.split("/").filter(Boolean).filter((s) => !/^(docs|swagger|swagger-ui|scalar|redoc|api-docs|index\.html|openapi\.(json|ya?ml)|api-json|swagger\.json)$/i.test(s));
    if (segments.length) return clean(segments.at(-1));
    const host = url.hostname.replace(/^(api|www)\./, "").split(".");
    const name = host.length > 1 ? host.slice(0, -1).join("-") : host[0];
    if (name && name !== "localhost") return clean(name);
  }
  return clean(title ?? path.basename(link).replace(/\.\w+$/, "")) || "service";
}

export const hasSecret = (link) => {
  if (!/^https?:\/\//.test(link)) return false;
  return [...new URL(link).searchParams.keys()].some((key) => SECRET.test(key));
};

async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  return JSON.parse(text);
}

/** Devuelve el enlace del spec OpenAPI 3.x detrás de una página de docs o del enlace directo. */
export async function findSpec(link) {
  if (!/^https?:\/\//.test(link)) {
    const spec = JSON.parse(fs.readFileSync(link, "utf8"));
    return { spec: link, title: spec.info?.title, openapi: spec.openapi };
  }
  const url = new URL(link);
  const dir = url.pathname.replace(/\/[^/]*$/, "");
  const tries = [link, ...CANDIDATES.map((c) => `${url.origin}${dir}${c}`), ...CANDIDATES.map((c) => `${url.origin}${c}`)];
  for (const candidate of [...new Set(tries)]) {
    try {
      const spec = await fetchJson(candidate);
      if (spec.openapi || spec.swagger) return { spec: candidate, title: spec.info?.title, openapi: spec.openapi ?? `swagger ${spec.swagger}` };
    } catch {
      continue;
    }
  }
  throw new Error("no se encontró un spec OpenAPI");
}

/** Carpeta del core: `packages.core` en un Turborepo; si no `paths.core`, con respaldo al `core:` de raíz de un config antiguo. `monorepo` avisa de `pnpm-workspace.yaml`. */
export function detectCore(root) {
  const config = readConfig(root);
  const core = isTurbo(root) ? config.packages?.core : config.paths?.core ?? config.core;
  return { monorepo: fs.existsSync(path.join(root, "pnpm-workspace.yaml")), core: core ?? null };
}

/** Prepara las filas de la tabla de confirmación; no escribe. */
export async function plan({ root, pairs, find = findSpec }) {
  const config = readConfig(root);
  const existing = config.services ?? {};
  const rows = [];
  const used = new Set(Object.keys(existing));
  for (const pair of pairs) {
    if (hasSecret(pair.link)) {
      rows.push({ link: pair.link.split("?")[0], status: "secret", reason: "el enlace lleva una clave o token: no se guarda en el YAML (se versiona)" });
      continue;
    }
    let found;
    try {
      found = await find(pair.link);
    } catch (error) {
      rows.push({ link: pair.link, status: "error", reason: error.message });
      continue;
    }
    if (!String(found.openapi).startsWith("3")) {
      rows.push({ link: pair.link, status: "error", reason: `solo OpenAPI 3.x (es ${found.openapi})` });
      continue;
    }
    let alias = pair.alias ? clean(pair.alias) : proposeAlias(pair.link, found.title);
    let status = "new";
    if (pair.alias && existing[alias]) status = "conflict";
    if (!pair.alias) {
      const base = alias;
      for (let n = 2; used.has(alias); n += 1) alias = `${base}-${n}`;
    }
    used.add(alias);
    rows.push({ alias, spec: found.spec, title: found.title, status });
  }
  return { rows, core: detectCore(root) };
}

const CHILD = /^[ \t]+\S/;

/** Edita `services:` y quita el `core:` de raíz directamente en el texto, para conservar los comentarios y el orden del config. */
export function editServices(text, entries, { removeCore = false } = {}) {
  let lines = text.split("\n");
  if (removeCore) lines = lines.filter((line) => !/^core:/.test(line));
  let start = lines.findIndex((line) => /^services:\s*(\{\s*\})?\s*(#.*)?$/.test(line));
  if (start === -1 && lines.some((line) => /^services:/.test(line))) throw new Error("`services:` del config no está en formato de bloque: conviértelo a mano a `alias:\\n    spec: …`");
  if (start === -1) {
    while (lines.length && lines.at(-1).trim() === "") lines.pop();
    lines.push("services:");
    start = lines.length - 1;
  } else {
    lines[start] = "services:";
  }
  for (const [alias, spec] of Object.entries(entries)) {
    let last = start;
    let end = start + 1;
    while (end < lines.length && (/^[ \t]/.test(lines[end]) || lines[end].trim() === "")) {
      if (lines[end].trim() !== "") last = end;
      end += 1;
    }
    const block = stringifyYaml({ [alias]: { spec } }).trimEnd().split("\n").map((line) => `  ${line}`);
    const key = stringifyYaml({ [alias]: 1 }).split(":")[0];
    const at = lines.findIndex((line, i) => i > start && i <= last && (line === `  ${key}:` || line.startsWith(`  ${key}:`)));
    if (at === -1) {
      lines.splice(last + 1, 0, ...block);
      continue;
    }
    let to = at + 1;
    while (to <= last && (CHILD.test(lines[to]) && /^ {3,}|^\t/.test(lines[to]) || lines[to].trim() === "")) to += 1;
    lines.splice(at, to - at, ...block);
  }
  return `${lines.join("\n").replace(/\n*$/, "")}\n`;
}

/** Escribe `services:` conservando el resto del config (y sus comentarios) y elimina el `core:` de raíz (duplicado de `paths.core`). Un alias en conflicto solo se pisa con `overwrite`. Sin nada que guardar no toca el archivo. */
export function write({ root, rows, overwrite = false }) {
  const approved = requireApproved(root);
  const config = readConfig(root);
  const entries = {};
  for (const row of rows) {
    if (row.status === "new" || (row.status === "conflict" && overwrite)) entries[row.alias] = row.spec;
  }
  const saved = Object.keys(entries);
  if (!saved.length) return { saved, removed: [], core: approved.core };
  const removed = "core" in config ? ["core"] : [];
  const file = configPath(root);
  const text = editServices(fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "", entries, { removeCore: removed.length > 0 });
  const parsed = parseYaml(text);
  if (saved.some((alias) => parsed.services?.[alias]?.spec !== entries[alias]) || ("core" in parsed && removed.length)) {
    throw new Error(`no se pudo editar ${path.relative(root, file)} sin perder datos: agrega los servicios a mano`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");
  return { saved, removed, core: approved.core };
}

const fail = (payload) => {
  console.error(JSON.stringify({ ok: false, ...payload, nota: "No se modificó nada" }, null, 2));
  process.exit(1);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const flags = { write: argv.includes("--write"), overwrite: argv.includes("--overwrite") };
  const tokens = argv.filter((a) => !a.startsWith("--"));
  let rows;
  let core;
  let root;
  try {
    root = resolveRoot();
    const pairs = parseTokens(tokens);
    if (!pairs.length) throw new Error("no se recibió ningún enlace: uso `init-services.mjs [alias] <url|archivo.json> … [--write] [--overwrite]`");
    ({ rows, core } = await plan({ root, pairs }));
  } catch (error) {
    fail({ error: String(error?.message ?? error) });
  }
  if (flags.write) {
    try {
      const { saved, removed } = write({ root, rows, overwrite: flags.overwrite });
      console.log(JSON.stringify({ rows, core: core.core, monorepo: core.monorepo, written: saved, removed }, null, 2));
    } catch (error) {
      const hint = core.monorepo && !core.core && !isTurbo(root) ? " En un monorepo define `paths.core` a mano (por ejemplo packages/common/src/core) y vuelve a ejecutar." : "";
      fail({ error: String(error?.message ?? error) + hint, rows });
    }
  } else {
    console.log(JSON.stringify({ rows, core: core.core, monorepo: core.monorepo, written: [], removed: [] }, null, 2));
  }
}
