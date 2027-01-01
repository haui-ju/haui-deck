import { DEFAULT_LOAD_TIMEOUT, DEFAULT_RESOLVE_TIMEOUT, DEFAULT_SAVE_TIMEOUT } from '../defaults';
import { directionOf } from '../direction';
import { loadLocale } from '../loadLocale';
import { matchLocale } from '../matchLocale';
import { MissingKey } from '../missingKey';
import { Translate } from '../translate';
import { validateConfig } from '../validateConfig';
import { withTimeout } from '../withTimeout';
import type { Config, Dictionary, Locale, Part, PlainTranslator } from './i18n.type';
import { createPersist } from './persist/createPersist';
import { createLocaleStore } from './store/createLocaleStore';

const EMPTY_DICTIONARY: Dictionary = Object.freeze({});

/**
 * Idioma activo de una aplicación: decide el idioma inicial, carga los diccionarios, cambia de idioma y lo guarda según `persist`.
 *
 * El idioma inicial (`await i18n.ready()`, antes del primer render) sale de `resolve` (tu backend), luego de la caché local, del navegador y de `defaultLocale`; si `resolve` falla o tarda más de `resolveTimeout` (se avisa a `onError`) se sigue el mismo orden sin `resolve` y, si responde tarde, su idioma se aplica después; si devuelve un idioma que no existe, se usa `defaultLocale`. `ready()` nunca cuelga ni rechaza: si cargar el diccionario del idioma inicial falla se usa `defaultLocale`, y si tarda más de `loadTimeout` (incluido el de `defaultLocale`) se pinta `defaultLocale` y el idioma, o el diccionario, se aplica cuando termina la carga. La elección del usuario siempre gana: un `setLocale` o `applyLocale` hecho antes de que `ready()` termine, o mientras espera una respuesta tardía, no se pisa. `setLocale` es la elección del usuario (normaliza el idioma como `matchLocale`: `'EN'` o `'en-US'` dan `en`; guarda con `persist.save` y `persist.storage`, y devuelve `false` sin cambiar nada si falla, si la carga supera `loadTimeout` o si `save` supera `saveTimeout`); `applyLocale` aplica un idioma que viene de la fuente de verdad y no llama a `save`. Una carga se comparte: el cargador de cada idioma se llama una vez mientras no falle. Escribir la cookie nunca lanza y un `onError` que lanza no rompe nada.
 *
 * @param config - `Config`. Idiomas, cargadores y las opciones de lectura y guardado.
 *
 * @example
 * export const i18n = createI18n({ locales: ['es', 'en'], defaultLocale: 'es', loaders });
 */
export class I18n {
  readonly locales: readonly Locale[];

  readonly defaultLocale: Locale;

  private readonly config: Config;

  private readonly store;

  private readonly persistence;

  private readonly missing;

  private readonly dictionaries = new Map<Locale, Dictionary>();

  private readonly loads = new Map<Locale, Promise<Dictionary>>();

  private requests = 0;

  private chosen = 0;

  private saving: Promise<unknown> = Promise.resolve();

  private starting?: Promise<void>;

  constructor(config: Config) {
    validateConfig(config);
    this.config = config;
    this.locales = Object.freeze([...config.locales]);
    this.defaultLocale = config.defaultLocale;
    this.persistence = createPersist(config.persist);
    this.missing = new MissingKey(config.onMissingKey);
    this.store = createLocaleStore(config.defaultLocale);
    this.store.subscribe(state => this.syncHtmlLang(state.locale));
  }

  ready(): Promise<void> {
    this.starting ??= this.start();
    return this.starting;
  }

  getLocale = (): Locale => this.store.getState().locale;

  getDictionary = (): Dictionary => this.dictionaries.get(this.getLocale()) ?? EMPTY_DICTIONARY;

  subscribe = (listener: () => void) => this.store.subscribe(listener);

  reportMissing = (key: string): void => this.missing.report(key, this.getLocale());

  translator<D extends Dictionary>(): PlainTranslator<D> {
    return Translate.translator<D>(this.getDictionary(), this.reportMissing);
  }

  parts(key: string, arg?: unknown): Part[] {
    return Translate.parts(this.getDictionary(), key, arg, this.reportMissing);
  }

  setLocale = async (input: Locale): Promise<boolean> => {
    const locale = this.matched(input);
    if (!locale) return false;
    this.chosen += 1;
    return this.change(locale, true);
  };

  applyLocale = async (input: Locale): Promise<boolean> => {
    const locale = this.matched(input);
    if (!locale) return false;
    this.chosen += 1;
    return this.change(locale, false);
  };

  private async change(locale: Locale, save: boolean): Promise<boolean> {
    this.requests += 1;
    const request = this.requests;
    try {
      await this.guarded(this.load(locale), this.loadLimit(), this.loadTimeoutMessage(locale));
      if (request !== this.requests) return false;
      if (save) await this.enqueue(locale, request);
    } catch (error) {
      this.report(error, locale);
      return false;
    }
    if (request !== this.requests) return false;
    this.persistence.write(locale);
    this.store.setState({ locale });
    return true;
  }

  private async guarded(pending: Promise<unknown>, limit: number, message: string) {
    const outcome = await withTimeout(pending, limit);
    if (outcome.kind === 'error') throw outcome.error;
    if (outcome.kind === 'timeout') throw new Error(message);
  }

  private enqueue(locale: Locale, request: number): Promise<unknown> {
    const run = this.saving.then(() => {
      if (request !== this.requests) return undefined;
      return this.save(locale);
    });
    this.saving = run.catch(() => undefined);
    return run;
  }

