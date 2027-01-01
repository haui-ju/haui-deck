import { DEFAULT_LOAD_TIMEOUT, DEFAULT_RESOLVE_TIMEOUT } from '../defaults';
import { directionOf } from '../direction';
import { loadLocale } from '../loadLocale';
import { matchLocale } from '../matchLocale';
import { MissingKey } from '../missingKey';
import { Translate } from '../translate';
import { withTimeout } from '../withTimeout';
import type { Config, Dictionary, Locale, Part, PlainTranslator } from './i18n.type';
import { createPersist } from './persist/createPersist';
import { createLocaleStore } from './store/createLocaleStore';

/**
 * Idioma activo de una aplicación: decide el idioma inicial, carga los diccionarios, cambia de idioma y lo guarda según `persist`.
 *
 * El idioma inicial (`await i18n.ready()`, antes del primer render) sale de `resolve` (tu backend), luego de la caché local, del navegador y de `defaultLocale`; si `resolve` falla o tarda más de `resolveTimeout` (se avisa a `onError`) se sigue el mismo orden sin `resolve` y, si responde tarde, su idioma se aplica después; si devuelve un idioma que no existe, se usa `defaultLocale`. Si cargar el diccionario del idioma inicial tarda más de `loadTimeout`, se pinta `defaultLocale` y el idioma se aplica cuando termina la carga, salvo que el usuario ya haya elegido otro. `setLocale` es la elección del usuario (guarda con `persist.save` y `persist.storage`, y devuelve `false` sin cambiar nada si falla); `applyLocale` aplica un idioma que viene de la fuente de verdad y no llama a `save`.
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

  private requests = 0;

  private saving: Promise<unknown> = Promise.resolve();

  private starting?: Promise<void>;

  constructor(config: Config) {
    if (!config.locales.includes(config.defaultLocale)) {
      throw new Error(`defaultLocale "${config.defaultLocale}" no está en locales`);
    }
    this.config = config;
    this.locales = config.locales;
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

  getDictionary = (): Dictionary => this.dictionaries.get(this.getLocale()) ?? {};

  subscribe = (listener: () => void) => this.store.subscribe(listener);

  reportMissing = (key: string): void => this.missing.report(key, this.getLocale());

  translator<D extends Dictionary>(): PlainTranslator<D> {
    return Translate.translator<D>(this.getDictionary(), this.reportMissing);
  }

  parts(key: string, arg?: unknown): Part[] {
    return Translate.parts(this.getDictionary(), key, arg, this.reportMissing);
  }

  setLocale = async (locale: Locale): Promise<boolean> => {
    return this.change(locale, true);
  };

  applyLocale = async (locale: Locale): Promise<boolean> => {
    return this.change(locale, false);
  };

  private async change(locale: Locale, save: boolean): Promise<boolean> {
    if (!this.isLocale(locale)) return false;
    this.requests += 1;
    const request = this.requests;
    try {
      await this.load(locale);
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

  private enqueue(locale: Locale, request: number): Promise<unknown> {
    const run = this.saving.then(() => {
      if (request !== this.requests) return undefined;
      return this.persistence.save?.(locale);
    });
    this.saving = run.catch(() => undefined);
    return run;
  }

  private async start() {
    const locale = await this.decide();
    const loading = this.load(locale);
    const limit = this.config.loadTimeout ?? DEFAULT_LOAD_TIMEOUT;
    const outcome = await withTimeout(loading, limit);
    if (outcome.kind === 'timeout') return this.paintDefault(locale, loading, limit);
    if (outcome.kind === 'error') this.report(outcome.error, locale);
    this.store.setState({ locale });
    this.syncHtmlLang(locale);
  }

  private async paintDefault(locale: Locale, loading: Promise<void>, limit: number) {
    await this.load(this.defaultLocale);
    this.report(new Error(`La carga de "${locale}" superó loadTimeout (${limit} ms)`), locale);
    this.store.setState({ locale: this.defaultLocale });
    this.syncHtmlLang(this.defaultLocale);
    const request = this.requests;
    void loading.then(
      () => {
        if (request === this.requests) return this.applyLocale(locale);
      },
      error => {
        if (request === this.requests) this.report(error, locale);
      }
    );
  }

  private async decide(): Promise<Locale> {
    const { resolve } = this.config;
    if (!resolve) return this.fallback();
    const controller = new AbortController();
    const pending = Promise.resolve().then(() => resolve({ signal: controller.signal }));
    const outcome = await this.race(pending, controller);
    if (outcome.kind === 'timeout') {
      void this.applyLate(pending);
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
    return withTimeout(
      pending,
      this.config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT,
      controller
    );
  }

  private async applyLate(pending: Promise<unknown>) {
    const value = await pending.catch(() => undefined);
    await this.starting;
    const locale = this.matched(value);
    if (locale) await this.applyLocale(locale);
  }

  private fallback(): Locale {
    const saved = this.matched(this.persistence.read());
    if (saved) return saved;
    return this.detected();
  }

  private detected(): Locale {
    if (this.config.detect === false) return this.defaultLocale;
    for (const tag of globalThis.navigator?.languages ?? []) {
      const match = matchLocale(this.locales, tag);
      if (match) return match;
    }
    return this.defaultLocale;
  }

  private async load(locale: Locale) {
    if (this.dictionaries.has(locale)) return;
    this.dictionaries.set(locale, await loadLocale(this.config.loaders, locale));
  }

  private matched(value: unknown): Locale | undefined {
    if (typeof value !== 'string') return undefined;
    return matchLocale(this.locales, value);
  }

  private isLocale(value: unknown): value is Locale {
    return this.locales.includes(value as Locale);
  }

  private syncHtmlLang(locale: Locale) {
    const root = globalThis.document?.documentElement;
    if (this.config.htmlLang === false || !root) return;
    root.lang = locale;
    root.dir = directionOf(locale);
  }

  private report(error: unknown, locale: Locale) {
    console.error(error);
    this.config.onError?.(error, locale);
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
