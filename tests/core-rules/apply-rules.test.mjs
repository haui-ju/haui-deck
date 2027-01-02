#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CORE = path.join(repo, "suit/core/deck-core-rules/scripts/apply-rules.mjs");
const FRONT = path.join(repo, "suit/front/deck-front-rules/scripts/apply-rules.mjs");
const run = (script, root) => JSON.parse(spawnSync("node", [script, root], { encoding: "utf8" }).stdout);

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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "core-rules-"));
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "created" });
  assert.deepEqual(run(CORE, root).results, { "architecture-base.md": "unchanged" });
});

test("core y front comparten .claude/rules y el manifiesto sin pisarse", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "core-front-"));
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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rules-nosrc-"));
  fs.mkdirSync(path.join(root, "app"));
  for (const script of [CORE, FRONT]) {
    const result = spawnSync("node", [script, root], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no tiene src\/ y el código siempre va en src\//);
  }
  assert.ok(!fs.existsSync(path.join(root, ".claude/rules")));
});
