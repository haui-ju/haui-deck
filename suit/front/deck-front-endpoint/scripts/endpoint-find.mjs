#!/usr/bin/env node
/**
 * Consulta compacta de la traza sin abrir los yml: node endpoint-find.mjs <texto> | --pending | --uncovered
 * Lee los queries.yml del core y los nombres de los .md de docs/endpoints.
 */
import { printError, traceIndex, resolveRoot } from "./scan.mjs";

const MAX = 20;
const root = resolveRoot();
const args = process.argv.slice(2);

let trace;
try {
  trace = traceIndex(root);
} catch (error) {
  printError(error);
  process.exit(1);
}
if (!trace.items.length && !trace.uncovered.length) {
  console.error(JSON.stringify({ ok: false, error: "No hay queries.yml: ejecuta index-endpoints.mjs", nota: "No se modificó nada" }));
  process.exit(1);
}

const text = args.filter((a) => !a.startsWith("--")).join(" ").toLowerCase();
const pick = (list) => list.filter((e) => !text || JSON.stringify(e).toLowerCase().includes(text));
let matches = pick(trace.items);
if (args.includes("--pending")) matches = pick(trace.pending);
if (args.includes("--uncovered")) matches = pick(trace.uncovered);

matches.slice(0, MAX).forEach((e) => {
  const parts = [e.endpoint, `doc: ${e.doc ?? "—"}`];
  if (e.core) parts.push(`core: ${e.core}`, `service: ${e.service || "—"}`, `invalidates: ${e.invalidates?.join(", ") || "—"}`, `usedBy: ${e.usedBy?.slice(0, 3).join(", ") || "—"}`);
  console.log(parts.join("\n  "));
});
console.log(`\n${matches.length} resultado(s)${matches.length > MAX ? `, mostrando ${MAX}` : ""}`);
