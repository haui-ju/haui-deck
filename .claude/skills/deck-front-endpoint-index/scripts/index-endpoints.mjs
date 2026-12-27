#!/usr/bin/env node
/**
 * Índice de trazabilidad de endpoints: core/ (services, hooks) ↔ docs/endpoints/*.md ↔ vistas.
 * Escribe <endpointDocs>/index.yml y pending.yml (endpoints llamados en core sin doc) y un queries.yml en la carpeta padre de cada carpeta de endpoint del core.
 *
 * Usage: node index-endpoints.mjs [--check]   # --check no escribe; sale 1 si algo cambiaría
 */
import fs from "node:fs";
import path from "node:path";
import { requireApprovedPaths } from "./haui-config.mjs";
import { buildIndex, buildQueries, dumpIndex, dumpPending, dumpQueries, resolveRoot } from "./scan.mjs";

const root = resolveRoot();
const check = process.argv.includes("--check");

try {
  if (!check) requireApprovedPaths(root);
  const { items, uncovered, docsDir, unrecognized } = buildIndex(root);
  const outputs = {
    [path.join(docsDir, "index.yml")]: dumpIndex(items, uncovered),
    [path.join(docsDir, "pending.yml")]: dumpPending(items),
  };
  for (const { file, items: group } of buildQueries(root)) outputs[file] = dumpQueries(group, file, root);
  const stale = [];
  for (const [file, content] of Object.entries(outputs)) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (current === content) continue;
    stale.push(path.relative(root, file));
    if (!check) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content, "utf8");
    }
  }
  const summary = { endpoints: items.length, pending: items.filter((i) => !i.doc).length, uncovered: uncovered.length, unrecognized, [check ? "stale" : "written"]: stale };
  console.log(JSON.stringify(summary, null, 2));
  if (check && stale.length) process.exit(1);
} catch (err) {
  console.error(String(err?.message ?? err));
  process.exit(1);
}
