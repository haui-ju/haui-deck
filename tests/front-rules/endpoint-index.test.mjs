#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scan = await import(pathToFileURL(path.resolve(here, "../../suit/front/deck-front-endpoint-index/scripts/scan.mjs")).href);

function project() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "idx-"));
  const put = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  put(".haui-deck/config.json", JSON.stringify({ paths: { core: "src/core", endpointDocs: "docs/endpoints" } }));
  put("docs/endpoints/api/v2/users/list.get.md", "# x");
  put("docs/endpoints/api/v2/users/{id}.get.md", "# x");
  put("docs/endpoints/api/v2/orders/list.get.md", "# x");
  put("src/core/users/v2/list.get/getUsersList.ts", "export const getUsersList = () => api.get('/v2/users/list');");
  put("src/core/users/v2/list.get/useGetUsersList.ts", "export const useGetUsersList = () => null;");
  put("src/core/users/v2/detail.get/getUser.ts", "export const getUser = (id) => api.get(`/v2/users/${id}`);");
  put("src/core/users/v2/create.post/createUser.ts", "export const createUser = () => api.post('/v2/users');");
  put("src/core/orders/v2/list.get/getOrdersList.ts", "export const getOrdersList = (p) => Api.get<OrdersOutput>('/v2/orders/list', { params: p });");
  put("src/views/users/index.tsx", "import { useGetUsersList } from '@/core';\nuseGetUsersList();");
  return root;
}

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

test("empareja service ↔ doc y encuentra hook y vista", () => {
  const { items } = scan.buildIndex(project());
  const list = items.find((i) => i.endpoint === "GET /v2/users/list");
  assert.equal(list.doc, "api/v2/users/list.get.md");
  assert.deepEqual(list.hooks, ["useGetUsersList"]);
  assert.deepEqual(list.views, ["src/views/users/index.tsx"]);
});

test("path con parámetros empareja por forma", () => {
  const { items } = scan.buildIndex(project());
  assert.equal(items.find((i) => i.endpoint === "GET /v2/users/{param}").doc, "api/v2/users/{id}.get.md");
});

test("llamada sin doc es pending; doc sin core es uncovered", () => {
  const { items, uncovered } = scan.buildIndex(project());
  assert.equal(items.find((i) => i.endpoint === "POST /v2/users").doc, null);
  assert.deepEqual(uncovered.map((u) => u.endpoint), []);
});

test("el yml se escribe y se parsea de vuelta", () => {
  const { items, uncovered } = scan.buildIndex(project());
  const parsed = scan.parseIndex(scan.dumpIndex(items, uncovered));
  assert.equal(parsed.length, items.length + uncovered.length);
  assert.deepEqual(parsed.find((p) => p.endpoint === "GET /v2/users/list").hooks, ["useGetUsersList"]);
});

test("reconoce la clase estática Api con genéricos", () => {
  const { items } = scan.buildIndex(project());
  const orders = items.find((i) => i.endpoint === "GET /v2/orders/list");
  assert.ok(orders);
  assert.equal(orders.doc, "api/v2/orders/list.get.md");
});

test("sin paths.core lanza error claro", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "idx-"));
  assert.throws(() => scan.buildIndex(root), /paths\.core/);
});

if (!process.exitCode) console.log("\nAll tests passed");
