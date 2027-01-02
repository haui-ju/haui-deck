#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = path.join(repo, "suit/front/deck-front-web/scripts/web.mjs");
const LINE = "import '@web/broadcast-channel/config';";
const TURBO = "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    admin: apps/admin\npackages:\n  approved: true\n";
const WEB = { "@haui-ju/web": "1.0.0" };
const VITE = { react: "19.3.1", vite: "8.0.0" };
const NEXT = { next: "16.5.3", react: "19.3.1" };

const write = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (root, rel) => fs.existsSync(path.join(root, rel));
const pkg = (root, deps, dir = ".") => write(root, `${dir}/package.json`, JSON.stringify({ name: "app", dependencies: deps }));
const run = (root, args, cwd = root) => spawnSync("node", [SCRIPT, ...args], { cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });
const json = (result) => JSON.parse(result.stdout || result.stderr);

function project(deps, { main = true, src = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "web-"));
  write(root, ".haui-deck/config.yaml", configYaml());
  pkg(root, deps);
  if (src) write(root, "src/.keep", "");
  if (src && main && deps.vite) write(root, "src/main.tsx", "import './index.css';\nrender();\n");
  return root;
}

function turbo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "web-turbo-"));
  write(root, "turbo.json", "{}");
  write(root, ".haui-deck/config.yaml", TURBO);
  pkg(root, { ...NEXT, ...WEB }, "apps/web");
  pkg(root, { ...VITE, ...WEB }, "apps/admin");
  write(root, "apps/web/src/.keep", "");
  write(root, "apps/admin/src/main.tsx", "render();\n");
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

const INIT = ["init", "broadcast-channel"];

