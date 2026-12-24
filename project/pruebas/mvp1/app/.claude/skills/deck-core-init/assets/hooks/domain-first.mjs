#!/usr/bin/env node
/**
 * Hook: obliga a leer el DOMAIN.md más cercano antes de editar.
 *
 * PostToolUse (Read): al leer un DOMAIN.md lo marca como leído en la sesión.
 * PreToolUse (Edit|Write|MultiEdit): si algún directorio ancestro del archivo (dentro del proyecto) tiene un DOMAIN.md no leído en la sesión, deniega la edición e indica la ruta.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const file = input.tool_input?.file_path;
if (!file || !input.session_id) process.exit(0);

const markerFor = (domainPath) =>
  join(tmpdir(), "haui-deck-domain-first", input.session_id, createHash("sha1").update(domainPath).digest("hex"));

if (input.hook_event_name === "PostToolUse") {
  if (basename(file) !== "DOMAIN.md") process.exit(0);
  const marker = markerFor(resolve(file));
  mkdirSync(dirname(marker), { recursive: true });
  writeFileSync(marker, file);
  process.exit(0);
}

if (basename(file) === "DOMAIN.md") process.exit(0);

let dir = dirname(resolve(file));
let domainPath = null;
while (dir.startsWith(`${root}/`) && !domainPath) {
  const candidate = join(dir, "DOMAIN.md");
  if (existsSync(candidate) && !existsSync(markerFor(candidate))) domainPath = candidate;
  dir = dirname(dir);
}

if (!domainPath) process.exit(0);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `Aquí hay ${relative(root, domainPath)}. Léelo completo con Read antes de editar: explica cómo está construido y las decisiones tomadas.`,
    },
  }),
);
