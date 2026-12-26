import { loadScopes } from '../loadScopes';
import { Translate } from '../translate';
import type { Config, Dictionary, Locale, Part, PlainTranslator } from './i18n.type';
import { createPersist } from './persist/createPersist';
import { createLocaleStore } from './store/createLocaleStore';

const DEFAULT_TIMEOUT = 1500;

/**
 * Idioma activo de una aplicación: decide el idioma inicial, carga los diccionarios, cambia de idioma y lo guarda según `persist`.
 *
 * El idioma inicial (`await i18n.ready()`, antes del primer render) sale de `resolve` (tu backend), luego de la caché local, del navegador y de `defaultLocale`; si `resolve` falla, tarda más de `resolveTimeout` o devuelve un idioma que no existe, se usa `defaultLocale`. `setLocale` es la elección del usuario (guarda con `persist.save` y `persist.storage`, y devuelve `false` sin cambiar nada si falla); `applyLocale` aplica un idioma que viene de la fuente de verdad y no llama a `save`.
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

  private readonly dictionaries = new Map<Locale, Dictionary>();

  private requests = 0;

  private starting?: Promise<void>;

  constructor(config: Config) {
    if (!config.locales.includes(config.defaultLocale)) {
      throw new Error(`defaultLocale "${config.defaultLocale}" no está en locales`);
    }
    this.config = config;
    this.locales = config.locales;
    this.defaultLocale = config.defaultLocale;
    this.persistence = createPersist(config.persist);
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

  translator<D extends Dictionary>(): PlainTranslator<D> {
    return Translate.translator<D>(this.getDictionary());
  }

  parts(key: string, arg?: unknown): Part[] {
    return Translate.parts(this.getDictionary(), key, arg);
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
      if (save) await this.persistence.save?.(locale);
    } catch (error) {
      this.report(error, locale);
      return false;
    }
    if (request !== this.requests) return false;
    this.persistence.write(locale);
    this.store.setState({ locale });
    return true;
  }

  private async start() {
    const locale = await this.decide();
    await this.load(locale).catch(error => this.report(error, locale));
    this.store.setState({ locale });
    this.syncHtmlLang(locale);
  }

  private async decide(): Promise<Locale> {
    const { resolve } = this.config;
    if (!resolve) return this.fallback();
    const pending = Promise.resolve().then(resolve);
    const outcome = await this.race(pending);
    if (outcome.kind === 'timeout') {
      void this.applyLate(pending);
      return this.defaultLocale;
    }
    if (outcome.kind === 'error') {
      this.report(outcome.error, this.defaultLocale);
      return this.defaultLocale;
    }
    if (outcome.value === undefined || outcome.value === null) return this.fallback();
    if (this.isLocale(outcome.value)) return outcome.value;
    return this.defaultLocale;
  }

  private async race(pending: Promise<unknown>) {
    const ms = this.config.resolveTimeout ?? DEFAULT_TIMEOUT;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<{ kind: 'timeout' }>(resolve => {
      timer = setTimeout(() => resolve({ kind: 'timeout' }), ms);
    });
    const answer = pending.then(
      value => ({ kind: 'value' as const, value }),
      error => ({ kind: 'error' as const, error })
    );
    const outcome = await Promise.race([answer, timeout]);
    clearTimeout(timer);
    return outcome;
  }

  private async applyLate(pending: Promise<unknown>) {
    const value = await pending.catch(() => undefined);
    await this.starting;
    if (this.isLocale(value)) await this.applyLocale(value);
  }

  private fallback(): Locale {
    const saved = this.persistence.read();
    if (this.isLocale(saved)) return saved;
    return this.detected();
  }

  private detected(): Locale {
    if (this.config.detect === false) return this.defaultLocale;
    for (const tag of globalThis.navigator?.languages ?? []) {
      const match = this.matchLocale(tag);
      if (match) return match;
    }
    return this.defaultLocale;
  }

  private matchLocale(tag: string): Locale | undefined {
    const lower = tag.toLowerCase();
    const language = lower.split('-')[0];
    const exact = this.locales.find(locale => locale.toLowerCase() === lower);
    return exact ?? this.locales.find(locale => locale.toLowerCase().split('-')[0] === language);
  }

  private async load(locale: Locale) {
    if (this.dictionaries.has(locale)) return;
    const loader = this.config.loaders[locale];
    if (!loader) throw new Error(`No hay cargador para el idioma "${locale}"`);
    if (typeof loader === 'function') {
      this.dictionaries.set(locale, await loader());
      return;
    }
    this.dictionaries.set(locale, await loadScopes(loader));
  }

  private isLocale(value: unknown): value is Locale {
    return this.locales.includes(value as Locale);
  }

  private syncHtmlLang(locale: Locale) {
    const root = globalThis.document?.documentElement;
    if (this.config.htmlLang === false || !root) return;
    root.lang = locale;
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
  Locale,
  Messages,
  Part,
  Persist,
  PlainTranslator,
  Register,
  Translation,
  Translator,
} from './i18n.type';