test("Vite: crea los dos archivos y pone el import como primera línea de main.tsx", () => {
  const root = project({ ...VITE, ...WEB });
  const result = run(root, INIT);
  assert.equal(result.status, 0);
  const out = json(result);
  assert.deepEqual(out.files, { "src/web/broadcast-channel/channels.type.ts": "new", "src/web/broadcast-channel/config.ts": "new" });
  assert.deepEqual(out.load, { file: "src/main.tsx", status: "added" });
  assert.equal(out.type, "vite");
  assert.ok(read(root, "src/main.tsx").startsWith(`${LINE}\nimport './index.css';`));
  const types = read(root, "src/web/broadcast-channel/channels.type.ts");
  assert.match(types, /declare module '@haui-ju\/web\/broadcast-channel'/);
  assert.match(types, /export \{\};\n$/);
  assert.doesNotMatch(types, /\/\//);
  assert.match(read(root, "src/web/broadcast-channel/config.ts"), /timeouts: \{ ask: 300, countTabs: 100, waitFor: 30_000 \}/);
  assert.equal(out.notes.length, 3);
  assert.match(out.notes.join("\n"), /@web\/\*, @broadcast-state\/\* y @providers\/\*/);
  assert.match(out.notes.join("\n"), /broadcast-state\/ según quién los usa/);
});

test("Vite sin main.tsx: avisa con una nota y no lo crea", () => {
  const root = project({ ...VITE, ...WEB }, { main: false });
  const out = json(run(root, INIT));
  assert.equal(out.load.status, "missing");
  assert.match(out.notes[0], /No existe src\/main\.tsx/);
  assert.ok(!exists(root, "src/main.tsx"));
});

test("Next: crea src/instrumentation-client.ts con el import", () => {
  const root = project({ ...NEXT, ...WEB });
  const out = json(run(root, INIT));
  assert.equal(out.type, "next");
  assert.deepEqual(out.load, { file: "src/instrumentation-client.ts", status: "new" });
  assert.equal(read(root, "src/instrumentation-client.ts"), `${LINE}\n`);
});

test("Next: agrega el import a un instrumentation-client.ts existente sin perder su contenido", () => {
  const root = project({ ...NEXT, ...WEB });
  write(root, "src/instrumentation-client.ts", "console.log('hi');\n");
  assert.equal(json(run(root, INIT)).load.status, "added");
  assert.equal(read(root, "src/instrumentation-client.ts"), `${LINE}\nconsole.log('hi');\n`);
});

test("idempotente: la segunda ejecución no cambia nada", () => {
  for (const deps of [{ ...VITE, ...WEB }, { ...NEXT, ...WEB }]) {
    const root = project(deps);
    run(root, INIT);
    const entry = deps.next ? "src/instrumentation-client.ts" : "src/main.tsx";
    const before = [entry, "src/web/broadcast-channel/config.ts", "src/web/broadcast-channel/channels.type.ts"].map((f) => read(root, f));
    const out = json(run(root, INIT));
    assert.deepEqual(Object.values(out.files), ["same", "same"]);
    assert.equal(out.load.status, "same");
    assert.deepEqual([entry, "src/web/broadcast-channel/config.ts", "src/web/broadcast-channel/channels.type.ts"].map((f) => read(root, f)), before);
  }
});

test("un archivo editado a mano queda como exists y no se pisa", () => {
  const root = project({ ...VITE, ...WEB });
  write(root, "src/web/broadcast-channel/channels.type.ts", "// mío\nexport {};\n");
  write(root, "src/web/broadcast-channel/config.ts", "export const x = 1;\n");
  const result = run(root, INIT);
  assert.equal(result.status, 0);
  assert.deepEqual(Object.values(json(result).files), ["exists", "exists"]);
  assert.equal(read(root, "src/web/broadcast-channel/channels.type.ts"), "// mío\nexport {};\n");
  assert.equal(read(root, "src/web/broadcast-channel/config.ts"), "export const x = 1;\n");
});

test("sin @haui-ju/web: sale con 1, imprime la guía fija con /deck-core-add web y no escribe nada", () => {
  const root = project(VITE);
  const result = run(root, INIT);
  assert.equal(result.status, 1);
  const out = json(result);
  assert.equal(out.ok, false);
  assert.match(out.guide.join("\n"), /1\. \/deck-core-add web/);
  assert.ok(!exists(root, "src/web"));
  assert.ok(!read(root, "src/main.tsx").includes(LINE));
});

test("API desconocida o ausente: error fijo con las soportadas y exit 1", () => {
  const root = project({ ...VITE, ...WEB });
  for (const args of [["init", "locks"], ["init"]]) {
    const result = run(root, args);
    assert.equal(result.status, 1);
    assert.match(json(result).errors[0], /Soportadas: broadcast-channel/);
  }
  assert.equal(run(root, ["sync"]).status, 1);
  assert.ok(!exists(root, "src/web"));
});

test("sin src/ (app/ en la raíz): se rechaza y no escribe nada", () => {
  const root = project({ ...NEXT, ...WEB }, { src: false });
  write(root, "app/page.tsx", "export default 1;\n");
  const result = run(root, INIT);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no tiene src\//);
  assert.ok(!exists(root, "src"));
});

test("tipo de app no detectado: exit 1", () => {
  const root = project({ ...WEB });
  const result = run(root, INIT);
  assert.equal(result.status, 1);
  assert.match(json(result).errors[0], /No se detectó el tipo de app/);
});

test("rutas sin aprobar: exit 1", () => {
  const root = project({ ...VITE, ...WEB });
  write(root, ".haui-deck/config.yaml", configYaml({}, {}, false));
  assert.equal(run(root, INIT).status, 1);
});

test("Turborepo: --app y la carpeta de la app; cada app con su tipo", () => {
  const root = turbo();
  assert.equal(run(root, [...INIT, "--app", "nada"]).status, 1);
  assert.equal(run(root, INIT).status, 1);
  const web = json(run(root, [...INIT, "--app", "web"]));
  assert.equal(web.type, "next");
  assert.ok(exists(root, "apps/web/src/web/broadcast-channel/config.ts"));
  assert.ok(exists(root, "apps/web/src/instrumentation-client.ts"));
  const admin = json(run(root, INIT, path.join(root, "apps/admin")));
  assert.equal(admin.type, "vite");
  assert.ok(read(root, "apps/admin/src/main.tsx").startsWith(LINE));
  assert.ok(!exists(root, "src"));
});

test("Turborepo: el paquete se busca en el package.json de la app", () => {
  const root = turbo();
  pkg(root, VITE, "apps/admin");
  const result = run(root, [...INIT, "--app", "admin"]);
  assert.equal(result.status, 1);
  assert.match(json(result).guide.join("\n"), /\/deck-core-add web/);
});
test("Turborepo: la guía fija lleva --app <nombre> en los dos comandos", () => {
  const root = turbo();
  pkg(root, VITE, "apps/admin");
  const guide = json(run(root, [...INIT, "--app", "admin"])).guide;
  assert.equal(guide[1], "  1. /deck-core-add web --app admin");
  assert.equal(guide[2], "Luego vuelve a ejecutar /deck-front-web init broadcast-channel --app admin.");
  const fromFolder = json(run(root, INIT, path.join(root, "apps/admin"))).guide;
  assert.equal(fromFolder[1], "  1. /deck-core-add web --app admin");
});

test("app normal: la guía no lleva --app", () => {
  const guide = json(run(project(VITE), INIT)).guide;
  assert.equal(guide[1], "  1. /deck-core-add web");
  assert.equal(guide[2], "Luego vuelve a ejecutar /deck-front-web init broadcast-channel.");
});

test("con un package.json vacío se dice primero que el tipo de app no se detecta, no que falta el paquete", () => {
  const root = project({});
  const out = json(run(root, INIT));
  assert.equal(out.ok, false);
  assert.match(out.errors[0], /No se detectó el tipo de app/);
  assert.ok(!("guide" in out));
  assert.ok(!exists(root, "src/web"));
});

test("los errores de aprobación y de uso salen como JSON", () => {
  const root = project({ ...VITE, ...WEB });
  write(root, ".haui-deck/config.yaml", configYaml({}, {}, false));
  const blocked = run(root, INIT);
  assert.equal(blocked.status, 1);
  const error = JSON.parse(blocked.stderr);
  assert.equal(error.ok, false);
  assert.match(error.errors[0], /\/deck-core-init approve/);
  assert.equal(JSON.parse(run(root, ["zzz"]).stderr).ok, false);
});


if (!process.exitCode) console.log("\nAll tests passed");
