#!/usr/bin/env node
/**
 * Consulta compacta del índice sin abrir los yml: node endpoint-find.mjs <texto> | --pending | --uncovered
 */
import fs from "node:fs";
import path from "node:path";
import { loadConfig, parseIndex, resolveRoot } from "./scan.mjs";

const MAX = 20;
const root = resolveRoot();
const args = process.argv.slice(2);
const file = path.join(path.resolve(root, loadConfig(root).endpointDocs), "index.yml");

if (!fs.existsSync(file)) {
  console.error("Falta index.yml: ejecuta index-endpoints.mjs");
  process.exit(1);
}

const entries = parseIndex(fs.readFileSync(file, "utf8"));
const filters = {
  "--pending": (e) => !e.doc,
  "--uncovered": (e) => e.doc && !e.service.length,
};
const flag = args.find((a) => filters[a]);
const text = args.filter((a) => !a.startsWith("--")).join(" ").toLowerCase();
const matches = entries
  .filter(flag ? filters[flag] : () => true)
  .filter((e) => !text || JSON.stringify(e).toLowerCase().includes(text));

matches.slice(0, MAX).forEach((e) => {
  const parts = [e.endpoint, `doc: ${e.doc ?? "—"}`, `service: ${e.service.join(", ") || "—"}`, `hooks: ${e.hooks.join(", ") || "—"}`, `views: ${e.views.slice(0, 3).join(", ") || "—"}`];
  console.log(parts.join("\n  "));
});
console.log(`\n${matches.length} resultado(s)${matches.length > MAX ? `, mostrando ${MAX}` : ""}`);
