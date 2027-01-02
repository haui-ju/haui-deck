#!/usr/bin/env node
/**
 * Escenarios adversos del MVP1 (ver docs/playwright-mvp1.md, ronda 2).
 * Cada prueba ejecuta los scripts de las skills como lo haría Claude: por línea de comandos.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { parseYaml } from "../../suit/core/deck-core-init/scripts/haui-config.mjs";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const script = (rel) => path.join(repo, "suit", rel);
const INIT = script("core/deck-core-init/scripts/ensure-haui-deck.mjs");
const READING = script("core/deck-core-init/scripts/install-reading.mjs");
const HOOK = script("front/deck-front-endpoint/scripts/install-hook.mjs");
const RULES = script("front/deck-front-rules/scripts/apply-rules.mjs");
const TOOLING = script("front/deck-front-tooling/scripts/apply-tooling.mjs");
const DOC = script("front/deck-front-endpoint/scripts/make-endpoint-doc.mjs");
const INDEX = script("front/deck-front-endpoint/scripts/index-endpoints.mjs");
const FIND = script("front/deck-front-endpoint/scripts/endpoint-find.mjs");

const env = { ...process.env };
delete env.CLAUDE_PROJECT_DIR;

function project(files = {}, { config = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scn-"));
  if (config && !(".haui-deck/config.yaml" in files)) files = { ".haui-deck/config.yaml": configYaml(), ...files };
  for (const [name, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), body);
  }
  return root;
}

const run = (file, args = [], cwd) => spawnSync("node", [file, ...args], { cwd, env, encoding: "utf8" });
const json = (result) => JSON.parse(result.stdout);

const SPEC = JSON.stringify({ openapi: "3.0.0", paths: { "/v2/items/list": { get: { responses: { 200: { description: "ok" } } } } } });
const CORE_FILE = "src/core/items/v2/list.get/getItems.ts";
const CORE_BODY = "export const getItems = () => Api.get('/v2/items/list');\n";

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

test("S1 con las rutas aprobadas el doc, el índice y la búsqueda funcionan", () => {
  const root = project({ [CORE_FILE]: CORE_BODY, "spec.json": SPEC });
  assert.equal(run(DOC, ["--url", "spec.json", "--service", "api", "--endpoint", "/v2/items/list"], root).status, 0);
  const result = run(INDEX, [], root);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(json(result).pending, 0);
  assert.match(run(FIND, ["items"], root).stdout, /doc: api\/v2\/items\/list\.get\.md/);
});

test("S1 sin init o con las rutas sin aprobar, doc e índice se niegan y no escriben; --dry-run y --check siguen", () => {
  const sinInit = project({ [CORE_FILE]: CORE_BODY, "spec.json": SPEC }, { config: false });
  const sinAprobar = project({ [CORE_FILE]: CORE_BODY, "spec.json": SPEC, ".haui-deck/config.yaml": configYaml({}, {}, false) });
  const docArgs = ["--url", "spec.json", "--service", "api", "--endpoint", "/v2/items/list"];
  for (const root of [sinInit, sinAprobar]) {
    for (const [file, args] of [[DOC, docArgs], [INDEX, []]]) {
      const result = run(file, args, root);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /deck-core-init/);
    }
    assert.ok(!fs.existsSync(path.join(root, "docs")));
    assert.equal(run(DOC, [...docArgs, "--dry-run"], root).status, 0);
  }
});

test("S1 sin init: reglas y tooling se instalan solos e informan qué falta", () => {
  const root = project({ "package.json": "{}" });
  assert.equal(run(RULES, [], root).status, 0);
  const tooling = json(run(TOOLING, [], root));
  assert.ok(tooling.missing.includes("oxc-parser"));
  assert.ok(fs.existsSync(path.join(root, "tests/architecture/support.ts")));
  assert.ok(!fs.existsSync(path.join(root, "tests/architecture/support.ts.tmpl")));
});

test("S2 config.yaml inválido: mensaje claro, no traza", () => {
  const root = project({ ".haui-deck/config.yaml": "paths: [src", "src/core/.keep": "" });
  const result = run(INDEX, [], root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /config\.yaml no es YAML válido/);
  assert.ok(!/at .*node:internal/.test(result.stderr));
});

test("S2 init sobre config inválido lo reescribe", () => {
  const root = project({ ".haui-deck/config.yaml": "paths: [src" });
  assert.equal(run(INIT, [root]).status, 0);
  assert.match(fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8"), /^version: 1$/m);
});

test("S2 settings.json con comentarios: no se toca y el error dice qué archivo", () => {
  const settings = '{ // nota\n "x": 1 }';
  const root = project({ ".claude/settings.json": settings });
  const result = run(READING, [root]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /\.claude\/settings\.json no es JSON válido/);
  assert.equal(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"), settings);
});

test("S2 install-reading conserva lo que ya hay en settings.json y es idempotente", () => {
  const root = project({ ".claude/settings.json": JSON.stringify({ permissions: { allow: ["Bash(ls)"] }, hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ type: "command", command: "echo x" }] }] } }) });
  assert.equal(json(run(READING, [root])).settingsHooksAdded, 2);
  assert.equal(json(run(READING, [root])).settingsHooksAdded, 0);
  const settings = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
  assert.deepEqual(settings.permissions.allow, ["Bash(ls)"]);
  assert.equal(settings.hooks.PreToolUse.length, 2);
});

test("S2 un hook borrado no hace fallar la edición (comando protegido)", () => {
  const root = project({});
  run(READING, [root]);
  const settings = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
  const command = settings.hooks.PreToolUse[0].hooks[0].command;
  fs.rmSync(path.join(root, ".claude/hooks/haui-domain-first.mjs"));
  const result = spawnSync("bash", ["-c", command], { env: { ...env, CLAUDE_PROJECT_DIR: root }, input: "{}", encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

test("S2 el comando antiguo de hooks se migra al protegido", () => {
  const old = 'node "$CLAUDE_PROJECT_DIR"/.claude/hooks/haui-domain-first.mjs';
  const root = project({ ".claude/settings.json": JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Edit|Write|MultiEdit", hooks: [{ type: "command", command: old, timeout: 10 }] }] } }) });
  run(READING, [root]);
  const text = fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8");
  assert.ok(!text.includes(old));
  assert.equal((text.match(/haui-domain-first/g) ?? []).length >= 2, true);
});

test("S2 migrar los hooks antiguos escribe settings.json aunque no falte ninguno", () => {
  const legacy = (name) => `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/haui-${name}.mjs`;
  const hook = (matcher, name) => ({ matcher, hooks: [{ type: "command", command: legacy(name), timeout: 10 }] });
  const root = project({
    ".claude/settings.json": JSON.stringify({
      hooks: {
        PreToolUse: [hook("Edit|Write|MultiEdit", "domain-first")],
        PostToolUse: [hook("Read", "domain-first"), hook("Edit|Write|MultiEdit", "refresh-index")],
      },
    }),
  });
  const reading = json(run(READING, [root]));
  assert.equal(reading.settingsHooksAdded, 0);
  assert.equal(reading.settingsHooksMigrated, 2);
  const front = json(run(HOOK, [root]));
  assert.equal(front.settingsHooksAdded, 0);
  assert.equal(front.settingsHooksMigrated, 1);
  const text = fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8");
  assert.equal((text.match(/if \[ -f/g) ?? []).length, 3);
  assert.ok(!text.includes(legacy("domain-first")) && !text.includes(legacy("refresh-index")));
});

test("S2 reading.md no pisa ediciones locales y respeta --force", () => {
  const root = project({});
  const rule = path.join(root, ".claude/rules/reading.md");
  assert.equal(json(run(READING, [root])).rules[0].status, "created");
  fs.writeFileSync(rule, "mío\n");
  assert.equal(json(run(READING, [root])).rules[0].status, "skipped");
  assert.equal(fs.readFileSync(rule, "utf8"), "mío\n");
  assert.equal(json(run(READING, [root, "--force"])).rules[0].status, "updated");
});

test("S2 el hook de endpoints lo instala front y core no lo instala", () => {
  const root = project({});
  run(READING, [root]);
  assert.ok(!fs.existsSync(path.join(root, ".claude/hooks/haui-refresh-index.mjs")));
  const first = json(run(HOOK, [root]));
  assert.equal(first.hookFile, "created");
  assert.equal(first.settingsHooksAdded, 1);
  assert.equal(json(run(HOOK, [root])).settingsHooksAdded, 0);
  assert.ok(fs.existsSync(path.join(root, ".claude/hooks/haui-refresh-index.mjs")));
});

test("S2 el hook refresh-index no hace nada con las rutas sin aprobar", () => {
  const root = project({ [CORE_FILE]: CORE_BODY, ".haui-deck/config.yaml": configYaml({}, {}, false) });
  run(HOOK, [root]);
  fs.mkdirSync(path.join(root, ".claude/skills/deck-front-endpoint"), { recursive: true });
  fs.cpSync(script("front/deck-front-endpoint/scripts"), path.join(root, ".claude/skills/deck-front-endpoint/scripts"), { recursive: true });
  const result = spawnSync("node", [path.join(root, ".claude/hooks/haui-refresh-index.mjs")], {
    env: { ...env, CLAUDE_PROJECT_DIR: root },
    input: JSON.stringify({ tool_input: { file_path: path.join(root, CORE_FILE) } }),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!fs.existsSync(path.join(root, "docs")));
});

test("S2 el hook refresh-index regenera el índice al editar core", () => {
  const root = project({ [CORE_FILE]: CORE_BODY, "docs/endpoints/api/v2/items/list.get.md": "# x" });
  run(HOOK, [root]);
  fs.mkdirSync(path.join(root, ".claude/skills/deck-front-endpoint"), { recursive: true });
  fs.cpSync(script("front/deck-front-endpoint/scripts"), path.join(root, ".claude/skills/deck-front-endpoint/scripts"), { recursive: true });
  const edited = path.join(root, CORE_FILE);
  const result = spawnSync("node", [path.join(root, ".claude/hooks/haui-refresh-index.mjs")], {
    env: { ...env, CLAUDE_PROJECT_DIR: root },
    input: JSON.stringify({ tool_input: { file_path: edited } }),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(root, path.dirname(path.dirname(CORE_FILE)), "queries.yml")));
  assert.ok(!fs.existsSync(path.join(root, "docs/endpoints/index.yml")));
});

test("S2 el init respeta los paths ya definidos y no pierde la aprobación", () => {
  const root = project({ ".haui-deck/config.yaml": configYaml({}, { core: "app/core" }) });
  run(INIT, [root]);
  const cfg = parseYaml(fs.readFileSync(path.join(root, ".haui-deck/config.yaml"), "utf8"));
  assert.equal(cfg.paths.core, "app/core");
  assert.equal(cfg.paths.approved, true);
});

test("S2 paths.core inexistente: error explícito", () => {
  const root = project({ ".haui-deck/config.yaml": configYaml({}, { core: "nope/core" }) });
  const result = run(INDEX, [], root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /paths\.core no existe: nope\/core/);
});

test("S3 desde un subdirectorio se usa la raíz del proyecto", () => {
  const root = project({ ".git/HEAD": "ref", "src/views/users/.keep": "" }, { config: false });
  const sub = path.join(root, "src/views/users");
  assert.notEqual(run(RULES, [], sub).status, 0);
  run(INIT, [], sub);
  run(INIT, ["approve"], sub);
  assert.equal(run(RULES, [], sub).status, 0);
  assert.ok(fs.existsSync(path.join(root, ".claude/rules/code-quality.md")));
  assert.ok(fs.existsSync(path.join(root, ".haui-deck/config.yaml")));
  assert.ok(!fs.existsSync(path.join(sub, ".claude")));
  assert.ok(!fs.existsSync(path.join(sub, ".haui-deck")));
});

test("S3 Swagger 2.0 se rechaza con un aviso claro", () => {
  const root = project({ "sw2.json": JSON.stringify({ swagger: "2.0", paths: { "/v2/u": { post: { responses: {} } } } }) });
  const result = run(DOC, ["--url", "sw2.json", "--service", "api", "--endpoint", "/v2/u"], root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Swagger 2\.0.*OpenAPI 3\.x/);
  assert.ok(!fs.existsSync(path.join(root, "docs")));
});

test("S3 regenerar conserva «## Notas» y no reescribe si solo cambió la fecha", () => {
  const root = project({ "spec.json": SPEC });
  const args = ["--url", "spec.json", "--service", "api", "--endpoint", "/v2/items/list"];
  run(DOC, args, root);
  const doc = path.join(root, "docs/endpoints/api/v2/items/list.get.md");
  fs.writeFileSync(doc, `${fs.readFileSync(doc, "utf8").replace(/Generado: .*/, "Generado: 2020-01-01")}\n## Notas\n\nMi nota manual\n`);
  const result = json(run(DOC, args, root));
  assert.deepEqual(result.written, []);
  assert.equal(result.unchanged.length, 1);
  assert.match(fs.readFileSync(doc, "utf8"), /Mi nota manual/);
});

