#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = path.join(repo, "suit/core/deck-core-add/scripts/add.mjs");
const REAL_CATALOG = path.join(repo, "suit/libs");

const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const write = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const project = (files = {}) => {
  const root = tmp("add-proj-");
  fs.mkdirSync(path.join(root, ".haui-deck"), { recursive: true });
  for (const [rel, body] of Object.entries(files)) write(root, rel, body);
  return root;
};
const run = (root, args, env = {}) =>
  spawnSync("node", [SCRIPT, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, DECK_ADD_DRY_RUN: "1", ...env }, encoding: "utf8" });
const out = (result) => JSON.parse(result.stdout || result.stderr);

function catalog(libs) {
  const dir = tmp("add-cat-");
  for (const [name, { manifest, files = {} }] of Object.entries(libs)) {
    write(dir, `${name}/lib.json`, JSON.stringify({ name, version: 1, files: [], ...manifest }));
    for (const [rel, body] of Object.entries(files)) write(dir, `${name}/${rel}`, body);
  }
  return dir;
}
const simple = (extra = {}) => ({ x: { manifest: { files: [{ from: "files/a.ts.tmpl", to: "{src}/lib/x/a.ts" }], ...extra }, files: { "files/a.ts.tmpl": "export const a = 1;\n" } } });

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

