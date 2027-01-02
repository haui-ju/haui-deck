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
import { MissingPathError, assertRealInside, assertRelativePath, endpointDocs, readConfig, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };
import { requireApproved } from "./scan.mjs";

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

const nullableOf = (schema) =>
  Boolean(schema?.nullable) ||
  (Array.isArray(schema?.type) && schema.type.includes("null")) ||
  Boolean((schema?.anyOf ?? schema?.oneOf)?.some((v) => v.type === "null"));

/** Valores y reglas de un campo: enum (con sus nombres), límites, patrón, default y formato. */
export function rulesOf(schema) {
  if (!schema) return "";
  const rules = [];
  if (schema.enum) {
    const names = schema["x-enum-varnames"];
    const values = schema.enum.map((v, i) => `\`${JSON.stringify(v)}\`${names?.[i] ? ` (${names[i]})` : ""}`);
    rules.push(`enum: ${values.join(", ")}`);
  }
  if (schema.minimum !== undefined) rules.push(`mín. ${schema.minimum}`);
  if (schema.maximum !== undefined) rules.push(`máx. ${schema.maximum}`);
  if (schema.minLength !== undefined) rules.push(`mín. ${schema.minLength} caracteres`);
  if (schema.maxLength !== undefined) rules.push(`máx. ${schema.maxLength} caracteres`);
  if (schema.pattern) rules.push(`patrón \`${schema.pattern}\``);
  if (schema.default !== undefined) rules.push(`por defecto \`${JSON.stringify(schema.default)}\``);
  if (schema.format) rules.push(`formato ${schema.format}`);
  return rules.join("; ");
}

const MAX_DEPTH = 4;

/** Aplana un schema a filas `a.b[].c`; sigue los `$ref` sin entrar en ciclos. */
export function flatten(spec, schema, prefix = "", depth = 0, stack = []) {
  if (!schema) return [];
  if (schema.$ref) {
    if (stack.includes(schema.$ref)) return [];
    return flatten(spec, resolveRef(spec, schema.$ref), prefix, depth, [...stack, schema.$ref]);
  }
  const variant = (schema.anyOf ?? schema.oneOf)?.find((v) => v.type !== "null");
  if (variant && !schema.properties) return flatten(spec, variant, prefix, depth, stack);
  if (schema.type === "array") return flatten(spec, schema.items, `${prefix}[]`, depth, stack);
  const required = new Set(schema.required ?? []);
  return Object.entries(schema.properties ?? {}).flatMap(([name, prop]) => {
    const resolved = prop.$ref ? resolveRef(spec, prop.$ref) : prop;
    const path = prefix ? `${prefix}${prefix.endsWith("]") ? "." : "."}${name}` : name;
    const row = {
      name: path,
      type: typeOf(prop),
      nullable: nullableOf(prop) || nullableOf(resolved),
      rules: rulesOf(resolved?.enum ? resolved : prop),
      description: prop.description ?? resolved?.description ?? "",
      example: example(prop, resolved),
      required: required.has(name),
    };
    const expandable = resolved && (resolved.properties || resolved.type === "array" || resolved.anyOf || resolved.oneOf);
    const children = expandable && depth < MAX_DEPTH ? flatten(spec, prop, path, depth + 1, stack) : [];
    if (children.length) return children;
    return [row];
  });
}

const cell = (text) => escape(text) || " ";

