#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = path.join(repo, "suit/core/deck-core-add/scripts/add.mjs");
const REAL_CATALOG = path.join(repo, "project/libs");

const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const write = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const project = (files = {}) => {
  const root = tmp("add-proj-");
  write(root, ".haui-deck/config.yaml", configYaml());
  for (const [rel, body] of Object.entries(files)) write(root, rel, body);
  return root;
};
const EMPTY_HOME = tmp("add-home-");
const run = (root, args, env = {}) =>
  spawnSync("node", [SCRIPT, ...args], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, DECK_ADD_DRY_RUN: "1", HOME: EMPTY_HOME, GITHUB_TOKEN: "", ...env }, encoding: "utf8" });
const out = (result) => JSON.parse(result.stdout || result.stderr);

function catalog(libs, deps = {}) {
  const dir = tmp("add-cat-");
  write(dir, "package.json", JSON.stringify({ dependencies: deps }));
  for (const [name, { manifest = {}, files = {} }] of Object.entries(libs)) {
    write(dir, `catalog/${name}.json`, JSON.stringify({ version: 1, files: Object.keys(files), ...manifest }));
    for (const [rel, body] of Object.entries(files)) write(dir, rel, body);
  }
  return dir;
}
const FIXTURE = catalog(
  {
    api: {
      files: { "src/lib/api/index.ts": "export class Api {}\n", "src/lib/api/__test__/Api.test.ts": "export {};\n" },
    },
    i18n: {
      manifest: {
        dependencies: ["zustand", "react", "react-dom"],
        needs: ["tests/architecture/support.ts"],
        notes: ["Los tests usan tests/architecture/support.ts: instala /deck-front-tooling"],
      },
      files: {
        "src/lib/i18n/index.ts": "export class I18n {}\n",
        "src/hooks/useT.ts": "export const useT = () => null;\n",
        "tests/architecture/i18n-scope.test.ts": "export {};\n",
      },
    },
  },
  { zustand: "5.1.1", react: "19.3.1", "react-dom": "19.3.1" }
);
const simple = (extra = {}) => ({ x: { manifest: extra, files: { "src/lib/x/a.ts": "export const a = 1;\n" } } });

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

