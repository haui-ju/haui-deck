#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { decide, planFolder, kebab } = await import(pathToFileURL(path.resolve(here, "../../suit/front/deck-front-endpoint/scripts/plan-folder.mjs")).href);
const init = await import(pathToFileURL(path.resolve(here, "../../suit/front/deck-front-endpoint/scripts/init-services.mjs")).href);

function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => console.log(`ok - ${name}`))
    .catch((err) => {
      console.error(`not ok - ${name}`);
      console.error(err);
      process.exitCode = 1;
    });
}

const folder = (args) => {
  const p = planFolder({ service: "config", ...args });
  return `${p.base.join("/")}/${p.action}.${p.method}`;
};
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ec-"));
const put = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};

await test("carpeta = servicio/raíz/versión/palabras/acción.método", () => {
  assert.equal(folder({ method: "GET", endpoint: "/v2/company/{companyId}/plants", returns: "array" }), "config/company/v2/plants/list.get");
  assert.equal(folder({ method: "GET", endpoint: "/v2/company/{companyId}/plants/{plantId}" }), "config/company/v2/plants/detail.get");
  assert.equal(folder({ method: "POST", endpoint: "/v1/users/{id}/activate" }), "config/users/v1/activate/create.post");
  assert.equal(folder({ method: "GET", endpoint: "/v1/users", returns: "array" }), "config/users/v1/list.get");
});

await test("acción por forma de la respuesta y método", () => {
  assert.equal(folder({ method: "GET", endpoint: "/v1/me" }), "config/me/v1/single.get");
  assert.equal(folder({ method: "GET", endpoint: "/v1/reports/export", returns: "file" }), "config/reports/v1/export/file.get");
  assert.equal(folder({ method: "GET", endpoint: "/v1/data", returns: "arrow" }), "config/data/v1/arrow.get");
  assert.equal(folder({ method: "DELETE", endpoint: "/v1/users/{id}" }), "config/users/v1/remove.delete");
  assert.equal(folder({ method: "PATCH", endpoint: "/v1/users/{id}" }), "config/users/v1/update.patch");
});

await test("kebab-case, sin versión y prefijo global", () => {
  assert.equal(kebab("plantMetrics"), "plant-metrics");
  assert.equal(kebab("plant_metrics"), "plant-metrics");
  assert.equal(folder({ method: "GET", endpoint: "/api/plantMetrics/", returns: "array" }), "config/plant-metrics/unversioned/list.get");
  assert.equal(folder({ method: "GET", endpoint: "/2026-01-01/users", returns: "array" }), "config/users/2026-01-01/list.get");
});

await test("hook y responseType", () => {
  assert.equal(planFolder({ service: "c", method: "GET", endpoint: "/v1/a", returns: "file" }).hook, "mutation");
  assert.equal(planFolder({ service: "c", method: "GET", endpoint: "/v1/a", returns: "gzip" }).responseType, "arraybuffer");
  assert.equal(planFolder({ service: "c", method: "GET", endpoint: "/v1/a", returns: "array" }).hook, "query");
  assert.match(planFolder({ service: "c", method: "GET", endpoint: "/v1/a", returns: "stream" }).error, /event-stream/);
});

await test("choque: otro endpoint ocupa la carpeta y se propone <acción>-by-<param>", () => {
  const root = tmp();
  put(root, "src/core/config/company/v2/plants/metrics/queries.yml", "- endpoint: GET /v2/company/{companyId}/plants/metrics\n  service: config\n  core: src/core/config/company/v2/plants/metrics/list.get\n");
  put(root, "src/core/config/company/v2/plants/metrics/list.get/service.ts", "");
  const r = decide({ root, coreDir: "src/core", service: "config", method: "GET", endpoint: "/v2/company/{companyId}/plants/{plantId}/metrics", returns: "array" });
  assert.equal(r.existing, false);
  assert.equal(r.collision.with, "GET /v2/company/{companyId}/plants/metrics");
  assert.equal(r.collision.proposal, "src/core/config/company/v2/plants/metrics/list-by-plant.get");
});

