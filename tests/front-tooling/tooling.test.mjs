#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TOOLING = path.join(repo, "suit/front/deck-front-tooling");
const TEMPLATES = path.join(TOOLING, "assets/files/tests/architecture");
const { applyTooling } = await import(pathToFileURL(path.join(TOOLING, "scripts/apply-tooling.mjs")).href);

const TURBO = "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    docs: apps/docs\npackages:\n  approved: true\n";
const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const put = (root, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), body);
};
const read = (rel) => fs.readFileSync(path.join(repo, rel), "utf8");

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

const regexFrom = (text, name) => {
  const match = text.match(new RegExp(`const ${name} =\\s*\\n?\\s*(/.+/);`));
  assert.ok(match, `no se encontró ${name}`);
  return new Function(`return ${match[1]}`)();
};

const support = fs.readFileSync(path.join(TEMPLATES, "support.ts.tmpl"), "utf8");

test("arquitectura: el alias resuelve los de ámbito y los del deck (@i18n, @i18n-app, @web, @providers, @broadcast-state)", () => {
  const alias = regexFrom(support, "ALIAS");
  const names = ["core", "store", "lib", "hooks", "components", "views", "i18n", "i18n-app", "web", "providers", "broadcast-state"];
  for (const name of names) assert.equal(alias.exec(`@${name}/x/y`)?.[1], name, name);
  assert.equal(alias.exec("@repo/ui/x"), null);
  const architecture = read("suit/front/deck-front-rules/assets/rules/architecture.md");
  for (const name of names) assert.ok(architecture.includes(`\`@${name}/*\``), `architecture.md no lista @${name}`);
});

test("arquitectura: los archivos de convención de Next son entradas y la infraestructura de i18n se reconoce", () => {
  const convention = regexFrom(support, "NEXT_CONVENTION");
  for (const file of ["app/layout.tsx", "app/page.tsx", "app/[lang]/layout.tsx", "app/a/b/loading.tsx", "app/error.tsx", "app/not-found.tsx", "app/api/x/route.ts", "app/template.tsx", "app/default.tsx", "proxy.ts", "instrumentation-client.ts", "next.config.ts"]) {
    assert.ok(convention.test(file), file);
  }
  for (const file of ["views/app/Page.tsx", "lib/proxy/index.ts", "components/Button/index.tsx", "app.tsx"]) assert.ok(!convention.test(file), file);
  assert.match(support, /isI18nInfrastructure = \(relative: string\) => relative\.startsWith\('i18n\/'\)/);
  const oneMain = fs.readFileSync(path.join(TEMPLATES, "one-main-symbol.test.ts.tmpl"), "utf8");
  assert.match(oneMain, /isI18nInfrastructure\(source\.relative\)/);
  assert.match(oneMain, /isNextConvention\(source\.relative\)/);
  assert.match(support, /export const isEntry = .*isNextConvention/);
});

test("arquitectura: src/app de Next no es la capa app de components/app", () => {
  assert.match(support, /first !== 'app' && LAYERS\.includes\(first\)/);
});

test("arquitectura: no-comments acepta la cabecera '// Generado por' solo en la primera línea", () => {
  const text = fs.readFileSync(path.join(TEMPLATES, "no-comments.test.ts.tmpl"), "utf8");
  const header = regexFrom(text, "GENERATED_HEADER");
  assert.ok(header.test("// Generado por /deck-front-i18n. No modificar."));
  assert.ok(!header.test("// otra cosa"));
  assert.match(text, /comment\.line === 1 && GENERATED_HEADER\.test\(comment\.text\)/);
});

const TSC = path.join(repo, "project/libs/node_modules/typescript/bin/tsc");
const NODE_TYPES = path.join(repo, "project/libs/node_modules/@types");