test("S3 un path no literal se informa en unrecognized", () => {
  const root = project({ "src/core/items/v2/list.get/getItems.ts": "const URL = '/v2/items/list';\nexport const a = () => Api.get(URL);\nexport const b = () => Api.get<X>(`/v2/ok`);\n" });
  const result = json(run(INDEX, [], root));
  assert.deepEqual(result.unrecognized, ["src/core/items/v2/list.get/getItems.ts:2"]);
  assert.equal(result.endpoints, 1);
});

test("S3 el tooling no pisa lo editado y respeta --force", () => {
  const root = project({});
  run(TOOLING, [], root);
  fs.writeFileSync(path.join(root, ".oxlintrc.json"), "{}");
  assert.equal(json(run(TOOLING, [], root)).results[".oxlintrc.json"], "skipped");
  assert.equal(json(run(TOOLING, ["--force"], root)).results[".oxlintrc.json"], "updated");
});

test("S3 el tooling avisa de los alias de ámbito que faltan en tsconfig", () => {
  const root = project({ "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@core/*": ["./src/core/*"] } } }) });
  const [warning] = json(run(TOOLING, [], root)).warnings;
  assert.match(warning, /@store\/\*, @lib\/\*, @hooks\/\*, @components\/\*, @views\/\*/);
  assert.ok(!warning.includes("@core/*,"));
  const all = ["core", "store", "lib", "hooks", "components", "views"].map((n) => `"@${n}/*": ["./src/${n}/*"]`).join(",");
  const ok = project({ "tsconfig.json": `{ "compilerOptions": { "paths": { ${all} } } }` });
  assert.deepEqual(json(run(TOOLING, [], ok)).warnings, []);
});

test("S3 ninguna skill contiene tests ni .ts/.tsx sin sufijo .tmpl", () => {
  const dir = path.join(repo, "suit");
  const files = execFileSync("find", [dir, "-type", "f"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const offenders = files.filter((f) => !f.endsWith(".tmpl") && !f.includes("/references/") && /\.test\.|\.(ts|tsx)$/.test(f));
  assert.deepEqual(offenders, []);
});

if (!process.exitCode) console.log("\nAll tests passed");
