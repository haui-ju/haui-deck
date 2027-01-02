#!/usr/bin/env node
/**
 * Mantiene los diccionarios i18n a partir del idioma por defecto. i18n se activa con <src>/i18n/config.ts:
 * de ahí se leen `locales` y `defaultLocale` (solo literales).
 *
 *   init [--locales es,en] [--default es] [--routing cookie|url] [--write-next-config]
 *                      crea config.ts, locale.map.ts y <src>/i18n-app/<default>.locale.ts sin pisar nada; corre antes de
 *                      validar el config. El tipo de app sale de package.json (next, o react con vite); en Next pide
 *                      --routing (cookie: como siempre; url: /es, /en, con proxy.ts y los pasos para app/[lang]) y
 *                      crea también actions/resolveLocale.ts y actions/saveLocale.ts (en modo url solo saveLocale:
 *                      el idioma sale de la URL y resolve no se usa). --next se conserva como sinónimo de --routing cookie.
 *                      Si ya hay config.ts y el modo o los idiomas pedidos difieren, devuelve `conflicts` y no escribe nada.
 *                      El código va siempre en src/: una app con app/ en su raíz y sin src/ se rechaza con el paso a seguir.
 *                      Sale con 1 si devuelve `conflicts`. En modo cookie, una app Next con `cacheComponents: true` en
 *                      next.config es un conflicto (la cookie se lee en cada petición y con Cache Components eso exige Suspense
 *                      alrededor del layout): las salidas son desactivarlo (`--write-next-config`, tras la aprobación del
 *                      usuario, escribe `cacheComponents: false`; init nunca edita next.config sin esa opción) o --routing url.
 *                      Crea siempre <src>/providers/I18nAppProvider.tsx (React y Next, sin broadcast) y sus pasos usan `@providers/*`.
 *   add-broadcast-channel
 *                      conecta la sincronía entre pestañas de @haui-ju/web (opción `broadcast`). En modo URL solo explica que no
 *                      cambia nada (sale con 0). Si no, valida en orden y se detiene en el primer paso que falta, con un texto fijo y
 *                      el comando exacto: (1) @haui-ju/web en el package.json de la app (/deck-core-add web), (2) la skill
 *                      deck-front-web instalada (en el proyecto o en ~/.claude/skills) y (3) <src>/web/broadcast-channel/config.ts
 *                      (/deck-front-web init broadcast-channel); sale con 1. Después, en Next (cookie) reescribe
 *                      <src>/providers/I18nAppProvider.tsx a la versión con broadcast solo si es la de `init` sin tocar (si no,
 *                      la rechaza mostrando las 4 ediciones a mano) y, en Vite, agrega el import y `broadcast: Broadcast,` al
 *                      createI18n de <src>/i18n/config.ts (o lo rechaza si no encuentra la llamada). Idempotente: repetirlo dice
 *                      que ya está conectado y no cambia nada. Los textos que ve el usuario están escritos aquí: la skill los muestra tal cual.
 *   check              valida el config y el estado (también que locale.map.ts tenga los idiomas de config.ts); sale con 1 y sin tocar nada si hay un error o ok es false
 *   status             JSON con lo pendiente por ámbito e idioma (claves nuevas o cambiadas, sobrantes, conflictos,
 *                      traducciones con valores perdidos, `retranslate`: lo que `sync` retraduce sin preguntar =
 *                      traducciones que no coinciden con el lock (cambió el idioma por defecto o se editaron a mano), sin
 *                      entrada o inválidas, con el valor anterior), el estado de generated.ts y los idiomas huérfanos
 *   adopt              crea en el lock las claves de `retranslate` sin traducir ni tocar los idiomas
 *                      (toma la traducción actual como al día)
 *   tidy               limpia sin preguntar: borra los idiomas que ya no están en `locales`, deja el idioma por defecto
 *                      como diccionario propio si venía generado (cambio de defaultLocale), migra el lock global viejo,
 *                      rehace .haui-deck/i18n/ (un lock por ámbito + index.json) y regenera generated.ts, los bundles y proxy.ts.
 *                      Antes de borrar un <idioma>.locale.ts lo copia a .haui-deck/i18n/removed/<fecha>/<misma ruta> (en un
 *                      Turborepo, .haui-deck/i18n/<app>/removed/…) y lo informa en `backedUp`; los bundles generados se borran sin copia
 *   generate           regenera <src>/i18n/generated.ts y un bundle por idioma no principal en <src>/i18n/bundles/ (determinista; no traduce)
 *                      y sincroniza <src>/i18n/locale.map.ts (agrega los idiomas que faltan con su nombre nativo y quita los que sobran; conserva las etiquetas editadas)
 *   apply <archivo>    escribe las traducciones (JSON { "<ámbito>": { "<idioma>": { clave: valor } } }), valida que
 *                      conserven los {valores} y las reglas, actualiza el lock y generated.ts. Solo acepta ámbitos que el propio script
 *                      descubre (carpetas de diccionarios bajo <src>/); valida toda la entrada antes de escribir y, si una escritura
 *                      falla, informa `written` y deja el lock al día de lo escrito
 *
 * Los diccionarios se leen como literales, sin ejecutar código (objetos, textos, comentarios, `as const`, `satisfies`); otra
 * cosa es un error con archivo y línea. Todo fallo del script sale como JSON (`ok: false`, `errors`, `nota`; `uso` si son argumentos).
 * `check` y `status` avisan (`warnings`) si falta @haui-ju/i18n en el package.json de la app, con /deck-core-add i18n.
 *
 * En un Turborepo (`workspace` en .haui-deck/config.yaml) todos los comandos trabajan sobre una app: `--app <nombre>` o el
 * directorio actual; los diccionarios y generated.ts son de la app y el lock va en .haui-deck/i18n/<app>/.
 *
 * Ninguna escritura sigue un enlace simbólico fuera de la app (o del proyecto en un Turborepo): se rechaza con un error JSON antes de escribir.
 * `locales`, `defaultLocale` y `routing` se leen solo del primer nivel de `createI18n({…})` (o `i18nConfig`); dos carpetas con el mismo prefijo de ámbito se rechazan.
 *
 * Todos los comandos validan primero el config: un idioma inexistente detiene todo antes de escribir.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG_FILE, appSrc, assertRelativePath, readConfig, requireApprovedPaths, resolveApp, resolveRoot } from "./haui-config.mjs";

export { resolveRoot };

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", ".claude", ".haui-deck", "docs"]);
const APP_DIR = "i18n-app";
const RULE_KEY = /^(<=|>=|!=|=|<|>)-?\d+(\.\d+)?$/;
const PLACEHOLDER = /\{(\w+)\}/g;
const HEADER = "// Generado por /deck-front-i18n. No modificar: sync lo sobrescribe desde el idioma por defecto.";

const sha = (value) => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** Hash corto de una clave en un idioma: cambia si cambia el valor por defecto o la traducción. */
const sig = (source, out) => sha([source, out]).slice(0, 8);

const CONFIG_TS = "i18n/config.ts";

/** Ruta dentro de la carpeta de código. */
const inSrc = (src, ...parts) => path.posix.join(src, ...parts);

/** Carpeta de código de la app: `paths.src` en una app normal y `src` en un Turborepo; rechaza una app con `app/` fuera de `src/`. */
function srcOf(ctx) {
  if (ctx.name) return appSrc(ctx.root);
  let src = "src";
  const configured = readConfig(ctx.configRoot).paths?.src;
  if (typeof configured === "string" && configured) src = assertRelativePath("paths.src", configured);
  if (src === "src") return appSrc(ctx.root);
  return src;
}

/**
 * Copia de `text` con los comentarios (y, con `strings: true`, el contenido de los textos) reemplazados por espacios:
 * conserva las posiciones y los saltos de línea, así lo que se busca ahí nunca sale de un comentario ni de un texto.
 */
export function maskCode(text, { strings = false } = {}) {
  let out = "";
  const blank = (chunk) => chunk.replace(/[^\n]/g, " ");
  for (let at = 0; at < text.length; ) {
    const char = text[at];
    const next = text[at + 1];
    if (char === "/" && next === "/") {
      const end = text.indexOf("\n", at);
      const stop = end === -1 ? text.length : end;
      out += blank(text.slice(at, stop));
      at = stop;
    } else if (char === "/" && next === "*") {
      const end = text.indexOf("*/", at + 2);
      const stop = end === -1 ? text.length : end + 2;
      out += blank(text.slice(at, stop));
      at = stop;
    } else if (char === "'" || char === '"' || char === "`") {
      const end = char === "`" ? templateEnd(text, at) : quotedEnd(text, at);
      const closed = end !== -1;
      const stop = closed ? end : text.length;
      const body = text.slice(at + 1, closed ? stop - 1 : stop);
      out += char + (strings ? blank(body) : body) + (closed ? char : "");
      at = stop;
    } else {
      out += char;
      at += 1;
    }
  }
  return out;
}

/** Índice justo después del texto '…' o "…" que empieza en `at` (un salto de línea lo corta: no cierra); -1 si no cierra. */
function quotedEnd(text, at) {
  const char = text[at];
  for (let end = at + 1; end < text.length; end += text[end] === "\\" ? 2 : 1) {
    if (text[end] === char) return end + 1;
    if (text[end] === "\n") return -1;
  }
  return -1;
}

/** Índice justo después de la plantilla `…` que empieza en `at`, con `${ … }` anidados (que pueden traer textos, plantillas y comentarios); -1 si no cierra. */
function templateEnd(text, at) {
  // Pila de contextos: "tpl" = dentro del texto de una plantilla; un número = dentro de un `${ … }` con esa cantidad de `{` abiertas.
  const stack = ["tpl"];
  for (let end = at + 1; end < text.length; ) {
    const char = text[end];
    const top = stack.length - 1;
    if (stack[top] === "tpl") {
      if (char === "\\") end += 2;
      else if (char === "`") {
        stack.pop();
        end += 1;
        if (!stack.length) return end;
      } else if (char === "$" && text[end + 1] === "{") {
        stack.push(0);
        end += 2;
      } else end += 1;
    } else if (char === "/" && text[end + 1] === "/") {
      const line = text.indexOf("\n", end);
      end = line === -1 ? text.length : line;
    } else if (char === "/" && text[end + 1] === "*") {
      const close = text.indexOf("*/", end + 2);
      end = close === -1 ? text.length : close + 2;
    } else if (char === "'" || char === '"') {
      const close = quotedEnd(text, end);
      end = close === -1 ? end + 1 : close;
    } else if (char === "`") {
      stack.push("tpl");
      end += 1;
    } else {
      if (char === "{") stack[top] += 1;
      else if (char === "}") {
        if (stack[top] === 0) stack.pop();
        else stack[top] -= 1;
      }
      end += 1;
    }
  }
  return -1;
}

