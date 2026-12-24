#!/usr/bin/env node
/**
 * OpenAPI → docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md
 *
 * Usage:
 *   node make-endpoint-doc.mjs --url <spec|swagger-ui> --service <nombre> --endpoint '/v2/users/{id}' [--endpoint …] [--method get,put] [--out docs/endpoints] [--dry-run]
 *
 * --url acepta el JSON del spec, un archivo local o la URL de Swagger UI (se prueban -json, /openapi.json y /docs-json).
 * Sin dependencias; requiere Node 18+.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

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
const example = (schema) => (schema?.example === undefined ? "" : `\`${JSON.stringify(schema.example)}\``);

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
  if (schema.example !== undefined) return schema.example;
  if (schema.enum) return schema.enum[0];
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
  const rowOf = (p) => ({ name: p.name, type: typeOf(p.schema), description: p.description, example: example(p.schema ?? p), required: Boolean(p.required) });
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

  const schemaSection = refs.size
    ? section(
        "Esquemas",
        [...refs]
          .map(([ref, schema]) => `### ${refName(ref)}\n\n${schema?.enum ? `Enum: ${schema.enum.map((v) => `\`${JSON.stringify(v)}\``).join(", ")}` : table(schemaRows(spec, { $ref: ref }))}`)
          .join("\n\n"),
      )
    : "";

  return `${head}${summary}${description}${info}${pathSection}${bodySection}${querySection}${responseSection}${schemaSection}`.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

async function loadSpec(url) {
  if (fs.existsSync(url)) return JSON.parse(fs.readFileSync(url, "utf8"));
  const origin = new URL(url).origin;
  const candidates = [url, `${url}-json`, `${url.replace(/\/$/, "")}/openapi.json`, `${origin}/openapi.json`, `${origin}/docs-json`];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { headers: { "ngrok-skip-browser-warning": "true" } });
      if (!res.ok) continue;
      const json = await res.json();
      if (json.paths) return json;
    } catch {
      continue;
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
  const cfg = path.join(root, ".haui-deck", "config.json");
  if (!fs.existsSync(cfg)) return "docs/endpoints";
  return JSON.parse(fs.readFileSync(cfg, "utf8")).paths?.endpointDocs ?? "docs/endpoints";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.url || !args.service || !args.endpoint.length) {
    throw new Error("Uso: --url <spec> --service <nombre> --endpoint '/v2/…' [--method get,put] [--out dir] [--dry-run]");
  }
  const root = process.cwd();
  const out = path.resolve(root, args.out ?? defaultOut(root));
  const spec = await loadSpec(args.url);
  const written = [];
  const missing = [];
  for (const endpoint of args.endpoint) {
    const methods = (args.method.length ? args.method : METHODS).filter((m) => spec.paths?.[endpoint]?.[m]);
    if (!methods.length) missing.push(endpoint);
    for (const method of methods) {
      const md = renderEndpointDoc(spec, endpoint, method, args.url);
      const file = path.join(out, docRelativePath(args.service, endpoint, method));
      if (!args.dryRun) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, md, "utf8");
      }
      written.push(path.relative(root, file));
    }
  }
  console.log(JSON.stringify({ dryRun: Boolean(args.dryRun), written, notFound: missing }, null, 2));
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
