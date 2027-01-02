#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const suit = (rel) => path.join(repo, "suit", rel);
const load = (rel) => import(pathToFileURL(suit(rel)).href);

const scan = await load("front/deck-front-endpoint/scripts/scan.mjs");
const corePackage = await load("front/deck-front-endpoint/scripts/core-package.mjs");
const frontRules = await load("front/deck-front-rules/scripts/apply-rules.mjs");
const coreRules = await load("core/deck-core-rules/scripts/apply-rules.mjs");
const tooling = await load("front/deck-front-tooling/scripts/apply-tooling.mjs");
const viewDictionary = await load("front/deck-front-view-dictionary/scripts/view-dictionary.mjs");
const add = await load("core/deck-core-add/scripts/add.mjs");
const missing = { name: "MissingPathError" };

const CONFIG = "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    admin: apps/admin\npackages:\n  approved: true\n  core: packages/core\ndocs:\n  endpoints: docs/endpoints\n";
const NORMAL = "version: 1\npaths:\n  approved: true\n  src: src\n  core: src/core\n  lib: src/lib\n  hooks: src/hooks\n  components: src/components\n  views: src/views\n  store: src/store\n";

const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const put = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");

function turbo(config = CONFIG) {
  const root = tmp("turbo-skills-");
  put(root, "turbo.json", "{}\n");
  put(root, ".haui-deck/config.yaml", config);
  put(root, "apps/web/package.json", JSON.stringify({ name: "web", dependencies: { next: "16.0.0" } }, null, 2));
  put(root, "apps/admin/package.json", JSON.stringify({ name: "admin", dependencies: { react: "19.0.0", vite: "7.0.0" } }, null, 2));
  put(root, "apps/web/src/.keep", "");
  put(root, "apps/admin/src/.keep", "");
  return root;
}

const script = (rel, args, { cwd, env = {} }) =>
  spawnSync("node", [suit(rel), ...args], { cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: "", ...env }, encoding: "utf8" });
const unset = (root) => ({ cwd: root, env: { CLAUDE_PROJECT_DIR: "" } });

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

const HOOK_USE = "import { useGetUsersList } from '@repo/core/users/v2';\nuseGetUsersList();\n";
function withCore(root) {
  put(root, "packages/core/src/users/v2/list.get/getUsersList.ts", "export const getUsersList = () => usersApi.get('/v2/users/list');\n");
  put(root, "packages/core/src/users/v2/list.get/useGetUsersList.ts", "export const useGetUsersList = () => null;\n");
  put(root, "docs/endpoints/users/v2/users/list.get.md", "# x\n");
  put(root, "apps/web/src/views/users/index.tsx", HOOK_USE);
  put(root, "apps/admin/src/views/team/index.tsx", HOOK_USE);
  return root;
}

await test("endpoint index: el core es packages/core/src y usedBy junta las vistas de todas las apps", () => {
  const root = withCore(turbo());
  const [group] = scan.buildQueries(root);
  assert.equal(path.relative(root, group.file), "packages/core/src/users/v2/queries.yml");
  assert.equal(group.items[0].core, "packages/core/src/users/v2/list.get");
  assert.deepEqual(group.items[0].usedBy, ["apps/admin/src/views/team/index.tsx", "apps/web/src/views/users/index.tsx"]);
  assert.equal(scan.loadConfig(root).endpointDocs, "docs/endpoints");
});

await test("endpoint index: desde una app escribe los queries.yml y sin aprobar no escribe", () => {
  const root = withCore(turbo());
  const ok = script("front/deck-front-endpoint/scripts/index-endpoints.mjs", [], { cwd: path.join(root, "apps/web/src") });
  assert.equal(ok.status, 0, ok.stderr);
  assert.ok(fs.existsSync(path.join(root, "packages/core/src/users/v2/queries.yml")));
  const found = script("front/deck-front-endpoint/scripts/endpoint-find.mjs", ["users"], { cwd: path.join(root, "apps/admin") });
  assert.match(found.stdout, /apps\/web\/src\/views\/users\/index\.tsx/);
  const pending = withCore(turbo(CONFIG.replace("approved: true", "approved: false")));
  const blocked = script("front/deck-front-endpoint/scripts/index-endpoints.mjs", [], unset(pending));
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /packages\.approved/);
});

