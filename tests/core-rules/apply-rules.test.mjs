#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { configYaml } from "../helpers/config.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CORE = path.join(repo, "suit/core/deck-core-rules/scripts/apply-rules.mjs");
const FRONT = path.join(repo, "suit/front/deck-front-rules/scripts/apply-rules.mjs");
const { applyRules, RulesWriteError } = await import(pathToFileURL(FRONT).href);
const run = (script, root) => JSON.parse(spawnSync("node", [script, root], { encoding: "utf8" }).stdout);
const approved = (prefix, approvedPaths = true) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(root, ".haui-deck"));
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), configYaml({}, {}, approvedPaths));
  return root;
};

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

test("deck-core-rules instala architecture-base.md y es idempotente", () => {
  const root = approved("core-rules-");
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "created" });
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "unchanged" });
});

test("core y front comparten .claude/rules y el manifiesto sin pisarse", () => {
  const root = approved("core-front-");
  run(CORE, root);
  const front = run(FRONT, root).results;
  assert.equal(front["architecture.md"], "created");
  assert.ok(!("architecture-base.md" in front));
  assert.equal(run(CORE, root).results["architecture-base.md"], "unchanged");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, ".claude/rules/.haui-deck.json"), "utf8"));
  assert.ok(manifest["architecture-base.md"] && manifest["architecture.md"]);
});

test("apply-rules.mjs de core y de front son idénticos", () => {
  assert.equal(fs.readFileSync(CORE, "utf8"), fs.readFileSync(FRONT, "utf8"));
});

test("la regla base no menciona React, componentes de vista ni core de front", () => {
  const text = fs.readFileSync(path.join(repo, "suit/core/deck-core-rules/assets/rules/architecture-base.md"), "utf8");
  assert.doesNotMatch(text, /views\/|components\/app|useQuery|React Query/);
});

test("Turborepo: los paths de las reglas siguen la carpeta real de cada app (cada app bajo su src/)", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rules-turbo-"));
  const put = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  put("turbo.json", "{}");
  put(".haui-deck/config.yaml", "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\n    admin: apps/admin\npackages:\n  approved: true\n  core: packages/core\n");
  put("apps/web/src/app/page.tsx", "export default function Page() {}\n");
  put("apps/admin/src/main.tsx", "export {};\n");
  put("packages/core/src/index.ts", "export {};\n");
  run(CORE, root);
  const text = fs.readFileSync(path.join(root, ".claude/rules/architecture-base.md"), "utf8");
  const globs = [...text.matchAll(/^ {2}- '(.*)'$/gm)].map((m) => m[1]);
  assert.ok(globs.includes("apps/web/src/**/*.{ts,tsx}"), globs.join("\n"));
  assert.ok(globs.includes("apps/admin/src/**/*.{ts,tsx}"), globs.join("\n"));
  assert.ok(globs.includes("packages/core/src/**/*.{ts,tsx}"), globs.join("\n"));
});

test("una app de Turborepo sin src/ se rechaza con el paso a seguir y no escribe nada", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rules-nosrc-"));
  const put = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  put("turbo.json", "{}");
  put(".haui-deck/config.yaml", "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: true\n  core: packages/core\n");
  put("apps/web/app/page.tsx", "export default function Page() {}\n");
  put("packages/core/src/index.ts", "export {};\n");
  for (const script of [CORE, FRONT]) {
    const result = spawnSync("node", [script, root], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
    assert.match(result.stderr, /Mueve app\/ \(o pages\/\) a src\/app\//);
    assert.match(result.stderr, /alias del tsconfig/);
  }
  assert.ok(!fs.existsSync(path.join(root, ".claude/rules")));
  assert.ok(fs.existsSync(path.join(root, "apps/web/app/page.tsx")));
  assert.ok(!fs.existsSync(path.join(root, "apps/web/src")));
});

test("en una app normal con app/ y sin src/ core y front se niegan y no escriben nada", () => {
  const root = approved("rules-nosrc-");
  fs.mkdirSync(path.join(root, "app"));
  for (const script of [CORE, FRONT]) {
    const result = spawnSync("node", [script, root], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
  }
  assert.ok(!fs.existsSync(path.join(root, ".claude/rules")));
});

test("rutas sin aprobar o sin config: core y front se niegan con la guía fija, en JSON, y no escriben nada", () => {
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), "rules-bare-"));
  for (const root of [bare, approved("rules-unapproved-", false)]) {
    for (const script of [CORE, FRONT]) {
      const result = spawnSync("node", [script, root], { encoding: "utf8" });
      assert.equal(result.status, 1);
      const error = JSON.parse(result.stderr);
      assert.equal(error.ok, false);
      if (root === bare) assert.match(error.errors[0], /\/deck-core-init y, tras revisar las rutas, \/deck-core-init approve/);
      else {
        assert.match(error.errors[0], /revisa las rutas y ejecuta \/deck-core-init approve/);
        assert.doesNotMatch(error.errors[0], /\/deck-core-init y,/);
      }
    }
    assert.ok(!fs.existsSync(path.join(root, ".claude/rules")));
  }
});

