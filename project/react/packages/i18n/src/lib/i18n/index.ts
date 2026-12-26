import type {
  Bundle,
  Config,
  Dictionary,
  Loaders,
  Locale,
  Part,
  PlainTranslator,
  Translation,
} from './i18n.type';
import { createLocaleStore } from './store/createLocaleStore';

const RULE_PATTERN = /^(<=|>=|=|<|>)(-?\d+(?:\.\d+)?)$/;
const PLACEHOLDER = /\{(\w+)\}/g;
const NOT_CONFIGURED = 'I18n.configure debe llamarse antes de usar I18n';

const RULES: Record<string, (value: number, limit: number) => boolean> = {
  '=': (value, limit) => value === limit,
  '<': (value, limit) => value < limit,
  '<=': (value, limit) => value <= limit,
  '>': (value, limit) => value > limit,
  '>=': (value, limit) => value >= limit,
};

/**
 * Idioma activo, carga de diccionarios y traducción con inserción de valores, selección por valor y reglas numéricas.
 *
 * `I18n.configure({ locales, main, detect, htmlLang })` se llama una vez al arrancar, antes de definir diccionarios o renderizar. El idioma inicial es el guardado o, en la primera visita, el del navegador si está en `locales` (`detect`); `<html lang>` sigue al idioma activo (`htmlLang`). `I18n.define(main, loaders)` junta el diccionario del idioma principal (en el bundle) con los demás (bajo demanda) y lo registra. `await I18n.setLocale('en')` carga ese idioma en todos los diccionarios registrados antes de cambiar, lo guarda y repinta a quien use `useT`, sin parpadeo. `await I18n.ready()` hace lo mismo con el idioma guardado y se espera antes del primer render.
 *
 * @example
 * I18n.configure({ locales: ['es', 'en'], main: 'es' });
 * export const i18n = I18n.define(es, { en: () => import('./en.locale') });
 */
export class I18n {
  private static bundles = new Set<{ load: (locale: Locale) => Promise<void> }>();

  private static requests = 0;

  private static config: Required<Config> | undefined;

  private static store: ReturnType<typeof createLocaleStore> | undefined;

  static configure(options: Config) {
    I18n.config = { detect: true, htmlLang: true, ...options };
    I18n.store = createLocaleStore(I18n.config);
    I18n.syncHtmlLang(I18n.store.getState().locale);
    I18n.store.subscribe(state => I18n.syncHtmlLang(state.locale));
  }

  static getLocale(): Locale {
    return I18n.localeStore().getState().locale;
  }

  static subscribe(listener: () => void) {
    return I18n.localeStore().subscribe(listener);
  }

  static async setLocale(locale: Locale) {
    I18n.requests += 1;
    const request = I18n.requests;
    await I18n.preload(locale);
    if (request !== I18n.requests) return;
    I18n.localeStore().setState({ locale });
  }

  static ready() {
    return I18n.preload(I18n.getLocale());
  }

  static define<D extends Dictionary>(main: D, loaders: Loaders<D> = {}): Bundle<D> {
    const cache = new Map<Locale, Translation<D>>();
    const bundle: Bundle<D> = {
      main,
      get: locale => cache.get(locale) ?? main,
      load: async locale => {
        const loader = loaders[locale];
        if (!loader || cache.has(locale)) return;
        cache.set(locale, (await loader()).default);
      },
    };
    I18n.bundles.add(bundle);
    return bundle;
  }

  static translator<D extends Dictionary>(dictionary: Dictionary): PlainTranslator<D> {
    return ((key: string, arg?: unknown) =>
      I18n.translate(dictionary, key, arg)) as unknown as PlainTranslator<D>;
  }

  static parts(dictionary: Dictionary, key: string, arg?: unknown): Part[] {
    const resolved = I18n.resolve(dictionary, key, arg);
    if (!resolved) return [key];
    return I18n.split(resolved.text, resolved.params);
  }

  private static settings(): Required<Config> {
    if (!I18n.config) throw new Error(NOT_CONFIGURED);
    return I18n.config;
  }

  private static localeStore() {
    if (!I18n.store) throw new Error(NOT_CONFIGURED);
    return I18n.store;
  }

  private static syncHtmlLang(locale: Locale) {
    const root = globalThis.document?.documentElement;
    if (!I18n.settings().htmlLang || !root) return;
    root.lang = locale;
  }

  private static async preload(locale: Locale) {
    await Promise.allSettled([...I18n.bundles].map(bundle => bundle.load(locale)));
  }

  private static translate(dictionary: Dictionary, key: string, arg: unknown): string {
    const resolved = I18n.resolve(dictionary, key, arg);
    if (!resolved) return key;
    return I18n.fill(resolved.text, resolved.params);
  }

  private static resolve(dictionary: Dictionary, key: string, arg: unknown) {
    const entry = dictionary[key];
    if (entry === undefined) return undefined;
    const params = I18n.paramsOf(arg);
    if (typeof entry === 'string') return { text: entry, params };
    const selector = I18n.selectorOf(arg);
    const text = I18n.pick(entry, selector);
    if (text === undefined) return undefined;
    return { text, params: { ...params, value: selector } };
  }

  private static split(text: string, params: Record<string, unknown>): Part[] {
    const parts: Part[] = [];
    let last = 0;
    for (const match of text.matchAll(PLACEHOLDER)) {
      if (match.index > last) parts.push(text.slice(last, match.index));
      parts.push({ name: match[1], value: String(params[match[1]] ?? match[0]) });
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
      if (I18n.matches(key, selector)) return text;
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
    return text.replace(PLACEHOLDER, (match, name: string) => String(params[name] ?? match));
  }
}

export type {
  Bundle,
  Config,
  Dictionary,
  Locale,
  Part,
  PlainTranslator,
  Translation,
  Translator,
} from './i18n.type';