test("plantillas: compilan con strict, noUncheckedIndexedAccess y noImplicitAny", () => {
  if (!fs.existsSync(TSC) || !fs.existsSync(path.join(NODE_TYPES, "node"))) {
    console.log("# omitido: falta typescript o @types/node en project/libs (pnpm install)");
    return;
  }
  const dir = tmp("tooling-tsc-");
  for (const file of fs.readdirSync(TEMPLATES)) put(dir, `tests/architecture/${file.replace(/\.tmpl$/, "")}`, fs.readFileSync(path.join(TEMPLATES, file), "utf8"));
  put(dir, "stubs.d.ts", `declare module 'vitest' {
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void | Promise<void>, timeout?: number): void;
  export function expect(value: unknown, message?: string): any;
}
declare module 'oxc-parser' {
  interface Entry { importName: { kind: string; name: string | null }; moduleRequest: { value: string; start: number; end: number } | null }
  export function parseSync(file: string, text: string, options?: { lang?: string }): {
    program: { body: unknown[] };
    comments: Array<{ type: 'Line' | 'Block'; start: number; end: number }>;
    module: {
      staticImports: Array<{ start: number; moduleRequest: { value: string; start: number; end: number }; entries: Entry[] }>;
      staticExports: Array<{ start: number; entries: Entry[] }>;
      dynamicImports: Array<{ start: number; moduleRequest: { start: number; end: number } }>;
    };
  };
}
`);
  put(dir, "tsconfig.json", JSON.stringify({
    compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "bundler", strict: true, noUncheckedIndexedAccess: true, noImplicitAny: true, noEmit: true, skipLibCheck: true, types: ["node"], typeRoots: [NODE_TYPES] },
    include: ["**/*.ts"],
  }));
  const result = spawnSync(process.execPath, [TSC, "-p", dir], { encoding: "utf8" });
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
});

function turbo(withDocs = true) {
  const root = tmp("tooling-turbo-");
  put(root, ".haui-deck/config.yaml", TURBO);
  put(root, "apps/web/package.json", JSON.stringify({ name: "web", devDependencies: { vitest: "1.0.0" } }));
  put(root, "apps/web/src/.keep", "");
  if (withDocs) {
    put(root, "apps/docs/package.json", JSON.stringify({ name: "docs" }));
    put(root, "apps/docs/src/.keep", "");
  }
  return root;
}

test("turborepo: sin --app avisa qué apps toca, cómo limitarlo y lista lo que falta a cada una", () => {
  const result = applyTooling(turbo());
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /\(web, docs\)/);
  assert.match(result.warnings[0], /--app <nombre>/);
  assert.ok(result.missingByApp.docs.includes("oxc-parser") && result.missingByApp.docs.includes("vitest"));
  assert.ok(!result.missingByApp.web.includes("vitest"));
  assert.deepEqual(result.missingByApp.web, result.apps.web.missing);
});

test("turborepo: con --app no hay aviso de apps y el alias de ejemplo no es @core", () => {
  const root = turbo();
  const result = applyTooling(root, { app: "web" });
  assert.equal(result.warnings, undefined);
  assert.deepEqual(Object.keys(result.missingByApp), ["web"]);
  const [warning] = result.apps.web.warnings;
  assert.doesNotMatch(warning, /@core\/\*/);
  assert.match(warning, /"@store\/\*": \["\.\/src\/store\/\*"\]/);
  assert.match(warning, /@i18n-app, @web, @providers y @broadcast-state/);
  assert.match(warning, /@core no va/);
});

function vite(solution) {
  const root = tmp("tooling-vite-");
  put(root, ".haui-deck/config.yaml", configYaml());
  put(root, "package.json", JSON.stringify({ name: "app", devDependencies: { vite: "8.0.0" } }));
  put(root, "src/.keep", "");
  put(root, "tsconfig.json", solution ? '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }] }\n' : '{ "compilerOptions": {} }\n');
  put(root, "tsconfig.app.json", '{ "compilerOptions": {} }\n');
  return root;
}