test("list sobre un catálogo con librerías las muestra", () => {
  const result = run(project(), ["list", "--source", FIXTURE]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(out(result).libs.map((lib) => lib.name), ["api", "i18n"]);
});

test("list sobre un catálogo vacío termina en 0 e informa que no hay librerías", () => {
  const empty = catalog({});
  const result = run(project(), ["list", "--source", empty]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(out(result).libs, []);
  assert.match(out(result).message, /no hay librerías/i);
});

test("cada librería real del catálogo tiene un manifiesto válido (archivos y dependencias existentes)", () => {
  const libs = out(run(project(), ["list", "--source", REAL_CATALOG])).libs.map((lib) => lib.name);
  for (const name of libs) {
    const result = run(project(), ["plan", name, "--source", REAL_CATALOG]);
    assert.equal(result.status, 0, `${name}: ${result.stderr}`);
  }
});

test("plan api: archivos nuevos y ninguna dependencia", () => {
  const root = project();
  const [api] = out(run(root, ["plan", "api", "--source", FIXTURE])).libs;
  assert.deepEqual(api.files.map((f) => [f.to, f.state]), [["src/lib/api/index.ts", "new"], ["src/lib/api/__test__/Api.test.ts", "new"]]);
  assert.deepEqual(api.dependencies, {});
  assert.ok(!fs.existsSync(path.join(root, "src")), "plan no escribe");
});

test("plan i18n: dependencias que faltan, needs y notas", () => {
  const root = project({ "package.json": JSON.stringify({ dependencies: { react: "^19.0.0" } }) });
  const [lib] = out(run(root, ["plan", "i18n", "--source", FIXTURE])).libs;
  assert.deepEqual(Object.keys(lib.dependencies).sort(), ["react-dom", "zustand"]);
  assert.deepEqual(lib.needs, ["tests/architecture/support.ts"]);
  assert.match(lib.notes.join(" "), /deck-front-tooling/);
  assert.ok(lib.files.some((f) => f.to === "tests/architecture/i18n-scope.test.ts"));
});

test("apply sin --install ni --no-install se niega cuando hay dependencias y no escribe nada", () => {
  const root = project();
  const result = run(root, ["apply", "i18n", "--source", FIXTURE]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /aprobación del usuario.*--install.*--no-install/);
  assert.ok(!fs.existsSync(path.join(root, "src")));
});

test("apply --no-install copia los archivos y deja las dependencias pendientes", () => {
  const root = project();
  const [lib] = out(run(root, ["apply", "i18n", "--no-install", "--source", FIXTURE])).libs;
  assert.equal(lib.files["src/hooks/useT.ts"], "created");
  assert.deepEqual(lib.installed, []);
  assert.deepEqual(Object.keys(lib.pendingDependencies).sort(), ["react", "react-dom", "zustand"]);
  assert.ok(fs.existsSync(path.join(root, "src/lib/i18n/index.ts")));
  assert.match(read(root, ".haui-deck/libs.lock.json"), /"i18n"/);
});

test("apply --install arma el comando del gestor detectado (pnpm, yarn, bun, npm)", () => {
  for (const [lockfile, command] of [["pnpm-lock.yaml", "pnpm add "], ["yarn.lock", "yarn add "], ["bun.lock", "bun add "], [null, "npm install "]]) {
    const root = project(lockfile ? { [lockfile]: "" } : {});
    const [lib] = out(run(root, ["apply", "i18n", "--install", "--source", FIXTURE])).libs;
    assert.equal(lib.installed.length, 1);
    assert.ok(lib.installed[0].startsWith(command), lib.installed[0]);
    assert.match(lib.installed[0], /zustand@5\.1\.1/);
  }
});

test("las dependencias de desarrollo van con su bandera y las declaradas no se piden", () => {
  const cat = catalog(simple({ dependencies: ["a"], devDependencies: ["b"] }), { a: "^1", b: "^2" });
  const root = project({ "pnpm-lock.yaml": "", "package.json": JSON.stringify({ dependencies: { a: "1.0.0" } }) });
  const [lib] = out(run(root, ["apply", "x", "--install", "--source", cat])).libs;
  assert.deepEqual(lib.installed, ["pnpm add -D b@^2"]);
});

test("los destinos salen de paths del config: {lib} cambia la carpeta", () => {
  const cat = catalog(simple());
  const root = project({ ".haui-deck/config.yaml": configYaml({}, { lib: "app/libs" }) });
  out(run(root, ["apply", "x", "--no-install", "--source", cat]));
  assert.ok(fs.existsSync(path.join(root, "app/libs/x/a.ts")));
});

test("con las rutas sin aprobar, plan y apply se niegan y no escriben; list sigue funcionando", () => {
  const cat = catalog(simple());
  const root = project({ ".haui-deck/config.yaml": configYaml({}, {}, false) });
  for (const command of ["plan", "apply"]) {
    const result = run(root, [command, "x", "--no-install", "--source", cat]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /aún no están aprobadas.*paths\.approved.*\/deck-core-init approve/);
  }
  assert.ok(!fs.existsSync(path.join(root, "src")));
  assert.equal(run(root, ["list", "--source", cat]).status, 0);
});

test("sin config.yaml pide ejecutar /deck-core-init", () => {
  const cat = catalog(simple());
  const root = tmp("add-proj-");
  const result = run(root, ["plan", "x", "--source", cat]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /deck-core-init/);
});

test("un archivo editado a mano no se pisa salvo con --force; uno sin editar sí se actualiza", () => {
  const cat = catalog(simple());
  const root = project();
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  write(root, "src/lib/x/a.ts", "export const a = 'mío';\n");
  write(cat, "src/lib/x/a.ts", "export const a = 2;\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "skipped");
  assert.equal(read(root, "src/lib/x/a.ts"), "export const a = 'mío';\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--force", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "updated");
  write(cat, "src/lib/x/a.ts", "export const a = 3;\n");
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "updated");
});

test("repetir apply deja todo unchanged", () => {
  const cat = catalog(simple());
  const root = project();
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  assert.equal(out(run(root, ["apply", "x", "--no-install", "--source", cat])).libs[0].files["src/lib/x/a.ts"], "unchanged");
});

test("un archivo que sale del manifiesto deja de figurar en el lock", () => {
  const cat = catalog({ x: { files: { "src/lib/x/a.ts": "a", "src/lib/x/b.ts": "b" } } });
  const root = project();
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  fs.rmSync(path.join(cat, "src/lib/x/b.ts"));
  write(cat, "catalog/x.json", JSON.stringify({ version: 1, files: ["src/lib/x/a.ts"] }));
  run(root, ["apply", "x", "--no-install", "--source", cat]);
  assert.deepEqual(Object.keys(JSON.parse(read(root, ".haui-deck/libs.lock.json")).x.files), ["src/lib/x/a.ts"]);
});

const pkgCatalog = (options = {}, version = "1.0.0") => {
  const dir = tmp("add-pkg-");
  write(dir, "package.json", "{}");
  write(dir, "packages/p/package.json", JSON.stringify({ name: "@haui-ju/p", version, publishConfig: { registry: "https://npm.pkg.github.com" } }));
  write(dir, "catalog/p.json", JSON.stringify({ kind: "package", package: "@haui-ju/p", description: "paquete", notes: ["nota"], ...options }));
  return dir;
};

test("una librería paquete se planifica sin archivos ni rutas aprobadas: versión exacta, .npmrc y token", () => {
  const root = project({ ".haui-deck/config.yaml": configYaml({}, {}, false) });
  const [lib] = out(run(root, ["plan", "p", "--source", pkgCatalog()], { GITHUB_TOKEN: "" })).libs;
  assert.equal(lib.kind, "package");
  assert.deepEqual(lib.dependencies, { "@haui-ju/p": "1.0.0" });
  assert.deepEqual(lib.files, []);
  assert.deepEqual(lib.npmrc.missing, ["@haui-ju:registry=https://npm.pkg.github.com", "//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}"]);
  assert.equal(lib.npmrc.tokenSet, false);
  assert.match(lib.notes.join(" "), /GITHUB_TOKEN/);
});

test("apply de un paquete: se niega sin decisión; con --install escribe el .npmrc una vez y usa versión exacta", () => {
  const cat = pkgCatalog();
  const refused = run(project(), ["apply", "p", "--source", cat]);
  assert.equal(refused.status, 1);
  for (const [lockfile, command] of [["pnpm-lock.yaml", "pnpm add --save-exact @haui-ju/p@1.0.0"], ["yarn.lock", "yarn add --exact @haui-ju/p@1.0.0"], ["bun.lock", "bun add --exact @haui-ju/p@1.0.0"], [null, "npm install --save-exact @haui-ju/p@1.0.0"]]) {
    const root = project(lockfile ? { [lockfile]: "" } : {});
    const [lib] = out(run(root, ["apply", "p", "--install", "--source", cat])).libs;
    assert.deepEqual(lib.installed, [command]);
    assert.equal(lib.npmrcWritten.length, 2);
    assert.match(read(root, ".npmrc"), /^@haui-ju:registry=https:\/\/npm\.pkg\.github\.com\n\/\/npm\.pkg\.github\.com\/:_authToken=\$\{GITHUB_TOKEN\}\n$/);
    assert.equal(JSON.parse(read(root, ".haui-deck/libs.lock.json")).p.package, "@haui-ju/p");
  }
  const root = project();
  run(root, ["apply", "p", "--install", "--source", cat]);
  assert.deepEqual(out(run(root, ["apply", "p", "--install", "--source", cat])).libs[0].npmrcWritten, []);
});

test("--no-install de un paquete no toca el .npmrc y deja la dependencia pendiente", () => {
  const root = project();
  const [lib] = out(run(root, ["apply", "p", "--no-install", "--source", pkgCatalog()])).libs;
  assert.deepEqual(lib.pendingDependencies, { "@haui-ju/p": "1.0.0" });
  assert.ok(!fs.existsSync(path.join(root, ".npmrc")));
});

test("un paquete ya declarado con la misma versión no se vuelve a pedir; con otra, se propone", () => {
  const same = project({ "package.json": JSON.stringify({ dependencies: { "@haui-ju/p": "1.0.0" } }) });
  assert.deepEqual(out(run(same, ["plan", "p", "--source", pkgCatalog()])).libs[0].dependencies, {});
  const other = project({ "package.json": JSON.stringify({ dependencies: { "@haui-ju/p": "0.9.0" } }) });
  assert.deepEqual(out(run(other, ["plan", "p", "--source", pkgCatalog({}, "1.1.0")])).libs[0].dependencies, { "@haui-ju/p": "1.1.0" });
});

test("un manifiesto de paquete cuyo package.json no coincide se rechaza", () => {
  const dir = pkgCatalog();
  write(dir, "catalog/p.json", JSON.stringify({ kind: "package", package: "@haui-ju/otro" }));
  const result = run(project(), ["plan", "p", "--source", dir]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /se llama @haui-ju\/p y el manifiesto dice @haui-ju\/otro/);
});

test("requires: primero las librerías de las que depende y sin ciclos", () => {
  const cat = catalog({
    ...simple({ requires: ["y"] }),
    y: { manifest: { requires: ["x"] }, files: { "src/lib/y/b.ts": "export const b = 1;\n" } },
  });
  const libs = out(run(project(), ["plan", "x", "--source", cat])).libs;
  assert.deepEqual(libs.map((lib) => lib.name), ["y", "x"]);
});

test("un manifiesto inválido se rechaza con un mensaje claro", () => {
  const cases = [
    [{ manifest: { files: ["../fuera.ts"] } }, /ruta inválida/],
    [{ manifest: { files: ["src/lib/falta.ts"] } }, /no existe src\/lib\/falta\.ts/],
    [{ manifest: { dependencies: ["zzz"] }, files: { "src/lib/x/a.ts": "x" } }, /zzz no está en el package\.json/],
    [{ manifest: { dependencies: [1] }, files: { "src/lib/x/a.ts": "x" } }, /dependencies debe ser una lista de nombres/],
  ];
  for (const [lib, message] of cases) {
    const cat = catalog({ x: lib });
    const result = run(project(), ["plan", "x", "--source", cat]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
  }
});

test("una librería inexistente lista las disponibles", () => {
  const result = run(project(), ["plan", "nada", "--source", FIXTURE]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nada.{1,2} no existe.*Disponibles: api, i18n/);
});

test("el catálogo se trae de un repositorio git bajo demanda (solo project/libs)", () => {
  const origin = tmp("add-origin-");
  const git = (...args) => execFileSync("git", args, { cwd: origin, stdio: "pipe" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@t.t");
  git("config", "user.name", "t");
  write(origin, "project/libs/package.json", "{}");
  write(origin, "project/libs/catalog/x.json", JSON.stringify({ version: 1, files: ["src/lib/x/a.ts"] }));
  write(origin, "project/libs/src/lib/x/a.ts", "export const a = 1;\n");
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

const peerCatalog = () => {
  const dir = pkgCatalog();
  write(dir, "packages/p/package.json", JSON.stringify({
    name: "@haui-ju/p",
    version: "1.0.0",
    publishConfig: { registry: "https://npm.pkg.github.com" },
    peerDependencies: { axios: "1.23.0", react: "19.3.1", next: "16.5.3" },
    peerDependenciesMeta: { next: { optional: true } },
  }));
  return dir;
};

test("los peerDependencies que faltan se listan en plan y se instalan con su versión; los declarados y los opcionales no", () => {
  const root = project({ "package.json": JSON.stringify({ dependencies: { react: "19.3.1" } }), "pnpm-lock.yaml": "" });
  const [lib] = out(run(root, ["plan", "p", "--source", peerCatalog()])).libs;
  assert.deepEqual(lib.peers, { axios: "1.23.0" });
  const [applied] = out(run(root, ["apply", "p", "--install", "--source", peerCatalog()])).libs;
  assert.deepEqual(applied.installed, ["pnpm add --save-exact @haui-ju/p@1.0.0", "pnpm add axios@1.23.0"]);
  const pending = out(run(root, ["apply", "p", "--no-install", "--source", peerCatalog()])).libs[0].pendingDependencies;
  assert.deepEqual(pending, { "@haui-ju/p": "1.0.0", axios: "1.23.0" });
});

test("un apply sin decisión se niega si solo faltan peers", () => {
  const root = project({ "package.json": JSON.stringify({ dependencies: { "@haui-ju/p": "1.0.0", react: "19.3.1" } }) });
  const refused = run(root, ["apply", "p", "--source", peerCatalog()]);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /--install/);
});

const SECRET = "ghp_valor_secreto_de_prueba";
const homeWith = (text) => {
  const home = tmp("add-home-");
  write(home, ".npmrc", text);
  return home;
};

test("un _authToken ya configurado en el .npmrc del proyecto o en ~/.npmrc cuenta como token y no se escribe la línea ${GITHUB_TOKEN}", () => {
  const line = `//npm.pkg.github.com/:_authToken=${SECRET}\n`;
  const fromHome = out(run(project(), ["plan", "p", "--source", pkgCatalog()], { HOME: homeWith(line) }));
  assert.equal(fromHome.libs[0].npmrc.tokenSet, true);
  assert.deepEqual(fromHome.libs[0].npmrc.missing, ["@haui-ju:registry=https://npm.pkg.github.com"]);
  assert.ok(!fromHome.libs[0].notes.join(" ").includes("Falta GITHUB_TOKEN"));
  const fromProject = out(run(project({ ".npmrc": line }), ["plan", "p", "--source", pkgCatalog()]));
  assert.equal(fromProject.libs[0].npmrc.tokenSet, true);
  const root = project();
  const result = run(root, ["apply", "p", "--install", "--source", pkgCatalog()], { HOME: homeWith(line) });
  assert.ok(!read(root, ".npmrc").includes("_authToken"));
  assert.ok(!result.stdout.includes(SECRET) && !result.stderr.includes(SECRET));
});

test("una línea _authToken con ${GITHUB_TOKEN} sin la variable definida no cuenta como token", () => {
  const root = project({ ".npmrc": "//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}\n" });
  const [lib] = out(run(root, ["plan", "p", "--source", pkgCatalog()])).libs;
  assert.equal(lib.npmrc.tokenSet, false);
  assert.match(lib.notes.join(" "), /GITHUB_TOKEN/);
  const withVar = out(run(root, ["plan", "p", "--source", pkgCatalog()], { GITHUB_TOKEN: SECRET })).libs[0];
  assert.equal(withVar.npmrc.tokenSet, true);
});

test("una paths.lib absoluta o con .. se rechaza y no se escribe fuera del proyecto", () => {
  for (const bad of ["../../etc", "/etc"]) {
    const root = project({ ".haui-deck/config.yaml": configYaml({}, { lib: bad }) });
    const result = run(root, ["plan", "api", "--source", FIXTURE]);
    assert.equal(result.status, 1, bad);
    assert.match(result.stderr, /paths\.lib/);
    assert.ok(!fs.existsSync(path.join(root, "..", "etc")));
  }
});

test("en una app normal con app/ y sin src/ plan y apply se niegan, también con un paquete", () => {
  const root = project({ "app/page.tsx": "export default null;\n", "package.json": JSON.stringify({ dependencies: {} }) });
  for (const args of [["plan", "p"], ["apply", "p", "--no-install"]]) {
    const result = run(root, [...args, "--source", peerCatalog()]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
  }
  assert.ok(!fs.existsSync(path.join(root, ".haui-deck/libs.lock.json")));
});

test("plan de un paquete avisa los peers declarados que no cumplen su rango, con la versión instalada o declarada", () => {
  const cat = pkgCatalog();
  write(cat, "packages/p/package.json", JSON.stringify({
    name: "@haui-ju/p",
    version: "1.0.0",
    publishConfig: { registry: "https://npm.pkg.github.com" },
    peerDependencies: { react: "^19.0.0", next: "^16.0.0" },
    peerDependenciesMeta: { next: { optional: true } },
  }));
  const root = project({ "package.json": JSON.stringify({ dependencies: { react: "^18.3.0", next: "^16.2.0" } }) });
  const [lib] = out(run(root, ["plan", "p", "--source", cat])).libs;
  assert.deepEqual(lib.peersOutOfRange, [{ name: "react", required: "^19.0.0", found: "^18.3.0" }]);
  assert.match(lib.notes.join("\n"), /react \^18\.3\.0 del proyecto no cumple el rango \^19\.0\.0/);
  write(root, "node_modules/react/package.json", JSON.stringify({ name: "react", version: "19.3.1" }));
  assert.deepEqual(out(run(root, ["plan", "p", "--source", cat])).libs[0].peersOutOfRange, []);
});

test("el catálogo real: plan web es un paquete con la guía de la skill deck-front-web", () => {
  const [lib] = out(run(project(), ["plan", "web", "--source", REAL_CATALOG])).libs;
  assert.equal(lib.kind, "package");
  assert.deepEqual(Object.keys(lib.dependencies), ["@haui-ju/web"]);
  assert.deepEqual(lib.files, []);
  assert.match(lib.notes.join("\n"), /npx skills add haui-ju\/haui-deck\/suit\/front --skill deck-front-web -a claude-code -y/);
  assert.match(lib.notes.join("\n"), /\/deck-front-web init broadcast-channel/);
});

test("nombre de librería inválido (api/../web, mayúsculas, vacío) se rechaza en plan y apply con JSON", () => {
  for (const bad of ["api/../web", "../x", "API", "a b", "-x", "x.json"]) {
    for (const command of ["plan", "apply"]) {
      const result = run(project(), [command, bad, "--no-install", "--source", FIXTURE]);
      assert.equal(result.status, 1, bad);
      const error = JSON.parse(result.stderr);
      assert.equal(error.ok, false);
      assert.match(error.errors[0], /Nombre de librería inválido/);
    }
  }
});

test("--manager desconocido se rechaza en plan y apply (no se repite en la salida); los soportados se aceptan", () => {
  for (const command of [["plan", "api"], ["apply", "api", "--no-install"]]) {
    const result = run(project(), [...command, "--manager", "zzz", "--source", FIXTURE]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(JSON.parse(result.stderr).errors[0], /Gestor no soportado.*pnpm, yarn, bun, npm/);
  }
  assert.equal(run(project(), ["plan", "api", "--manager", "--force", "--source", FIXTURE]).status, 1);
  assert.equal(run(project(), ["plan", "api", "--manager"]).status, 1);
  for (const manager of ["pnpm", "yarn", "bun", "npm"]) assert.equal(out(run(project(), ["plan", "api", "--manager", manager, "--source", FIXTURE])).manager, manager);
});

test("apply --no-install marca la librería como pendiente en el candado (installed: false) y --install la limpia", () => {
  const root = project();
  run(root, ["apply", "i18n", "--no-install", "--source", FIXTURE]);
  assert.equal(JSON.parse(read(root, ".haui-deck/libs.lock.json")).i18n.installed, false);
  const [plan] = out(run(root, ["plan", "i18n", "--source", FIXTURE])).libs;
  assert.deepEqual(Object.keys(plan.dependencies).sort(), ["react", "react-dom", "zustand"]);
  assert.ok(plan.files.every((file) => file.state === "same"));
  run(root, ["apply", "i18n", "--install", "--source", FIXTURE]);
  assert.ok(!("installed" in JSON.parse(read(root, ".haui-deck/libs.lock.json")).i18n));
  const api = project();
  run(api, ["apply", "api", "--no-install", "--source", FIXTURE]);
  assert.ok(!("installed" in JSON.parse(read(api, ".haui-deck/libs.lock.json")).api));
});

test("apply --no-install de un paquete queda pendiente en el candado", () => {
  const cat = pkgCatalog();
  const root = project();
  run(root, ["apply", "p", "--no-install", "--source", cat]);
  assert.equal(JSON.parse(read(root, ".haui-deck/libs.lock.json")).p.installed, false);
});

test("los errores de add salen como JSON { ok: false, errors }", () => {
  const result = run(project(), ["plan", "nada", "--source", FIXTURE]);
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stderr).ok, false);
  const usage = run(project(), []);
  assert.equal(usage.status, 1);
  assert.match(JSON.parse(usage.stderr).errors[0], /^Uso:/);
});

test("notas condicionales: unlessExists y unlessSkill ocultan la nota; un texto simple siempre sale", () => {
  const notes = ["siempre", { text: "sin config", unlessExists: "src/i18n/config.ts" }, { text: "instala la skill", unlessSkill: "deck-front-web" }, { text: "plana" }];
  const cat = pkgCatalog({ notes });
  const texts = (root) => out(run(root, ["plan", "p", "--source", cat])).libs[0].notes.filter((note) => !/GITHUB_TOKEN/.test(note));
  assert.deepEqual(texts(project()), ["siempre", "sin config", "instala la skill", "plana"]);
  assert.deepEqual(texts(project({ "src/i18n/config.ts": "x" })), ["siempre", "instala la skill", "plana"]);
  assert.deepEqual(texts(project({ ".claude/skills/deck-front-web/SKILL.md": "x" })), ["siempre", "sin config", "plana"]);
  const home = tmp("add-home-skill-");
  write(home, ".claude/skills/deck-front-web/SKILL.md", "x");
  const fromHome = out(run(project(), ["plan", "p", "--source", cat], { HOME: home })).libs[0].notes;
  assert.ok(!fromHome.includes("instala la skill") && fromHome.includes("sin config"));
});

test("una nota con forma inválida invalida el manifiesto", () => {
  const cat = pkgCatalog({ notes: [{ unlessExists: "x" }] });
  const result = run(project(), ["plan", "p", "--source", cat]);
  assert.equal(result.status, 1);
  assert.match(JSON.parse(result.stderr).errors[0], /notes/);
});

test("el catálogo real: las notas de i18n y web dependen del estado de la app", () => {
  const text = (root, lib) => out(run(root, ["plan", lib, "--source", REAL_CATALOG])).libs[0].notes.join("\n");
  assert.match(text(project(), "i18n"), /Falta crear src\/i18n\/config\.ts/);
  assert.doesNotMatch(text(project({ "src/i18n/config.ts": "x" }), "i18n"), /Falta crear/);
  const ready = project({ ".claude/skills/deck-front-web/SKILL.md": "x", "src/web/broadcast-channel/config.ts": "x" });
  assert.doesNotMatch(text(ready, "web"), /Instala la skill|Luego ejecuta/);
});


test("satisfies entiende exacto, ^, ~, comparadores y ||", async () => {
  const { satisfies } = await import(path.join(repo, "suit/core/deck-core-add/scripts/add.mjs"));
  const cases = [["19.3.1", "19.3.1", true], ["19.3.2", "19.3.1", false], ["19.4.0", "^19.0.0", true], ["18.3.0", "^19.0.0", false], ["16.2.0", "~16.2.0", true], ["16.3.0", "~16.2.0", false], ["19.0.0", ">=18 <20", true], ["20.0.0", ">=18 <20", false], ["18.2.0", "^18 || ^19", true], ["17.0.0", "^18 || ^19", false], ["19.9.9", "19.x", true], ["0.2.5", "^0.2.0", true], ["0.3.0", "^0.2.0", false]];
  for (const [version, range, expected] of cases) assert.equal(satisfies(version, range), expected, `${version} ${range}`);
});

if (!process.exitCode) console.log("\nAll tests passed");
