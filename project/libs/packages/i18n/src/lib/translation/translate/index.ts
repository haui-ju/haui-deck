import { isPlainObject } from '@lib/isPlainObject';
import type { Dictionary, Part, PlainTranslator } from '@typings/i18n.type';

const RULE_LIKE = /^[<>=!]/;
const RULE_PATTERN = /^(<=|>=|!=|=|<|>)(-?\d+(?:\.\d+)?)$/;
const PLACEHOLDER = /\{(\w+)\}/g;

type Segment = string | { readonly name: string };

type InvalidRule = (key: string, caseKey: string) => void;

interface ParsedCase {
  readonly key: string;
  readonly text: string;
  readonly operator?: string;
  readonly limit?: number;
}

const RULES: Record<string, (value: number, limit: number) => boolean> = {
  '=': (value, limit) => value === limit,
  '!=': (value, limit) => value !== limit,
  '<': (value, limit) => value < limit,
  '<=': (value, limit) => value <= limit,
  '>': (value, limit) => value > limit,
  '>=': (value, limit) => value >= limit,
};

const COMPILED = new Map<string, readonly Segment[]>();
const PARSED = new WeakMap<object, readonly ParsedCase[]>();
const PLURALS = new Map<string, Intl.PluralRules | null>();

/**
 * Traducción pura de un diccionario: inserción de valores, selección por valor, reglas numéricas y categorías de plural.
 *
 * Nunca lanza: una entrada que no es texto ni un objeto de casos, un caso que no es texto o una variable que no se puede convertir a texto devuelve la clave y avisa a `onMissing`. Solo se leen claves propias del diccionario. Solo se usan parámetros propios del objeto (`{constructor}` o `{__proto__}` quedan vacíos). Una variable ausente, `undefined` o `null` se pinta vacía; `0` y el texto vacío se pintan tal cual. Si la clave no existe devuelve la clave y avisa a `onMissing(key)` cuando se pasa (no cambia el resultado).
 *
 * Con un número, una selección prueba en este orden: las reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`) y las claves exactas en el orden escrito, la categoría de `Intl.PluralRules` del idioma (`zero`, `one`, `two`, `few`, `many`) y `other`. Con un argumento de texto no se usan categorías. Sin idioma no hay categorías. `Intl.PluralRules` se crea una vez por idioma.
 *
 * Una clave de caso que empieza como una regla (`<`, `>`, `=`, `!`) pero no lo es (`=>5`, `==3`) se trata como texto exacto y avisa una vez por entrada a `onInvalidRule(key, caseKey)` cuando se pasa.
 *
 * Cada texto se compila una vez a partes (texto y `{nombre}`) y las claves de reglas de cada entrada se analizan una vez; la salida es la misma que rellenar con un regex en cada llamada.
 *
 * @example
 * const t = Translate.translator<typeof es>(es, undefined, 'es');
 * t('welcome', { name: 'Ana' });
 */
export class Translate {
  static translator<D extends Dictionary>(
    dictionary: Dictionary,
    onMissing?: (key: string) => void,
    locale?: string,
    onInvalidRule?: InvalidRule
  ): PlainTranslator<D> {
    return ((key: string, arg?: unknown) =>
      Translate.translate(
        dictionary,
        key,
        arg,
        onMissing,
        locale,
        onInvalidRule
      )) as unknown as PlainTranslator<D>;
  }

  static parts(
    dictionary: Dictionary,
    key: string,
    arg?: unknown,
    onMissing?: (key: string) => void,
    locale?: string,
    onInvalidRule?: InvalidRule
  ): Part[] {
    try {
      const resolved = Translate.resolve(dictionary, key, arg, locale, onInvalidRule);
      if (resolved) return Translate.split(resolved.text, resolved.params);
    } catch {
      onMissing?.(key);
      return [key];
    }
    onMissing?.(key);
    return [key];
  }

  private static translate(
    dictionary: Dictionary,
    key: string,
    arg: unknown,
    onMissing?: (key: string) => void,
    locale?: string,
    onInvalidRule?: InvalidRule
  ): string {
    try {
      const resolved = Translate.resolve(dictionary, key, arg, locale, onInvalidRule);
      if (resolved) return Translate.fill(resolved.text, resolved.params);
    } catch {
      onMissing?.(key);
      return key;
    }
    onMissing?.(key);
    return key;
  }

