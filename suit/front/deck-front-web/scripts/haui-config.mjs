/**
 * Lector y escritor de `.haui-deck/config.yaml` sin dependencias.
 *
 * YAML admitido: mapas anidados por sangría de 2 espacios, listas `- valor`, listas en línea `[a, b]`,
 * `[]`, `{}`, textos con o sin comillas, números, true/false, null y comentarios `#`.
 * No admite anclas, bloques `|`/`>`, listas de mapas ni mapas en línea con contenido.
 *
 * Esta es la copia original (deck-core-init). Las demás skills llevan una copia idéntica: `tests/config/sync.test.mjs` lo verifica.
 */
import fs from "node:fs";
import path from "node:path";

export const CONFIG_FILE = ".haui-deck/config.yaml";

export const PATH_KEYS = ["src", "core", "lib", "hooks", "components", "views", "store"];

const DEFAULT_ENDPOINT_DOCS = "docs/endpoints";

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?$/;
const PLAIN_UNSAFE = /^[\s\-?:,[\]{}#&*!|>'"%@`]|[:#]\s|\s$|:$/;
const RESERVED = /^(null|~|true|false|yes|no|on|off)$/i;

function fail(line, message) {
  throw new Error(`línea ${line}: ${message}`);
}

function stripComment(text) {
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === "\\" && quote === '"') i += 1;
      else if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      if (i === 0 || /[\s[,:]/.test(text[i - 1])) quote = char;
    } else if (char === "#" && (i === 0 || /\s/.test(text[i - 1]))) {
      return text.slice(0, i);
    }
  }
  return text;
}

function parseScalar(raw, line) {
  const text = raw.trim();
  if (text === "" || text === "~" || text === "null") return null;
  if (text === "true") return true;
  if (text === "false") return false;
  if (NUMBER.test(text)) return Number(text);
  if (text.startsWith('"')) {
    try {
      return JSON.parse(text);
    } catch {
      return fail(line, `texto entre comillas inválido: ${text}`);
    }
  }
  if (text.startsWith("'")) {
    if (!text.endsWith("'") || text.length < 2) fail(line, `texto entre comillas inválido: ${text}`);
    return text.slice(1, -1).replaceAll("''", "'");
  }
  if (/^[|>&*!]/.test(text)) fail(line, `no se admite la sintaxis YAML "${text[0]}"`);
  return text;
}

function splitFlow(inner, line) {
  const parts = [];
  let current = "";
  let quote = null;
  for (const char of inner) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
      current += char;
    } else if (char === ",") {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (quote) fail(line, "comillas sin cerrar en la lista");
  if (current.trim() !== "") parts.push(current);
  return parts;
}

function parseValue(raw, line) {
  const text = raw.trim();
  if (text === "{}") return {};
  if (text.startsWith("{")) fail(line, "no se admiten mapas en línea con contenido: usa sangría");
  if (text.startsWith("[")) {
    if (!text.endsWith("]")) fail(line, "lista en línea sin cerrar");
    return splitFlow(text.slice(1, -1), line).map((item) => parseScalar(item, line));
  }
  return parseScalar(text, line);
}

function tokenize(text) {
  const lines = [];
  text.split(/\r?\n/).forEach((row, index) => {
    const number = index + 1;
    if (/^\s*\t/.test(row)) fail(number, "usa espacios, no tabuladores");
    const content = stripComment(row);
    if (content.trim() === "") return;
    const indent = content.length - content.trimStart().length;
    lines.push({ indent, text: content.trim(), number });
  });
  return lines;
}

function findKeyEnd(text, number) {
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ":" && (i === text.length - 1 || text[i + 1] === " ")) {
      return i;
    }
  }
  return fail(number, `se esperaba "clave: valor" y hay "${text}"`);
}

function parseBlock(lines, start, indent) {
  if (lines[start].text.startsWith("- ") || lines[start].text === "-") return parseList(lines, start, indent);
  return parseMap(lines, start, indent);
}

