#!/usr/bin/env node
/**
 * Instala en el proyecto las reglas de lectura y los hooks del deck:
 *  - assets/rules/*.md  → .claude/rules/
 *  - assets/hooks/*.mjs → .claude/hooks/haui-<nombre>.mjs
 *  - registra los hooks en .claude/settings.json (idempotente, conserva lo existente)
 *
 * Usage: node install-reading.mjs [projectRoot]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");
const command = (name) => `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/haui-${name}.mjs`;

const HOOKS = [
  { event: "PreToolUse", matcher: "Edit|Write|MultiEdit", name: "domain-first", timeout: 10 },
  { event: "PostToolUse", matcher: "Read", name: "domain-first", timeout: 10 },
  { event: "PostToolUse", matcher: "Edit|Write|MultiEdit", name: "refresh-index", timeout: 40 },
];

function copyDir(from, to, rename = (n) => n) {
  fs.mkdirSync(to, { recursive: true });
  return fs.readdirSync(from).map((name) => {
    const dest = path.join(to, rename(name));
    const next = fs.readFileSync(path.join(from, name), "utf8");
    const prev = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : null;
    if (prev !== next) fs.writeFileSync(dest, next, "utf8");
    return { file: path.relative(path.dirname(path.dirname(to)), dest), status: prev === null ? "created" : prev === next ? "unchanged" : "updated" };
  });
}

export function installReading(root) {
  const absRoot = path.resolve(root);
  const claudeDir = path.join(absRoot, ".claude");
  const rules = copyDir(path.join(ASSETS, "rules"), path.join(claudeDir, "rules"));
  const hooks = copyDir(path.join(ASSETS, "hooks"), path.join(claudeDir, "hooks"), (n) => `haui-${n}`);

  const settingsPath = path.join(claudeDir, "settings.json");
  const settings = fs.existsSync(settingsPath) ? JSON.parse(fs.readFileSync(settingsPath, "utf8")) : {};
  settings.hooks ??= {};
  let added = 0;
  for (const { event, matcher, name, timeout } of HOOKS) {
    const groups = (settings.hooks[event] ??= []);
    const exists = groups.some(
      (g) => g.matcher === matcher && g.hooks?.some((h) => h.command === command(name)),
    );
    if (exists) continue;
    groups.push({ matcher, hooks: [{ type: "command", command: command(name), timeout }] });
    added += 1;
  }
  if (added) fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  return { rules, hooks, settingsHooksAdded: added };
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    console.log(JSON.stringify(installReading(process.argv[2] ?? process.cwd()), null, 2));
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