  private static resolve(
    dictionary: Dictionary,
    key: string,
    arg: unknown,
    locale?: string,
    onInvalidRule?: InvalidRule
  ) {
    if (!Object.hasOwn(dictionary, key)) return undefined;
    const entry: unknown = dictionary[key];
    const params = Translate.paramsOf(arg);
    if (typeof entry === 'string') return { text: entry, params };
    if (!isPlainObject(entry)) return undefined;
    const selector = Translate.selectorOf(arg);
    const cases = Translate.cases(
      entry as { readonly [caseKey: string]: string },
      key,
      onInvalidRule
    );
    const text = Translate.pick(
      entry as { readonly [caseKey: string]: string },
      cases,
      selector,
      locale
    );
    if (typeof text !== 'string') return undefined;
    return { text, params: { ...params, value: selector } };
  }

  private static split(text: string, params: Record<string, unknown>): Part[] {
    return Translate.compile(text).map(segment => {
      if (typeof segment === 'string') return segment;
      return { name: segment.name, value: Translate.valueOf(params, segment.name) };
    });
  }

  private static compile(text: string): readonly Segment[] {
    const cached = COMPILED.get(text);
    if (cached) return cached;
    const segments: Segment[] = [];
    let last = 0;
    for (const match of text.matchAll(PLACEHOLDER)) {
      if (match.index > last) segments.push(text.slice(last, match.index));
      segments.push({ name: match[1] });
      last = match.index + match[0].length;
    }
    if (last < text.length) segments.push(text.slice(last));
    COMPILED.set(text, segments);
    return segments;
  }

  private static paramsOf(arg: unknown): Record<string, unknown> {
    if (typeof arg === 'object' && arg !== null) return arg as Record<string, unknown>;
    return {};
  }

  private static selectorOf(arg: unknown): unknown {
    if (typeof arg === 'object' && arg !== null) return (arg as { value?: unknown }).value;
    return arg;
  }

  private static pick(
    entry: { readonly [caseKey: string]: string },
    cases: readonly ParsedCase[],
    selector: unknown,
    locale?: string
  ): string | undefined {
    for (const item of cases) {
      if (Translate.matches(item, selector)) return item.text;
    }
    const category = Translate.categoryOf(selector, locale);
    if (category && Object.hasOwn(entry, category)) return entry[category];
    if (Object.hasOwn(entry, 'other')) return entry.other;
    return undefined;
  }

  private static cases(
    entry: { readonly [caseKey: string]: string },
    key: string,
    onInvalidRule?: InvalidRule
  ): readonly ParsedCase[] {
    const cached = PARSED.get(entry);
    if (cached) return cached;
    const parsed = Object.entries(entry).map(([caseKey, text]): ParsedCase => {
      const rule = RULE_PATTERN.exec(caseKey);
      if (rule) return { key: caseKey, text, operator: rule[1], limit: Number(rule[2]) };
      if (RULE_LIKE.test(caseKey)) onInvalidRule?.(key, caseKey);
      return { key: caseKey, text };
    });
    PARSED.set(entry, parsed);
    return parsed;
  }

  private static matches(item: ParsedCase, selector: unknown): boolean {
    if (item.key === 'other') return false;
    if (item.operator === undefined || item.limit === undefined)
      return String(selector) === item.key;
    return typeof selector === 'number' && RULES[item.operator](selector, item.limit);
  }

  private static categoryOf(selector: unknown, locale?: string): string | undefined {
    if (typeof selector !== 'number' || !locale) return undefined;
    return Translate.pluralsOf(locale)?.select(selector);
  }

  private static pluralsOf(locale: string): Intl.PluralRules | null {
    const cached = PLURALS.get(locale);
    if (cached !== undefined) return cached;
    let rules: Intl.PluralRules | null = null;
    try {
      rules = new Intl.PluralRules(locale);
    } catch {
      rules = null;
    }
    PLURALS.set(locale, rules);
    return rules;
  }

  private static valueOf(params: Record<string, unknown>, name: string): string {
    if (!Object.hasOwn(params, name)) return '';
    return String(params[name] ?? '');
  }

  private static fill(text: string, params: Record<string, unknown>): string {
    let out = '';
    for (const segment of Translate.compile(text)) {
      if (typeof segment === 'string') {
        out += segment;
        continue;
      }
      out += Translate.valueOf(params, segment.name);
    }
    return out;
  }
}
