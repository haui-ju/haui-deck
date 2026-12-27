#!/usr/bin/env node
/**
 * Instala el hook refresh-index: al editar un .ts/.tsx dentro de paths.core regenera el índice de endpoints.
 *  - assets/hooks/refresh-index.mjs → .claude/hooks/haui-refresh-index.mjs
 *  - lo registra en .claude/settings.json (idempotente, conserva lo existente, migra el comando antiguo)
 *
 * Usage: node install-hook.mjs [projectRoot]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

function findUp(start, name) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, name))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function resolveRoot(start = process.cwd()) {
  if (process.env.CLAUDE_PROJECT_DIR) return path.resolve(process.env.CLAUDE_PROJECT_DIR);
  return findUp(start, ".haui-deck") ?? findUp(start, ".git") ?? path.resolve(start);
}

const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets/hooks/refresh-index.mjs");
const NAME = "refresh-index";
const MATCHER = "Edit|Write|MultiEdit";
const hookFile = `"$CLAUDE_PROJECT_DIR/.claude/hooks/haui-${NAME}.mjs"`;
const COMMAND = `if [ -f ${hookFile} ]; then node ${hookFile}; fi`;
const LEGACY = `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/haui-${NAME}.mjs`;

export function installHook(root) {
  const absRoot = path.resolve(root);
  const claudeDir = path.join(absRoot, ".claude");
  const dest = path.join(claudeDir, "hooks", `haui-${NAME}.mjs`);
  const next = fs.readFileSync(SOURCE, "utf8");
  const prev = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : null;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (prev !== next) fs.writeFileSync(dest, next, "utf8");

  const settingsPath = path.join(claudeDir, "settings.json");
  let settings = {};
  if (fs.existsSync(settingsPath)) {
    try {
      settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    } catch {
      throw new Error(`${path.relative(absRoot, settingsPath)} no es JSON válido (¿comentarios o comas sobrantes?). No se modificó nada: corrígelo y vuelve a ejecutar`);
    }
  }
  settings.hooks ??= {};
  const groups = (settings.hooks.PostToolUse ??= []);
  let migrated = 0;
  groups.forEach((group) =>
    group.hooks?.forEach((hook) => {
      if (hook.command !== LEGACY) return;
      hook.command = COMMAND;
      migrated += 1;
    }),
  );
  const registered = groups.some((g) => g.matcher === MATCHER && g.hooks?.some((h) => h.command === COMMAND));
  if (!registered) groups.push({ matcher: MATCHER, hooks: [{ type: "command", command: COMMAND, timeout: 40 }] });
  if (!registered || migrated) fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  return {
    hook: path.relative(absRoot, dest),
    hookFile: prev === null ? "created" : prev === next ? "unchanged" : "updated",
    settingsHooksAdded: registered ? 0 : 1,
    settingsHooksMigrated: migrated,
    indexSkill: fs.existsSync(path.join(absRoot, ".claude", "skills", "deck-front-endpoint-index", "scripts", "index-endpoints.mjs")) ? "installed" : "missing",
  };
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    const result = installHook(process.argv[2] ?? resolveRoot());
    console.log(JSON.stringify(result, null, 2));
    if (result.indexSkill === "missing") console.error("aviso: deck-front-endpoint-index no está instalada; el hook no hará nada hasta instalarla (npx skills add)");
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