await test("endpoint index: sin packages.core imprime { missing, suggestion } para preguntar", () => {
  const root = turbo("version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: true\n");
  const result = script("front/deck-front-endpoint/scripts/index-endpoints.mjs", [], unset(root));
  assert.equal(result.status, 1);
  const error = JSON.parse(result.stderr);
  assert.equal(error.missing, "core");
  assert.equal(error.suggestion, "packages/core");
  assert.throws(() => scan.loadConfig(root), missing);
});

await test("endpoint core: plan-folder resuelve la carpeta en packages/core/src y da el import @repo/core", () => {
  const root = turbo();
  const args = ["--service", "users", "--method", "GET", "--endpoint", "/v2/users/list", "--returns", "array"];
  const result = script("front/deck-front-endpoint/scripts/plan-folder.mjs", [...args, "--app", "web"], { cwd: path.join(root, "apps/web") });
  assert.equal(result.status, 0, result.stderr);
  const plan = JSON.parse(result.stdout);
  assert.equal(plan.folder, "packages/core/src/users/users/v2/list/list.get");
  assert.equal(plan.import, "@repo/core/users/users/v2/list");
});

await test("endpoint core: una app inexistente falla listando las apps", () => {
  const root = turbo();
  const args = ["--service", "users", "--method", "GET", "--endpoint", "/v2/users/list", "--app", "nada"];
  const result = script("front/deck-front-endpoint/scripts/plan-folder.mjs", args, unset(root));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nada/);
  assert.match(result.stderr, /web, admin/);
});

await test("endpoint core: app normal conserva @core y la carpeta de paths.core", () => {
  const root = tmp("normal-skills-");
  put(root, ".haui-deck/config.yaml", NORMAL);
  const args = ["--service", "users", "--method", "GET", "--endpoint", "/v2/users/list", "--returns", "array"];
  const plan = JSON.parse(script("front/deck-front-endpoint/scripts/plan-folder.mjs", args, unset(root)).stdout);
  assert.ok(plan.folder.startsWith("src/core/users/"));
  assert.ok(plan.import.startsWith("@core/users/"));
});

await test("endpoint core: core-package informa, con --write crea @repo/core y la dependencia workspace:* y no se repite", () => {
  const root = turbo();
  const plan = corePackage.planCorePackage(root, { app: "web" });
  assert.equal(plan.core.status, "missing");
  assert.equal(plan.dependency.status, "missing");
  assert.equal(fs.existsSync(path.join(root, "packages/core/package.json")), false);
  const written = corePackage.planCorePackage(root, { app: "web", write: true });
  assert.deepEqual(written.written, ["packages/core/package.json", "apps/web/package.json"]);
  const pkg = JSON.parse(read(root, "packages/core/package.json"));
  assert.equal(pkg.name, "@repo/core");
  assert.deepEqual(pkg.exports, { "./*": "./src/*/index.ts" });
  const web = JSON.parse(read(root, "apps/web/package.json"));
  assert.equal(web.dependencies["@repo/core"], "workspace:*");
  assert.equal(web.dependencies.next, "16.0.0");
  const again = corePackage.planCorePackage(root, { app: "web", write: true });
  assert.deepEqual(again.written, []);
  assert.equal(JSON.parse(read(root, "apps/admin/package.json")).dependencies["@repo/core"], undefined);
  assert.throws(() => corePackage.planCorePackage(root, { app: "nada" }), /"nada"/);
  assert.equal(corePackage.planCorePackage(tmp("normal-"), {}).applies, false);
});

await test("endpoint core: core-package desde la raíz sin --app pide la app y sin packages.core pregunta", () => {
  const root = turbo();
  const result = script("front/deck-front-endpoint/scripts/core-package.mjs", [], unset(root));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--app/);
  const bare = turbo("version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: true\n");
  const missing = script("front/deck-front-endpoint/scripts/core-package.mjs", ["--app", "web"], unset(bare));
  assert.equal(JSON.parse(missing.stderr).missing, "core");
});

