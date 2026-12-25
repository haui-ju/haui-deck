#!/usr/bin/env node
/**
 * Hook PostToolUse (Edit|Write|MultiEdit): al editar un .ts/.tsx dentro de paths.core regenera los índices de endpoints.
 * Si deck-front-endpoint-index no está instalada o el archivo es otro, no hace nada. Un fallo del indexador se informa por stderr sin bloquear.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const file = input.tool_input?.file_path ?? "";

const scripts = join(root, ".claude", "skills", "deck-front-endpoint-index", "scripts");
const script = join(scripts, "index-endpoints.mjs");
if (!existsSync(script)) process.exit(0);

let core = "src/core";
try {
  const { readConfig } = await import(pathToFileURL(join(scripts, "haui-config.mjs")).href);
  const paths = readConfig(root).paths ?? {};
  if (paths.approved !== true) process.exit(0);
  core = paths.core ?? core;
} catch {
  core = "src/core";
}
if (!core || !/\.tsx?$/.test(file) || !resolve(file).startsWith(`${resolve(root, core)}/`)) process.exit(0);

try {
  execFileSync("node", [script], { cwd: root, stdio: "pipe", timeout: 30_000 });
} catch (error) {
  process.stderr.write(`index-endpoints: ${error.stderr?.toString() || error.message}`);
}