const CONFIG_OBJECT_STARTS = [
  /\bcreateI18n(?:Proxy)?\s*\(\s*\{/,
  /\bi18nConfig\s*(?::[^=;]+)?=\s*\{/,
  /\bexport\s+(?:default|const\s+[\w$]+\s*(?::[^=;]+)?=)\s*\{/,
];

/**
 * Objeto de configuración de un config.ts o proxy.ts: el argumento de `createI18n({…})` / `createI18nProxy({…})` o, en Next, el objeto
 * de `i18nConfig`. Devuelve `clean` (sin comentarios) y `top` (misma longitud: solo se ven los `{` `,` y claves de su primer nivel;
 * todo lo anidado, los textos y lo que queda fuera del objeto son espacios), o null si no hay objeto.
 */
function configObject(text) {
  const masked = maskCode(text, { strings: true });
  let open = -1;
  for (const pattern of CONFIG_OBJECT_STARTS) {
    const found = pattern.exec(masked);
    if (found) {
      open = found.index + found[0].length - 1;
      break;
    }
  }
  if (open === -1) return null;
  let top = " ".repeat(open);
  let depth = 0;
  for (let at = open; at < masked.length; at += 1) {
    const char = masked[at];
    const opens = "{[(".includes(char);
    const closes = "}])".includes(char);
    if (closes) depth -= 1;
    top += char === "\n" ? "\n" : depth === 1 || (depth === 0 && closes) || (depth === 0 && opens) ? char : " ";
    if (opens) depth += 1;
    if (depth === 0) return { clean: maskCode(text), top: top + " ".repeat(masked.length - at - 1), open, close: at };
  }
  return null;
}

/** Posición del valor de la clave `name` en el primer nivel del objeto (justo después de los `:`); -1 si no está. */
function topKeyValue(object, name) {
  const found = new RegExp(`[{,]\\s*${name}\\s*:`).exec(object.top);
  return found ? found.index + found[0].length : -1;
}

/** `locales` y `defaultLocale` como literales, leídos solo del primer nivel del objeto de configuración; `spans` son sus posiciones en `text`. */
function readLiterals(text) {
  const none = { locales: null, defaultLocale: null, spans: {} };
  const object = configObject(text);
  if (!object) return none;
  const spans = {};
  let locales = null;
  let defaultLocale = null;
  const listAt = topKeyValue(object, "locales");
  if (listAt !== -1) {
    const list = /^(\s*)\[([^\]]*)\]/.exec(object.clean.slice(listAt));
    if (list) {
      const items = [...list[2].matchAll(/\s*(['"])([^'"]*)\1\s*(,|$)/g)];
      if (items.map((m) => m[0]).join("").length === list[2].length) locales = items.map((m) => m[2]);
      spans.locales = [listAt + list[1].length, listAt + list[0].length];
    }
  }
  const mainAt = topKeyValue(object, "defaultLocale");
  if (mainAt !== -1) {
    const literal = /^(\s*)(['"])([^'"]*)\2/.exec(object.clean.slice(mainAt));
    if (literal) {
      defaultLocale = literal[3];
      spans.defaultLocale = [mainAt + literal[1].length, mainAt + literal[0].length];
    }
  }
  return { locales, defaultLocale, spans };
}

export function validateLocales(locales, main, label = "") {
  const errors = [];
  if (!Array.isArray(locales) || !locales.length) errors.push(`${label}locales debe ser una lista con al menos un idioma`);
  else {
    const names = new Intl.DisplayNames(["en"], { type: "language" });
    const regions = new Intl.DisplayNames(["en"], { type: "region" });
    const seen = new Set();
    for (const code of locales) {
      if (seen.has(code)) errors.push(`el idioma "${code}" está repetido`);
      seen.add(code);
      errors.push(...localeErrors(code, names, regions));
    }
  }
  if (!main || !locales?.includes(main)) errors.push(`${label}defaultLocale ("${main}") debe estar en locales`);
  return errors;
}

export function validateConfig(root, src) {
  const file = path.join(root, src, CONFIG_TS);
  const rel = inSrc(src, CONFIG_TS);
  if (!fs.existsSync(file)) return { errors: [`${rel} no existe: i18n se activa con ese archivo (ejecuta /deck-front-i18n init)`] };
  const { locales, defaultLocale } = readLiterals(fs.readFileSync(file, "utf8"));
  const errors = [];
  if (!locales) errors.push(`${rel}: locales debe ser una lista de textos literales (p. ej. ['es', 'en'] as const)`);
  if (!defaultLocale) errors.push(`${rel}: defaultLocale debe ser un texto literal (p. ej. 'es')`);
  if (!errors.length) errors.push(...validateLocales(locales, defaultLocale));
  return { errors, locales, main: defaultLocale, src };
}

function localeErrors(code, names, regions) {
  if (typeof code !== "string" || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) {
    return [`"${code}" no es un código de idioma válido (usa por ejemplo "es", "en" o "pt-BR")`];
  }
  const [language, ...rest] = code.split("-");
  const region = rest.find((part) => /^[A-Za-z]{2}$/.test(part));
  const errors = [];
  if (names.of(language) === language) errors.push(`"${language}" (en "${code}") no es un idioma que exista`);
  const regionName = region && regions.of(region.toUpperCase());
  if (region && (regionName === region.toUpperCase() || regionName === "Unknown Region")) errors.push(`"${region}" (en "${code}") no es una región que exista`);
  return errors;
}

/** Error de un diccionario que no es un literal: nombra el archivo y la línea. */
class LiteralError extends Error {}

const IDENT_START = /^[\p{ID_Start}$_]$/u;
const IDENT_PART = /^[\p{ID_Continue}$\u200c\u200d]$/u;
/** Tope de anidación de un diccionario: más allá no es un diccionario de textos y la lectura recursiva se quedaría sin pila. */
const MAX_DEPTH = 200;
/** Carácter (punto de código completo) que empieza en `index`, o "" si no hay. */
const charAt = (text, index) => (index < text.length ? String.fromCodePoint(text.codePointAt(index)) : "");
const SIMPLE_ESCAPES = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", 0: "\0" };

/**
 * Lee el literal de un diccionario sin ejecutar nada: objetos, listas, textos ('…', "…" y `…` sin `${}`), números, booleanos y null,
 * con comas finales, comentarios y claves con o sin comillas. Acepta `import …;` al inicio, `export default`, y `as const` o `satisfies …` al final.
 */
export function parseLiteralModule(text, label = "archivo") {
  let at = 0;
  const lineAt = (index) => text.slice(0, index).split("\n").length;
  const fail = (message, index = at) => {
    throw new LiteralError(`${label}:${lineAt(index)}: ${message}`);
  };
  const skip = () => {
    for (;;) {
      while (at < text.length && /\s/.test(text[at])) at += 1;
      if (text.startsWith("//", at)) {
        const end = text.indexOf("\n", at);
        at = end === -1 ? text.length : end;
      } else if (text.startsWith("/*", at)) {
        const end = text.indexOf("*/", at + 2);
        if (end === -1) fail("comentario sin cerrar");
        at = end + 2;
      } else return;
    }
  };
  const word = (name) => text.startsWith(name, at) && !IDENT_PART.test(charAt(text, at + name.length));
  let depth = 0;
  const enter = () => {
    depth += 1;
    if (depth > MAX_DEPTH) fail(`el diccionario está anidado a más de ${MAX_DEPTH} niveles`);
  };
  const escape = () => {
    const char = text[at + 1];
    if (char === undefined) fail("texto sin cerrar");
    if (char in SIMPLE_ESCAPES && !(char === "0" && /\d/.test(text[at + 2] ?? ""))) {
      at += 2;
      return SIMPLE_ESCAPES[char];
    }
    if (char === "x") {
      const hex = text.slice(at + 2, at + 4);
      if (!/^[\da-fA-F]{2}$/.test(hex)) fail("escape \\x inválido");
      at += 4;
      return String.fromCharCode(parseInt(hex, 16));
    }
    if (char === "u") {
      const braced = /^\{([\da-fA-F]{1,6})\}/.exec(text.slice(at + 2));
      const fixed = /^[\da-fA-F]{4}/.exec(text.slice(at + 2));
      const code = braced ? parseInt(braced[1], 16) : fixed ? parseInt(fixed[0], 16) : null;
      if (code === null || code > 0x10ffff) fail("escape \\u inválido");
      at += 2 + (braced ? braced[0].length : 4);
      return String.fromCodePoint(code);
    }
    if (char === "\r" || char === "\n") {
      at += char === "\r" && text[at + 2] === "\n" ? 3 : 2;
      return "";
    }
    if (/\d/.test(char)) fail("escape numérico no permitido");
    at += 2;
    return char;
  };
  const string = () => {
    const quoteChar = text[at];
    const start = at;
    at += 1;
    let out = "";
    for (;;) {
      if (at >= text.length) fail("texto sin cerrar", start);
      const char = text[at];
      if (char === quoteChar) {
        at += 1;
        return out;
      }
      if (char === "\\") out += escape();
      else if (quoteChar === "`" && char === "$" && text[at + 1] === "{") fail("la plantilla con ${} no es un literal: usa un texto normal");
      else if (quoteChar !== "`" && (char === "\n" || char === "\r")) fail("texto sin cerrar", start);
      else {
        out += char;
        at += 1;
      }
    }
  };
  const key = () => {
    const char = text[at];
    if (char === "'" || char === '"') return string();
    if (char !== undefined && IDENT_START.test(charAt(text, at))) {
      const start = at;
      at += charAt(text, at).length;
      while (at < text.length && IDENT_PART.test(charAt(text, at))) at += charAt(text, at).length;
      return text.slice(start, at);
    }
    const number = /^\d+(\.\d+)?/.exec(text.slice(at));
    if (number) {
      at += number[0].length;
      return number[0];
    }
    return fail("clave no permitida (solo nombres, textos o números; sin [calculadas] ni ...spread)");
  };
  const object = () => {
    const out = Object.create(null);
    enter();
    at += 1;
    for (;;) {
      skip();
      if (text[at] === "}") {
        at += 1;
        depth -= 1;
        return out;
      }
      const keyAt = at;
      const name = key();
      if (name === "__proto__") fail('la clave "__proto__" no se admite: en JavaScript fija el prototipo del objeto y la clave se pierde; renómbrala', keyAt);
      skip();
      if (text[at] === "(" || (["get", "set", "async"].includes(name) && text[at] !== ":" && text[at] !== "," && text[at] !== "}")) {
        fail(`"${name}" parece un getter, un setter o un método: un diccionario solo admite clave: valor (textos y objetos de textos)`, keyAt);
      }
      if (text[at] === "," || text[at] === "}") fail(`la propiedad abreviada "${name}" no es un literal: escribe "${name}: valor"`, keyAt);
      if (text[at] !== ":") fail(`se esperaba ":" después de la clave "${name}"`);
      at += 1;
      skip();
      Object.defineProperty(out, name, { value: value(), enumerable: true, writable: true, configurable: true });
      skip();
      if (text[at] === ",") at += 1;
      else if (text[at] !== "}") fail('se esperaba "," o "}"');
    }
  };
  const list = () => {
    const out = [];
    enter();
    at += 1;
    for (;;) {
      skip();
      if (text[at] === "]") {
        at += 1;
        depth -= 1;
        return out;
      }
      out.push(value());
      skip();
      if (text[at] === ",") at += 1;
      else if (text[at] !== "]") fail('se esperaba "," o "]"');
    }
  };
  function value() {
    skip();
    const char = text[at];
    if (char === "{") return object();
    if (char === "[") return list();
    if (char === "'" || char === '"' || char === "`") return string();
    const number = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(at));
    if (number) {
      at += number[0].length;
      return Number(number[0]);
    }
    for (const [name, literal] of [["true", true], ["false", false], ["null", null]]) {
      if (word(name)) {
        at += name.length;
        return literal;
      }
    }
    return fail(char === undefined ? "el diccionario termina antes de tiempo" : "solo se aceptan literales (objetos, listas, textos, números, true, false, null); no se ejecuta código");
  }

  /** Cierre que corresponde a `(`, `[`, `{` o `<` en una expresión de tipo (con textos y comentarios dentro). */
  const balanced = () => {
    const closers = { "(": ")", "[": "]", "{": "}", "<": ">" };
    const stack = [];
    for (;;) {
      skip();
      const char = text[at];
      if (char === undefined) fail("la expresión de tipo no cierra");
      if (char === "'" || char === '"' || char === "`") {
        const quoteChar = char;
        at += 1;
        while (at < text.length && text[at] !== quoteChar) at += text[at] === "\\" ? 2 : 1;
        if (at >= text.length) fail("texto sin cerrar en la expresión de tipo");
        at += 1;
      } else if (char === "=" && text[at + 1] === ">") at += 2;
      else {
        if (char in closers) stack.push(closers[char]);
        else if (char === stack.at(-1)) stack.pop();
        else if (")]}".includes(char)) fail(`"${char}" inesperado en la expresión de tipo`);
        at += 1;
        if (!stack.length) return;
      }
    }
  };
  /** Expresión de tipo tras `satisfies`: nombres con `.`, `<…>`, `[…]`, `{…}`, `(…)`, textos y uniones `|` / `&`; termina donde ya no continúa. */
  const typeExpression = () => {
    for (;;) {
      skip();
      while (word("keyof") || word("typeof") || word("readonly")) {
        at += /^\w+/.exec(text.slice(at))[0].length;
        skip();
      }
      const char = text[at];
      if (char === "{" || char === "(" || char === "[") balanced();
      else if (char === "'" || char === '"' || char === "`") string();
      else if (char !== undefined && IDENT_START.test(charAt(text, at))) {
        for (;;) {
          at += charAt(text, at).length;
          while (at < text.length && IDENT_PART.test(charAt(text, at))) at += charAt(text, at).length;
          if (text[at] === "." && IDENT_START.test(charAt(text, at + 1))) at += 1;
          else break;
        }
      } else fail("se esperaba un tipo después de satisfies");
      for (;;) {
        if (text[at] === "<" || text[at] === "[") balanced();
        else break;
      }
      const before = at;
      skip();
      if (text[at] === "|" || text[at] === "&") at += 1;
      else {
        at = before;
        return;
      }
    }
  };

  skip();
  while (word("import")) {
    const end = text.indexOf(";", at);
    const line = text.indexOf("\n", at);
    const whole = end !== -1 && !/\bexport\b/.test(text.slice(at, end));
    const stop = whole ? end + 1 : line === -1 ? text.length : line;
    const statement = text.slice(at, stop);
    if (/^\s*import\s*[("'`]/.test(statement)) fail("import no permitido");
    at = stop;
    skip();
  }
  if (!word("export")) fail('se esperaba "export default"');
  at += "export".length;
  skip();
  if (!word("default")) fail('se esperaba "export default"');
  at += "default".length;
  const result = value();
  skip();
  if (word("as")) {
    at += 2;
    skip();
    if (!word("const")) fail('solo se acepta "as const"');
    at += 5;
    skip();
  }
  if (word("satisfies")) {
    at += "satisfies".length;
    typeExpression();
    skip();
  }
  if (text[at] === ";") at += 1;
  skip();
  if (at < text.length) fail("hay código después del diccionario");
  return result;
}

export function readLocaleFile(file) {
  const result = parseLiteralModule(fs.readFileSync(file, "utf8"), file);
  if (typeof result !== "object" || result === null || Array.isArray(result)) {
    throw new LiteralError(`${file}: el diccionario debe ser un objeto`);
  }
  for (const [key, value] of Object.entries(result)) {
    const valid = typeof value === "string" || (isPlain(value) && Object.values(value).every((text) => typeof text === "string"));
    if (!valid) throw new LiteralError(`${file}: "${key}" debe ser un texto o un objeto de textos (reglas de plural)`);
  }
  return result;
}

function walk(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else found.push(full);
  }
  return found;
}

export function findScopes(root, config) {
  const base = path.join(root, config.src);
  if (!fs.existsSync(base)) return [];
  return walk(base)
    .filter((file) => path.basename(file) === `${config.main}.locale.ts`)
    .map((file) => path.dirname(file))
    .filter((dir) => {
      const rel = path.relative(base, dir).split(path.sep).join("/");
      return rel === APP_DIR || (path.basename(dir) === "i18n" && rel !== "i18n");
    })
    .sort();
}

const camel = (name) => name.charAt(0).toLowerCase() + name.slice(1);

const SAFE_SEGMENT = /^[^\s'"`\\\x00-\x1f]+$/;

export function scopeInfo(root, config, dir) {
  const rel = path.relative(path.join(root, config.src), dir).split(path.sep).join("/");
  const segments = rel.split("/");
  const unsafe = segments.find((segment) => !SAFE_SEGMENT.test(segment));
  if (unsafe !== undefined) {
    throw new Error(`La carpeta "${unsafe}" (${inSrc(config.src, rel)}) no se puede importar de forma segura desde generated.ts: renómbrala sin espacios, comillas ni barras invertidas`);
  }
  if (rel === APP_DIR) return { dir, prefix: "", alias: `@${APP_DIR}` };
  const owner = segments.slice(0, -1);
  const component = owner.lastIndexOf("components");
  const prefix = component === -1 ? owner.slice(1).join(".") : camel(owner[owner.length - 1]);
  return { dir, prefix, alias: `@${segments[0]}/${segments.slice(1).join("/")}` };
}

/** Ámbitos con su prefijo; dos carpetas que dan el mismo prefijo romperían `generated.ts` (clave repetida), así que se rechazan nombrándolas. */
export function scopeInfos(root, config) {
  const infos = findScopes(root, config).map((dir) => scopeInfo(root, config, dir));
  const seen = new Map();
  for (const info of infos) {
    const other = seen.get(info.prefix);
    if (other) {
      const rel = (item) => inSrc(config.src, path.relative(path.join(root, config.src), item.dir).split(path.sep).join("/"));
      throw new Error(`Las carpetas ${rel(other)} y ${rel(info)} dan el mismo prefijo "${info.prefix}" en generated.ts: renombra una (el prefijo sale de la carpeta que contiene i18n/, y las subcarpetas se unen con puntos)`);
    }
    seen.set(info.prefix, info);
  }
  return infos;
}

const placeholders = (text) => [...new Set([...String(text).matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();

const PLURAL_CATEGORIES = ["zero", "one", "two", "few", "many"];
const isPluralKey = (key) => PLURAL_CATEGORIES.includes(key);
const CATEGORY_ORDER = [...PLURAL_CATEGORIES, "other"];

/** Categorías de plural de un idioma (`Intl.PluralRules`, con `other`); `null` si el idioma no es válido. */
export function pluralCategories(locale) {
  try {
    const found = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    return CATEGORY_ORDER.filter((category) => found.includes(category));
  } catch {
    return null;
  }
}

/** Claves que debe tener la traducción de una entrada: las del idioma por defecto y, si este usa categorías de plural, las del idioma destino. */
export function expectedKeys(mainValue, locale) {
  const keys = Object.keys(mainValue);
  if (!locale || !keys.some(isPluralKey)) return keys;
  const categories = pluralCategories(locale);
  if (!categories) return keys;
  const fixed = keys.filter((key) => !isPluralKey(key));
  return [...fixed, ...categories.filter((category) => !fixed.includes(category))];
}

/** Categorías de plural que una entrada del idioma por defecto exige en `locale` (vacío si no usa categorías). */
export function requiredCategories(mainValue, locale) {
  if (typeof mainValue === "string" || !Object.keys(mainValue).some(isPluralKey)) return [];
  return pluralCategories(locale) ?? [];
}

function categoryErrors(key, mainValue, rule, text) {
  if (typeof text !== "string") return [];
  const allowed = new Set(Object.values(mainValue).flatMap(placeholders));
  const extra = placeholders(text).filter((name) => !allowed.has(name));
  if (!extra.length) return [];
  return [`${key}.${rule}: solo puede usar los valores {${[...allowed].join("}, {")}}`];
}

export function shapeErrors(key, mainValue, value, locale) {
  if (typeof mainValue === "string") {
    if (typeof value !== "string") return [`${key}: debe ser un texto`];
    const want = placeholders(mainValue).join(",");
    return placeholders(value).join(",") === want ? [] : [`${key}: debe conservar los valores {${want.replaceAll(",", "}, {")}}`];
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [`${key}: debe ser un objeto con las mismas reglas`];
  const errors = [];
  const wantKeys = expectedKeys(mainValue, locale);
  if (Object.keys(value).sort().join("|") !== [...wantKeys].sort().join("|")) {
    errors.push(`${key}: debe tener las mismas reglas (${wantKeys.join(", ")})`);
  }
  for (const rule of Object.keys(value)) {
    if (isPluralKey(rule) && wantKeys.includes(rule)) errors.push(...categoryErrors(key, mainValue, rule, value[rule]));
    else if (typeof value[rule] === "string" && rule in mainValue) errors.push(...shapeErrors(`${key}.${rule}`, mainValue[rule], value[rule]));
  }
  return errors;
}

const lockDir = (root, config) => config.lockDir ?? path.join(root, ".haui-deck", "i18n");
const legacyLockPath = (root) => path.join(root, ".haui-deck", "i18n.lock.json");
const INDEX = "index.json";
const LOCK_SUFFIX = ".lock.json";

function lockName(scope) {
  const parts = scope.split("/").filter((part) => part !== "i18n");
  if (parts.at(-1) === APP_DIR) return "app";
  return parts.slice(-2).join("-").replace(/[^\w-]/g, "_") || "app";
}

/** Texto de un lock de ámbito: locales ordenados, una clave por línea. */
export function lockText(scope, locales) {
  const rows = Object.keys(locales).sort().map((locale) => {
    const keys = Object.entries(locales[locale]).map(([key, value]) => `      ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
    return `    ${JSON.stringify(locale)}: ${keys.length ? `{\n${keys.join(",\n")}\n    }` : "{}"}`;
  });
  return `{\n  "scope": ${JSON.stringify(scope)},\n  "locales": ${rows.length ? `{\n${rows.join(",\n")}\n  }` : "{}"}\n}\n`;
}

const indexText = (index) => {
  const rows = Object.keys(index).sort().map((scope) => `  ${JSON.stringify(scope)}: ${JSON.stringify(index[scope])}`);
  return rows.length ? `{\n${rows.join(",\n")}\n}\n` : "{}\n";
};

/** Locks por ámbito leídos de los archivos (el índice es solo una caché): { ámbito: { archivo, locales } }. */
function readLockFiles(root, config) {
  const found = Object.create(null);
  const dir = lockDir(root, config);
  if (!fs.existsSync(dir)) return found;
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(LOCK_SUFFIX)).sort()) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
      if (typeof data.scope === "string" && data.locales && typeof data.locales === "object") found[data.scope] = { name: name.slice(0, -LOCK_SUFFIX.length), locales: data.locales };
    } catch {
      continue;
    }
  }
  return found;
}

function readLock(root, config) {
  return Object.fromEntries(Object.entries(readLockFiles(root, config)).map(([scope, { locales }]) => [scope, locales]));
}

/** Carpetas dentro de las que se puede escribir: la raíz de la app y, en un Turborepo, la raíz del proyecto (ahí va el lock). */
const writeBases = (root, config) => [root, config?.guardRoot].filter(Boolean);

/** `true` si `target` (o su ancestro existente más profundo, o el destino de un enlace simbólico) cae dentro de `base`, resolviendo enlaces simbólicos. */
function realInside(base, target) {
  let realBase;
  try {
    realBase = fs.realpathSync(base);
  } catch {
    return false;
  }
  for (let probe = path.resolve(target); ; probe = path.dirname(probe)) {
    let exists = true;
    try {
      fs.lstatSync(probe);
    } catch {
      exists = false;
    }
    if (exists) {
      let real;
      try {
        real = fs.realpathSync(probe);
      } catch {
        return false;
      }
      const rel = path.relative(realBase, real);
      return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
    }
    if (path.dirname(probe) === probe) return false;
  }
}

/** Rechaza (lanza) una escritura que por un enlace simbólico saldría de la app o del proyecto. */
function guard(root, config, target) {
  if (writeBases(root, config).some((base) => realInside(base, target))) return;
  throw new Error(`Escritura rechazada: ${path.relative(root, target).split(path.sep).join("/") || target} sale del proyecto por un enlace simbólico; reemplázalo por una carpeta o un archivo normal`);
}

function safeMkdir(root, config, dir) {
  guard(root, config, dir);
  fs.mkdirSync(dir, { recursive: true });
}

function safeWrite(root, config, file, text) {
  guard(root, config, file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");
}

function safeRm(root, config, target, options = {}) {
  guard(root, config, path.dirname(target));
  fs.rmSync(target, options);
}

function writeFileIfChanged(root, config, file, text) {
  guard(root, config, file);
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === text) return;
  safeWrite(root, config, file, text);
}

/** Escribe un lock por ámbito y el índice; conserva los nombres ya asignados y borra los locks que sobran. */
function writeLock(root, config, lock) {
  const dir = lockDir(root, config);
  const existing = readLockFiles(root, config);
  const taken = new Set();
  const index = {};
  const scopes = Object.keys(lock).filter((scope) => Object.keys(lock[scope]).length).sort();
  for (const scope of scopes) {
    const keep = existing[scope]?.name;
    if (keep && !taken.has(keep)) {
      taken.add(keep);
      index[scope] = keep;
    }
  }
  for (const scope of scopes.filter((s) => !(s in index))) {
    const base = lockName(scope);
    let name = base;
    for (let n = 2; taken.has(name); n += 1) name = `${base}-${n}`;
    taken.add(name);
    index[scope] = name;
  }
  for (const scope of scopes) writeFileIfChanged(root, config, path.join(dir, `${index[scope]}${LOCK_SUFFIX}`), lockText(scope, lock[scope]));
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (name.endsWith(LOCK_SUFFIX) && !taken.has(name.slice(0, -LOCK_SUFFIX.length))) safeRm(root, config, path.join(dir, name));
    }
  }
  if (scopes.length || fs.existsSync(path.join(dir, INDEX))) writeFileIfChanged(root, config, path.join(dir, INDEX), indexText(index));
}

/** Valor propio de `object[key]`: una clave como `constructor` o `toString` no hereda nada de `Object.prototype`. */
const own = (object, key) => (object && Object.hasOwn(object, key) ? object[key] : undefined);

function addPlurals(item, key, value, locale) {
  const categories = requiredCategories(value, locale);
  if (categories.length) item.plurals[key] = categories;
}

export function status(root, config) {
  const lock = readLock(root, config);
  const report = [];
  for (const dir of findScopes(root, config)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    const mainDict = readLocaleFile(path.join(dir, `${config.main}.locale.ts`));
    for (const locale of config.locales.filter((l) => l !== config.main)) {
      const file = path.join(dir, `${locale}.locale.ts`);
      const current = fs.existsSync(file) ? readLocaleFile(file) : {};
      const entries = own(lock[scope], locale) ?? {};
      const item = { scope, locale, pending: Object.create(null), retranslate: Object.create(null), plurals: Object.create(null), removed: [], invalid: [] };
      for (const [key, value] of Object.entries(mainDict)) {
        const cur = current[key];
        const broken = cur !== undefined && shapeErrors(key, value, cur, locale).length > 0;
        if (cur === undefined || (broken && own(entries, key) === undefined)) item.pending[key] = value;
        else if (broken || own(entries, key) !== sig(value, cur)) item.retranslate[key] = { value, previous: cur };
        if (broken && !(key in item.pending)) item.invalid.push(key);
        if (key in item.pending || key in item.retranslate) addPlurals(item, key, value, locale);
      }
      item.removed = Object.keys(current).filter((key) => !(key in mainDict));
      report.push(item);
    }
  }
  return report;
}

const ESCAPES = [["\\", "\\\\"], ["'", "\\'"], ["\n", "\\n"], ["\r", "\\r"], ["\u2028", "\\u2028"], ["\u2029", "\\u2029"]];
const quote = (text) => `'${ESCAPES.reduce((out, [raw, escaped]) => out.replaceAll(raw, escaped), String(text))}'`;
const propName = (key) => (key === "__proto__" ? "['__proto__']" : /^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key));

function serialize(dict) {
  const lines = Object.entries(dict).map(([key, value]) => {
    if (typeof value === "string") return `  ${propName(key)}: ${quote(value)},`;
    const inner = Object.entries(value).map(([rule, text]) => `    ${propName(rule)}: ${quote(text)},`);
    return `  ${propName(key)}: {\n${inner.join("\n")}\n  },`;
  });
  return lines.join("\n");
}

const ident = (text) => text.replace(/\W/g, "_");
const GENERATED_HEADER = "// Generado por /deck-front-i18n. No modificar.";

/** Nombre de import único por ámbito: `foo-bar` y `foo_bar` dan el mismo identificador, el segundo lleva sufijo `_2`. */
function scopeNames(locale, scopes) {
  const taken = new Set();
  const names = new Map();
  for (const scope of scopes) {
    const base = `${ident(locale)}_${scope.prefix === "" ? "app" : ident(scope.prefix)}`;
    let name = base;
    for (let n = 2; taken.has(name); n += 1) name = `${base}_${n}`;
    taken.add(name);
    names.set(scope, name);
  }
  return names;
}
const sortedScopes = (root, config) => scopeInfos(root, config).sort((a, b) => a.prefix.localeCompare(b.prefix));

export function bundleText(root, config, locale) {
  const scopes = sortedScopes(root, config);
  const names = scopeNames(locale, scopes);
  const imports = scopes.map((scope) => ({ line: `import ${names.get(scope)} from ${quote(`${scope.alias}/${locale}.locale`)};`, key: scope.alias }));
  imports.sort((a, b) => a.key.localeCompare(b.key));
  const entries = scopes.map((scope) => `  ${propName(scope.prefix)}: ${names.get(scope)},`);
  return `${[GENERATED_HEADER, ...imports.map((i) => i.line)].join("\n")}\n\nexport default {\n${entries.join("\n")}\n};\n`;
}

export function generatedText(root, config) {
  const scopes = sortedScopes(root, config);
  const main = ident(config.main);
  const others = config.locales.filter((l) => l !== config.main);
  const names = scopeNames(config.main, scopes);
  const imports = scopes.map((scope) => ({ line: `import ${names.get(scope)} from ${quote(`${scope.alias}/${config.main}.locale`)};`, key: scope.alias }));
  imports.sort((a, b) => a.key.localeCompare(b.key));
  const head = [GENERATED_HEADER];
  if (others.length) head.push("import { loadScopes } from '@haui-ju/i18n';");
  head.push(...imports.map((i) => i.line));
  const entries = scopes.map((scope) => `  ${propName(scope.prefix)}: ${names.get(scope)},`);
  const mainBlock = `const ${main} = {\n${entries.join("\n")}\n};`;
  const loaderLines = others.map((locale) => `  ${propName(locale)}: () => import('./bundles/${locale}.bundle').then(module => loadScopes(module.default)),`);
  const mainKey = main === config.main ? `  ${main},` : `  ${propName(config.main)}: ${main},`;
  const loaders = `export const loaders = {\n${[mainKey, ...loaderLines].join("\n")}\n};`;
  const union = config.locales.map(quote).join(" | ");
  const register = `declare module '@haui-ju/i18n' {\n  interface Register {\n    scopes: typeof ${main};\n    locale: ${union};\n  }\n}`;
  return `${head.join("\n")}\n\n${mainBlock}\n\n${loaders}\n\n${register}\n`;
}

const generatedPath = (root, config) => path.join(root, config.src, "i18n/generated.ts");
const bundlesDir = (root, config) => path.join(root, config.src, "i18n/bundles");
const bundlePath = (root, config, locale) => path.join(bundlesDir(root, config), `${locale}.bundle.ts`);

function staleBundles(root, config) {
  const dir = bundlesDir(root, config);
  if (!fs.existsSync(dir)) return [];
  const wanted = new Set(config.locales.filter((l) => l !== config.main).map((l) => `${l}.bundle.ts`));
  return fs.readdirSync(dir).filter((name) => /\.bundle\.ts$/.test(name) && !wanted.has(name)).sort();
}

function fileState(file, text) {
  if (!fs.existsSync(file)) return "missing";
  return fs.readFileSync(file, "utf8") === text ? "ok" : "stale";
}

export function generatedState(root, config) {
  const states = [fileState(generatedPath(root, config), generatedText(root, config))];
  for (const locale of config.locales.filter((l) => l !== config.main)) {
    states.push(fileState(bundlePath(root, config, locale), bundleText(root, config, locale)));
  }
  if (staleBundles(root, config).length) states.push("stale");
  if (states[0] === "missing") return "missing";
  return states.every((state) => state === "ok") ? "ok" : "stale";
}

export function removeStaleBundles(root, config) {
  const deleted = [];
  for (const name of staleBundles(root, config)) {
    safeRm(root, config, path.join(bundlesDir(root, config), name));
    deleted.push(inSrc(config.src, "i18n/bundles", name));
  }
  return deleted;
}

const PROXY_FILE = "proxy.ts";

/** Ruta de `proxy.ts`: Next lo carga de `src/` porque el código siempre va ahí. */
const proxyRel = () => `src/${PROXY_FILE}`;
const proxyPath = (root) => path.join(root, proxyRel());
const otherProxyPath = (root) => path.join(root, PROXY_FILE);

/** Estado de `proxy.ts` frente a `config.ts`: null si no existe (modo cookie), `ok`, `stale` (idiomas distintos), `invalid` (no se pueden leer como literales) o `misplaced` (está donde Next no lo carga). */
export function proxyState(root, config) {
  const file = proxyPath(root);
  if (!fs.existsSync(file)) return fs.existsSync(otherProxyPath(root)) ? "misplaced" : null;
  const { locales, defaultLocale } = readLiterals(fs.readFileSync(file, "utf8"));
  if (!locales || !defaultLocale) return "invalid";
  const same = locales.join(",") === config.locales.join(",") && defaultLocale === config.main;
  if (same) return "ok";
  return "stale";
}

function writeProxy(root, config) {
  if (proxyState(root, config) !== "stale") return [];
  const file = proxyPath(root);
  const original = fs.readFileSync(file, "utf8");
  const { spans } = readLiterals(original);
  const edits = [
    [spans.locales, `[${config.locales.map(quote).join(", ")}]`],
    [spans.defaultLocale, quote(config.main)],
  ].filter(([span]) => span).sort((a, b) => b[0][0] - a[0][0]);
  let text = original;
  for (const [[from, to], value] of edits) text = `${text.slice(0, from)}${value}${text.slice(to)}`;
  safeWrite(root, config, file, text);
  return [proxyRel()];
}

export function writeGenerated(root, config) {
  const written = [];
  const files = config.locales
    .filter((l) => l !== config.main)
    .map((locale) => ({ file: bundlePath(root, config, locale), text: bundleText(root, config, locale), rel: inSrc(config.src, "i18n/bundles", `${locale}.bundle.ts`) }));
  files.push({ file: generatedPath(root, config), text: generatedText(root, config), rel: inSrc(config.src, "i18n/generated.ts") });
  for (const { file } of files) guard(root, config, file);
  for (const { file, text, rel } of files) {
    if (fileState(file, text) === "ok") continue;
    safeWrite(root, config, file, text);
    written.push(rel);
  }
  removeStaleBundles(root, config);
  written.push(...writeProxy(root, config));
  written.push(...writeLocaleMap(root, config));
  return written;
}

export function scopeReport(root, config) {
  const orphans = [];
  for (const dir of findScopes(root, config)) {
    const scope = path.relative(root, dir).split(path.sep).join("/");
    for (const name of fs.readdirSync(dir)) {
      const locale = /^(.+)\.locale\.ts$/.exec(name)?.[1];
      if (locale && !config.locales.includes(locale)) orphans.push(`${scope}/${name}`);
    }
  }
  return { generated: generatedState(root, config), proxy: proxyState(root, config), localeMap: localeMapState(root, config), orphans };
}

const isPlain = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const NOTHING_WRITTEN = "No se escribió nada";

/**
 * Escribe las traducciones. Primero valida todo (estructura, ámbitos reales, idiomas, claves y formas) y solo si no hay errores escribe.
 * Si una escritura falla devuelve `ok: false` con `written` y deja en el lock lo que sí se escribió.
 */
export function apply(root, config, translations) {
  const fail = (errors) => ({ ok: false, errors, nota: NOTHING_WRITTEN });
  if (!isPlain(translations)) return fail(['El JSON debe ser un objeto { "<ámbito>": { "<idioma>": { clave: valor } } }']);
  const relOf = (dir) => path.relative(root, dir).split(path.sep).join("/");
  const known = findScopes(root, config).map(relOf);
  scopeInfos(root, config);
  const errors = [];
  const plan = [];
  const current = status(root, config);
  for (const [scope, locales] of Object.entries(translations)) {
    if (!known.includes(scope)) {
      errors.push(`${scope}: no es un ámbito de diccionarios (ámbitos: ${known.join(", ") || "ninguno"})`);
      continue;
    }
    if (!isPlain(locales)) {
      errors.push(`${scope}: debe ser un objeto { "<idioma>": { clave: valor } }`);
      continue;
    }
    const dir = path.join(root, scope);
    const mainDict = readLocaleFile(path.join(dir, `${config.main}.locale.ts`));
    for (const [locale, values] of Object.entries(locales)) {
      if (!config.locales.includes(locale) || locale === config.main) {
        errors.push(`${scope}: "${locale}" no es un idioma a generar`);
        continue;
      }
      if (!isPlain(values)) {
        errors.push(`${scope}/${locale}: debe ser un objeto { clave: valor }`);
        continue;
      }
      const item = current.find((c) => c.scope === scope && c.locale === locale);
      for (const key of Object.keys(item?.pending ?? {})) {
        if (!Object.hasOwn(values, key)) errors.push(`${scope}/${locale}: falta la traducción de "${key}"`);
      }
      for (const [key, value] of Object.entries(values)) {
        if (!(key in mainDict)) errors.push(`${scope}/${locale}: "${key}" no existe en ${config.main}`);
        else errors.push(...shapeErrors(`${scope}/${locale}.${key}`, mainDict[key], value, locale));
      }
      plan.push({ dir, scope, locale, values, mainDict, item });
    }
  }
  if (errors.length) return fail(errors);

  const writes = plan.map(({ dir, scope, locale, values, mainDict, item }) => {
    const file = path.join(dir, `${locale}.locale.ts`);
    const existing = fs.existsSync(file) ? readLocaleFile(file) : {};
    const next = Object.create(null);
    const lockNext = Object.create(null);
    for (const [key, value] of Object.entries(mainDict)) {
      const keep = key in existing && !Object.hasOwn(values, key) && !(item?.pending && key in item.pending);
      const out = keep ? existing[key] : (Object.hasOwn(values, key) ? values[key] : existing[key]);
      next[key] = out;
      const frozen = item?.retranslate[key] && !Object.hasOwn(values, key);
      if (!frozen) lockNext[key] = sig(value, out);
    }
    const text = `${HEADER}\nimport type { Translation } from '@haui-ju/i18n';\nimport type ${config.main} from './${config.main}.locale';\n\nexport default {\n${serialize(next)}\n} as const satisfies Translation<typeof ${config.main}>;\n`;
    return { file, text, scope, locale, lockNext, rel: relOf(file) };
  });

  preflight(root, config, writes.map((write) => write.file));
  const lock = readLock(root, config);
  const written = [];
  const problems = [];
  for (const write of writes) {
    try {
      safeWrite(root, config, write.file, write.text);
    } catch (error) {
      problems.push(`No se pudo escribir ${write.rel}: ${error.message}`);
      break;
    }
    (lock[write.scope] ??= {})[write.locale] = write.lockNext;
    written.push(write.rel);
  }
  for (const scope of Object.keys(lock)) {
    if (!fs.existsSync(path.join(root, scope, `${config.main}.locale.ts`))) delete lock[scope];
  }
  try {
    writeLock(root, config, lock);
  } catch (error) {
    problems.push(`No se pudo escribir el lock: ${error.message}`);
  }
  try {
    written.push(...writeGenerated(root, config));
  } catch (error) {
    problems.push(`No se pudo escribir generated.ts: ${error.message}`);
  }
  if (problems.length) {
    return { ok: false, errors: problems, written, nota: "No se deshizo nada: lo de `written` quedó escrito y con su lock al día; corrige el error y repite apply (las claves que faltan salen como pendientes)" };
  }
  return { ok: true, written };
}

/** Convierte el lock global anterior ({ámbito:{idioma:{clave:{src,out}}}}) a hashes cortos, conservando solo lo que estaba al día. */
function migrateLegacy(root, config, lock) {
  const file = legacyLockPath(root);
  if (!fs.existsSync(file)) return [];
  let old = {};
  try {
    old = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    old = {};
  }
  const migrated = [];
  for (const [scope, locales] of Object.entries(old)) {
    const mainFile = path.join(root, scope, `${config.main}.locale.ts`);
    if (!fs.existsSync(mainFile)) continue;
    const mainDict = readLocaleFile(mainFile);
    for (const [locale, entries] of Object.entries(locales)) {
      const localeFile = path.join(root, scope, `${locale}.locale.ts`);
      if (locale === config.main || !config.locales.includes(locale) || !fs.existsSync(localeFile) || lock[scope]?.[locale]) continue;
      const current = readLocaleFile(localeFile);
      const next = {};
      for (const [key, value] of Object.entries(mainDict)) {
        const entry = entries[key];
        if (entry && entry.out !== null && key in current && entry.src === sha(value) && entry.out === sha(current[key])) next[key] = sig(value, current[key]);
      }
      (lock[scope] ??= {})[locale] = next;
      migrated.push(`${scope}/${locale}`);
    }
  }
  safeRm(root, config, file);
  return migrated;
}

/** En un Turborepo, trae al lock de la raíz (.haui-deck/i18n/<app>/) los locks que quedaron dentro de la app (<app>/.haui-deck/i18n/). */
function migrateAppLocks(root, config, lock) {
  if (!config.lockDir) return [];
  const old = path.join(root, ".haui-deck", "i18n");
  if (!fs.existsSync(old) || path.resolve(old) === path.resolve(config.lockDir)) return [];
  const migrated = [];
  for (const [scope, { locales }] of Object.entries(readLockFiles(root, { lockDir: old }))) {
    for (const [locale, keys] of Object.entries(locales)) {
      if (lock[scope]?.[locale]) continue;
      (lock[scope] ??= {})[locale] = keys;
      migrated.push(`${scope}/${locale}`);
    }
  }
  guard(root, config, old);
  fs.rmSync(old, { recursive: true, force: true });
  if (!fs.readdirSync(path.join(root, ".haui-deck")).length) fs.rmdirSync(path.join(root, ".haui-deck"));
  return migrated;
}

/** Antes de escribir: ni el lock, ni `generated.ts`, ni los bundles, ni los archivos dados pueden salir del proyecto por un enlace simbólico. */
function preflight(root, config, files = []) {
  for (const target of [lockDir(root, config), generatedPath(root, config), bundlesDir(root, config), ...files]) guard(root, config, target);
}

export function tidy(root, config) {
  preflight(root, config);
  const rel = (file) => path.relative(root, file).split(path.sep).join("/");
  const deleted = [];
  const backedUp = [];
  const report = scopeReport(root, config);
  const backupRoot = path.join(lockDir(root, config), "removed", new Date().toISOString().replace(/[:.]/g, "-"));
  if (report.orphans.length) guard(root, config, backupRoot);
  for (const orphan of report.orphans) {
    const from = path.join(root, orphan);
    const to = path.join(backupRoot, orphan);
    guard(root, config, to);
    safeMkdir(root, config, path.dirname(to));
    fs.copyFileSync(from, to);
    safeRm(root, config, from);
    deleted.push(orphan);
    const shown = path.relative(root, to);
    backedUp.push({ file: orphan, backup: (shown.startsWith("..") ? to : shown).split(path.sep).join("/") });
  }
  deleted.push(...removeStaleBundles(root, config));
  const promoted = [];
  const lock = readLock(root, config);
  for (const dir of findScopes(root, config)) {
    const file = path.join(dir, `${config.main}.locale.ts`);
    if (fs.readFileSync(file, "utf8").startsWith("// Generado por /deck-front-i18n")) {
      safeWrite(root, config, file, `export default {\n${serialize(readLocaleFile(file))}\n} as const;\n`);
      promoted.push(rel(file));
    }
  }
  const migrated = migrateLegacy(root, config, lock);
  migrated.push(...migrateAppLocks(root, config, lock));
  const scopes = new Set(findScopes(root, config).map(rel));
  for (const [scope, locales] of Object.entries(lock)) {
    if (!scopes.has(scope)) {
      delete lock[scope];
      continue;
    }
    for (const locale of Object.keys(locales)) {
      if (locale === config.main || !config.locales.includes(locale)) delete locales[locale];
    }
  }
  writeLock(root, config, lock);
  const result = { deleted, promoted, migrated, written: writeGenerated(root, config) };
  if (backedUp.length) result.backedUp = backedUp;
  return result;
}

export function adopt(root, config) {
  const lock = readLock(root, config);
  const adopted = [];
  for (const item of status(root, config)) {
    const keys = Object.keys(item.retranslate);
    if (!keys.length) continue;
    const mainDict = readLocaleFile(path.join(root, item.scope, `${config.main}.locale.ts`));
    const current = readLocaleFile(path.join(root, item.scope, `${item.locale}.locale.ts`));
    const next = Object.assign(Object.create(null), lock[item.scope]?.[item.locale]);
    for (const key of keys) next[key] = sig(mainDict[key], current[key]);
    (lock[item.scope] ??= {})[item.locale] = Object.fromEntries(Object.keys(mainDict).filter((key) => Object.hasOwn(next, key)).map((key) => [key, next[key]]));
    adopted.push({ scope: item.scope, locale: item.locale, keys });
  }
  if (adopted.length) writeLock(root, config, lock);
  return { ok: true, adopted };
}

const viteTemplate = (config) => `import { createI18n } from '@haui-ju/i18n';
import { resolveLocale } from './actions/resolveLocale';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18n = createI18n({
  locales: [${config.locales.map(quote).join(", ")}] as const,
  defaultLocale: ${quote(config.main)},
  loaders,
  resolve: resolveLocale,
  resolveTimeout: 500,
  loadTimeout: 5_000,
  dev: true, // TODO: leer de tu entorno
  persist: { storage: 'cookie', save: saveLocale },
});
`;

const nextTemplate = (config) => `import type { NextConfig } from '@haui-ju/i18n/next';
import { resolveLocale } from './actions/resolveLocale';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: [${config.locales.map(quote).join(", ")}] as const,
  defaultLocale: ${quote(config.main)},
  loaders,
  resolve: resolveLocale,
  resolveTimeout: 500,
  dev: true, // TODO: leer de tu entorno
  persist: { storage: 'cookie', save: saveLocale },
} as const satisfies NextConfig;
`;

const urlTemplate = (config) => `import type { NextConfig } from '@haui-ju/i18n/next';
import { lang } from 'next/root-params';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: [${config.locales.map(quote).join(", ")}] as const,
  defaultLocale: ${quote(config.main)},
  loaders,
  dev: true, // TODO: leer de tu entorno
  persist: { storage: 'cookie', save: saveLocale },
  routing: { url: lang, param: 'lang' },
} as const satisfies NextConfig;
`;

/** Mismo valor que `i18nMatcher` de `@haui-ju/i18n/next/proxy`: el `matcher` de Next debe ser un literal, no se puede importar. */
export const PROXY_MATCHER = "/((?!_next|api|\\.well-known|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|avif|bmp|css|js|mjs|map|json|txt|xml|webmanifest|woff|woff2|ttf|otf|eot|mp3|mp4|webm|ogg|wav|pdf|zip|gz|wasm|html|htm|csv|rss|atom)$).*)";

const proxyTemplate = (config) => `import { createI18nProxy } from '@haui-ju/i18n/next/proxy';

export const proxy = createI18nProxy({
  locales: [${config.locales.map(quote).join(", ")}],
  defaultLocale: ${quote(config.main)},
  persist: 'cookie',
});

export const config = {
  matcher: ['${PROXY_MATCHER.replaceAll("\\", "\\\\")}'],
};
`;

const asset = (name) => fs.readFileSync(path.join(ASSETS, name), "utf8");

const PROVIDER_TEMPLATES = { vite: "I18nAppProvider.react.tsx.tmpl", cookie: "I18nAppProvider.next.tsx.tmpl", url: "I18nAppProvider.next.tsx.tmpl" };
const PROVIDER_BROADCAST_TEMPLATE = "I18nAppProvider.next.broadcast.tsx.tmpl";
const providerRel = (src) => inSrc(src, "providers/I18nAppProvider.tsx");

const CONFIG_TEMPLATES = { vite: viteTemplate, cookie: nextTemplate, url: urlTemplate };

const RESOLVE_VITE = `export async function resolveLocale(): Promise<string | undefined> {
  // TODO: leer el idioma del usuario en tu backend (la fuente de la verdad); recibe { signal } y pásalo a fetch
  return undefined;
}
`;

const SAVE_VITE = `import { LOCALE_MAP } from '@i18n/locale.map';

export async function saveLocale(locale: string): Promise<void> {
  if (!Object.hasOwn(LOCALE_MAP, locale)) throw new Error(\`Idioma no válido: \${locale}\`);
  // TODO: guardar el idioma del usuario en tu backend
}
`;

const RESOLVE_NEXT = `'use server';

export async function resolveLocale(): Promise<string | undefined> {
  // TODO: autenticar al usuario y leer su idioma en tu backend (la fuente de la verdad); el servidor la llama con { signal }
  return undefined;
}
`;

const SAVE_NEXT = `'use server';

import { LOCALE_MAP } from '@i18n/locale.map';

export async function saveLocale(locale: string): Promise<void> {
  if (!Object.hasOwn(LOCALE_MAP, locale)) throw new Error(\`Idioma no válido: \${locale}\`);
  // TODO: autenticar al usuario y guardar el idioma en tu backend
}
`;

/** Archivos de `<src>/i18n/actions/` por modo: React son funciones async; Next, server actions (`'use server'`). */
const ACTION_TEMPLATES = {
  vite: { resolveLocale: RESOLVE_VITE, saveLocale: SAVE_VITE },
  cookie: { resolveLocale: RESOLVE_NEXT, saveLocale: SAVE_NEXT },
  url: { saveLocale: SAVE_NEXT },
};

const label = (code) => {
  const name = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const mapLine = (code) => `  ${propName(code)}: { label: ${quote(label(code))}, lang: ${quote(code)}, dir: directionOf(${quote(code)}) },`;

const mapTemplate = (config) => `import { directionOf } from '@haui-ju/i18n';
import type { Direction, Locale } from '@haui-ju/i18n';

export const LOCALE_MAP: Record<Locale, { label: string; lang: string; dir: Direction }> = {
${config.locales.map(mapLine).join("\n")}
};
`;

const MAP_FILE = "i18n/locale.map.ts";
const MAP_BLOCK = /(const LOCALE_MAP\b[^=\n]*=\s*\{\n)([\s\S]*?)(\n\};)/;
const MAP_ENTRY = /^[ \t]*(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))[ \t]*:[ \t]*\{[\s\S]*?\},?[ \t]*$/gm;

/** Entradas de `LOCALE_MAP` en `locale.map.ts` (una por idioma, en una o varias líneas); `null` si el archivo no existe o no tiene el mapa. */
function readLocaleMap(root, config) {
  const file = path.join(root, inSrc(config.src, MAP_FILE));
  if (!fs.existsSync(file)) return null;
  const text = fs.readFileSync(file, "utf8");
  const block = MAP_BLOCK.exec(text);
  if (!block) return null;
  const entries = [...block[2].matchAll(MAP_ENTRY)].map((m) => ({ key: m[1] ?? m[2] ?? m[3], text: m[0] }));
  return { file, text, block, entries };
}

/** Estado de `locale.map.ts` frente a `config.ts`: null si no existe (o no tiene `LOCALE_MAP`), `ok` o `stale` (faltan o sobran idiomas). */
export function localeMapState(root, config) {
  const map = readLocaleMap(root, config);
  if (!map) return null;
  const keys = map.entries.map((entry) => entry.key);
  const missing = config.locales.filter((code) => !keys.includes(code));
  const extra = keys.filter((key) => !config.locales.includes(key));
  if (missing.length || extra.length) return "stale";
  return "ok";
}

/** Agrega a `locale.map.ts` los idiomas que faltan (nombre nativo, `lang`, `dir`) y quita los que sobran; conserva las entradas que ya estaban tal como se editaron. */
export function writeLocaleMap(root, config) {
  if (localeMapState(root, config) !== "stale") return [];
  const map = readLocaleMap(root, config);
  const kept = new Map(map.entries.map((entry) => [entry.key, entry.text.replace(/,?[ \t]*$/, ",")]));
  const body = config.locales.map((code) => kept.get(code) ?? mapLine(code)).join("\n");
  const { block } = map;
  const next = `${map.text.slice(0, block.index)}${block[1]}${body}${block[3]}${map.text.slice(block.index + block[0].length)}`;
  safeWrite(root, config, map.file, next);
  return [inSrc(config.src, MAP_FILE)];
}

/** Modo de un `config.ts` existente: `url` si trae `routing` en el primer nivel de su objeto de configuración, `vite` si usa `createI18n` y, si no, `cookie`. */
function modeOf(source) {
  const object = configObject(source);
  if (object && topKeyValue(object, "routing") !== -1) return "url";
  if (/\bcreateI18n\s*\(/.test(maskCode(source, { strings: true }))) return "vite";
  return "cookie";
}

/**
 * Diferencias entre lo pedido en `init` y el `config.ts` que ya existe. Solo se comparan las opciones que el usuario pidió (`explicit`).
 * @param {{ routing?: boolean, locales?: boolean, main?: boolean }} explicit
 * @returns {string[]} vacío si no hay `config.ts` o no difiere.
 */
export function initConflicts(root, config, mode, explicit = {}, app = undefined) {
  const file = path.join(root, inSrc(config.src, CONFIG_TS));
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, "utf8");
  const current = readLiterals(text);
  const conflicts = [];
  if (explicit.routing && modeOf(text) !== mode) {
    conflicts.push(`routing: config.ts está en modo ${modeOf(text)} y pediste ${mode}; cambiar de modo es un cambio a mano (o borra config.ts y repite init)`);
  }
  if (explicit.locales && current.locales && current.locales.join(",") !== config.locales.join(",")) {
    conflicts.push(`locales: config.ts tiene [${current.locales.join(", ")}] y pediste [${config.locales.join(", ")}]; edita config.ts y ejecuta /deck-front-i18n${appFlag(app)}`);
  }
  if (explicit.main && current.defaultLocale && current.defaultLocale !== config.main) {
    conflicts.push(`default: config.ts tiene "${current.defaultLocale}" y pediste "${config.main}"; edita config.ts y ejecuta /deck-front-i18n${appFlag(app)}`);
  }
  return conflicts;
}

const NEXT_CONFIGS = ["next.config.ts", "next.config.mts", "next.config.mjs", "next.config.js", "next.config.cjs"];
const CACHE_COMPONENTS_ON = /\bcacheComponents\s*:\s*true\b/;
const PARTIAL_PREFETCHING_ON = /\bpartialPrefetching\s*:\s*true\b/;

/** `next.config.*` de la app que activa `cacheComponents: true`; `null` si no hay o no lo activa. */
export function cacheComponentsFile(root) {
  const name = NEXT_CONFIGS.find((item) => fs.existsSync(path.join(root, item)));
  if (!name) return null;
  const text = maskCode(fs.readFileSync(path.join(root, name), "utf8"), { strings: true });
  if (CACHE_COMPONENTS_ON.test(text)) return name;
  return null;
}

/** Explicación y salidas cuando el modo cookie se pide en una app con `cacheComponents: true`. */
function cacheComponentsNotes(file) {
  return {
    conflict: `cacheComponents: ${file} tiene cacheComponents: true y el modo cookie no compila con él: lee la cookie en cada petición y con Cache Components eso exige Suspense alrededor de todo el layout`,
    exits: [
      `Salida 1: desactivar cacheComponents. En ${file} deja \`cacheComponents: false\` y quita también \`partialPrefetching\` (o ponlo en false): exige cacheComponents y \`next build\` falla con \`partialPrefetching requires cacheComponents to be enabled\`. O repite init con --write-next-config, que cambia las dos opciones, solo con la aprobación del usuario: init nunca edita ${file} sin esa opción`,
      "Salida 2: usar --routing url (compatible con cacheComponents: el idioma sale de la URL y no se lee ninguna cookie)",
    ],
  };
}

/**
 * `mode`: `vite` (React), `cookie` o `url` (Next). Con `conflicts` (ver `initConflicts`) no escribe nada.
 * `options.writeNextConfig` (solo tras la aprobación del usuario) cambia `cacheComponents: true` y `partialPrefetching: true` (que exige cacheComponents) a `false` en next.config para el modo cookie.
 * @returns {{ files: Record<string, string>, conflicts: string[], next: string[] }}
 */
export function init(root, config, mode, explicit = {}, options = {}) {
  const files = {
    [inSrc(config.src, "i18n/config.ts")]: CONFIG_TEMPLATES[mode](config),
    [inSrc(config.src, "i18n/locale.map.ts")]: mapTemplate(config),
    [inSrc(config.src, APP_DIR, `${config.main}.locale.ts`)]: "export default {} as const;\n",
  };
  for (const [name, text] of Object.entries(ACTION_TEMPLATES[mode])) files[inSrc(config.src, `i18n/actions/${name}.ts`)] = text;
  files[providerRel(config.src)] = asset(PROVIDER_TEMPLATES[mode]);
  if (mode === "url") files[proxyRel()] = proxyTemplate(config);
  const conflicts = initConflicts(root, config, mode, explicit, options.app);
  let cacheFile = null;
  if (mode === "cookie") cacheFile = cacheComponentsFile(root);
  const cacheBlocks = cacheFile !== null && !options.writeNextConfig;
  if (cacheBlocks) conflicts.push(cacheComponentsNotes(cacheFile).conflict);
  const result = {};
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(root, rel);
    if (fs.existsSync(file)) {
      result[rel] = "exists";
      continue;
    }
    if (conflicts.length) {
      result[rel] = "skipped";
      continue;
    }
    safeWrite(root, config, file, text);
    result[rel] = "created";
  }
  if (conflicts.length) {
    const next = ["No se escribió nada: resuelve los conflictos y repite init"];
    if (cacheBlocks) next.push(...cacheComponentsNotes(cacheFile).exits);
    return { files: result, conflicts, next };
  }
  if (cacheFile !== null) {
    const file = path.join(root, cacheFile);
    const edited = fs.readFileSync(file, "utf8").replace(CACHE_COMPONENTS_ON, "cacheComponents: false").replace(PARTIAL_PREFETCHING_ON, "partialPrefetching: false");
    safeWrite(root, config, file, edited);
    result[cacheFile] = "updated";
  }
  const steps = [];
  if (!(I18N_PACKAGE in appDependencies(root))) {
    steps.push(`Instala el paquete ${I18N_PACKAGE} con /deck-core-add i18n${appFlag(options.app)} (pide aprobación del usuario; necesita el .npmrc de GitHub Packages)`);
  }
  if (mode === "vite") {
    steps.push(viteAliasNote(root, config.src));
  } else {
    steps.push(
      `Declara los alias @i18n/* → ${inSrc(config.src, "i18n/*")} y @i18n-app/* → ${inSrc(config.src, `${APP_DIR}/*`)} en tsconfig y en el bundler`,
    );
    steps.push(PROVIDERS_ALIAS_NOTE(config.src));
  }
  steps.push(`Declara también el alias de cada carpeta con diccionarios, p. ej. @views/* → ${inSrc(config.src, "views/*")} (los imports de generated.ts lo usan)`);
  steps.push(...actionSteps(mode));
  if (mode === "vite") steps.push(...viteSteps(config));
  if (mode === "cookie") steps.push(...cookieSteps(root, config));
  if (mode === "url") steps.push(...urlSteps(root, config, options.app));
  steps.push(`Ejecuta /deck-front-i18n${appFlag(options.app)} (sync) para escribir generated.ts y traducir`);
  return { files: result, conflicts, next: steps };
}

/** tsconfig de la app Vite que incluye `src`: con un `tsconfig.json` de tipo solución (`files: []` + `references`) es el referenciado, no el raíz. */
export function viteTsconfigFile(root, src) {
  const read = (name) => {
    try {
      return fs.readFileSync(path.join(root, name), "utf8");
    } catch {
      return null;
    }
  };
  const text = read("tsconfig.json");
  if (text === null) return { file: "tsconfig.json", solution: false };
  const code = maskCode(text, { strings: false });
  if (!/"files"\s*:\s*\[\s*\]/.test(code) || !/"references"\s*:/.test(code)) return { file: "tsconfig.json", solution: false };
  const refs = [...code.matchAll(/"path"\s*:\s*"([^"]+)"/g)].map((m) => m[1].replace(/^\.\//, ""));
  const withSrc = refs.find((ref) => {
    const body = read(ref.endsWith(".json") ? ref : `${ref}/tsconfig.json`);
    return body !== null && new RegExp(`"include"\\s*:\\s*\\[[^\\]]*"${src}[/"*]`).test(body);
  });
  return { file: withSrc ?? "tsconfig.app.json", solution: true };
}

/** Nota fija de alias para React (Vite): el `tsconfig` correcto y el snippet exacto de `paths` y `resolve.alias`. */
function viteAliasNote(root, src) {
  const { file, solution } = viteTsconfigFile(root, src);
  const dirs = [["@i18n", "i18n"], ["@i18n-app", APP_DIR], ["@providers", "providers"]];
  const paths = dirs.map(([alias, dir]) => `      "${alias}/*": ["./${inSrc(src, dir)}/*"]`).join(",\n");
  const aliases = dirs.map(([alias, dir]) => `        '${alias}': fileURLToPath(new URL('./${inSrc(src, dir)}', import.meta.url))`).join(",\n");
  const where = solution ? `${file} (el tsconfig.json de esta app es de tipo solución: "files": [] y references, así que \`paths\` ahí no surte efecto y \`tsc -b\` falla con TS2307)` : file;
  return [
    `Declara los alias @i18n/*, @i18n-app/* y @providers/* en ${where} y en vite.config.ts (y en vitest si lo usas).`,
    `En ${file}, dentro de compilerOptions:`,
    `    "paths": {\n${paths}\n    }`,
    "En vite.config.ts (import { fileURLToPath } from 'node:url';):",
    `    resolve: {\n      alias: {\n${aliases},\n      },\n    }`,
  ].join("\n");
}

const PROVIDERS_ALIAS_NOTE = (src) => `Declara también el alias @providers/* → ${inSrc(src, "providers/*")} en tsconfig y en el bundler (y en vitest si lo usas): I18nAppProvider y quien lo importa lo usan`;

function actionSteps(mode) {
  if (mode === "url") {
    return ["Implementa los // TODO de i18n/actions/saveLocale.ts (server action): guarda el idioma en tu backend. El idioma sale de la URL, así que no hay resolveLocale; sin backend, deja el TODO y la cookie basta"];
  }
  return [
    "Implementa los // TODO de i18n/actions/resolveLocale.ts (lee el idioma del usuario en tu backend, la fuente de la verdad) y de i18n/actions/saveLocale.ts (lo guarda). Sin backend, déjalos como están: resolveLocale devuelve undefined, saveLocale no hace nada y el idioma vive en la cookie",
  ];
}

function viteSteps(config) {
  return [
    `En ${inSrc(config.src, "main.tsx")} renderiza \`<I18nAppProvider>\` (de '@providers/I18nAppProvider') alrededor de la app, en vez del \`I18nProvider\` de la librería`,
  ];
}

function cookieSteps(root, config) {
  let layout = "app/layout.tsx";
  if (fs.existsSync(path.join(root, config.src, "app"))) layout = inSrc(config.src, "app/layout.tsx");
  return [
    `En ${layout} usa \`const i18n = await loadI18n(i18nConfig);\` (loadI18n viene de '@haui-ju/i18n/next'), renderiza \`<html lang={i18n.locale} dir={i18n.dir}>\` y envuelve el contenido con \`<I18nAppProvider {...i18n}>\` (de '@providers/I18nAppProvider')`,
  ];
}

function urlSteps(root, config, app) {
  let appDir = "app";
  if (fs.existsSync(path.join(root, config.src, "app"))) appDir = inSrc(config.src, "app");
  return [
    `Mueve el contenido de ${appDir}/ a ${appDir}/[lang]/ (init no mueve tus archivos); el idioma llega en la URL (/${config.main}, ...)`,
    `En ${appDir}/[lang]/layout.tsx agrega \`export const generateStaticParams = () => localeParams(i18nConfig);\` (localeParams viene de '@haui-ju/i18n/next')`,
    `En ese layout usa \`const i18n = await loadI18n(i18nConfig);\`, renderiza \`<html lang={i18n.locale} dir={i18n.dir}>\` y envuelve el contenido con \`<I18nAppProvider {...i18n}>\` (de '@providers/I18nAppProvider')`,
    `${proxyRel()} repite los idiomas de config.ts (el proxy no puede importarlo): /deck-front-i18n${appFlag(app)} (sync) los mantiene iguales`,
  ];
}

const WEB_PACKAGE = "@haui-ju/web";
const WEB_SKILL = "deck-front-web";
const BROADCAST_IMPORT = "import { Broadcast } from '@haui-ju/web/broadcast-channel';";
const BROADCAST_IMPORT_PATTERN = /\bimport\b[^;'"]*['"]@haui-ju\/web\/broadcast-channel['"]/;
const BROADCAST_OPTION = /^[ \t]*broadcast[ \t]*:/m;

const URL_MODE_NOTE = "En modo URL no hay nada que conectar: cada pestaña sigue su URL (/es, /en), así que el idioma no se sincroniza entre pestañas y broadcast no cambia nada. No se modificó ningún archivo.";

const ALREADY_NOTE = "Ya conectado: i18n ya usa broadcast. No se modificó ningún archivo.";

/** ` --app <nombre>` cuando la app se resolvió en un Turborepo: todos los comandos de las guías lo llevan. */
const appFlag = (app) => (app ? ` --app ${app}` : "");

/** Pasos para sincronizar el idioma entre pestañas, en orden; el texto de cada uno es fijo. */
const BROADCAST_STEPS = [
  { key: "package", text: (app) => `/deck-core-add web${appFlag(app)} (instala el paquete @haui-ju/web)` },
  { key: "skill", text: () => "npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y (instala la skill deck-front-web)" },
  { key: "config", text: (app) => `/deck-front-web init broadcast-channel${appFlag(app)} (crea y carga la config de broadcast-channel)` },
];

const BROADCAST_MISSING = {
  package: () => `Falta el paquete ${WEB_PACKAGE} en esta app.`,
  skill: () => `Falta instalar la skill ${WEB_SKILL}.`,
  config: (src) => `Falta la config de broadcast-channel (${inSrc(src, "web/broadcast-channel/config.ts")}).`,
};

/** Guía fija: lo que falta y los pasos que quedan, con su comando exacto, y repetir el comando. */
function broadcastGuide(missing, ctx) {
  const left = BROADCAST_STEPS.slice(BROADCAST_STEPS.findIndex((step) => step.key === missing));
  return [
    `${BROADCAST_MISSING[missing](ctx.src)} Para sincronizar el idioma entre pestañas ejecuta, en orden:`,
    ...left.map((step, index) => `  ${index + 1}. ${step.text(ctx.name)}`),
    `Luego vuelve a ejecutar /deck-front-i18n add-broadcast-channel${appFlag(ctx.name)}.`,
  ];
}

const NEXT_MANUAL = (file) => [
  `${file} no es la versión de init (se editó a mano), así que no se reescribió. Haz estas 4 ediciones:`,
  "  1. Agrega 'use client'; como primera línea.",
  "  2. Agrega el import: import { Broadcast } from '@haui-ju/web/broadcast-channel';",
  "  3. Cambia el tipo a: type Props = Omit<ComponentProps<typeof I18nProvider>, 'broadcast'>;",
  "  4. Pasa la prop al provider: <I18nProvider {...props} broadcast={Broadcast} />",
];

const VITE_MANUAL = (file) => [
  `No se encontró la llamada createI18n({ ... }) en ${file} (o ya tiene una opción broadcast distinta), así que no se modificó. Haz estas 2 ediciones:`,
  `  1. Agrega el import: ${BROADCAST_IMPORT}`,
  "  2. Agrega la opción a createI18n: broadcast: Broadcast,",
];

const normalize = (text) => text.replaceAll("\r\n", "\n");

/** Salto de línea del archivo: CRLF si lo usa, si no LF. */
const eolOf = (text) => (text.includes("\r\n") ? "\r\n" : "\n");

/** `true` si los `{}`, `[]` y `()` del código (sin comentarios ni contenido de textos) están balanceados. */
function bracketsBalanced(text) {
  const masked = maskCode(text, { strings: true });
  const closers = { "{": "}", "[": "]", "(": ")" };
  const stack = [];
  for (const char of masked) {
    if (char in closers) stack.push(closers[char]);
    else if ("}])".includes(char) && stack.pop() !== char) return false;
  }
  return stack.length === 0;
}

/** Índice del `}` que cierra el objeto de `createI18n({ ... })` en `masked` (texto sin comentarios ni contenido de textos), o -1. */
function createI18nObjectEnd(masked) {
  const call = masked.search(/\bcreateI18n\s*\(\s*\{/);
  if (call === -1) return { open: -1, close: -1 };
  const open = masked.indexOf("{", call);
  let depth = 0;
  for (let at = open; at < masked.length; at += 1) {
    if (masked[at] === "{") depth += 1;
    else if (masked[at] === "}") {
      depth -= 1;
      if (depth === 0) return { open, close: at };
    }
  }
  return { open, close: -1 };
}

/** Agrega el import y la opción `broadcast` al `createI18n` de un config.ts de Vite; `null` si no se puede de forma segura. Ignora comentarios y textos al buscar. */
function connectViteConfig(text) {
  const noComments = maskCode(text);
  const masked = maskCode(text, { strings: true });
  const eol = eolOf(text);
  const hasOption = BROADCAST_OPTION.test(masked);
  const hasImport = BROADCAST_IMPORT_PATTERN.test(noComments);
  if (hasOption && hasImport) return { text, changed: false };
  if (hasOption || !bracketsBalanced(text)) return null;
  const { open, close } = createI18nObjectEnd(masked);
  if (close === -1) return null;
  const body = text.slice(open + 1, close);
  const indent = /\n([ \t]+)\S/.exec(body)?.[1] ?? "  ";
  const codeEnd = masked.slice(open + 1, close).trimEnd().length;
  let head = body.trimEnd();
  if (codeEnd > 0 && body[codeEnd - 1] !== ",") head = `${body.slice(0, codeEnd)},${body.slice(codeEnd).trimEnd()}`;
  const tail = body.slice(body.trimEnd().length);
  let next = `${text.slice(0, open + 1)}${head}${eol}${indent}broadcast: Broadcast,${tail}${text.slice(close)}`;
  if (!hasImport) {
    const imports = [...maskCode(next).matchAll(/^import\b[^;]*;[ \t]*(?=\r?$)/gm)];
    const last = imports.at(-1);
    if (last) {
      const end = last.index + last[0].length;
      next = `${next.slice(0, end)}${eol}${BROADCAST_IMPORT}${next.slice(end)}`;
    } else next = `${BROADCAST_IMPORT}${eol}${next}`;
  }
  const after = createI18nObjectEnd(maskCode(next, { strings: true }));
  if (!bracketsBalanced(next) || after.close === -1 || !BROADCAST_OPTION.test(maskCode(next, { strings: true }).slice(after.open, after.close))) return null;
  return { text: next, changed: true };
}

function skillInstalled(root) {
  const relative = path.join(".claude", "skills", WEB_SKILL, "SKILL.md");
  return [path.join(root, relative), path.join(os.homedir(), relative)].some((file) => fs.existsSync(file));
}

const failBroadcast = (payload) => {
  console.error(JSON.stringify({ ok: false, ...payload, nota: "No se modificó nada" }, null, 2));
  process.exit(1);
};

const printBroadcast = (ctx, type, mode, result) => console.log(JSON.stringify({ ok: true, app: ctx.name, type, routing: mode, ...result }, null, 2));

/** Configuración mínima para el guardián de escrituras: dónde vive el proyecto (la raíz de la app o, en un Turborepo, la del proyecto). */
const guardOf = (ctx) => ({ guardRoot: ctx.configRoot });

function connectNext(ctx, type) {
  const rel = providerRel(ctx.src);
  const file = path.join(ctx.root, rel);
  const connected = normalize(asset(PROVIDER_BROADCAST_TEMPLATE));
  if (!fs.existsSync(file)) {
    safeWrite(ctx.root, guardOf(ctx), file, connected);
    const note = "Se creó I18nAppProvider con broadcast: en app/layout.tsx usa <I18nAppProvider {...i18n}> (de '@providers/I18nAppProvider') en vez del I18nProvider de la librería.";
    return printBroadcast(ctx, type, "cookie", { status: "connected", files: { [rel]: "created" }, notes: [note] });
  }
  const current = normalize(fs.readFileSync(file, "utf8"));
  if (current === connected) return printBroadcast(ctx, type, "cookie", { status: "already", files: { [rel]: "same" }, notes: [ALREADY_NOTE] });
  if (current !== normalize(asset(PROVIDER_TEMPLATES.cookie))) failBroadcast({ errors: NEXT_MANUAL(rel), files: { [rel]: "exists" } });
  safeWrite(ctx.root, guardOf(ctx), file, connected.replaceAll("\n", eolOf(fs.readFileSync(file, "utf8"))));
  printBroadcast(ctx, type, "cookie", { status: "connected", files: { [rel]: "updated" }, notes: ["Conectado: I18nAppProvider ahora pasa broadcast a I18nProvider."] });
}

function connectVite(ctx, type) {
  const rel = inSrc(ctx.src, CONFIG_TS);
  const file = path.join(ctx.root, rel);
  const result = connectViteConfig(fs.readFileSync(file, "utf8"));
  if (!result) failBroadcast({ errors: VITE_MANUAL(rel), files: { [rel]: "exists" } });
  if (!result.changed) return printBroadcast(ctx, type, "vite", { status: "already", files: { [rel]: "same" }, notes: [ALREADY_NOTE] });
  safeWrite(ctx.root, guardOf(ctx), file, result.text);
  printBroadcast(ctx, type, "vite", { status: "connected", files: { [rel]: "updated" }, notes: ["Conectado: createI18n ahora recibe broadcast: Broadcast."] });
}

/** `add-broadcast-channel`: guía por los pasos que faltan y conecta `broadcast` (ver la cabecera). */
function runAddBroadcast(ctx) {
  approvedSrc(ctx);
  const configRel = inSrc(ctx.src, CONFIG_TS);
  const configFile = path.join(ctx.root, configRel);
  if (!fs.existsSync(configFile)) failBroadcast({ errors: [`${configRel} no existe: ejecuta /deck-front-i18n init${appFlag(ctx.name)} y vuelve a ejecutar /deck-front-i18n add-broadcast-channel${appFlag(ctx.name)}`] });
  const mode = modeOf(fs.readFileSync(configFile, "utf8"));
  const type = detectType(ctx.root);
  if (mode === "url") return printBroadcast(ctx, type, "url", { status: "url", files: {}, notes: [URL_MODE_NOTE] });
  if (!type) failBroadcast({ errors: ["No se detectó el tipo de app: su package.json debe tener next, o react y vite"] });
  if (!(WEB_PACKAGE in appDependencies(ctx.root))) failBroadcast({ errors: [`${WEB_PACKAGE} no está en el package.json de la app`], guide: broadcastGuide("package", ctx) });
  if (!skillInstalled(ctx.configRoot)) failBroadcast({ errors: [`La skill ${WEB_SKILL} no está instalada`], guide: broadcastGuide("skill", ctx) });
  if (!fs.existsSync(path.join(ctx.root, inSrc(ctx.src, "web/broadcast-channel/config.ts")))) {
    failBroadcast({ errors: [`Falta ${inSrc(ctx.src, "web/broadcast-channel/config.ts")}`], guide: broadcastGuide("config", ctx) });
  }
  if (type === "next") return connectNext(ctx, type);
  connectVite(ctx, type);
}

function option(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? null : (args[at + 1] ?? null);
}

const COMMANDS = ["init", "add-broadcast-channel", "check", "status", "generate", "adopt", "tidy", "apply"];
const VALUE_FLAGS = ["--app", "--locales", "--default", "--routing"];
const BOOLEAN_FLAGS = ["--write-next-config", "--next"];
const USAGE = "i18n.mjs check | status | generate | adopt | tidy | apply <archivo.json> | init [--locales es,en] [--default es] [--routing cookie|url] [--write-next-config] | add-broadcast-channel (todos: [--app <nombre>] en un Turborepo)";

/** Error de uso del script: sale como JSON con `uso`. */
class UsageError extends Error {}

/** Valida los argumentos: opciones conocidas, cada una con su valor; devuelve los argumentos sueltos. */
function parseArgs(args) {
  const positional = [];
  for (let at = 0; at < args.length; at += 1) {
    const arg = args[at];
    if (VALUE_FLAGS.includes(arg)) {
      const value = args[at + 1];
      if (value === undefined || value.startsWith("--")) throw new UsageError(`${arg} necesita un valor`);
      at += 1;
    } else if (arg.startsWith("--") && !BOOLEAN_FLAGS.includes(arg)) {
      throw new UsageError(`Opción desconocida: ${arg}`);
    } else if (!arg.startsWith("--")) positional.push(arg);
  }
  return positional;
}

function printFailure(error) {
  const payload = { ok: false, errors: [String(error?.message ?? error)] };
  if (error instanceof UsageError) payload.uso = USAGE;
  payload.nota = "El comando se detuvo con un error; corrígelo y repítelo (si dudas del estado, ejecuta check)";
  console.error(JSON.stringify(payload, null, 2));
}

/** package.json de la app: `null` si no existe o no es JSON; lanza si es JSON pero no un objeto (p. ej. `null`). */
function readPackage(root) {
  const file = path.join(root, "package.json");
  if (!fs.existsSync(file)) return null;
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
  if (!isPlain(pkg)) throw new Error("El package.json de la app debe ser un objeto JSON (tiene otro valor, p. ej. null): corrígelo");
  return pkg;
}

/** Dependencias (y devDependencies) del package.json de la app. */
function appDependencies(root) {
  const pkg = readPackage(root);
  return { ...(isPlain(pkg?.dependencies) ? pkg.dependencies : {}), ...(isPlain(pkg?.devDependencies) ? pkg.devDependencies : {}) };
}

/** Tipo de app según su package.json: `next`, `react` (con vite) o null. */
function detectType(root) {
  const deps = appDependencies(root);
  if ("next" in deps) return "next";
  if ("react" in deps && "vite" in deps) return "react";
  return null;
}

const I18N_PACKAGE = "@haui-ju/i18n";

/** Aviso fijo cuando la app no declara `@haui-ju/i18n`; lista vacía si lo tiene. */
function packageWarnings(ctx) {
  if (I18N_PACKAGE in appDependencies(ctx.root)) return [];
  return [`Falta el paquete ${I18N_PACKAGE} en el package.json de la app. Instálalo con /deck-core-add i18n${appFlag(ctx.name)} (pide aprobación antes de instalar).`];
}

/** Modo de init: `vite`, `cookie` o `url`. Lanza si no se puede decidir sin asumir. */
function initMode(type, args) {
  const routing = option(args, "--routing");
  if (routing !== null && !["cookie", "url"].includes(routing)) throw new Error(`--routing debe ser cookie o url (recibido: ${routing})`);
  const legacyNext = args.includes("--next");
  const kind = type ?? (legacyNext ? "next" : null);
  if (!kind) throw new Error("No se detectó el tipo de app: su package.json debe tener next, o react y vite");
  if (kind === "react") {
    if (legacyNext || routing === "url") throw new Error("--next y --routing url solo valen en una app Next; esta es React (Vite)");
    return "vite";
  }
  if (routing) return routing;
  if (legacyNext) return "cookie";
  throw new Error("La app es Next: elige el modo con --routing cookie (idioma por cookie) o --routing url (/es, /en); init no lo asume");
}

/**
 * Desde la raíz de un Turborepo sin `--app`, `haui-config` solo pide indicarla: aquí se completa con el comando exacto por app.
 * `args` sin valores de opciones tal cual se escribieron (`apply` conserva su archivo).
 */
function withAppCommands(build, command, args) {
  try {
    return build();
  } catch (error) {
    const apps = /\(apps: ([^)]+)\)/.exec(error.message)?.[1]?.split(",").map((name) => name.trim()).filter(Boolean);
    if (!apps?.length || !/No se sabe en qué app trabajar/.test(error.message)) throw error;
    const base = ["/deck-front-i18n", command === "sync" ? "" : command, ...args].filter(Boolean).join(" ");
    const lines = apps.map((name) => `  ${base} --app ${name}`);
    throw new Error(`${error.message}. Comandos exactos, uno por app:\n${lines.join("\n")}`);
  }
}

/** App sobre la que se trabaja: raíz de sus archivos, carpeta de locks y carpeta de código. */
function context(root, args) {
  const target = resolveApp(root, { app: option(args, "--app") ?? undefined });
  const ctx = { configRoot: root, root: target.root, name: target.name };
  ctx.lockDir = null;
  if (target.name) ctx.lockDir = path.join(root, ".haui-deck", "i18n", target.name);
  ctx.src = srcOf(ctx);
  return ctx;
}

/** `paths.src` aprobado (app normal) o `packages.approved` (Turborepo; cada app usa `src`). */
function approvedSrc(ctx) {
  if (!ctx.name) return requireApprovedPaths(ctx.configRoot).src;
  if (readConfig(ctx.configRoot).packages?.approved !== true) {
    throw new Error(`Las rutas de ${CONFIG_FILE} aún no están aprobadas (packages). Revísalas y cambia "packages.approved" a true, o ejecuta /deck-core-init approve`);
  }
  return ctx.src;
}

function runInit(ctx, args) {
  const src = approvedSrc(ctx);
  const locales = (option(args, "--locales") ?? "es,en").split(",").map((l) => l.trim());
  const main = option(args, "--default") ?? locales[0];
  const errors = validateLocales(locales, main, "--");
  if (errors.length) {
    console.error(JSON.stringify({ ok: false, errors, nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
  const mode = initMode(detectType(ctx.root), args);
  const explicit = { routing: option(args, "--routing") !== null || args.includes("--next"), locales: option(args, "--locales") !== null, main: option(args, "--default") !== null };
  const result = init(ctx.root, { locales, main, src, lockDir: ctx.lockDir, guardRoot: ctx.configRoot }, mode, explicit, { writeNextConfig: args.includes("--write-next-config"), app: ctx.name });
  console.log(JSON.stringify(ctx.name ? { app: ctx.name, ...result } : result, null, 2));
  if (result.conflicts.length) process.exit(1);
}

/** `check` y `status` no exigen rutas aprobadas, pero sí un bloque de rutas válido: un error real del config se informa tal cual. */
function assertPathsConfig(ctx) {
  if (ctx.name) return;
  try {
    requireApprovedPaths(ctx.configRoot);
  } catch (error) {
    if (!/aún no están aprobadas/.test(error.message)) throw error;
  }
}

function main(argv) {
  const [command, ...args] = argv;
  if (!COMMANDS.includes(command)) throw new UsageError(command ? `Comando desconocido: ${command}` : "Falta el comando");
  const positional = parseArgs(args);
  if (command === "apply" ? positional.length !== 1 : positional.length) {
    throw new UsageError(command === "apply" ? "apply necesita el archivo JSON con las traducciones" : `Argumento inesperado: ${positional[0]}`);
  }
  const ctx = withAppCommands(() => context(resolveRoot(), args), command, args);
  const root = ctx.root;
  if (command === "init") return runInit(ctx, args);
  if (command === "add-broadcast-channel") return runAddBroadcast(ctx);
  if (command === "check" || command === "status") assertPathsConfig(ctx);
  const validated = validateConfig(root, ctx.src);
  const { locales, main: mainLocale, src } = validated;
  const errors = validated.errors.map((error) => error.replace("(ejecuta /deck-front-i18n init)", `(ejecuta /deck-front-i18n init${appFlag(ctx.name)})`));
  if (errors.length) {
    console.error(JSON.stringify({ ok: false, errors, nota: "No se modificó nada" }, null, 2));
    process.exit(1);
  }
  const config = { locales, main: mainLocale, src, lockDir: ctx.lockDir, guardRoot: ctx.configRoot };
  const warnings = packageWarnings(ctx);
  const withWarnings = (payload) => (warnings.length ? { ...payload, warnings } : payload);
  if (command === "check") {
    const items = status(root, config);
    const outOfDate = items.filter((i) => Object.keys(i.pending).length || Object.keys(i.retranslate).length || i.removed.length);
    const { generated, proxy, localeMap, orphans } = scopeReport(root, config);
    const invalid = items.filter((i) => i.invalid.length).map((i) => ({ scope: i.scope, locale: i.locale, keys: i.invalid }));
    const failing = outOfDate.length > 0 || generated !== "ok" || localeMap === "stale" || proxy === "stale" || proxy === "invalid" || proxy === "misplaced";
    console.log(JSON.stringify(withWarnings({ ok: !failing, config, scopes: findScopes(root, config).length, outOfDate: outOfDate.length, invalid, generated, proxy, localeMap, orphans }), null, 2));
    process.exit(failing ? 1 : 0);
  }
  if (command === "status") return console.log(JSON.stringify(withWarnings({ config, items: status(root, config), ...scopeReport(root, config) }), null, 2));
  if (["generate", "apply", "adopt", "tidy"].includes(command)) approvedSrc(ctx);
  if (command === "tidy") return console.log(JSON.stringify(tidy(root, config), null, 2));
  if (command === "adopt") return console.log(JSON.stringify(adopt(root, config), null, 2));
  if (command === "generate") return console.log(JSON.stringify({ written: writeGenerated(root, config) }, null, 2));
  let input;
  try {
    input = JSON.parse(fs.readFileSync(positional[0], "utf8"));
  } catch (error) {
    throw new Error(`No se pudo leer ${positional[0]} como JSON (${error.message})`);
  }
  const result = apply(root, config, input);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    printFailure(err);
    process.exit(1);
  }
}
