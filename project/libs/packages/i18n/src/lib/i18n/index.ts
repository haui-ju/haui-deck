import {
  DEFAULT_LOAD_TIMEOUT,
  DEFAULT_RESOLVE_TIMEOUT,
  DEFAULT_REVALIDATE_INTERVAL,
  DEFAULT_SAVE_TIMEOUT,
  RESOLVE_RETRY_DELAYS,
} from '@lib/defaults';
import { directionOf } from '@lib/locale/direction';
import { loadLocale } from '@lib/loadLocale';
import { LocaleBroadcast } from '@lib/sync/localeBroadcast';
import type { Received } from '@lib/sync/localeBroadcast';
import { LocaleClock } from '@lib/sync/localeClock';
import { matchLocale } from '@lib/locale/matchLocale';
import { MissingKey } from '@lib/translation/missingKey';
import { OnlineRetry } from '@lib/sync/onlineRetry';
import { PendingSave } from '@lib/sync/pendingSave';
import { queryResolve } from '@lib/sync/queryResolve';
import { retryResolve } from '@lib/sync/retryResolve';
import { SaveQueue } from '@lib/sync/saveQueue';
import { Translate } from '@lib/translation/translate';
import { validateConfig } from '@lib/validation/validateConfig';
import { watchVisibility } from '@lib/sync/watchVisibility';
import { withTimeout } from '@lib/sync/withTimeout';
import type { Outcome } from '@lib/sync/withTimeout';
import type { Config, Dictionary, Locale, Part, PlainTranslator } from '@typings/i18n.type';
import { createPersist } from '@lib/createPersist';
import { createLocaleStore } from './createLocaleStore';

const EMPTY_DICTIONARY: Dictionary = Object.freeze({});

interface Attempt {
  loading: Promise<Dictionary>;
  outcome: Promise<Outcome>;
}