await test("endpoint doc: escribe en docs.endpoints de la raíz aunque se ejecute desde una app", () => {
  const root = turbo();
  const spec = path.join(root, "spec.json");
  const responses = { 200: { description: "ok", content: { "application/json": { schema: { type: "array", items: { type: "string" } } } } } };
  put(root, "spec.json", JSON.stringify({ openapi: "3.0.0", info: { title: "t", version: "1" }, paths: { "/v2/users/list": { get: { responses } } } }));
  const run = script("front/deck-front-endpoint/scripts/make-endpoint-doc.mjs", ["--service", "users", "--url", spec, "--endpoint", "/v2/users/list"], { cwd: path.join(root, "apps/web") });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout).written, ["docs/endpoints/users/v2/users/list.get.md"]);
  assert.equal(fs.existsSync(path.join(root, "apps/web/docs")), false);
  const blocked = turbo(CONFIG.replace("approved: true", "approved: false"));
  const fail = script("front/deck-front-endpoint/scripts/make-endpoint-doc.mjs", ["--service", "users", "--url", spec, "--endpoint", "/v2/users/list"], unset(blocked));
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /packages\.approved/);
});

await test("endpoint init: en Turborepo guarda services en el config de la raíz con packages aprobado", async () => {
  const root = turbo();
  const init = await load("front/deck-front-endpoint/scripts/init-services.mjs");
  const rows = [{ alias: "users", spec: "https://x.test/openapi.json", title: "Users", status: "new" }];
  const { saved, core } = init.write({ root, rows });
  assert.deepEqual(saved, ["users"]);
  assert.equal(core, "packages/core");
  assert.match(read(root, ".haui-deck/config.yaml"), /workspace:/);
  const blocked = turbo(CONFIG.replace("approved: true", "approved: false"));
  assert.throws(() => init.write({ root: blocked, rows }), /packages\.approved/);
});

