#!/usr/bin/env node
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { renderEndpointDoc, docRelativePath, sampleOf } = await import(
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

test("GET sin Body, con path, respuesta y esquemas padre→hijo", () => {
  const md = renderEndpointDoc(spec, "/v2/users/{id}", "get", "spec.json", "2026-01-01");
  assert.match(md, /^> Fuente: spec.json · Generado: 2026-01-01/);
  assert.match(md, /# \[GET\] \/v2\/users\/\{id\}/);
  assert.ok(!md.includes("## Cuerpo (Body)"));
  assert.match(md, /Parámetros de URL \(Path\)/);
  assert.ok(md.indexOf("### User") < md.indexOf("### Role"));
  assert.match(md, /Enum: `"admin"`, `"user"`/);
});

test("PUT incluye Body con ejemplo", () => {
  const md = renderEndpointDoc(spec, "/v2/users/{id}", "put", "spec.json");
  assert.match(md, /## Cuerpo \(Body\)/);
  assert.match(md, /"name": "Ana"/);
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