await test("el mismo endpoint reusa su carpeta; una carpeta libre no choca", () => {
  const root = tmp();
  put(root, "src/core/config/users/v1/queries.yml", "- endpoint: GET /v1/users\n  service: config\n  core: src/core/config/users/v1/list.get\n");
  const same = decide({ root, coreDir: "src/core", service: "config", method: "GET", endpoint: "/v1/users", returns: "array" });
  assert.equal(same.existing, true);
  const free = decide({ root, coreDir: "src/core", service: "config", method: "POST", endpoint: "/v1/users" });
  assert.equal(free.collision, null);
  assert.equal(free.folder, "src/core/config/users/v1/create.post");
});

await test("init: alias propuestos, JSON, pares y token", async () => {
  assert.equal(init.proposeAlias("https://api.agne.com/docs"), "agne");
  assert.equal(init.proposeAlias("https://test-grouper.acme.com/config/docs"), "config");
  assert.equal(init.proposeAlias("https://api.acme.com/billing/openapi.json"), "billing");
  assert.deepEqual(init.parseTokens(["agne", "https://a.com/docs", "https://b.com/x/docs"]), [
    { alias: "agne", link: "https://a.com/docs" },
    { alias: undefined, link: "https://b.com/x/docs" },
  ]);
  assert.deepEqual(init.parseTokens(['{ "agne": "https://a.com/docs" }']), [{ alias: "agne", link: "https://a.com/docs" }]);
  assert.equal(init.hasSecret("https://a.com/openapi.json?token=abc"), true);
});

await test("init: el alias pierde los acentos y el CLI respeta el primer argumento (alias)", async () => {
  assert.equal(init.proposeAlias("http://localhost:5197", "Catálogo"), "catalogo");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "init-cli-"));
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), "version: 1\n");
  const spec = path.join(root, "spec.json");
  fs.writeFileSync(spec, JSON.stringify({ openapi: "3.0.0", info: { title: "Catálogo" }, paths: {} }));
  const run = spawnSync("node", [path.resolve(here, "../../suit/front/deck-front-endpoint/scripts/init-services.mjs"), "tienda", spec], { cwd: root, encoding: "utf8" });
  assert.equal(JSON.parse(run.stdout).rows[0].alias, "tienda");
});

const PATHS = "paths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n  endpointDocs: docs/endpoints\n";

await test("init: escribe services sin core, conserva el resto y no pisa un alias sin overwrite", async () => {
  const root = tmp();
  put(root, ".haui-deck/config.yaml", `version: 1\ndesign: x\n${PATHS}services:\n  agne:\n    spec: https://old.com/openapi.json\n`);
  const find = async (link) => ({ spec: link, title: "T", openapi: "3.1.0" });
  const { rows, core } = await init.plan({
    root,
    pairs: [{ alias: "agne", link: "https://new.com/openapi.json" }, { link: "https://api.acme.com/billing/docs" }, { link: "https://a.com/x?key=1" }],
    find,
  });
  assert.deepEqual(rows.map((r) => r.status), ["conflict", "new", "secret"]);
  assert.equal(core.core, "src/core");
  const { saved, removed } = init.write({ root, rows });
  assert.deepEqual(saved, ["billing"]);
  assert.deepEqual(removed, []);
  const text = fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8");
  assert.match(text, /design: x/);
  assert.doesNotMatch(text, /^core:/m);
  assert.match(text, /  core: src\/core/);
  assert.match(text, /agne:\n {4}spec: https:\/\/old\.com/);
  assert.match(text, /billing:\n {4}spec: https:\/\/api\.acme\.com\/billing\/docs/);
});

await test("init: un config antiguo con core: de raiz se migra", async () => {
  const root = tmp();
  put(root, ".haui-deck/config.yaml", `version: 1\n${PATHS}core: src/core\n`);
  const rows = [{ alias: "tienda", spec: "https://a.com/openapi.json", status: "new" }];
  const { removed } = init.write({ root, rows });
  assert.deepEqual(removed, ["core"]);
  const text = fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8");
  assert.doesNotMatch(text, /^core:/m);
  assert.match(text, /tienda:/);
  put(root, ".haui-deck/config.yaml", "version: 1\ncore: apps/x/core\n");
  assert.equal(init.detectCore(root).core, "apps/x/core");
});

