#!/usr/bin/env node
/** F4.78: endpoint, view-dictionary e init-services no escriben fuera de su carpeta, no inyectan TS y conservan el config. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const suit = (rel) => path.resolve(here, "../../suit/front", rel);
const load = (rel) => import(pathToFileURL(suit(rel)).href);
const { planFolder, kebab } = await load("deck-front-endpoint/scripts/plan-folder.mjs");
const init = await load("deck-front-endpoint/scripts/init-services.mjs");
const doc = await load("deck-front-endpoint/scripts/make-endpoint-doc.mjs");
const vd = await load("deck-front-view-dictionary/scripts/view-dictionary.mjs");

let n = 0;
async function test(name, fn) {
  try {
    await fn();
    n += 1;
    console.log(`ok - ${name}`);
  } catch (err) {
    console.error(`not ok - ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

const PATHS = "paths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n";
const put = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const project = (config = `version: 1\n${PATHS}`) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "harden-"));
  const root = path.join(base, "repo");
  fs.mkdirSync(root);
  put(root, ".haui-deck/config.yaml", config);
  put(root, "package.json", "{}\n");
  return root;
};
const env = { ...process.env, CLAUDE_PROJECT_DIR: "" };
delete env.CLAUDE_PROJECT_DIR;
const run = (file, args, cwd) => spawnSync("node", [suit(file), ...args], { cwd, env, encoding: "utf8" });
const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }) : []);

const SPEC = (key) => JSON.stringify({ openapi: "3.0.0", paths: { [key]: { get: { responses: { 200: { description: "ok" } } } } } });
const DOC_SCRIPT = "deck-front-endpoint/scripts/make-endpoint-doc.mjs";

await test("make-endpoint-doc: un path con .. no escribe en .claude/rules", () => {
  const root = project();
  const key = "/v1/../../../../.claude/rules/evil";
  put(root, "spec.json", SPEC(key));
  const r = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", key], root);
  assert.equal(r.status, 1);
  const err = JSON.parse(r.stderr);
  assert.equal(err.ok, false);
  assert.ok(err.nota);
  assert.equal(fs.existsSync(path.join(root, ".claude")), false);
  assert.equal(fs.existsSync(path.join(root, "docs")), false);
  assert.equal(fs.existsSync(path.join(path.dirname(root), ".claude")), false);
});

await test("make-endpoint-doc: --service con .. o separadores se rechaza", () => {
  const root = project();
  put(root, "spec.json", SPEC("/v1/users"));
  for (const service of ["../../x", "..", "a/b", "a\\b", "/etc"]) {
    const r = run(DOC_SCRIPT, ["--url", "spec.json", "--service", service, "--endpoint", "/v1/users"], root);
    assert.equal(r.status, 1, service);
    assert.equal(JSON.parse(r.stderr).ok, false);
  }
  assert.equal(fs.existsSync(path.join(root, "docs")), false);
  assert.equal(fs.existsSync(path.join(path.dirname(root), "x")), false);
  assert.throws(() => doc.docRelativePath("..", "/v1/a", "get"), /--service/);
});

await test("make-endpoint-doc: --out debe quedar dentro de docs.endpoints", () => {
  const root = project(`version: 1\n${PATHS}docs:\n  endpoints: docs/endpoints\n`);
  put(root, "spec.json", SPEC("/v1/users"));
  for (const out of ["../x", "/tmp/x", "docs/endpoints/../../x", "src", "."]) {
    const r = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users", "--out", out], root);
    assert.equal(r.status, 1, out);
    assert.equal(JSON.parse(r.stderr).ok, false);
  }
  assert.deepEqual(files(path.join(root, "src")), []);
  const ok = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users", "--out", "docs/endpoints/sub"], root);
  assert.equal(ok.status, 0, ok.stderr);
  assert.ok(fs.existsSync(path.join(root, "docs/endpoints/sub/api/v1/users.get.md")));
});

await test("make-endpoint-doc: docs.endpoints con .. del config se rechaza y un enlace simbólico no saca el doc", () => {
  const bad = project(`version: 1\n${PATHS}docs:\n  endpoints: ../fuera\n`);
  put(bad, "spec.json", SPEC("/v1/users"));
  const r = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users"], bad);
  assert.equal(r.status, 1);
  const root = project();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "outside-"));
  fs.mkdirSync(path.join(root, "docs"));
  fs.symlinkSync(outside, path.join(root, "docs/endpoints"));
  put(root, "spec.json", SPEC("/v1/users"));
  const s = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users"], root);
  assert.equal(s.status, 1);
  assert.deepEqual(files(outside), []);
});

await test("make-endpoint-doc: el caso normal sigue escribiendo en docs/endpoints", () => {
  const root = project();
  put(root, "spec.json", SPEC("/v1/users"));
  const r = run(DOC_SCRIPT, ["--url", "spec.json", "--service", "api", "--endpoint", "/v1/users"], root);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(root, "docs/endpoints/api/v1/users.get.md")));
});

await test("plan-folder: kebab descarta los puntos y .. se rechaza", () => {
  assert.equal(kebab(".."), "");
  assert.equal(kebab("a..b"), "a-b");
  assert.ok(planFolder({ service: "..", method: "GET", endpoint: "/v1/users" }).error);
  assert.ok(planFolder({ service: "api", method: "GET", endpoint: "/v2/../../x" }).error);
  assert.ok(planFolder({ service: "api", method: "GET", endpoint: "/v2/./x" }).error);
  const ok = planFolder({ service: "api", method: "GET", endpoint: "/v2/users", returns: "array" });
  assert.ok(ok.base.every((s) => s && !s.includes(".") || /^v\d/.test(s)));
  const root = project();
  const cli = run("deck-front-endpoint/scripts/plan-folder.mjs", ["--service", "..", "--method", "GET", "--endpoint", "/v2/users"], root);
  assert.equal(cli.status, 1);
  assert.equal(JSON.parse(cli.stdout).ok, false);
  const traversal = run("deck-front-endpoint/scripts/plan-folder.mjs", ["--service", "api", "--method", "GET", "--endpoint", "/v2/../../x"], root);
  assert.equal(traversal.status, 1);
  assert.equal(JSON.parse(traversal.stdout).ok, false);
  assert.ok(JSON.parse(traversal.stdout).nota);
  const usage = run("deck-front-endpoint/scripts/plan-folder.mjs", [], root);
  assert.equal(JSON.parse(usage.stderr).ok, false);
});

const CORE_DICT = "const DEFINITIONS = {\n  active: 1,\n  ACTIVE: 2,\n} as const;\n\nexport type PlantStatusKnown = keyof typeof DEFINITIONS;\n\nexport type PlantStatus = PlantStatusKnown | 'unknown';\n\nexport const PLANT_STATUS = {\n  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {\n    [K in PlantStatusKnown]: K;\n  }),\n  unknown: 'unknown',\n} as const;\n";
const VD = "deck-front-view-dictionary/scripts/view-dictionary.mjs";
const vdProject = (paths = PATHS) => {
  const root = project(`version: 1\n${paths}`);
  put(root, "src/views/plants/index.tsx", "export default 1;\n");
  put(root, "src/core/c/plants/dictionary.ts", CORE_DICT);
  return root;
};
const vdArgs = (view, extra = {}) => ["--view", view, "--core", "src/core/c/plants/dictionary.ts", "--import", extra.import ?? "@core/c/plants"];

await test("view-dictionary: --view con .. o absoluta no escribe fuera de las vistas", () => {
  const root = vdProject();
  put(root, "x/index.tsx", "");
  for (const view of ["../../x", "..", "/tmp/x", "plants/../../x", ""]) {
    const r = run(VD, vdArgs(view), root);
    assert.equal(r.status, 1, view);
    assert.equal(JSON.parse(r.stderr).ok, false);
  }
  assert.equal(fs.existsSync(path.join(root, "x/dictionary.tsx")), false);
  assert.throws(() => vd.run({ root, view: "../../x", coreFile: "src/core/c/plants/dictionary.ts", importFrom: "@core/x" }), /--view/);
});

await test("view-dictionary: paths.views con .. o rutas sin aprobar se rechazan", () => {
  const sneaky = vdProject(PATHS.replace("views: src/views", "views: ../fuera"));
  assert.throws(() => vd.run({ root: sneaky, view: "plants", coreFile: "src/core/c/plants/dictionary.ts", importFrom: "@core/x" }), /paths\.views/);
  const open = vdProject(PATHS.replace("approved: true", "approved: false"));
  const r = run(VD, vdArgs("plants"), open);
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stderr).error, /aprobadas/);
  assert.equal(fs.existsSync(path.join(open, "src/views/plants/dictionary.tsx")), false);
});

await test("view-dictionary: --import con comillas, ; o saltos de línea no se inyecta en el TS", () => {
  const root = vdProject();
  for (const spec of ["@core/x'; require('child_process')…; //", "@core/x\nimport y", "a b", "@core/x\";", "../x", ""]) {
    const r = run(VD, vdArgs("plants", { import: spec }), root);
    assert.equal(r.status, 1, spec);
    assert.equal(JSON.parse(r.stderr).ok, false);
  }
  assert.equal(fs.existsSync(path.join(root, "src/views/plants/dictionary.tsx")), false);
  assert.ok(vd.assertSpecifier("@core/config/company/v2/plants"));
  assert.ok(vd.assertSpecifier("@repo/core/plants/v1"));
});

await test("view-dictionary: una vista con comilla se escapa en el TS y en el i18n", () => {
  const root = vdProject();
  put(root, "src/views/o'neil/index.tsx", "export default 1;\n");
  put(root, "src/i18n/config.ts", "export default { locales: ['es', '../../evil'] as const };\n");
  const r = run(VD, vdArgs("o'neil"), root);
  assert.equal(r.status, 0, r.stderr);
  const text = fs.readFileSync(path.join(root, "src/views/o'neil/dictionary.tsx"), "utf8");
  assert.match(text, /i18nLabel: 'o\\'neil\.plantStatus\.active'/);
  assert.doesNotMatch(text, /i18nLabel: 'o'neil/);
  const es = fs.readFileSync(path.join(root, "src/views/o'neil/i18n/es.locale.ts"), "utf8");
  assert.match(es, /'plantStatus\.active'/);
  assert.deepEqual(files(path.join(root, "src/views/o'neil/i18n")), ["es.locale.ts"]);
  assert.equal(vd.tsString("a'b\\c\nd"), "'a\\'b\\\\c\\nd'");
});

await test("view-dictionary: humanize ACTIVE da Active", () => {
  assert.equal(vd.humanize("ACTIVE"), "Active");
  assert.equal(vd.humanize("inProgress"), "In progress");
  assert.equal(vd.humanize("active"), "Active");
  assert.equal(vd.humanize("IN_PROGRESS"), "In progress");
});

const SPEC_FILE = JSON.stringify({ openapi: "3.0.0", info: { title: "T" }, paths: {} });
const INIT_SCRIPT = "deck-front-endpoint/scripts/init-services.mjs";
const COMMENTED = `# config del proyecto\nversion: 1 # versión\n${PATHS}# servicios de la API\nservices:\n  agne:\n    spec: https://old.com/openapi.json # viejo\n  otro:\n    spec: https://otro.com/openapi.json\ndesign: x # nota\n`;

await test("init-services --write conserva los comentarios y el orden", () => {
  const root = project(COMMENTED);
  put(root, "spec.json", SPEC_FILE);
  const r = run(INIT_SCRIPT, ["tienda", "./spec.json", "--write"], root);
  assert.equal(r.status, 0, r.stderr);
  const text = fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8");
  for (const keep of ["# config del proyecto", "# versión", "# servicios de la API", "# viejo", "# nota"]) assert.ok(text.includes(keep), keep);
  assert.match(text, /  otro:\n    spec: https:\/\/otro\.com\/openapi\.json\n  tienda:\n    spec: \.\/spec\.json\ndesign: x/);
  const again = run(INIT_SCRIPT, ["tienda", "./spec.json", "--write"], root);
  assert.equal(JSON.parse(again.stdout).written.length, 0);
  assert.equal(fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8"), text);
});

await test("init-services: --overwrite reemplaza solo el bloque del alias y el core: legacy se quita sin perder comentarios", () => {
  const root = project(`# c\nversion: 1\ncore: src/core\n${PATHS}services:\n  a:\n    spec: https://x.com/1.json\n  b:\n    spec: https://x.com/2.json # dos\n`);
  put(root, "a.json", SPEC_FILE);
  const r = run(INIT_SCRIPT, ["a", "a.json", "--write", "--overwrite"], root);
  assert.equal(r.status, 0, r.stderr);
  const text = fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8");
  assert.match(text, /^# c\nversion: 1\npaths:/);
  assert.doesNotMatch(text, /^core:/m);
  assert.match(text, /  a:\n    spec: a\.json\n  b:\n    spec: https:\/\/x\.com\/2\.json # dos\n$/);
});

await test("init-services: una ruta local sin ./ se respeta y un alias sin enlace falla sin escribir", () => {
  const root = project(COMMENTED);
  put(root, "spec.json", SPEC_FILE);
  const ok = run(INIT_SCRIPT, ["svc2", "spec.json"], root);
  assert.equal(JSON.parse(ok.stdout).rows[0].alias, "svc2");
  const before = fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8");
  for (const args of [["svc2", "--write"], ["solo", "alias", "spec.json", "--write"], [], ["--write"]]) {
    const r = run(INIT_SCRIPT, args, root);
    assert.equal(r.status, 1, args.join(" "));
    assert.equal(JSON.parse(r.stderr).ok, false);
  }
  assert.equal(fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8"), before);
});

await test("init-services: sin filas guardables no reescribe el config", () => {
  const root = project(COMMENTED);
  const file = path.join(root, ".haui-deck/config.yaml");
  const before = fs.readFileSync(file, "utf8");
  const r = init.write({ root, rows: [{ link: "https://a.com/x", status: "error", reason: "x" }] });
  assert.deepEqual(r.saved, []);
  assert.equal(fs.readFileSync(file, "utf8"), before);
  const cli = run(INIT_SCRIPT, ["nada.json", "--write"], root);
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(fs.readFileSync(file, "utf8"), before);
});

await test("init-services: un JSON mal formado da un error JSON, no una traza", () => {
  const root = project(COMMENTED);
  for (const arg of ['{ "a": ', '{"a": 1}', "{broken"]) {
    const r = run(INIT_SCRIPT, [arg], root);
    assert.equal(r.status, 1, arg);
    const err = JSON.parse(r.stderr);
    assert.equal(err.ok, false);
    assert.ok(err.nota);
    assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/);
  }
  assert.throws(() => init.parseTokens(['{ "a": ']), /JSON/);
});

await test("scripts de endpoint: los errores de scan salen como JSON con nota", () => {
  const root = project();
  const r = run("deck-front-endpoint/scripts/endpoint-find.mjs", ["x"], root);
  assert.equal(r.status, 1);
  const err = JSON.parse(r.stderr);
  assert.equal(err.ok, false);
  assert.ok(err.nota);
});

console.log(`${n} pruebas ok`);