function parseList(lines, start, indent) {
  const items = [];
  let index = start;
  while (index < lines.length && lines[index].indent === indent && (lines[index].text.startsWith("- ") || lines[index].text === "-")) {
    const line = lines[index];
    const rest = line.text.slice(1).trim();
    if (rest !== "" && /^[^"'[{].*:(\s|$)/.test(rest)) fail(line.number, "no se admiten listas de mapas");
    items.push(parseValue(rest, line.number));
    index += 1;
  }
  return { value: items, next: index };
}

function parseMap(lines, start, indent) {
  const map = {};
  let index = start;
  while (index < lines.length && lines[index].indent === indent) {
    const line = lines[index];
    if (line.text.startsWith("- ")) fail(line.number, "una lista no puede mezclarse con claves");
    const end = findKeyEnd(line.text, line.number);
    const key = parseScalar(line.text.slice(0, end), line.number);
    if (typeof key !== "string") fail(line.number, "la clave debe ser un texto");
    if (Object.hasOwn(map, key)) fail(line.number, `la clave "${key}" está repetida`);
    const rest = line.text.slice(end + 1).trim();
    index += 1;
    if (rest !== "") {
      map[key] = parseValue(rest, line.number);
      continue;
    }
    const child = lines[index];
    const isSibling = child && child.indent === indent && child.text.startsWith("- ");
    if (child && (child.indent > indent || isSibling)) {
      const parsed = parseBlock(lines, index, child.indent);
      map[key] = parsed.value;
      index = parsed.next;
    } else {
      map[key] = null;
    }
  }
  if (index < lines.length && lines[index].indent > indent) fail(lines[index].number, "sangría inesperada");
  return { value: map, next: index };
}

export function parseYaml(text) {
  const lines = tokenize(text);
  if (!lines.length) return {};
  if (lines[0].indent !== 0) fail(lines[0].number, "el documento debe empezar sin sangría");
  const { value, next } = parseBlock(lines, 0, 0);
  if (next < lines.length) fail(lines[next].number, "sangría inesperada");
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("la raíz debe ser un mapa");
  return value;
}

function formatScalar(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean" || typeof value === "number") return String(value);
  if (typeof value !== "string") throw new Error(`valor no admitido en YAML: ${typeof value}`);
  const plain = value !== "" && !PLAIN_UNSAFE.test(value) && !RESERVED.test(value) && !NUMBER.test(value) && !value.includes("\n");
  if (plain) return value;
  return JSON.stringify(value);
}

function formatKey(key) {
  const plain = /^[A-Za-z_][\w.-]*$/.test(key) && !RESERVED.test(key);
  if (plain) return key;
  return JSON.stringify(key);
}

function emit(value, indent, out) {
  const pad = " ".repeat(indent);
  for (const [key, item] of Object.entries(value)) {
    const name = formatKey(key);
    if (Array.isArray(item)) {
      if (!item.length) out.push(`${pad}${name}: []`);
      else {
        out.push(`${pad}${name}:`);
        item.forEach((entry) => {
          if (typeof entry === "object" && entry !== null) throw new Error("no se admiten listas de objetos en YAML");
          out.push(`${pad}  - ${formatScalar(entry)}`);
        });
      }
    } else if (typeof item === "object" && item !== null) {
      if (!Object.keys(item).length) out.push(`${pad}${name}: {}`);
      else {
        out.push(`${pad}${name}:`);
        emit(item, indent + 2, out);
      }
    } else {
      out.push(`${pad}${name}: ${formatScalar(item)}`);
    }
  }
}

export function stringifyYaml(value) {
  const out = [];
  emit(value, 0, out);
  return `${out.join("\n")}\n`;
}

export function configPath(root) {
  return path.join(root, CONFIG_FILE);
}

export function readConfig(root) {
  const file = configPath(root);
  if (!fs.existsSync(file)) return {};
  try {
    return parseYaml(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${CONFIG_FILE} no es YAML válido (${error.message}): corrígelo o ejecuta /deck-core-init`);
  }
}

/**
 * Ruta segura escrita a mano en el config: relativa a la raíz y sin `..`.
 * @throws {Error} si es absoluta o sale de la raíz.
 */
export function assertRelativePath(label, value) {
  if (path.posix.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
    throw new Error(`${label} "${value}" debe ser relativa a la raíz del proyecto: corrígela en ${CONFIG_FILE}`);
  }
  if (value.split(/[\\/]/).includes("..")) {
    throw new Error(`${label} "${value}" no puede salir de la raíz del proyecto (..): corrígela en ${CONFIG_FILE}`);
  }
  return value;
}

/**
 * Confirma que `target` queda dentro de `root` también tras seguir enlaces simbólicos: resuelve con `realpath` el ancestro
 * existente más profundo (y el propio destino si existe, incluso un enlace a un archivo) y exige que esté dentro de `realpath(root)`.
 * Un destino ya dentro del proyecto es válido aunque pase por un enlace; uno que sale (o un enlace roto) se rechaza.
 * @throws {Error} si la ruta real queda fuera de la raíz.
 */
export function assertRealInside(root, target, label = "la ruta") {
  const realRoot = fs.realpathSync(path.resolve(root));
  let probe = path.resolve(target);
  for (;;) {
    try {
      fs.lstatSync(probe);
      break;
    } catch {
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
  }
  let real;
  try {
    real = fs.realpathSync(probe);
  } catch {
    throw new Error(`${label} pasa por un enlace simbólico roto (${probe}): no se escribe ni se lee a través de él`);
  }
  const rel = path.relative(realRoot, real);
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error(`${label} sale del proyecto por un enlace simbólico (${real}): no se escribe ni se lee fuera de ${realRoot}`);
  }
  return target;
}

function ancestors(start) {
  const dirs = [];
  let dir = path.resolve(start);
  for (;;) {
    dirs.push(dir);
    const parent = path.dirname(dir);
    if (parent === dir) return dirs;
    dir = parent;
  }
}

function hasFile(dir, name) {
  return fs.existsSync(path.join(dir, name));
}

function isWorkspaceRoot(dir) {
  if (hasFile(dir, "turbo.json") || hasFile(dir, "pnpm-workspace.yaml")) return true;
  try {
    if (readConfig(dir).workspace) return true;
    return Boolean(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).workspaces);
  } catch {
    return false;
  }
}

/**
 * Raíz del proyecto. `CLAUDE_PROJECT_DIR` manda; si no, sube buscando `.haui-deck` (antes el que tiene `config.yaml`) y se detiene en el primer directorio con `.git` o `turbo.json`.
 * Un `.haui-deck` más arriba que el `package.json` más cercano solo se acepta si ese ancestro es raíz de un workspace: así un proyecto nuevo nunca escribe en un ancestro ajeno.
 * Sin `.haui-deck`, la raíz es la del Turborepo, si no el directorio con `package.json` más cercano, si no el del `.git` y si no `start`.
 */
export function resolveRoot(start = process.cwd()) {
  if (process.env.CLAUDE_PROJECT_DIR) return path.resolve(process.env.CLAUDE_PROJECT_DIR);
  const dirs = ancestors(start);
  const stop = dirs.findIndex((dir) => hasFile(dir, ".git") || hasFile(dir, "turbo.json"));
  const scope = stop === -1 ? dirs : dirs.slice(0, stop + 1);
  const pkg = scope.findIndex((dir) => hasFile(dir, "package.json"));
  const withConfig = scope.findIndex((dir) => hasFile(dir, CONFIG_FILE));
  const deck = withConfig === -1 ? scope.findIndex((dir) => hasFile(dir, ".haui-deck")) : withConfig;
  if (deck !== -1 && (pkg === -1 || deck <= pkg || isWorkspaceRoot(scope[deck]))) return scope[deck];
  if (stop !== -1 && hasFile(dirs[stop], "turbo.json")) return dirs[stop];
  if (pkg !== -1) return scope[pkg];
  if (stop !== -1) return dirs[stop];
  return dirs[0];
}

export const APPROVE_GUIDE = "ejecuta /deck-core-init y, tras revisar las rutas, /deck-core-init approve";
export const APPROVE_REVIEW = "revisa las rutas y ejecuta /deck-core-init approve";

export function requireApprovedPaths(root) {
  const config = readConfig(root);
  const paths = config.paths;
  if (!paths || typeof paths !== "object") {
    throw new Error(`Falta ${CONFIG_FILE} o su bloque "paths": ${APPROVE_GUIDE}`);
  }
  if (paths.approved !== true) {
    const shown = PATH_KEYS.filter((key) => paths[key]).map((key) => `${key}: ${paths[key]}`).join(", ");
    throw new Error(`Las rutas de ${CONFIG_FILE} aún no están aprobadas (${shown}). Revísalas y cambia "paths.approved" a true, o ${APPROVE_REVIEW}`);
  }
  const missing = PATH_KEYS.filter((key) => typeof paths[key] !== "string" || paths[key] === "");
  if (missing.length) throw new Error(`Faltan rutas en ${CONFIG_FILE} (paths): ${missing.join(", ")}`);
  PATH_KEYS.forEach((key) => assertRelativePath(`paths.${key}`, paths[key]));
  return paths;
}

/**
 * Exige las rutas aprobadas del proyecto: `packages` en un Turborepo (hay `workspace`) y `paths` en una app normal.
 * @throws {Error} con la guía fija (`/deck-core-init` y luego `/deck-core-init approve`) si falta el config o no están aprobadas.
 */
export function requireApproved(root) {
  const config = readConfig(root);
  if (config.workspace && typeof config.workspace === "object") {
    if (config.packages?.approved !== true) {
      throw new Error(`Las rutas de ${CONFIG_FILE} aún no están aprobadas (packages). Revísalas y cambia "packages.approved" a true, o ${APPROVE_REVIEW}`);
    }
    return config.packages;
  }
  return requireApprovedPaths(root);
}

/**
 * Se lanza cuando una app tiene su código fuera de `src/`: el código siempre va en `src/` y las skills no mueven archivos.
 */
export class SrcRequiredError extends Error {
  constructor(appRoot) {
    super(`La app "${appRoot}" no tiene src/ y el código siempre va en src/. Mueve app/ (o pages/) a src/app/ y el resto de carpetas de código dentro de src/, ajusta los alias del tsconfig (por ejemplo "@/*": ["./src/*"]) y vuelve a ejecutar la skill. La skill no mueve archivos.`);
    this.name = "SrcRequiredError";
  }
}

/**
 * Carpeta de código de una app, relativa a su raíz: siempre `src`.
 * @throws {SrcRequiredError} si la app tiene `app/` o `pages/` en su raíz y no tiene `src/`.
 */
export function appSrc(appRoot) {
  if (fs.existsSync(path.join(appRoot, "src"))) return "src";
  const outside = ["app", "pages"].some((name) => fs.existsSync(path.join(appRoot, name)));
  if (outside) throw new SrcRequiredError(appRoot);
  return "src";
}

/**
 * Se lanza cuando el config no tiene una ruta que una skill necesita.
 * La skill debe preguntar al usuario (`suggestion` es la propuesta) y guardar la respuesta con `ensure-haui-deck.mjs set`.
 */
export class MissingPathError extends Error {
  constructor(key, suggestion, section) {
    super(`Falta ${section}.${key} en ${CONFIG_FILE}: pregunta al usuario si "${suggestion}" es correcta y guárdala con "ensure-haui-deck.mjs set ${section}.${key} <ruta>"`);
    this.name = "MissingPathError";
    this.key = key;
    this.suggestion = suggestion;
  }
}

function appNames(apps) {
  return Object.keys(apps).join(", ") || "ninguna";
}

/**
 * Decide en qué app se trabaja. Sin `workspace` la app es la raíz.
 * Con `workspace`: gana `app`; si no, la app cuyo directorio contiene `cwd`; si no se puede decidir, lanza un error que lista las apps.
 * @returns {{ name: string | null, dir: string, root: string }} `root` es la ruta absoluta de la app.
 */
export function resolveApp(root, { cwd = process.cwd(), app } = {}) {
  const absRoot = path.resolve(root);
  const apps = readConfig(absRoot).workspace?.apps;
  if (!apps || typeof apps !== "object") return { name: null, dir: ".", root: absRoot };
  const found = (name) => {
    const appRoot = path.resolve(absRoot, apps[name]);
    assertRealInside(absRoot, appRoot, `workspace.apps.${name}`);
    return { name, dir: apps[name], root: appRoot };
  };
  for (const [name, dir] of Object.entries(apps)) {
    if (typeof dir !== "string" || dir.trim() === "") throw new Error(`workspace.apps.${name} debe ser una ruta (texto): corrígela en ${CONFIG_FILE}`);
    assertRelativePath(`workspace.apps.${name}`, dir);
  }
  if (app) {
    if (!Object.hasOwn(apps, app)) throw new Error(`La app "${app}" no está en workspace.apps de ${CONFIG_FILE} (apps: ${appNames(apps)})`);
    return found(app);
  }
  const relative = path.relative(absRoot, path.resolve(cwd));
  const inside = Object.keys(apps)
    .filter((name) => relative === apps[name] || relative.startsWith(`${apps[name]}${path.sep}`))
    .sort((a, b) => apps[b].length - apps[a].length);
  if (inside.length) return found(inside[0]);
  throw new Error(`No se sabe en qué app trabajar (apps: ${appNames(apps)}): indica --app <nombre> o ejecuta desde la carpeta de la app`);
}

/**
 * Ruta absoluta de `key`: de `packages` en un Turborepo (hay `workspace`) o de `paths` en una app normal.
 * Si `app` viene y hay `workspace`, debe existir en `workspace.apps`.
 * @throws {MissingPathError} si la clave no está en el config.
 */
export function requirePath(root, key, { app } = {}) {
  const absRoot = path.resolve(root);
  const config = readConfig(absRoot);
  const monorepo = Boolean(config.workspace && typeof config.workspace === "object");
  if (monorepo && app) resolveApp(absRoot, { app });
  const section = monorepo ? "packages" : "paths";
  const value = config[section]?.[key];
  if (typeof value === "string" && value !== "") return path.resolve(absRoot, assertRelativePath(`${section}.${key}`, value));
  let suggestion = path.posix.join(config.paths?.src ?? "src", key);
  if (key === "src") suggestion = "src";
  if (key === "endpointDocs") suggestion = DEFAULT_ENDPOINT_DOCS;
  if (monorepo) suggestion = path.posix.join("packages", key);
  throw new MissingPathError(key, suggestion, section);
}

/**
 * Carpeta de las fichas de endpoints, relativa a la raíz: `docs.endpoints`, si no `paths.endpointDocs` (config antigua) y si no `docs/endpoints`.
 */
export function endpointDocs(root) {
  const config = readConfig(root);
  for (const value of [config.docs?.endpoints, config.paths?.endpointDocs]) {
    if (typeof value === "string" && value !== "") return value;
  }
  return DEFAULT_ENDPOINT_DOCS;
}
