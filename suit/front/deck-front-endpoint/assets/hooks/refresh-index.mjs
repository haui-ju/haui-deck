#!/usr/bin/env node
/**
 * Hook PostToolUse (Edit|Write|MultiEdit): al editar un .ts/.tsx dentro del core (`packages.core/src` en un Turborepo, `paths.core` en una app normal) regenera los índices de endpoints.
 * Si deck-front-endpoint no está instalada o el archivo es otro, no hace nada. Un fallo del indexador se informa por stderr sin bloquear.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const file = input.tool_input?.file_path ?? "";

const scripts = join(root, ".claude", "skills", "deck-front-endpoint", "scripts");
const script = join(scripts, "index-endpoints.mjs");
if (!existsSync(script)) process.exit(0);

let core = "src/core";
try {
  const { readConfig } = await import(pathToFileURL(join(scripts, "haui-config.mjs")).href);
  const config = readConfig(root);
  const turbo = Boolean(config.workspace);
  const section = (turbo ? config.packages : config.paths) ?? {};
  if (section.approved !== true) process.exit(0);
  core = section.core ?? core;
  if (turbo) core = section.core ? join(section.core, "src") : "";
} catch {
  core = "src/core";
}
if (!core || !/\.tsx?$/.test(file) || !resolve(file).startsWith(`${resolve(root, core)}/`)) process.exit(0);

try {
  execFileSync("node", [script], { cwd: root, stdio: "pipe", timeout: 30_000 });
} catch (error) {
  process.stderr.write(`index-endpoints: ${error.stderr?.toString() || error.message}`);
}
