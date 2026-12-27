#!/usr/bin/env node
/**
 * OpenAPI → docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md
 *
 * Usage:
 *   node make-endpoint-doc.mjs --url <spec|swagger-ui> --service <nombre> --endpoint '/v2/users/{id}' [--endpoint …] [--method get,put] [--out docs/endpoints] [--dry-run]
 *
 * Requiere OpenAPI 3.x. Si el doc ya existe, conserva todo lo que haya bajo un encabezado `## Notas` y no lo reescribe si solo cambió la fecha.
 * --url acepta el JSON del spec, un archivo local o la URL de Swagger UI (se prueban -json, /openapi.json y /docs-json).
 * Sin dependencias; requiere Node 18+.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readConfig, requireApprovedPaths } from "./haui-config.mjs";

const METHODS = ["get", "post", "put", "patch", "delete"];
const BODY_METHODS = new Set(["post", "put", "patch", "delete"]);

export function resolveRef(spec, ref) {
  return ref
    .replace(/^#\//, "")
    .split("/")
    .reduce((node, key) => node?.[key], spec);
}

const refName = (ref) => ref.split("/").pop();

export function typeOf(schema) {
  if (!schema) return "unknown";
  if (schema.$ref) return `\`${refName(schema.$ref)}\``;
  if (schema.enum) return `${schema.type ?? "string"} (${schema.enum.map((v) => `\`${JSON.stringify(v)}\``).join(", ")})`;
  if (schema.type === "array") return `${typeOf(schema.items)}[]`;
  if (schema.oneOf || schema.anyOf) return (schema.oneOf ?? schema.anyOf).map(typeOf).join(" \\| ");
  const base = schema.type ?? (schema.properties ? "object" : "unknown");
  return schema.format ? `${base} (${schema.format})` : base;
}

const escape = (text) => String(text ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
export function pickExample(node) {
  if (!node) return undefined;
  if (node.example !== undefined) return node.example;
  if (Array.isArray(node.examples)) return node.examples[0];
  if (node.examples && typeof node.examples === "object") return Object.values(node.examples)[0]?.value;
  return undefined;
}

const example = (...nodes) => {
  const found = nodes.map(pickExample).find((value) => value !== undefined);
  return found === undefined ? "" : `\`${JSON.stringify(found)}\``;
};

function table(rows) {
  if (!rows.length) return "";
  const head = "| Campo | Tipo | Descripción | Ejemplo | Requerido |\n| :--- | :--- | :--- | :--- | :--- |";
  return `${head}\n${rows
    .map((r) => `| \`${r.name}\`${r.required ? " *" : ""} | ${r.type} | ${escape(r.description)} | ${r.example} | ${r.required ? "Sí" : "No"} |`)
    .join("\n")}`;
}

function schemaRows(spec, schema) {
  const resolved = schema.$ref ? resolveRef(spec, schema.$ref) : schema;
  const required = new Set(resolved?.required ?? []);
  return Object.entries(resolved?.properties ?? {}).map(([name, prop]) => ({
    name,
    type: typeOf(prop),
    description: prop.description ?? resolveRef(spec, prop.$ref ?? "#/")?.description ?? "",
    example: example(prop),
    required: required.has(name),
  }));
}

function collectRefs(spec, schema, seen = new Map()) {
  if (!schema || typeof schema !== "object") return seen;
  if (schema.$ref) {
    if (seen.has(schema.$ref)) return seen;
    seen.set(schema.$ref, resolveRef(spec, schema.$ref));
    return collectRefs(spec, seen.get(schema.$ref), seen);
  }
  for (const value of Object.values(schema)) collectRefs(spec, value, seen);
  return seen;
}

export function sampleOf(spec, schema, depth = 0) {
  if (!schema || depth > 6) return null;
  if (schema.$ref) return sampleOf(spec, resolveRef(spec, schema.$ref), depth + 1);
  const given = pickExample(schema);
  if (given !== undefined) return given;
  if (schema.enum) return schema.enum[0];
  const variants = schema.anyOf ?? schema.oneOf;
  if (variants) {
    const first = variants.find((v) => v.type !== "null") ?? variants[0];
    return sampleOf(spec, first, depth + 1);
  }
  if (schema.type === "array") return [sampleOf(spec, schema.items, depth + 1)];
  if (schema.properties || schema.type === "object") {
    return Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([k, v]) => [k, sampleOf(spec, v, depth + 1)]),
    );
  }
  return { string: "", integer: 0, number: 0, boolean: false }[schema.type] ?? null;
}

export function docRelativePath(service, endpoint, method) {
  const segments = endpoint.split("/").filter(Boolean);
  if (segments[0] === "api") segments.shift();
  const version = /^v\d+$/.test(segments[0] ?? "") ? segments.shift() : "unversioned";
  const last = segments.pop() ?? "root";
  return path.join(service, version, ...segments, `${last}.${method}.md`);
}

function section(title, body) {
  return body ? `## ${title}\n\n${body}\n\n` : "";
}

export function renderEndpointDoc(spec, endpoint, method, source, today = new Date().toISOString().slice(0, 10)) {
  const op = spec.paths?.[endpoint]?.[method];
  if (!op) return null;
  const params = [...(spec.paths[endpoint].parameters ?? []), ...(op.parameters ?? [])].map((p) => (p.$ref ? resolveRef(spec, p.$ref) : p));
  const rowOf = (p) => ({ name: p.name, type: typeOf(p.schema), description: p.description, example: example(p, p.schema), required: Boolean(p.required) });
  const pathParams = params.filter((p) => p.in === "path").map(rowOf);
  const queryParams = params.filter((p) => p.in === "query").map(rowOf);

  const bodyContent = op.requestBody?.content ?? {};
  const bodyMedia = Object.keys(bodyContent)[0];
  const bodySchema = bodyContent[bodyMedia]?.schema;

  const responses = Object.entries(op.responses ?? {}).filter(([code]) => /^2/.test(code));
  const used = [bodySchema, ...responses.map(([, r]) => Object.values(r.content ?? {})[0]?.schema)].filter(Boolean);
  const refs = new Map();
  used.forEach((s) => collectRefs(spec, s, refs));

  const head = `> Fuente: ${source} · Generado: ${today}\n\n# [${method.toUpperCase()}] ${endpoint}\n\n`;
  const summary = op.summary ? `## ${op.summary}\n\n` : "";
  const description = op.description ? `${op.description}\n\n` : "";
  const responseMedia = responses.map(([, r]) => Object.keys(r.content ?? {})[0]).find(Boolean) ?? "—";
  const info =
    `## Información general\n\n| Campo | Valor |\n| :--- | :--- |\n| **Método** | \`${method.toUpperCase()}\` |\n` +
    `| **Seguridad** | ${op.security?.length || spec.security?.length ? "Sí" : "No"} |\n| **Tags** | ${(op.tags ?? []).map((t) => `\`${t}\``).join(", ") || "—"} |\n` +
    `| **Operation ID** | ${op.operationId ? `\`${op.operationId}\`` : "—"} |\n| **Content-Type request** | ${bodyMedia ? `\`${bodyMedia}\`` : "—"} |\n| **Content-Type response** | \`${responseMedia}\` |\n\n---\n\n`;

  const pathSection = section("Parámetros de URL (Path)", pathParams.length ? table(pathParams) : "_Sin parámetros de ruta._");
  const bodySection =
    BODY_METHODS.has(method) && bodySchema
      ? section("Cuerpo (Body)", `**Schema:** ${typeOf(bodySchema)}\n\n${table(schemaRows(spec, bodySchema))}\n\n#### Ejemplo de Body JSON\n\n\`\`\`json\n${JSON.stringify(sampleOf(spec, bodySchema), null, 2)}\n\`\`\``)
      : "";
  const querySection = queryParams.length ? section("Parámetros de consulta (Query)", table(queryParams)) : "";

  const responseSection = section(
    "Respuesta",
    responses
      .map(([code, r]) => {
        const media = Object.keys(r.content ?? {})[0];
        const schema = r.content?.[media]?.schema;
        const title = `### [${code}] ${r.description ?? ""}`;
        if (!schema) return title;
        return `${title}\n\n**Content-Type:** \`${media}\`\n**Schema:** ${typeOf(schema)}\n\n${table(schemaRows(spec, schema))}\n\n#### Ejemplo de Respuesta JSON\n\n\`\`\`json\n${JSON.stringify(sampleOf(spec, schema), null, 2)}\n\`\`\``;
      })
      .join("\n\n"),
  );

  const errors = Object.entries(op.responses ?? {}).filter(([code]) => !/^2/.test(code));
  const errorSection = errors.length
    ? section(
        "Otras respuestas",
        `| Código | Descripción | Schema |\n| :--- | :--- | :--- |\n${errors
          .map(([code, r]) => `| \`${code}\` | ${escape(r.description)} | ${typeOf(Object.values(r.content ?? {})[0]?.schema ?? null) === "unknown" ? "—" : typeOf(Object.values(r.content ?? {})[0]?.schema)} |`)
          .join("\n")}`,
      )
    : "";

  const schemaSection = refs.size
    ? section(
        "Esquemas",
        [...refs]
          .map(([ref, schema]) => `### ${refName(ref)}\n\n${schema?.enum ? `Enum: ${schema.enum.map((v) => `\`${JSON.stringify(v)}\``).join(", ")}` : table(schemaRows(spec, { $ref: ref }))}`)
          .join("\n\n"),
      )
    : "";

  return `${head}${summary}${description}${info}${pathSection}${bodySection}${querySection}${responseSection}${errorSection}${schemaSection}`.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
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

export function assertOpenApi3(spec, source) {
  if (typeof spec.openapi === "string" && spec.openapi.startsWith("3")) return spec;
  const found = spec.swagger ? `Swagger ${spec.swagger}` : "un documento sin campo openapi";
  throw new Error(`${source} es ${found}: se necesita OpenAPI 3.x (expórtalo o conviértelo antes de documentar)`);
}

const NOTES_HEADING = "\n## Notas\n";
const withoutHeader = (text) => text.split("\n").slice(1).join("\n");

export function mergeWithExisting(next, existing) {
  const at = existing?.indexOf(NOTES_HEADING) ?? -1;
  if (at === -1) return next;
  return `${next.trimEnd()}\n${existing.slice(at)}`;
}

export function sameBody(next, existing) {
  return existing !== null && withoutHeader(next) === withoutHeader(existing);
}

function parseJson(text, source) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${source} no es JSON válido`);
  }
}

async function loadSpec(url) {
  if (fs.existsSync(url)) return assertOpenApi3(parseJson(fs.readFileSync(url, "utf8"), url), url);
  const origin = new URL(url).origin;
  const candidates = [url, `${url}-json`, `${url.replace(/\/$/, "")}/openapi.json`, `${origin}/openapi.json`, `${origin}/docs-json`];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { headers: { "ngrok-skip-browser-warning": "true" } });
      if (!res.ok) continue;
      const json = await res.json();
      if (json.paths) return assertOpenApi3(json, candidate);
    } catch (error) {
      if (String(error?.message).includes("OpenAPI 3.x")) throw error;
    }
  }
  throw new Error(`No se pudo obtener el OpenAPI desde ${url}`);
}

function parseArgs(argv) {
  const args = { endpoint: [], method: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--dry-run") args.dryRun = true;
    else if (flag === "--endpoint") args.endpoint.push(argv[++i]);
    else if (flag === "--method") args.method.push(...argv[++i].split(","));
    else if (flag.startsWith("--")) args[flag.slice(2)] = argv[++i];
  }
  return args;
}

function defaultOut(root) {
  return readConfig(root).paths?.endpointDocs ?? "docs/endpoints";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolveRoot();
  if (!args.url && args.service) args.url = readConfig(root).services?.[args.service]?.spec;
  if (!args.url && args.service) {
    throw new Error(`El servicio "${args.service}" no está en services: de .haui-deck/config.yaml. Ejecuta /deck-front-endpoint-init o pasa --url`);
  }
  if (!args.url || !args.service || !args.endpoint.length) {
    throw new Error("Uso: --service <alias> [--url <spec>] --endpoint '/v2/…' [--method get,put] [--out dir] [--dry-run]");
  }
  if (!args.dryRun) requireApprovedPaths(root);
  const out = path.resolve(root, args.out ?? defaultOut(root));
  const spec = await loadSpec(args.url);
  const written = [];
  const unchanged = [];
  const missing = [];
  for (const endpoint of args.endpoint) {
    const methods = (args.method.length ? args.method : METHODS).filter((m) => spec.paths?.[endpoint]?.[m]);
    if (!methods.length) missing.push(endpoint);
    for (const method of methods) {
      const file = path.join(out, docRelativePath(args.service, endpoint, method));
      const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
      const md = mergeWithExisting(renderEndpointDoc(spec, endpoint, method, args.url), existing);
      const rel = path.relative(root, file);
      if (sameBody(md, existing)) {
        unchanged.push(rel);
        continue;
      }
      if (!args.dryRun) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, md, "utf8");
      }
      written.push(rel);
    }
  }
  console.log(JSON.stringify({ dryRun: Boolean(args.dryRun), written, unchanged, notFound: missing }, null, 2));
  if (missing.length) process.exitCode = 1;
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  main().catch((err) => {
    console.error(String(err?.message ?? err));
    process.exit(1);
  });
}