test("vite solution-style: el aviso apunta a tsconfig.app.json y vite.config.ts con los fragmentos exactos", () => {
  const [warning] = applyTooling(vite(true)).warnings;
  assert.match(warning, /solution-style/);
  assert.match(warning, /tsconfig\.app\.json/);
  assert.match(warning, /"@core\/\*": \["\.\/src\/core\/\*"\]/);
  assert.match(warning, /resolve: \{ alias: \{ '@core': fileURLToPath\(new URL\('\.\/src\/core', import\.meta\.url\)\)/);
  assert.match(warning, /@i18n, @i18n-app, @web, @providers y @broadcast-state/);
  const done = vite(true);
  put(done, "tsconfig.app.json", JSON.stringify({ compilerOptions: { paths: Object.fromEntries(["core", "store", "lib", "hooks", "components", "views"].map((n) => [`@${n}/*`, [`./src/${n}/*`]])) } }));
  assert.deepEqual(applyTooling(done).warnings, []);
  assert.doesNotMatch(applyTooling(vite(false)).warnings[0], /solution-style/);
});

test("oxlint: un .oxlintrc.json existente (Vite 8) queda skipped con un aviso fijo y el comando exacto", () => {
  const root = vite(false);
  put(root, ".oxlintrc.json", '{ "rules": {} }\n');
  const result = applyTooling(root);
  assert.equal(result.results[".oxlintrc.json"], "skipped");
  const note = result.warnings.find((text) => text.includes(".oxlintrc.json"));
  assert.match(note, /Vite 8/);
  assert.match(note, /\/deck-front-tooling --force/);
  assert.ok(note.includes(path.join(TOOLING, "assets/files/.oxlintrc.json")));
  assert.equal(applyTooling(root, { force: true }).results[".oxlintrc.json"], "updated");
  assert.ok(!applyTooling(vite(false)).warnings.some((text) => text.includes(".oxlintrc.json")));
});

test("aprobación: con config sin aprobar solo pide revisar y aprobar; sin config, la guía completa", () => {
  const root = tmp("tooling-unapproved-");
  put(root, ".haui-deck/config.yaml", configYaml({}, {}, false));
  assert.throws(() => applyTooling(root), (err) => /revisa las rutas y ejecuta \/deck-core-init approve/.test(err.message) && !/\/deck-core-init y,/.test(err.message));
  const turboRoot = turbo();
  put(turboRoot, ".haui-deck/config.yaml", TURBO.replace("approved: true", "approved: false"));
  assert.throws(() => applyTooling(turboRoot), (err) => /packages/.test(err.message) && /revisa las rutas y ejecuta \/deck-core-init approve/.test(err.message) && !/\/deck-core-init y,/.test(err.message));
  assert.throws(() => applyTooling(tmp("tooling-bare-")), /\/deck-core-init y, tras revisar las rutas, \/deck-core-init approve/);
});

test("doc de broadcast: implementado, y el estado del carrito exporta solo cartState", () => {
  const doc = read("docs/usage/web/broadcast-channel.usage.md");
  assert.doesNotMatch(doc, /Aún no está implementado/);
  assert.match(doc.split("\n")[2], /implementado en `@haui-ju\/web` 1\.0\.0/);
  assert.doesNotMatch(doc, /\baddToCart\b(?!\.ts)|removeFromCart/);
  const block = doc.match(/\*\*2\. El estado\*\*[\s\S]*?```ts\n([\s\S]*?)```/);
  assert.ok(block);
  assert.equal((block[1].match(/^export /gm) ?? []).length, 1);
  assert.match(read("suit/front/deck-front-rules/assets/rules/web.md"), /exporta solo el estado/);
});

test("README: la fila de deck-front-i18n menciona add-broadcast-channel", () => {
  const row = read("README.md").split("\n").find((line) => line.includes("`deck-front-i18n`"));
  assert.match(row, /add-broadcast-channel/);
});
