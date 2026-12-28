#!/usr/bin/env node
/**
 * Traza de endpoints: escribe un queries.yml en la carpeta padre de cada carpeta de endpoint del core
 * (endpoint, service, core, invalidates, usedBy). No genera ningún otro archivo.
 *
 * Usage: node index-endpoints.mjs [--check]   # --check no escribe; sale 1 si algo cambiaría
 */
import fs from "node:fs";
import path from "node:path";
import { requireApprovedPaths } from "./haui-config.mjs";
import { buildQueries, dumpQueries, loadConfig, resolveRoot, scanCore, scanDocs, traceOf } from "./scan.mjs";

const root = resolveRoot();
const check = process.argv.includes("--check");

try {
  if (!check) requireApprovedPaths(root);
  const groups = buildQueries(root);
  const { core, endpointDocs } = loadConfig(root);
  const { unrecognized } = scanCore(path.resolve(root, core), root);
  const trace = traceOf(groups.flatMap((g) => g.items), scanDocs(path.resolve(root, endpointDocs)));
  const stale = [];
  for (const { file, items } of groups) {
    const content = dumpQueries(items, file, root);
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (current === content) continue;
    stale.push(path.relative(root, file));
    if (!check) fs.writeFileSync(file, content, "utf8");
  }
  const summary = { endpoints: trace.items.length, pending: trace.pending.length, uncovered: trace.uncovered.length, unrecognized, [check ? "stale" : "written"]: stale };
  console.log(JSON.stringify(summary, null, 2));
  if (check && stale.length) process.exit(1);
} catch (err) {
  console.error(String(err?.message ?? err));
  process.exit(1);
}