  private async save(locale: Locale) {
    const { save } = this.persistence;
    if (!save) return;
    const limit = this.config.saveTimeout ?? DEFAULT_SAVE_TIMEOUT;
    const message = `save superó saveTimeout (${limit} ms)`;
    await this.guarded(
      Promise.resolve().then(() => save(locale)),
      limit,
      message
    );
  }

  private async start() {
    const mark = this.chosen;
    const wanted = await this.decide(mark);
    if (this.chosen !== mark) return;
    const locale = await this.settle(wanted, mark);
    if (this.chosen !== mark) return;
    this.store.setState({ locale });
    this.syncHtmlLang(locale);
  }

  private async settle(wanted: Locale, mark: number): Promise<Locale> {
    const loading = this.load(wanted);
    const outcome = await withTimeout(loading, this.loadLimit());
    if (outcome.kind === 'value') return wanted;
    this.report(this.failure(outcome, wanted), wanted);
    if (wanted === this.defaultLocale) {
      if (outcome.kind === 'timeout') this.refreshWhenLoaded(loading, wanted, mark);
      return wanted;
    }
    await this.settleDefault(mark);
    if (outcome.kind === 'timeout') this.applyWhenLoaded(loading, wanted, mark);
    return this.defaultLocale;
  }

  private async settleDefault(mark: number) {
    const loading = this.load(this.defaultLocale);
    const outcome = await withTimeout(loading, this.loadLimit());
    if (outcome.kind === 'value') return;
    this.report(this.failure(outcome, this.defaultLocale), this.defaultLocale);
    if (outcome.kind === 'timeout') this.refreshWhenLoaded(loading, this.defaultLocale, mark);
  }

  private failure(outcome: { kind: string; error?: unknown }, locale: Locale): unknown {
    if (outcome.kind === 'error') return outcome.error;
    return new Error(this.loadTimeoutMessage(locale));
  }

  private refreshWhenLoaded(loading: Promise<Dictionary>, locale: Locale, mark: number) {
    void loading.then(
      () => {
        if (this.chosen === mark && this.getLocale() === locale) this.store.setState({ locale });
      },
      error => this.report(error, locale)
    );
  }

  private applyWhenLoaded(loading: Promise<Dictionary>, locale: Locale, mark: number) {
    void loading.then(
      () => {
        if (this.chosen === mark) void this.change(locale, false);
      },
      error => {
        if (this.chosen === mark) this.report(error, locale);
      }
    );
  }

  private async decide(mark: number): Promise<Locale> {
    const { resolve } = this.config;
    if (!resolve) return this.fallback();
    const controller = new AbortController();
    const pending = Promise.resolve().then(() => resolve({ signal: controller.signal }));
    const outcome = await this.race(pending, controller);
    if (outcome.kind === 'timeout') {
      void this.applyLate(pending, mark);
      const locale = this.fallback();
      this.report(this.timeoutError(), locale);
      return locale;
    }
    if (outcome.kind === 'error') {
      const locale = this.fallback();
      this.report(outcome.error, locale);
      return locale;
    }
    if (outcome.value === undefined || outcome.value === null) return this.fallback();
    return this.matched(outcome.value) ?? this.defaultLocale;
  }

  private timeoutError(): Error {
    return new Error(
      `resolve superó resolveTimeout (${this.config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT} ms)`
    );
  }

  private race(pending: Promise<unknown>, controller: AbortController) {
    return withTimeout(pending, this.config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT, controller);
  }

  private async applyLate(pending: Promise<unknown>, mark: number) {
    const value = await pending.catch(() => undefined);
    await this.starting;
    if (this.chosen !== mark) return;
    const locale = this.matched(value);
    if (locale) await this.change(locale, false);
  }

  private fallback(): Locale {
    const saved = this.matched(this.persistence.read());
    if (saved) return saved;
    return this.detected();
  }

  private detected(): Locale {
    if (this.config.detect === false) return this.defaultLocale;
    const languages: unknown = globalThis.navigator?.languages;
    if (!Array.isArray(languages)) return this.defaultLocale;
    for (const tag of languages) {
      const match = matchLocale(this.locales, tag);
      if (match) return match;
    }
    return this.defaultLocale;
  }

  private load(locale: Locale): Promise<Dictionary> {
    const cached = this.loads.get(locale);
    if (cached) return cached;
    const loading = this.fetch(locale);
    this.loads.set(locale, loading);
    return loading;
  }

  private async fetch(locale: Locale): Promise<Dictionary> {
    try {
      const dictionary = await loadLocale(this.config.loaders, locale);
      this.dictionaries.set(locale, dictionary);
      return dictionary;
    } catch (error) {
      this.loads.delete(locale);
      throw error;
    }
  }

  private loadLimit(): number {
    return this.config.loadTimeout ?? DEFAULT_LOAD_TIMEOUT;
  }

  private loadTimeoutMessage(locale: Locale): string {
    return `La carga de "${locale}" superó loadTimeout (${this.loadLimit()} ms)`;
  }

  private matched(value: unknown): Locale | undefined {
    return matchLocale(this.locales, value);
  }

  private syncHtmlLang(locale: Locale) {
    const root = globalThis.document?.documentElement;
    if (this.config.htmlLang === false || !root) return;
    root.lang = locale;
    root.dir = directionOf(locale);
  }

  private report(error: unknown, locale: Locale) {
    console.error(error);
    try {
      this.config.onError?.(error, locale);
    } catch (thrown) {
      console.error(thrown);
    }
  }
}

export type {
  Config,
  Dictionary,
  Flat,
  I18nInstance,
  Locale,
  Messages,
  Part,
  Persist,
  PlainTranslator,
  Register,
  Save,
  ScopeMessages,
  ScopeName,
  Translation,
  Translator,
} from './i18n.type';
