#!/usr/bin/env node
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { renderEndpointDoc, docRelativePath, sampleOf, pickExample } = await import(
  pathToFileURL(path.resolve(here, "../../suit/front/deck-front-endpoint-doc/scripts/make-endpoint-doc.mjs")).href
);

const spec = {
  security: [{ bearer: [] }],
  paths: {
    "/v2/users/{id}": {
      get: {
        summary: "Detalle de usuario",
        tags: ["users"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "ok", content: { "application/json": { schema: { $ref: "#/components/schemas/User" } } } } },
      },
      put: {
        requestBody: { content: { "application/json": { schema: { $ref: "#/components/schemas/UserInput" } } } },
        responses: { 200: { description: "ok" } },
      },
    },
  },
  components: {
    schemas: {
      Role: { type: "string", enum: ["admin", "user"] },
      User: { type: "object", required: ["id"], properties: { id: { type: "integer" }, role: { $ref: "#/components/schemas/Role" } } },
      UserInput: { type: "object", properties: { name: { type: "string", example: "Ana" } } },
    },
  },
};

function test(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    console.error(`not ok - ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test("ruta del doc: servicio/versión/path/último.método.md", () => {
  assert.equal(docRelativePath("api", "/v2/users/{id}", "get"), "api/v2/users/{id}.get.md");
  assert.equal(docRelativePath("api", "/api/v1/agents/narrations", "post"), "api/v1/agents/narrations.post.md");
  assert.equal(docRelativePath("api", "/health", "get"), "api/unversioned/health.get.md");
});

const NOW = new Date("2026-01-01T14:32:05Z");

test("cabecera con hora, tabla de datos y las dos partes Output / Input", () => {
  const md = renderEndpointDoc(spec, "/v2/users/{id}", "get", "spec.json", { service: "config", now: NOW });
  assert.match(md, /^> Fuente: spec.json · Generado: 2026-01-01 14:32:05/);
  assert.match(md, /# \[GET\] \/v2\/users\/\{id\}/);
  assert.match(md, /\| \*\*Servicio\*\* \| config \|/);
  assert.match(md, /\| \*\*Versión\*\* \| v2 \|/);
  assert.match(md, /\| \*\*Seguridad\*\* \| Bearer \|/);
  assert.ok(md.indexOf("## Output (lo que enviamos)") < md.indexOf("## Input (lo que recibimos)"));
  assert.match(md, /### Query\n\n_Sin parámetros\._/);
  assert.match(md, /### Body\n\n_Un GET no tiene body\._/);
  assert.match(md, /### \[200\] ok/);
  assert.match(md, /\| `role` \| `Role` \| No \| enum: `"admin"`, `"user"` \|/);
});

test("el comentario del backend (summary y description) va bajo el título", () => {
  const md = renderEndpointDoc(spec, "/v2/users/{id}", "get", "s");
  assert.match(md, /\| \*\*Tags\*\* \| users \|\n\nDetalle de usuario/);
});

test("PUT incluye Body aplanado con ejemplo", () => {
  const md = renderEndpointDoc(spec, "/v2/users/{id}", "put", "spec.json");
  assert.match(md, /### Body\n\n\*\*Content-Type:\*\* `application\/json`/);
  assert.match(md, /\| `name` \| string \| No \| No \|/);
  assert.match(md, /"name": "Ana"/);
});

test("campos anidados: a[].b, nulos, reglas y nombres de enum", () => {
  const s2 = {
    paths: { "/v1/plants": { get: { parameters: [{ name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } }], responses: { 200: { description: "OK", content: { "application/json": { schema: {
      type: "object",
      properties: {
        data: { type: "array", items: { type: "object", properties: {
          id: { type: "integer", description: "Id" },
          estado: { type: "integer", enum: [1, 2], "x-enum-varnames": ["active", "inactive"] },
          nota: { type: "string", nullable: true, maxLength: 50 },
        } } },
      },
    } } } } } } } },
  };
  const md = renderEndpointDoc(s2, "/v1/plants", "get", "s");
  assert.match(md, /\| `page` \| integer \| No \| mín\. 1; por defecto `1` \|/);
  assert.match(md, /\| `data\[\]\.id` \| integer \| No \| +\| Id \|/);
  assert.match(md, /\| `data\[\]\.estado` \| integer \(`1`, `2`\) \| No \| enum: `1` \(active\), `2` \(inactive\) \|/);
  assert.match(md, /\| `data\[\]\.nota` \| string \| Sí \| máx\. 50 caracteres \|/);
});

test("OpenAPI 3.1: usa examples[0], la variante no nula y expande el body del error con su mensaje", () => {
  const s31 = {
    paths: { "/v2/x/{id}": { get: {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", examples: [7] } }],
      responses: {
        200: { description: "ok", content: { "application/json": { schema: { type: "object", properties: { email: { anyOf: [{ type: "string", examples: ["a@b.c"] }, { type: "null" }] } } } } } },
        404: { description: "No existe", content: { "application/json": { schema: { $ref: "#/components/schemas/Err" }, example: { message: "Company not found" } } } },
        422: { description: "Validation Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Err" } } } },
        500: { description: "Falla" },
      },
    } } },
    components: { schemas: { Err: { type: "object", properties: { message: { type: "string", example: "Bad" }, statusCode: { type: "integer" } } } } },
  };
  const md = renderEndpointDoc(s31, "/v2/x/{id}", "get", "s");
  assert.match(md, /\| `id` \| integer \| Sí \| +\| +\| `7` \|/);
  assert.match(md, /"email": "a@b.c"/);
  assert.match(md, /## Errores/);
  assert.match(md, /\| 404 \| No existe \| `Company not found` \| `Err` \|/);
  assert.match(md, /\| 422 \| Validation Error \| `Bad` \| `Err` \|/);
  assert.match(md, /\| 500 \| Falla \| — \| — \|/);
  assert.match(md, /### Err\n\n\| Campo \| Tipo \| Nulo/);
  assert.equal(pickExample({ examples: { a: { value: 3 } } }), 3);
});

test("endpoint o verbo inexistente → null", () => {
  assert.equal(renderEndpointDoc(spec, "/v2/nope", "get", "x"), null);
  assert.equal(renderEndpointDoc(spec, "/v2/users/{id}", "delete", "x"), null);
});

test("sampleOf evita bucles infinitos", () => {
  const loop = { components: { schemas: { A: { type: "object", properties: { a: { $ref: "#/components/schemas/A" } } } } } };
  assert.ok(sampleOf(loop, { $ref: "#/components/schemas/A" }));
});

if (!process.exitCode) console.log("\nAll tests passed");
