#!/usr/bin/env node
/**
 * Instala en el proyecto la regla de lectura y el hook transversal del deck (DOMAIN.md primero):
 *  - assets/rules/*.md  → .claude/rules/
 *  - assets/hooks/*.mjs → .claude/hooks/haui-<nombre>.mjs
 *  - registra los hooks en .claude/settings.json (idempotente, conserva lo existente)
 *
 * La regla no pisa ediciones locales (manifiesto de hashes compartido con deck-front-rules); --force la sobrescribe.
 *
 * Usage: node install-reading.mjs [projectRoot] [--force]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");
const hookFile = (name) => `"$CLAUDE_PROJECT_DIR/.claude/hooks/haui-${name}.mjs"`;
const command = (name) => `if [ -f ${hookFile(name)} ]; then node ${hookFile(name)}; fi`;

const HOOKS = [
  { event: "PreToolUse", matcher: "Edit|Write|MultiEdit", name: "domain-first", timeout: 10 },
  { event: "PostToolUse", matcher: "Read", name: "domain-first", timeout: 10 },
];

const MANIFEST = ".haui-deck.json";
const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

function installRules(from, to, force) {
  fs.mkdirSync(to, { recursive: true });
  const manifestPath = path.join(to, MANIFEST);
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    manifest = {};
  }
  const results = fs.readdirSync(from).map((name) => {
    const next = fs.readFileSync(path.join(from, name), "utf8");
    const dest = path.join(to, name);
    const current = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : null;
    if (current === null) {
      fs.writeFileSync(dest, next, "utf8");
      manifest[name] = hash(next);
      return { file: name, status: "created" };
    }
    if (current === next) {
      manifest[name] = hash(next);
      return { file: name, status: "unchanged" };
    }
    if (manifest[name] !== hash(current) && !force) return { file: name, status: "skipped" };
    fs.writeFileSync(dest, next, "utf8");
    manifest[name] = hash(next);
    return { file: name, status: "updated" };
  });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return results;
}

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

export function installReading(root, { force = false } = {}) {
  const absRoot = path.resolve(root);
  const claudeDir = path.join(absRoot, ".claude");
  const rules = installRules(path.join(ASSETS, "rules"), path.join(claudeDir, "rules"), force);
  const hooks = copyDir(path.join(ASSETS, "hooks"), path.join(claudeDir, "hooks"), (n) => `haui-${n}`);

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
  let added = 0;
  let migrated = 0;
  for (const { event, matcher, name, timeout } of HOOKS) {
    const groups = (settings.hooks[event] ??= []);
    const legacy = `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/haui-${name}.mjs`;
    groups.forEach((g) => g.hooks?.forEach((h) => {
      if (h.command !== legacy) return;
      h.command = command(name);
      migrated += 1;
    }));
    const exists = groups.some(
      (g) => g.matcher === matcher && g.hooks?.some((h) => h.command === command(name)),
    );
    if (exists) continue;
    groups.push({ matcher, hooks: [{ type: "command", command: command(name), timeout }] });
    added += 1;
  }
  if (added || migrated) fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  return { rules, hooks, settingsHooksAdded: added, settingsHooksMigrated: migrated };
}

function findUp(start, marker) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, marker))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function resolveRoot(start = process.cwd()) {
  if (process.env.CLAUDE_PROJECT_DIR) return path.resolve(process.env.CLAUDE_PROJECT_DIR);
  return findUp(start, ".haui-deck") ?? findUp(start, ".git") ?? path.resolve(start);
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  try {
    const args = process.argv.slice(2);
    const root = args.find((a) => !a.startsWith("--")) ?? resolveRoot();
    console.log(JSON.stringify(installReading(root, { force: args.includes("--force") }), null, 2));
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exit(1);
  }
}