const hookRun = (root, rel) => {
  const scripts = path.join(root, ".claude/skills/deck-front-endpoint");
  fs.cpSync(suit("front/deck-front-endpoint/scripts"), path.join(scripts, "scripts"), { recursive: true });
  return spawnSync("node", [suit("front/deck-front-endpoint/assets/hooks/refresh-index.mjs")], {
    input: JSON.stringify({ tool_input: { file_path: path.join(root, rel) } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: "utf8",
  });
};

await test("hook refresh-index: regenera al editar packages/core/src y no al editar una vista", () => {
  const root = withCore(turbo());
  const view = hookRun(root, "apps/web/src/views/users/index.tsx");
  assert.equal(view.status, 0, view.stderr);
  assert.equal(fs.existsSync(path.join(root, "packages/core/src/users/v2/queries.yml")), false);
  const core = hookRun(root, "packages/core/src/users/v2/list.get/getUsersList.ts");
  assert.equal(core.status, 0, core.stderr);
  assert.match(read(root, "packages/core/src/users/v2/queries.yml"), /apps\/admin\/src\/views\/team\/index\.tsx/);
});

const globsOf = (text) => [...text.matchAll(/^ {2}- '(.*)'$/gm)].map((m) => m[1]);

await test("front-rules: en Turborepo los paths llevan el prefijo de cada app y de packages/core", () => {
  const root = turbo();
  const { results } = frontRules.applyRules(root);
  assert.equal(results["architecture.md"], "created");
  assert.deepEqual(globsOf(read(root, ".claude/rules/architecture.md")), [
    "apps/web/src/**/*.{ts,tsx}",
    "apps/admin/src/**/*.{ts,tsx}",
    "packages/core/src/**/*.{ts,tsx}",
  ]);
  assert.deepEqual(globsOf(read(root, ".claude/rules/core.md")), ["packages/core/src/**/*.{ts,tsx}"]);
  assert.deepEqual(globsOf(read(root, ".claude/rules/state-and-data.md")), globsOf(read(root, ".claude/rules/architecture.md")));
  assert.equal(read(root, ".claude/rules/commits.md"), fs.readFileSync(suit("front/deck-front-rules/assets/rules/commits.md"), "utf8"));
  assert.equal(frontRules.applyRules(root).results["architecture.md"], "unchanged");
});

await test("front-rules: agregar una app reescribe los globs y una edición local no se pisa", () => {
  const root = turbo();
  frontRules.applyRules(root);
  put(root, ".haui-deck/config.yaml", CONFIG.replace("    admin: apps/admin\n", "    admin: apps/admin\n    docs: apps/docs\n"));
  assert.equal(frontRules.applyRules(root).results["architecture.md"], "updated");
  assert.ok(globsOf(read(root, ".claude/rules/architecture.md")).includes("apps/docs/src/**/*.{ts,tsx}"));
  fs.appendFileSync(path.join(root, ".claude/rules/core.md"), "\nnota propia\n");
  put(root, ".haui-deck/config.yaml", CONFIG);
  const again = frontRules.applyRules(root).results;
  assert.equal(again["core.md"], "skipped");
  assert.equal(again["architecture.md"], "updated");
});

await test("front-rules y core-rules: sin packages.core piden la ruta; app normal no cambia", () => {
  const root = turbo("version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: true\n");
  assert.throws(() => frontRules.applyRules(root), missing);
  assert.throws(() => coreRules.applyRules(root), missing);
  assert.equal(fs.existsSync(path.join(root, ".claude/rules")), false);
  const normal = tmp("normal-rules-");
  put(normal, ".haui-deck/config.yaml", NORMAL);
  coreRules.applyRules(normal);
  assert.equal(read(normal, ".claude/rules/architecture-base.md"), fs.readFileSync(suit("core/deck-core-rules/assets/rules/architecture-base.md"), "utf8"));
});

await test("core-rules: architecture-base en Turborepo usa las apps y packages/core", () => {
  const root = turbo();
  coreRules.applyRules(root);
  assert.deepEqual(globsOf(read(root, ".claude/rules/architecture-base.md")), [
    "apps/web/src/**/*.{ts,tsx}",
    "apps/admin/src/**/*.{ts,tsx}",
    "packages/core/src/**/*.{ts,tsx}",
  ]);
});

const domainHook = (root, session, event, file) =>
  spawnSync("node", [suit("core/deck-core-init/assets/hooks/domain-first.mjs")], {
    input: JSON.stringify({ session_id: session, hook_event_name: event, tool_input: { file_path: path.join(root, file) } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: "utf8",
  });

await test("domain-first: funciona con rutas de cualquier app y de packages/core", () => {
  const root = turbo();
  put(root, "apps/web/src/views/users/DOMAIN.md", "# d\n");
  put(root, "apps/admin/src/views/team/DOMAIN.md", "# d\n");
  put(root, "packages/core/src/users/v2/DOMAIN.md", "# d\n");
  const session = `s-${Date.now()}`;
  for (const file of ["apps/web/src/views/users/List.tsx", "apps/admin/src/views/team/List.tsx", "packages/core/src/users/v2/list.get/a.ts"]) {
    const denied = JSON.parse(domainHook(root, session, "PreToolUse", file).stdout);
    assert.equal(denied.hookSpecificOutput.permissionDecision, "deny");
  }
  assert.equal(domainHook(root, session, "PostToolUse", "apps/web/src/views/users/DOMAIN.md").stdout, "");
  assert.equal(domainHook(root, session, "PreToolUse", "apps/web/src/views/users/List.tsx").stdout, "");
  const other = JSON.parse(domainHook(root, session, "PreToolUse", "apps/admin/src/views/team/List.tsx").stdout);
  assert.match(other.hookSpecificOutput.permissionDecisionReason, /apps\/admin\/src\/views\/team\/DOMAIN\.md/);
  assert.equal(domainHook(root, session, "PreToolUse", "apps/web/src/views/otra/List.tsx").stdout, "");
});

const CORE_DICT = "const DEFINITIONS = {\n  active: 1,\n  inactive: 2,\n} as const;\n\nexport type PlantStatusKnown = keyof typeof DEFINITIONS;\n\nexport type PlantStatus = PlantStatusKnown | 'unknown';\n\nexport const PLANT_STATUS = {\n  ...(Object.fromEntries(Object.keys(DEFINITIONS).map(key => [key, key])) as {\n    [K in PlantStatusKnown]: K;\n  }),\n  unknown: 'unknown',\n} as const;\n";

await test("view-dictionary: en Turborepo escribe en las vistas de la app resuelta", () => {
  const root = turbo();
  put(root, "packages/core/src/plants/v1/list.get/dictionary.ts", CORE_DICT);
  put(root, "apps/web/src/views/plants/index.tsx", "export default 1;\n");
  put(root, "apps/web/src/i18n/config.ts", "export default { locales: ['es'] as const, defaultLocale: 'es' };\n");
  const args = { root, view: "plants", coreFile: "packages/core/src/plants/v1/list.get/dictionary.ts", importFrom: "@repo/core/plants/v1" };
  const result = viewDictionary.run({ ...args, app: "web" });
  assert.equal(result.file, "apps/web/src/views/plants/dictionary.tsx");
  assert.equal(result.app, "web");
  assert.match(read(root, "apps/web/src/views/plants/dictionary.tsx"), /from '@repo\/core\/plants\/v1'/);
  assert.match(read(root, "apps/web/src/views/plants/i18n/es.locale.ts"), /'status\.active'/);
  const fromApp = viewDictionary.run({ ...args, cwd: path.join(root, "apps/web/src/views") });
  assert.equal(fromApp.changed, false);
  assert.throws(() => viewDictionary.run({ ...args, cwd: root }), /--app/);
  assert.throws(() => viewDictionary.run({ ...args, app: "nada" }), /"nada"/);
  assert.throws(() => viewDictionary.run({ ...args, app: "admin" }), /la vista no existe/);
});

await test("view-dictionary: app normal exige las rutas aprobadas (incluida views)", () => {
  const root = tmp("normal-vd-");
  put(root, ".haui-deck/config.yaml", NORMAL.replace("  views: src/views\n", ""));
  assert.throws(() => viewDictionary.run({ root, view: "plants", coreFile: "x.ts", importFrom: "@core/x" }), /Faltan rutas.*views/);
});

await test("tooling: en Turborepo instala en cada app con el manifiesto en la raíz", () => {
  const root = turbo();
  const result = tooling.applyTooling(root);
  assert.deepEqual(Object.keys(result.apps), ["web", "admin"]);
  assert.equal(result.apps.web.results["apps/web/tests/architecture/support.ts"], "created");
  assert.ok(fs.existsSync(path.join(root, "apps/web/tests/architecture/support.ts")));
  assert.ok(fs.existsSync(path.join(root, "apps/admin/.oxlintrc.json")));
  assert.equal(fs.existsSync(path.join(root, "tests/architecture")), false);
  assert.equal(fs.existsSync(path.join(root, "apps/web/.haui-deck")), false);
  assert.ok(Object.keys(JSON.parse(read(root, ".haui-deck/tooling.json"))).every((key) => key.startsWith("apps/")));
  assert.ok(result.apps.web.missing.includes("vitest"));
  assert.ok(result.apps.web.warnings.length > 0);
  assert.ok(result.apps.web.warnings.every((warning) => !warning.split("(en compilerOptions")[0].includes("@core/*")));
  assert.equal(tooling.applyTooling(root).apps.admin.results["apps/admin/.prettierrc"], "unchanged");
});

await test("tooling: --app limita a una app, no pisa ediciones y rechaza una app inexistente", () => {
  const root = turbo();
  const only = tooling.applyTooling(root, { app: "admin" });
  assert.deepEqual(Object.keys(only.apps), ["admin"]);
  assert.equal(fs.existsSync(path.join(root, "apps/web/.prettierrc")), false);
  fs.appendFileSync(path.join(root, "apps/admin/.prettierrc"), "\n");
  assert.equal(tooling.applyTooling(root, { app: "admin" }).apps.admin.results["apps/admin/.prettierrc"], "skipped");
  assert.equal(tooling.applyTooling(root, { app: "admin", force: true }).apps.admin.results["apps/admin/.prettierrc"], "updated");
  assert.throws(() => tooling.applyTooling(root, { app: "nada" }), /"nada"/);
  const cli = script("front/deck-front-tooling/scripts/apply-tooling.mjs", ["--app", "web"], { cwd: path.join(root, "apps/web") });
  assert.equal(cli.status, 0, cli.stderr);
  assert.deepEqual(Object.keys(JSON.parse(cli.stdout).apps), ["web"]);
});

const catalog = () => {
  const dir = tmp("turbo-cat-");
  put(dir, "package.json", JSON.stringify({ dependencies: { zustand: "5.1.1" } }));
  const files = { "src/lib/x/a.ts": "export const a = 1;\n", "src/hooks/useX.ts": "export const useX = 1;\n", "src/core/instances/index.ts": "export {};\n" };
  put(dir, "catalog/x.json", JSON.stringify({ version: 1, files: Object.keys(files), dependencies: ["zustand"] }));
  for (const [rel, body] of Object.entries(files)) put(dir, rel, body);
  return dir;
};
const addRun = (root, cwd, args) =>
  spawnSync("node", [suit("core/deck-core-add/scripts/add.mjs"), ...args], { cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: "", DECK_ADD_DRY_RUN: "1" }, encoding: "utf8" });

await test("core-add: plan y apply trabajan sobre la app resuelta y el core va a packages/core/src", () => {
  const root = turbo();
  put(root, "pnpm-lock.yaml", "");
  const source = catalog();
  const plan = JSON.parse(addRun(root, path.join(root, "apps/web"), ["plan", "x", "--source", source]).stdout);
  assert.equal(plan.app, "web");
  assert.deepEqual(plan.libs[0].files.map((file) => file.to), ["apps/web/src/lib/x/a.ts", "apps/web/src/hooks/useX.ts", "packages/core/src/instances/index.ts"]);
  assert.deepEqual(plan.libs[0].dependencies, { zustand: "5.1.1" });
  const applied = addRun(root, root, ["apply", "x", "--source", source, "--app", "admin", "--install"]);
  assert.equal(applied.status, 0, applied.stderr);
  assert.ok(fs.existsSync(path.join(root, "apps/admin/src/lib/x/a.ts")));
  assert.ok(fs.existsSync(path.join(root, "packages/core/src/instances/index.ts")));
  assert.equal(fs.existsSync(path.join(root, "apps/web/src/lib/x/a.ts")), false);
  const lock = JSON.parse(read(root, ".haui-deck/libs.lock.json"));
  assert.deepEqual(Object.keys(lock), ["admin:x"]);
  const second = JSON.parse(addRun(root, path.join(root, "apps/web"), ["plan", "x", "--source", source]).stdout);
  assert.equal(second.libs[0].files[2].state, "same");
  assert.equal(second.libs[0].files[0].state, "new");
});

await test("core-add: una app sin src/ se rechaza con el paso a seguir y no mueve archivos", () => {
  const root = turbo();
  fs.rmSync(path.join(root, "apps/web/src"), { recursive: true, force: true });
  put(root, "apps/web/app/page.tsx", "export default function Page() {}\n");
  const result = addRun(root, path.join(root, "apps/web"), ["plan", "x", "--source", catalog()]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
  assert.match(result.stderr, /Mueve app\/ \(o pages\/\) a src\/app\//);
  assert.match(result.stderr, /alias del tsconfig/);
  assert.ok(fs.existsSync(path.join(root, "apps/web/app/page.tsx")));
  assert.ok(!fs.existsSync(path.join(root, "apps/web/src")));
});

await test("core-add: dependencias de la app (su package.json), app inexistente, raíz sin app y ruta de core que falta", () => {
  const root = turbo();
  put(root, "apps/web/package.json", JSON.stringify({ name: "web", dependencies: { zustand: "5.1.1" } }));
  const source = catalog();
  const plan = JSON.parse(addRun(root, root, ["plan", "x", "--source", source, "--app", "web"]).stdout);
  assert.deepEqual(plan.libs[0].dependencies, {});
  const unknown = addRun(root, root, ["plan", "x", "--source", source, "--app", "nada"]);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /nada/);
  assert.match(addRun(root, root, ["plan", "x", "--source", source]).stderr, /--app/);
  const bare = turbo("version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: true\n");
  const missing = addRun(bare, path.join(bare, "apps/web"), ["plan", "x", "--source", source]);
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stderr).missing, "core");
  const unapproved = turbo(CONFIG.replace("approved: true", "approved: false"));
  assert.match(addRun(unapproved, path.join(unapproved, "apps/web"), ["plan", "x", "--source", source]).stderr, /packages\.approved/);
  assert.equal(add.appPaths(root, { dir: "apps/web" }).views, "apps/web/src/views");
});

await test("SKILL.md de cada skill afectada documenta --app o la ruta que falta", () => {
  const docs = {
    "front/deck-front-endpoint": /--app/,
    "front/deck-front-domain-doc": /--app/,
    "front/deck-front-view-dictionary": /--app/,
    "front/deck-front-tooling": /--app/,
    "core/deck-core-add": /--app/,
    "front/deck-front-rules": /packages\.core/,
    "core/deck-core-rules": /packages\.core/,
  };
  for (const [skill, pattern] of Object.entries(docs)) {
    const text = fs.readFileSync(path.join(suit(skill), "SKILL.md"), "utf8");
    assert.match(text, pattern, skill);
    if (!skill.endsWith("tooling")) assert.match(text, /ensure-haui-deck\.mjs/, skill);
  }
});

await test("core-add: {app} en una nota se escribe ' --app <nombre>' en un Turborepo y vacío fuera de él", () => {
  const dir = tmp("turbo-cat-notes-");
  put(dir, "package.json", "{}");
  put(dir, "packages/n/package.json", JSON.stringify({ name: "@haui-ju/n", version: "1.0.0", publishConfig: { registry: "https://npm.pkg.github.com" } }));
  put(dir, "catalog/n.json", JSON.stringify({ kind: "package", package: "@haui-ju/n", description: "paquete", notes: ["ejecuta /x init{app} y /x sync{app}.", { text: "ya{app}", unlessExists: "nada" }] }));
  const texts = (plan) => plan.libs[0].notes.filter((note) => !/GITHUB_TOKEN/.test(note));
  const root = turbo();
  const first = addRun(root, root, ["plan", "n", "--source", dir, "--app", "admin"]);
  assert.equal(first.status, 0, first.stderr);
  const viaApp = JSON.parse(first.stdout);
  assert.deepEqual(texts(viaApp), ["ejecuta /x init --app admin y /x sync --app admin.", "ya --app admin"]);
  const viaCwd = JSON.parse(addRun(root, path.join(root, "apps/web"), ["plan", "n", "--source", dir]).stdout);
  assert.equal(texts(viaCwd)[0], "ejecuta /x init --app web y /x sync --app web.");
  const plain = tmp("plain-app-");
  put(plain, ".haui-deck/config.yaml", NORMAL);
  put(plain, "src/.keep", "");
  const normal = JSON.parse(addRun(plain, plain, ["plan", "n", "--source", dir]).stdout);
  assert.deepEqual(texts(normal), ["ejecuta /x init y /x sync.", "ya"]);
});

await test("core-add: las notas del catálogo real de i18n y web llevan --app en un Turborepo", () => {
  const real = path.join(repo, "project/libs");
  const root = turbo();
  const notes = (lib) => JSON.parse(addRun(root, root, ["plan", lib, "--source", real, "--app", "admin"]).stdout).libs[0].notes.join("\n");
  assert.match(notes("i18n"), /\/deck-front-i18n init --app admin y luego \/deck-front-i18n sync --app admin\./);
  assert.match(notes("web"), /\/deck-front-web init broadcast-channel --app admin para crear/);
  assert.doesNotMatch(notes("web"), /\{app\}/);
});
