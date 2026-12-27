import type { Dictionary, Part, PlainTranslator } from '../i18n/i18n.type';

const RULE_PATTERN = /^(<=|>=|=|<|>)(-?\d+(?:\.\d+)?)$/;
const PLACEHOLDER = /\{(\w+)\}/g;

const RULES: Record<string, (value: number, limit: number) => boolean> = {
  '=': (value, limit) => value === limit,
  '<': (value, limit) => value < limit,
  '<=': (value, limit) => value <= limit,
  '>': (value, limit) => value > limit,
  '>=': (value, limit) => value >= limit,
};

/**
 * Traducción pura de un diccionario: inserción de valores, selección por valor y reglas numéricas.
 *
 * Una variable ausente, `undefined` o `null` se pinta vacía; `0` y el texto vacío se pintan tal cual. Si la clave no existe devuelve la clave.
 *
 * @example
 * const t = Translate.translator<typeof es>(es);
 * t('welcome', { name: 'Ana' });
 */
export class Translate {
  static translator<D extends Dictionary>(dictionary: Dictionary): PlainTranslator<D> {
    return ((key: string, arg?: unknown) =>
      Translate.translate(dictionary, key, arg)) as unknown as PlainTranslator<D>;
  }

  static parts(dictionary: Dictionary, key: string, arg?: unknown): Part[] {
    const resolved = Translate.resolve(dictionary, key, arg);
    if (!resolved) return [key];
    return Translate.split(resolved.text, resolved.params);
  }

  private static translate(dictionary: Dictionary, key: string, arg: unknown): string {
    const resolved = Translate.resolve(dictionary, key, arg);
    if (!resolved) return key;
    return Translate.fill(resolved.text, resolved.params);
  }

  private static resolve(dictionary: Dictionary, key: string, arg: unknown) {
    const entry = dictionary[key];
    if (entry === undefined) return undefined;
    const params = Translate.paramsOf(arg);
    if (typeof entry === 'string') return { text: entry, params };
    const selector = Translate.selectorOf(arg);
    const text = Translate.pick(entry, selector);
    if (text === undefined) return undefined;
    return { text, params: { ...params, value: selector } };
  }

  private static split(text: string, params: Record<string, unknown>): Part[] {
    const parts: Part[] = [];
    let last = 0;
    for (const match of text.matchAll(PLACEHOLDER)) {
      if (match.index > last) parts.push(text.slice(last, match.index));
      parts.push({ name: match[1], value: String(params[match[1]] ?? '') });
      last = match.index + match[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts;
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
    selector: unknown
  ): string | undefined {
    for (const [key, text] of Object.entries(entry)) {
      if (Translate.matches(key, selector)) return text;
    }
    return entry.other;
  }

  private static matches(key: string, selector: unknown): boolean {
    if (key === 'other') return false;
    const rule = RULE_PATTERN.exec(key);
    if (!rule) return String(selector) === key;
    return typeof selector === 'number' && RULES[rule[1]](selector, Number(rule[2]));
  }

  private static fill(text: string, params: Record<string, unknown>): string {
    return text.replace(PLACEHOLDER, (_match, name: string) => String(params[name] ?? ''));
  }
}