test("Turborepo con packages.approved: false se niega", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rules-turbo-unapproved-"));
  fs.mkdirSync(path.join(root, ".haui-deck"));
  fs.writeFileSync(path.join(root, ".haui-deck/config.yaml"), "version: 1\nworkspace:\n  tool: turborepo\n  apps:\n    web: apps/web\npackages:\n  approved: false\n  core: packages/core\n");
  for (const script of [CORE, FRONT]) {
    const result = spawnSync("node", [script, root], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(JSON.parse(result.stderr).errors[0], /packages/);
  }
  assert.ok(!fs.existsSync(path.join(root, ".claude/rules")));
});

test("una regla de solo lectura no deja el manifiesto viejo: error con lo escrito y el resto sigue", () => {
  if (process.getuid?.() === 0) return;
  const src = fs.mkdtempSync(path.join(os.tmpdir(), "rules-ro-src-"));
  for (const name of ["a.md", "b.md", "c.md"]) fs.writeFileSync(path.join(src, name), "v1\n");
  const root = approved("rules-readonly-");
  applyRules(root, { sourceDir: src });
  for (const name of ["a.md", "b.md", "c.md"]) fs.writeFileSync(path.join(src, name), "v2\n");
  const blocked = path.join(root, ".claude/rules/b.md");
  fs.chmodSync(blocked, 0o444);
  let caught;
  try {
    applyRules(root, { sourceDir: src });
  } catch (error) {
    caught = error;
  }
  fs.chmodSync(blocked, 0o644);
  assert.ok(caught instanceof RulesWriteError);
  assert.deepEqual(caught.results, { "a.md": "updated", "b.md": "error", "c.md": "updated" });
  const manifest = JSON.parse(fs.readFileSync(path.join(root, ".claude/rules/.haui-deck.json"), "utf8"));
  const hash = (name) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, ".claude/rules", name))).digest("hex");
  assert.equal(manifest["a.md"], hash("a.md"));
  assert.equal(manifest["c.md"], hash("c.md"));
  assert.equal(manifest["b.md"], hash("b.md"));
  assert.equal(fs.readFileSync(blocked, "utf8"), "v1\n");
});

test("la CLI informa el error de escritura como JSON con written", () => {
  if (process.getuid?.() === 0) return;
  const root = approved("rules-cli-ro-");
  run(FRONT, root);
  const rules = path.join(root, ".claude/rules");
  const file = path.join(rules, "architecture.md");
  fs.writeFileSync(file, "viejo\n");
  const manifest = JSON.parse(fs.readFileSync(path.join(rules, ".haui-deck.json"), "utf8"));
  manifest["architecture.md"] = crypto.createHash("sha256").update("viejo\n").digest("hex");
  fs.writeFileSync(path.join(rules, ".haui-deck.json"), JSON.stringify(manifest));
  fs.chmodSync(file, 0o444);
  const result = spawnSync("node", [FRONT, root], { encoding: "utf8" });
  fs.chmodSync(file, 0o644);
  assert.equal(result.status, 1);
  const error = JSON.parse(result.stderr);
  assert.equal(error.ok, false);
  assert.equal(error.written["architecture.md"], "error");
  assert.match(error.errors[0], /EACCES/);
});

if (!process.exitCode) console.log("\nAll tests passed");
