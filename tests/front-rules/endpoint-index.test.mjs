#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scan = await import(pathToFileURL(path.resolve(here, "../../suit/front/deck-front-endpoint-index/scripts/scan.mjs")).href);

function project() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "idx-"));
  const put = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  put(".haui-deck/config.yaml", configYaml());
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

function plantsProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "idq-"));
  const put = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  const base = "src/core/config/company/v2/plants";
  put(".haui-deck/config.yaml", configYaml());
  put(`${base}/list.get/service.ts`, "export default async ({ companyId }) => configApi.get<X>(`/v2/company/${companyId}/plants`);");
  put(`${base}/list.get/query.ts`, "export const useGetPlants = () => null;");
  put(`${base}/list.get/options.ts`, "export default () => null;");
  put(`${base}/list.get/invalidate.ts`, "export default () => null;");
  put(`${base}/index.ts`, "export { default as plantsOptions } from './list.get/options';\nexport { default as invalidatePlants } from './list.get/invalidate';\nexport * from './metrics';\n");
  put(`${base}/metrics/create.post/service.ts`, "export default async (output) => configApi.post(`/v2/company/${output.companyId}/plants/metricts`, {});");
  put(`${base}/metrics/create.post/mutation.ts`, "import invalidatePlants from '../../list.get/invalidate';\nexport const useCreateMetric = () => invalidatePlants;");
  put("src/views/plants/index.tsx", "import { useGetPlants, plantsOptions } from '@core/config/company/v2/plants';\nuseGetPlants();");
  return root;
}

test("queries.yml: uno por carpeta padre, con servicio, core, invalidates y usedBy", () => {
  const root = plantsProject();
  const groups = scan.buildQueries(root);
  assert.deepEqual(groups.map((g) => path.relative(root, g.file)).sort(), [
    "src/core/config/company/v2/plants/metrics/queries.yml",
    "src/core/config/company/v2/plants/queries.yml",
  ]);
  const plants = groups.find((g) => g.file.endsWith("plants/queries.yml"));
  assert.deepEqual(plants.items, [
    { endpoint: "GET /v2/company/{companyId}/plants", service: "config", core: "src/core/config/company/v2/plants/list.get", invalidates: [], usedBy: ["src/views/plants/index.tsx"] },
  ]);
  const metrics = groups.find((g) => g.file.endsWith("metrics/queries.yml"));
  assert.equal(metrics.items[0].endpoint, "POST /v2/company/{companyId}/plants/metricts");
  assert.deepEqual(metrics.items[0].invalidates, ["src/core/config/company/v2/plants/list.get"]);
  assert.deepEqual(metrics.items[0].usedBy, []);
});

test("dumpQueries: formato del archivo", () => {
  const root = plantsProject();
  const [group] = scan.buildQueries(root).filter((g) => g.file.endsWith("metrics/queries.yml"));
  const text = scan.dumpQueries(group.items, group.file, root);
  assert.match(text, /^# src\/core\/config\/company\/v2\/plants\/metrics\/queries\.yml — Generado/);
  assert.match(text, /- endpoint: POST \/v2\/company\/\{companyId\}\/plants\/metricts\n {2}service: config\n {2}core: src\/core\/config\/company\/v2\/plants\/metrics\/create\.post\n {2}invalidates:\n {4}- src\/core\/config\/company\/v2\/plants\/list\.get\n {2}usedBy: \[\]/);
});

if (!process.exitCode) console.log("\nAll tests passed");