/**
 * Idioma activo de una aplicación: decide el idioma inicial, carga los diccionarios, cambia de idioma, lo guarda según `persist` y lo mantiene sincronizado.
 *
 * El idioma inicial (`await i18n.ready()`, antes del primer render) sale, por orden, de un guardado pendiente, de `resolve` (tu backend, la fuente de la verdad, como mucho `resolveTimeout`; su respuesta se escribe en la caché local), de la caché local, del navegador y de `defaultLocale`. Si `resolve` falla o vence se pinta con la caché (se avisa a `onError`) y el cliente reintenta a 1 s y a 3 s; cualquier respuesta tardía se aplica mientras el usuario no haya elegido otro idioma ni haya un guardado pendiente. `ready()` nunca cuelga ni rechaza: si cargar el diccionario del idioma inicial falla se usa `defaultLocale`, y si tarda más de `loadTimeout` se pinta `defaultLocale` y el idioma se aplica al terminar la carga (el idioma por defecto se carga en paralelo: el peor caso es `loadTimeout`, no el doble). La elección del usuario siempre gana: un `setLocale` o `applyLocale` hecho antes de que `ready()` termine, o mientras espera una respuesta tardía, no se pisa. `setLocale` normaliza el idioma como `matchLocale`, lo aplica y lo escribe en la caché en cuanto su diccionario está cargado, sin esperar a `persist.save`, que corre por detrás en una cola (de uno en uno y en orden: gana la última elección, y un reintento no repite el guardado en curso); devuelve `false` solo si no se pudo cargar el idioma (si la carga vence `loadTimeout` devuelve `false`, pero al llegar el diccionario el idioma se aplica salvo que el usuario haya elegido otro; una carga vencida se vuelve a pedir en el siguiente intento); si `save` falla o supera `saveTimeout` se avisa a `onError` y queda pendiente (`isPending()`, `retrySave()`); cuando un reintento lo guarda se avisa a las otras pestañas (con `broadcast`). `clearPending()` borra el pendiente y detiene sus reintentos: llámalo al cerrar la sesión. `dispose()` deja el canal y quita los listeners de `visibilitychange` y `online`. El vencimiento de `resolveTimeout` se avisa a `onError` pero solo va a `console.error` con `dev: true`. `applyLocale` aplica un idioma que viene de la fuente de verdad: no llama a `save` y borra el pendiente. Sincronía: al volver a la pestaña se vuelve a consultar `resolve` (ver `revalidate`); con la opción `broadcast` (la clase `Broadcast` de `@haui-ju/web/broadcast-channel`) las pestañas del mismo navegador se avisan del idioma y una pestaña nueva pregunta el idioma actual a las otras (`ask`), y lo aplica si es válido y ni el backend respondió, ni el usuario eligió, ni hay un guardado pendiente; sin ella cada pestaña va por su cuenta. Los mensajes entre pestañas llevan la versión de la elección (`{ locale, version }`, reloj híbrido de `LocaleClock`): una pestaña aplica un idioma recibido solo si su versión es mayor que la de su elección vigente, así todas acaban en la última elección sea cual sea el orden de llegada; un mensaje sin versión válida se ignora. Si el diccionario de `setLocale` no carga por falta de red (sin conexión, `TypeError` o `ChunkLoadError`) devuelve `false` y la elección queda esperando: al volver la red (`online`) se carga, se aplica, se guarda y se avisa a las otras pestañas, salvo que el usuario haya elegido otro idioma (`isPending()` sigue siendo solo del guardado en el backend). Una carga se comparte: el cargador de cada idioma se llama una vez mientras no falle. Escribir la cookie nunca lanza y un `onError` que lanza no rompe nada.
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

  private readonly pendingSave: PendingSave;

  private channel?: LocaleBroadcast;

  private readonly clock = new LocaleClock();

  private readonly online = new OnlineRetry();

  private backendAnswered = false;

  private readonly missing;

  private readonly dictionaries = new Map<Locale, Dictionary>();

  private readonly loads = new Map<Locale, Promise<Dictionary>>();

  private requests = 0;

  private chosen = 0;

  private readonly queue = new SaveQueue();

  private stopVisibility?: () => void;

  private disposed = false;

  private starting?: Promise<void>;

  constructor(config: Config) {
    validateConfig(config);
    this.config = config;
    this.locales = Object.freeze([...config.locales]);
    this.defaultLocale = config.defaultLocale;
    this.persistence = createPersist(config.persist, config.dev);
    this.pendingSave = new PendingSave({
      persistence: this.persistence,
      locales: this.locales,
      save: this.persistence.save && (locale => this.retryQueued(locale)),
      onError: (error, locale) => this.report(error, locale),
      onSaved: locale => this.announce(locale),
    });
    this.missing = new MissingKey(config.onMissingKey, config.dev);
    this.store = createLocaleStore(config.defaultLocale);
    this.store.subscribe(state => this.syncHtmlLang(state.locale));
  }

  ready(): Promise<void> {
    this.starting ??= this.start().then(() => this.watch());
    return this.starting;
  }

  getLocale = (): Locale => this.store.getState().locale;

  getDictionary = (): Dictionary => this.dictionaries.get(this.getLocale()) ?? EMPTY_DICTIONARY;

  subscribe = (listener: () => void) => {
    const stopStore = this.store.subscribe(listener);
    const stopPending = this.pendingSave.subscribe(listener);
    return () => {
      stopStore();
      stopPending();
    };
  };

  isPending = (): boolean => this.pendingSave.isPending();

  retrySave = (): Promise<boolean> => this.pendingSave.retry();

  clearPending = (): void => {
    this.chosen += 1;
    this.pendingSave.clear();
  };

  dispose = (): void => {
    this.disposed = true;
    this.chosen += 1;
    this.stopVisibility?.();
    this.stopVisibility = undefined;
    this.channel?.close();
    this.channel = undefined;
    this.online.cancel();
    this.pendingSave.dispose();
  };

  reportMissing = (key: string): void => this.missing.report(key, this.getLocale());

  reportRule = (key: string, caseKey: string): void => this.missing.invalid(key, caseKey);

  translator<D extends Dictionary>(): PlainTranslator<D> {
    return Translate.translator<D>(
      this.getDictionary(),
      this.reportMissing,
      this.getLocale(),
      this.reportRule
    );
  }

  parts(key: string, arg?: unknown): Part[] {
    return Translate.parts(
      this.getDictionary(),
      key,
      arg,
      this.reportMissing,
      this.getLocale(),
      this.reportRule
    );
  }

  setLocale = async (input: Locale): Promise<boolean> => {
    const locale = this.matched(input);
    if (!locale) return false;
    this.chosen += 1;
    this.clock.tick();
    return this.change(locale, true);
  };

  applyLocale = async (input: Locale): Promise<boolean> => {
    const locale = this.matched(input);
    if (!locale) return false;
    this.chosen += 1;
    const applied = await this.change(locale, false);
    if (applied) this.pendingSave.clear();
    return applied;
  };

  private async change(locale: Locale, save: boolean): Promise<boolean> {
    this.requests += 1;
    const request = this.requests;
    const mark = this.chosen;
    const loading = this.load(locale);
    const outcome = await withTimeout(loading, this.loadLimit());
    if (outcome.kind !== 'value') return this.loadFailed(outcome, loading, locale, save, mark);
    if (request !== this.requests) return false;
    this.persistence.write(locale);
    this.store.setState({ locale });
    if (save) void this.background(locale, mark);
    return true;
  }

  private loadFailed(
    outcome: { kind: string; error?: unknown },
    loading: Promise<Dictionary>,
    locale: Locale,
    save: boolean,
    mark: number
  ): false {
    this.report(this.failure(outcome, locale), locale);
    if (outcome.kind === 'error') this.retryOnline(outcome.error, locale, save, mark);
    if (outcome.kind !== 'timeout') return false;
    this.expire(locale, loading);
    void loading.then(
      () => {
        if (this.chosen === mark) void this.change(locale, save);
      },
      error => {
        if (this.chosen !== mark) return;
        this.report(error, locale);
        this.retryOnline(error, locale, save, mark);
      }
    );
    return false;
  }

  private retryOnline(error: unknown, locale: Locale, save: boolean, mark: number) {
    if (this.disposed || !OnlineRetry.isNetworkFailure(error)) return;
    this.online.wait(() => {
      if (this.chosen === mark && !this.disposed) void this.change(locale, save);
    });
  }

  private announce(locale: Locale) {
    this.channel?.post(locale, this.clock.version());
  }

  private async background(locale: Locale, mark: number): Promise<void> {
    this.announce(locale);
    const saved = await this.persisted(locale, mark);
    if (mark !== this.chosen) return;
    this.afterSave(locale, saved);
  }

  private async persisted(locale: Locale, mark: number): Promise<boolean> {
    if (!this.persistence.save) return true;
    try {
      await this.queue.run(
        locale,
        () => this.save(locale),
        () => mark !== this.chosen
      );
      return true;
    } catch (error) {
      this.report(error, locale);
      return false;
    }
  }

  private afterSave(locale: Locale, saved: boolean) {
    if (saved && !this.pendingSave.isPending()) return;
    if (saved) this.pendingSave.clear();
    else this.pendingSave.mark(locale);
    this.announce(locale);
  }

  private async retryQueued(locale: Locale): Promise<void> {
    const mark = this.chosen;
    await this.queue.run(
      locale,
      () => this.save(locale),
      () => mark !== this.chosen
    );
  }

  private async guarded(pending: Promise<unknown>, limit: number, message: string) {
    const outcome = await withTimeout(pending, limit);
    if (outcome.kind === 'error') throw outcome.error;
    if (outcome.kind === 'timeout') throw new Error(message);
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
    const first = this.attempt(wanted);
    if (wanted === this.defaultLocale) {
      const kind = await this.judge(first, wanted);
      if (kind === 'timeout') this.refreshWhenLoaded(first.loading, wanted, mark);
      return wanted;
    }
    const second = this.attempt(this.defaultLocale);
    const kind = await this.judge(first, wanted);
    if (kind === 'value') return wanted;
    const fallbackKind = await this.judge(second, this.defaultLocale);
    if (fallbackKind === 'timeout')
      this.refreshWhenLoaded(second.loading, this.defaultLocale, mark);
    if (kind === 'timeout') this.applyWhenLoaded(first.loading, wanted, mark);
    return this.defaultLocale;
  }

  private attempt(locale: Locale): Attempt {
    const loading = this.load(locale);
    return { loading, outcome: withTimeout(loading, this.loadLimit()) };
  }

  private async judge(attempt: Attempt, locale: Locale): Promise<string> {
    const outcome = await attempt.outcome;
    if (outcome.kind === 'value') return 'value';
    this.report(this.failure(outcome, locale), locale);
    if (outcome.kind === 'timeout') this.expire(locale, attempt.loading);
    return outcome.kind;
  }

  private expire(locale: Locale, loading: Promise<Dictionary>) {
    if (this.loads.get(locale) === loading) this.loads.delete(locale);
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
    const pending = this.pendingSave.getLocale();
    if (pending) return pending;
    const { resolve } = this.config;
    if (!resolve) return this.fallback();
    const first = this.query();
    const limit = this.config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT;
    const outcome = this.unwrapped(await withTimeout(first, limit));
    if (outcome.kind === 'value') return this.answered(outcome.value);
    void this.recover(first, mark);
    const locale = this.fallback();
    if (outcome.kind === 'timeout') this.reportQuiet(this.resolveFailure(outcome), locale);
    else this.report(this.resolveFailure(outcome), locale);
    return locale;
  }

  private answered(value: unknown): Locale {
    if (value === undefined || value === null) return this.fallback();
    this.backendAnswered = true;
    const locale = this.matched(value);
    if (!locale) return this.defaultLocale;
    this.persistence.write(locale);
    return locale;
  }

  private unwrapped(outcome: Outcome): Outcome {
    if (outcome.kind === 'value') return outcome.value as Outcome;
    return outcome;
  }

  private resolveFailure(outcome: Outcome): unknown {
    if (outcome.kind === 'error') return outcome.error;
    const limit = this.config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT;
    return new Error(`resolve superó resolveTimeout (${limit} ms)`);
  }

  private query(): Promise<Outcome> {
    const { resolve } = this.config;
    return queryResolve(signal => resolve?.({ signal }));
  }

  private recover(first: Promise<Outcome>, mark: number): Promise<void> {
    return retryResolve({
      first,
      query: () => this.query(),
      delays: RESOLVE_RETRY_DELAYS,
      alive: () => this.chosen === mark && !this.pendingSave.isPending(),
      onAnswer: value => this.adopt(value, mark),
      onFailure: error => this.report(error, this.getLocale()),
    });
  }

  private async adopt(value: unknown, mark: number, versioned?: { version: unknown }) {
    await this.starting;
    if (this.chosen !== mark || this.pendingSave.isPending()) return;
    const locale = this.matched(value);
    if (!locale) return;
    if (versioned && !this.take(versioned.version)) return;
    this.persistence.write(locale);
    if (locale !== this.getLocale()) await this.change(locale, false);
  }

  private watch() {
    if (this.disposed) return;
    const channel = new LocaleBroadcast(this.config.broadcast, this.persistence.name);
    channel.open({
      onMessage: message => this.receive(message),
      current: () => ({ locale: this.getLocale(), version: this.clock.version() }),
    });
    this.channel = channel;
    void this.catchUp(channel);
    this.pendingSave.start();
    const { revalidate } = this.config;
    if (!this.config.resolve || revalidate === false) return;
    const interval = revalidate?.minInterval ?? DEFAULT_REVALIDATE_INTERVAL;
    this.stopVisibility = watchVisibility(interval, () => void this.revalidate());
  }

  private async catchUp(channel: LocaleBroadcast) {
    if (this.backendAnswered) return;
    const mark = this.chosen;
    const answer = await channel.ask();
    if (answer === undefined || this.disposed) return;
    await this.adopt(answer.locale, mark, { version: answer.version });
  }

  private async revalidate() {
    if (this.pendingSave.isPending()) return;
    const mark = this.chosen;
    const outcome = await this.query();
    if (outcome.kind === 'value') return this.adopt(outcome.value, mark);
    if (outcome.kind === 'error') this.report(outcome.error, this.getLocale());
  }

  private take(version: unknown): boolean {
    const accepted = this.clock.accepts(version);
    if (!accepted) return false;
    this.clock.take(accepted);
    return true;
  }

  private receive({ locale: input, version }: Received) {
    const locale = this.matched(input);
    if (!locale || !this.take(version)) {
      this.pendingSave.sync();
      return;
    }
    this.chosen += 1;
    void this.change(locale, false).then(() => this.pendingSave.sync());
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
    const ready = this.dictionaries.get(locale);
    if (ready) return Promise.resolve(ready);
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
    this.notify(error, locale);
  }

  private reportQuiet(error: unknown, locale: Locale) {
    if (this.config.dev) console.error(error);
    this.notify(error, locale);
  }

  private notify(error: unknown, locale: Locale) {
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
  SameSite,
  Save,
  ScopeMessages,
  ScopeName,
  Translation,
  Translator,
} from '@typings/i18n.type';