test("list muestra las librerías reales del catálogo", () => {
  const result = run(project(), ["list", "--source", REAL_CATALOG]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(out(result).libs.map((lib) => lib.name), ["api", "i18n"]);
});

test("plan api: archivos nuevos y ninguna dependencia", () => {
  const root = project();
  const [api] = out(run(root, ["plan", "api", "--source", REAL_CATALOG])).libs;
  assert.deepEqual(api.files.map((f) => [f.to, f.state]), [["src/lib/api/index.ts", "new"], ["src/lib/api/__test__/Api.test.ts", "new"]]);
  assert.deepEqual(api.dependencies, {});
  assert.ok(!fs.existsSync(path.join(root, "src")), "plan no escribe");
});

test("plan i18n: dependencias que faltan, needs y notas", () => {
  const root = project({ "package.json": JSON.stringify({ dependencies: { react: "^19.0.0" } }) });
  const [lib] = out(run(root, ["plan", "i18n", "--source", REAL_CATALOG])).libs;
  assert.deepEqual(Object.keys(lib.dependencies).sort(), ["react-dom", "zustand"]);
  assert.deepEqual(lib.needs, ["tests/architecture/support.ts"]);
  assert.match(lib.notes.join(" "), /deck-front-tooling/);
  assert.ok(lib.files.some((f) => f.to === "tests/architecture/i18n-scope.test.ts"));
});

test("apply sin --install ni --no-install se niega cuando hay dependencias y no escribe nada", () => {
  const root = project();
  const result = run(root, ["apply", "i18n", "--source", REAL_CATALOG]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /aprobación del usuario.*--install.*--no-install/);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("apply --no-install copia los archivos y deja las dependencias pendientes", () => {
  const root = project();
  const [lib] = out(run(root, ["apply", "i18n", "--no-install", "--source", REAL_CATALOG])).libs;
  assert.equal(lib.files["src/hooks/useT.ts"], "created");
  assert.deepEqual(lib.installed, []);
  assert.deepEqual(Object.keys(lib.pendingDependencies).sort(), ["react", "react-dom", "zustand"]);
  assert.ok(fs.existsSync(path.join(root, "src/lib/i18n/index.ts")));
  assert.match(read(root, ".haui-deck/libs.lock.json"), /"i18n"/);
});

test("apply --install arma el comando del gestor detectado (pnpm, yarn, bun, npm)", () => {
  for (const [lockfile, command] of [["pnpm-lock.yaml", "pnpm add "], ["yarn.lock", "yarn add "], ["bun.lock", "bun add "], [null, "npm install "]]) {
    const root = project(lockfile ? { [lockfile]: "" } : {});
    const [lib] = out(run(root, ["apply", "i18n", "--install", "--source", REAL_CATALOG])).libs;
    assert.equal(lib.installed.length, 1);
    assert.ok(lib.installed[0].startsWith(command), lib.installed[0]);
    assert.match(lib.installed[0], /zustand@\^5/);
  }
});

test("las dependencias de desarrollo van con su bandera y las declaradas no se piden", () => {
  const cat = catalog(simple({ dependencies: { a: "^1" }, devDependencies: { b: "^2" } }));
  const root = project({ "pnpm-lock.yaml": "", "package.json": JSON.stringify({ dependencies: { a: "1.0.0" } }) });
  const [lib] = out(run(root, ["apply", "x", "--install", "--source", cat])).libs;
  assert.deepEqual(lib.installed, ["pnpm add -D b@^2"]);
});

test("--src cambia la carpeta de código de destino", () => {
  const cat = catalog(simple());
  const root = project();
  out(run(root, ["apply", "x", "--no-install", "--src", "app/src", "--source", cat]));
  assert.ok(fs.existsSync(path.join(root, "app/src/lib/x/a.ts")));
});

test("un archivo editado a mano no se pisa salvo con --force; uno sin editar sí se actualiza", () => {
  const cat = catalog(simple());
  const root = project();
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  write(root, "src/lib/x/a.ts", "export const a = 'mío';\n");
  write(cat, "x/files/a.ts.tmpl", "export const a = 2;\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "skipped");
  assert.equal(read(root, "src/lib/x/a.ts"), "export const a = 'mío';\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--force", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "updated");
  write(cat, "x/files/a.ts.tmpl", "export const a = 3;\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "updated");
});

test("repetir apply deja todo unchanged", () => {
  const cat = catalog(simple());
  const root = project();
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "unchanged");
});

test("requires: primero las librerías de las que depende y sin ciclos", () => {
  const cat = catalog({
    ...simple({ requires: ["y"] }),
    y: { manifest: { requires: ["x"], files: [{ from: "files/b.ts.tmpl", to: "{src}/lib/y/b.ts" }] }, files: { "files/b.ts.tmpl": "export const b = 1;\n" } },
  });
  const libs = out(run(project(), ["plan", "x", "--source", cat])).libs;
  assert.deepEqual(libs.map((lib) => lib.name), ["y", "x"]);
});

test("un manifiesto inválido se rechaza con un mensaje claro", () => {
  const cases = [
    [{ manifest: { files: [{ from: "files/a.ts.tmpl", to: "../fuera.ts" }] }, files: { "files/a.ts.tmpl": "x" } }, /destino inválido/],
    [{ manifest: { files: [{ from: "files/falta.ts.tmpl", to: "{src}/a.ts" }] } }, /no existe files\/falta\.ts\.tmpl/],
    [{ manifest: { name: "otro", files: [{ from: "files/a.ts.tmpl", to: "{src}/a.ts" }] }, files: { "files/a.ts.tmpl": "x" } }, /name debe ser "x"/],
    [{ manifest: { dependencies: { a: 1 }, files: [{ from: "files/a.ts.tmpl", to: "{src}/a.ts" }] }, files: { "files/a.ts.tmpl": "x" } }, /dependencies debe ser/],
  ];
  for (const [lib, message] of cases) {
    const cat = catalog({ x: lib });
    const result = run(project(), ["plan", "x", "--source", cat]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
  }
});

test("una librería inexistente lista las disponibles", () => {
  const result = run(project(), ["plan", "nada", "--source", REAL_CATALOG]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /"nada" no existe.*Disponibles: api, i18n/);
});

test("el catálogo se trae de un repositorio git bajo demanda (solo suit/libs)", () => {
  const origin = tmp("add-origin-");
  const git = (...args) => execFileSync("git", args, { cwd: origin, stdio: "pipe" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@t.t");
  git("config", "user.name", "t");
  write(origin, "suit/libs/x/lib.json", JSON.stringify({ name: "x", version: 1, files: [{ from: "files/a.ts.tmpl", to: "{src}/lib/x/a.ts" }] }));
  write(origin, "suit/libs/x/files/a.ts.tmpl", "export const a = 1;\n");
  write(origin, "otra-cosa/pesada.bin", "no debe traerse");
  git("add", ".");
  git("commit", "-q", "-m", "catálogo");
  const root = project();
  const result = run(root, ["apply", "x", "--no-install", "--source", `file://${origin}`, "--ref", "main"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(out(result).origin, /^file:\/\/.*@main$/);
  assert.equal(read(root, "src/lib/x/a.ts"), "export const a = 1;\n");
  const leftovers = fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith("deck-catalog-"));
  assert.deepEqual(leftovers, [], "limpia la carpeta temporal");
});

test("si el repositorio no se puede traer, el error lo dice y sugiere --source local", () => {
  const result = run(project(), ["plan", "x", "--source", "file:///no/existe/repo", "--ref", "main"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /No se pudo traer el catálogo de file:\/\/\/no\/existe\/repo@main.*--source <carpeta local>/);
});

if (!process.exitCode) console.log("\nAll tests passed");