await test("init: monorepo sin paths.core no escribe y lo dice", async () => {
  const root = tmp();
  put(root, "pnpm-workspace.yaml", "packages:\n  - apps/*\n");
  put(root, ".haui-deck/config.yaml", "version: 1\n");
  assert.deepEqual(init.detectCore(root), { monorepo: true, core: null });
  const spec = path.join(root, "spec.json");
  fs.writeFileSync(spec, JSON.stringify({ openapi: "3.0.0", info: { title: "T" }, paths: {} }));
  const run = spawnSync("node", [path.resolve(here, "../../suit/front/deck-front-endpoint/scripts/init-services.mjs"), "tienda", spec, "--write"], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(JSON.parse(run.stderr).error, /paths\.core/);
});

const vd = await import(pathToFileURL(path.resolve(here, "../../suit/front/deck-front-view-dictionary/scripts/view-dictionary.mjs")).href);
const CORE_DICT = `const DEFINITIONS = {\n  active: 1,\n  inactive: 2,\n  maintenance: 3,\n} as const;\n\nexport type PlantStatusKnown = keyof typeof DEFINITIONS;\n\nexport type PlantStatus = PlantStatusKnown | 'unknown';\n\nexport const PLANT_STATUS = {\n  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {\n    [K in PlantStatusKnown]: K;\n  }),\n  unknown: 'unknown',\n} as const;\n`;

await test("view-dictionary: lee el dictionary del core", () => {
  const p = vd.parseCoreDictionary(CORE_DICT);
  assert.deepEqual(p, { constant: "PLANT_STATUS", type: "PlantStatus", keys: ["active", "inactive", "maintenance"], hasUnknown: true });
  assert.equal(vd.keyBase("plants", "PLANT_STATUS"), "status");
  assert.equal(vd.keyBase("billing", "PLANT_STATUS"), "plantStatus");
});

await test("view-dictionary: genera dictionary.tsx con satisfies y agrega las claves i18n sin pisar", () => {
  const root = tmp();
  put(root, ".haui-deck/config.yaml", PATHS.replace("  endpointDocs: docs/endpoints\n", "").replace(/^/, "version: 1\n"));
  put(root, "src/views/plants/index.tsx", "export default 1;\n");
  put(root, "src/i18n/config.ts", "export default { locales: ['es', 'en'] as const, defaultLocale: 'es' };\n");
  put(root, "src/views/plants/i18n/es.locale.ts", "export default {\n  'header.title': 'Plantas',\n} as const;\n");
  put(root, "src/core/c/plants/list.get/dictionary.ts", CORE_DICT);
  const r = vd.run({ root, view: "plants", coreFile: "src/core/c/plants/list.get/dictionary.ts", importFrom: "@core/c/plants" });
  assert.equal(r.constant, "PLANT_STATUS_VIEW");
  const text = fs.readFileSync(path.join(root, "src/views/plants/dictionary.tsx"), "utf8");
  assert.match(text, /\[PLANT_STATUS\.active\]: \{ i18nLabel: 'plants\.status\.active' \}/);
  assert.match(text, /satisfies Record<PlantStatus, PlantStatusView>/);
  const es = fs.readFileSync(path.join(root, "src/views/plants/i18n/es.locale.ts"), "utf8");
  assert.match(es, /'header\.title': 'Plantas'/);
  assert.match(es, /'status\.active': 'Active'/);
  assert.ok(fs.existsSync(path.join(root, "src/views/plants/i18n/en.locale.ts")));
  const again = vd.run({ root, view: "plants", coreFile: "src/core/c/plants/list.get/dictionary.ts", importFrom: "@core/c/plants" });
  assert.equal(again.changed, false);
  assert.deepEqual(again.i18nAdded.es, []);
});