function paramTable(rows) {
  const head = "| Campo | Tipo | Req | Valores / reglas | Descripción | Ejemplo |\n| :--- | :--- | :--- | :--- | :--- | :--- |";
  return `${head}\n${rows.map((r) => `| \`${r.name}\` | ${r.type} | ${r.required ? "Sí" : "No"} | ${cell(r.rules)} | ${cell(r.description)} | ${r.example} |`).join("\n")}`;
}

function fieldTable(rows, withRequired) {
  const head = withRequired
    ? "| Campo | Tipo | Req | Nulo | Valores / reglas | Descripción |\n| :--- | :--- | :--- | :--- | :--- | :--- |"
    : "| Campo | Tipo | Nulo | Valores / reglas | Descripción |\n| :--- | :--- | :--- | :--- | :--- |";
  const line = (r) =>
    withRequired
      ? `| \`${r.name}\` | ${r.type} | ${r.required ? "Sí" : "No"} | ${r.nullable ? "Sí" : "No"} | ${cell(r.rules)} | ${cell(r.description)} |`
      : `| \`${r.name}\` | ${r.type} | ${r.nullable ? "Sí" : "No"} | ${cell(r.rules)} | ${cell(r.description)} |`;
  return `${head}\n${rows.map(line).join("\n")}`;
}

/** Mensaje que el backend manda en un error, leído del `example` o `examples` de su schema. */
export function errorMessageOf(spec, response) {
  const media = Object.values(response?.content ?? {})[0];
  if (!media) return "";
  const resolved = media.schema?.$ref ? resolveRef(spec, media.schema.$ref) : media.schema;
  const found = [pickExample(media), pickExample(media.schema), pickExample(resolved), pickExample(resolved?.properties?.message)].find((v) => v !== undefined);
  if (found === undefined) return "";
  if (typeof found === "string") return found;
  return found.message ?? found.detail ?? "";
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

const NOTHING_CHANGED = "No se modificó nada";

/** Un nombre que irá como un solo segmento de carpeta (servicio): sin separadores, `.`/`..`, vacío ni NUL. */
export function assertSegment(label, value) {
  const text = String(value ?? "");
  if (text.trim() === "" || text === "." || text === ".." || /[\\/\0]/.test(text) || path.win32.isAbsolute(text)) {
    throw new Error(`${label} "${text}" no es válido: debe ser un solo nombre, sin "/", "\\", ".." ni vacío`);
  }
  return text;
}

/** Un path de endpoint: sus segmentos no pueden ser `.` ni `..` ni llevar `\` o NUL (se vuelven carpetas del doc). */
export function assertEndpointPath(endpoint) {
  const text = String(endpoint ?? "");
  if (/[\\\0]/.test(text) || text.split("/").some((segment) => segment === "." || segment === "..")) {
    throw new Error(`el endpoint "${text}" no es válido: no puede llevar segmentos "." o "..", ni "\\"`);
  }
  return text;
}

/** Confirma que `target` queda dentro de `base` (ambos ya resueltos). */
export function assertInside(label, base, target) {
  const rel = path.relative(base, target);
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error(`${label} sale de la carpeta permitida (${base}): no se escribe fuera de ella`);
  }
  return target;
}

function realAncestor(target) {
  let dir = target;
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  return fs.realpathSync(dir);
}

/** Carpeta de salida: dentro de `docs.endpoints` (o su valor por defecto) y dentro del proyecto, también tras seguir enlaces simbólicos. */
export function resolveOut(root, out) {
  const base = path.resolve(root, assertRelativePath("docs.endpoints", endpointDocs(root)));
  assertInside("docs.endpoints", path.resolve(root), base);
  let resolved = base;
  if (out !== undefined) {
    const text = String(out);
    if (text.trim() === "" || path.posix.isAbsolute(text) || path.win32.isAbsolute(text) || text.split(/[\\/]/).includes("..")) {
      throw new Error(`--out "${text}" no es válido: debe ser relativa, sin ".." y dentro de ${path.relative(root, base) || "docs/endpoints"}`);
    }
    resolved = path.resolve(root, text);
    assertInside("--out", base, resolved);
  }
  assertInside("la carpeta de los docs (enlace simbólico)", fs.realpathSync(path.resolve(root)), realAncestor(resolved));
  return { base, out: resolved };
}

export function docRelativePath(service, endpoint, method) {
  assertSegment("--service", service);
  assertEndpointPath(endpoint);
  const segments = endpoint.split("/").filter(Boolean);
  if (segments[0] === "api") segments.shift();
  const version = /^v\d+$/.test(segments[0] ?? "") ? segments.shift() : "unversioned";
  const last = segments.pop() ?? "root";
  return path.join(service, version, ...segments, `${last}.${method}.md`);
}

function section(title, body) {
  return body ? `## ${title}\n\n${body}\n\n` : "";
}

const stamp = (date) => date.toISOString().slice(0, 19).replace("T", " ");

const versionOf = (endpoint) => {
  const segments = endpoint.split("/").filter(Boolean);
  if (segments[0] === "api") segments.shift();
  return /^v\d+$/.test(segments[0] ?? "") ? segments[0] : "unversioned";
};

export function renderEndpointDoc(spec, endpoint, method, source, options = {}) {
  const { service = "—", now = new Date() } = options;
  const op = spec.paths?.[endpoint]?.[method];
  if (!op) return null;
  const params = [...(spec.paths[endpoint].parameters ?? []), ...(op.parameters ?? [])].map((p) => (p.$ref ? resolveRef(spec, p.$ref) : p));
  const rowOf = (p) => ({
    name: p.name,
    type: typeOf(p.schema),
    description: p.description,
    rules: rulesOf(p.schema),
    example: example(p, p.schema),
    required: Boolean(p.required),
  });
  const pathParams = params.filter((p) => p.in === "path").map(rowOf);
  const queryParams = params.filter((p) => p.in === "query").map(rowOf);

  const bodyContent = op.requestBody?.content ?? {};
  const bodyMedia = Object.keys(bodyContent)[0];
  const bodySchema = bodyContent[bodyMedia]?.schema;
  const hasBody = BODY_METHODS.has(method) && bodySchema;

  const responses = Object.entries(op.responses ?? {}).filter(([code]) => /^2/.test(code));
  const errors = Object.entries(op.responses ?? {}).filter(([code]) => !/^2/.test(code));

  const secured = op.security?.length || spec.security?.length;
  const info =
    `| Campo | Valor |\n| :--- | :--- |\n| **Servicio** | ${service} |\n| **Versión** | ${versionOf(endpoint)} |\n` +
    `| **Método y path** | \`${method.toUpperCase()} ${endpoint}\` |\n| **Seguridad** | ${secured ? "Bearer" : "No"} |\n` +
    `| **Operation ID** | ${op.operationId ? op.operationId : "—"} |\n| **Tags** | ${(op.tags ?? []).join(", ") || "—"} |`;
  const comment = [op.summary, op.description].filter(Boolean).join("\n\n");

  const none = (text) => `_${text}_`;
  const bodyRows = hasBody ? flatten(spec, bodySchema) : [];
  const bodyText = hasBody
    ? `**Content-Type:** \`${bodyMedia}\`\n\n${bodyRows.length ? fieldTable(bodyRows, true) : `**Schema:** ${typeOf(bodySchema)}`}\n\n\`\`\`json\n${JSON.stringify(sampleOf(spec, bodySchema), null, 2)}\n\`\`\``
    : none(`${BODY_METHODS.has(method) ? "Sin body." : `Un ${method.toUpperCase()} no tiene body.`}`);
  const output =
    `## Output (lo que enviamos)\n\n### Query\n\n${queryParams.length ? paramTable(queryParams) : none("Sin parámetros.")}\n\n` +
    `### Path\n\n${pathParams.length ? paramTable(pathParams) : none("Sin parámetros.")}\n\n### Body\n\n${bodyText}`;

  const input =
    `## Input (lo que recibimos)\n\n` +
    (responses.length
      ? responses
          .map(([code, r]) => {
            const media = Object.keys(r.content ?? {})[0];
            const schema = r.content?.[media]?.schema;
            const title = `### [${code}] ${r.description ?? ""}`.trimEnd();
            if (!schema) return `${title}\n\n${none("Sin cuerpo.")}`;
            const rows = flatten(spec, schema);
            const fields = rows.length ? fieldTable(rows, false) : `**Schema:** ${typeOf(schema)}`;
            const sample = media?.includes("json") ? `\n\n\`\`\`json\n${JSON.stringify(sampleOf(spec, schema), null, 2)}\n\`\`\`` : "";
            return `${title}\n\n**Content-Type:** \`${media}\`\n\n${fields}${sample}`;
          })
          .join("\n\n")
      : none("Sin respuesta 2xx."));

  const errorBodies = new Map();
  const errorRows = errors.map(([code, r]) => {
    const schema = Object.values(r.content ?? {})[0]?.schema;
    if (schema?.$ref) errorBodies.set(schema.$ref, resolveRef(spec, schema.$ref));
    const body = schema?.$ref ? `\`${refName(schema.$ref)}\`` : "—";
    const message = errorMessageOf(spec, r);
    return `| ${code} | ${cell(r.description)} | ${message ? `\`${escape(message)}\`` : "—"} | ${body} |`;
  });
  const errorsSection = errors.length
    ? `## Errores\n\n| Código | Cuándo | Mensaje del backend | Body |\n| :--- | :--- | :--- | :--- |\n${errorRows.join("\n")}` +
      [...errorBodies]
        .map(([ref, schema]) => {
          const rows = flatten(spec, { $ref: ref });
          const inner = rows.length ? fieldTable(rows, false) : `**Schema:** ${typeOf(schema)}`;
          return `\n\n### ${refName(ref)}\n\n${inner}`;
        })
        .join("")
    : "";

  const head = `> Fuente: ${source} · Generado: ${stamp(now)}\n\n# [${method.toUpperCase()}] ${endpoint}\n\n`;
  return `${head}${info}\n\n${comment ? `${comment}\n\n` : ""}${output}\n\n${input}\n\n${errorsSection}`.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolveRoot();
  if (!args.url && args.service) args.url = readConfig(root).services?.[args.service]?.spec;
  if (!args.url && args.service) {
    throw new Error(`El servicio "${args.service}" no está en services: de .haui-deck/config.yaml. Ejecuta /deck-front-endpoint init o pasa --url`);
  }
  if (!args.url || !args.service || !args.endpoint.length) {
    throw new Error("Uso: --service <alias> [--url <spec>] --endpoint '/v2/…' [--method get,put] [--out dir] [--dry-run]");
  }
  assertSegment("--service", args.service);
  args.endpoint.forEach(assertEndpointPath);
  const { out } = resolveOut(root, args.out);
  if (!args.dryRun) requireApproved(root);
  const spec = await loadSpec(args.url);
  const written = [];
  const pending = [];
  const unchanged = [];
  const missing = [];
  for (const endpoint of args.endpoint) {
    const methods = (args.method.length ? args.method : METHODS).filter((m) => spec.paths?.[endpoint]?.[m]);
    if (!methods.length) missing.push(endpoint);
    for (const method of methods) {
      const file = assertInside("el doc", out, path.join(out, docRelativePath(args.service, endpoint, method)));
      assertRealInside(root, file, "el doc");
      const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
      const md = mergeWithExisting(renderEndpointDoc(spec, endpoint, method, args.url, { service: args.service }), existing);
      const rel = path.relative(root, file);
      if (sameBody(md, existing)) {
        unchanged.push(rel);
        continue;
      }
      pending.push({ file, md });
      written.push(rel);
    }
  }
  if (!args.dryRun) {
    for (const { file } of pending) assertRealInside(root, file, "el doc");
    for (const { file, md } of pending) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, md, "utf8");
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
    const payload = err instanceof MissingPathError ? { missing: err.key, suggestion: err.suggestion, message: err.message } : { error: String(err?.message ?? err) };
    console.error(JSON.stringify({ ok: false, ...payload, nota: NOTHING_CHANGED }));
    process.exit(1);
  });
}
