import { SAVE_RETRY_DELAYS } from '@lib/defaults';
import type { Locale } from '@typings/i18n.type';
import type { Persistence } from '@lib/createPersist';
import { matchLocale } from '@lib/locale/matchLocale';

interface Options {
  persistence: Persistence;
  locales: readonly Locale[];
  save?: (locale: Locale) => Promise<void>;
  onError: (error: unknown, locale: Locale) => void;
  onSaved?: (locale: Locale) => void;
}

/**
 * Idioma elegido por el usuario que todavía no se pudo guardar en el backend. Lo recuerda en `<nombre>-pending` (el mismo almacenamiento que el idioma) y reintenta el guardado al volver la red (`online`), con esperas de 2 s, 10 s y 30 s, y cuando se llama a `retry()` (el usuario) o a `start()` (la app al cargar). `subscribe` avisa de cada cambio para que `useLocale().pending` se actualice.
 *
 * @param options - `Options`. `persistence`: cómo leer y escribir el pendiente. `locales`: idiomas válidos (un valor guardado que no está se ignora). `save`: guarda un idioma en el backend y lanza si falla. `onError`: recibe cada fallo de un reintento. `onSaved`: se llama cuando un reintento guardó el idioma y el pendiente se borró (para avisar a las otras pestañas).
 *
 * @example
 * const pending = new PendingSave({ persistence, locales, save, onError });
 * pending.mark('en');
 */
export class PendingSave {
  private locale?: Locale;

  private attempts = 0;

  private timer?: ReturnType<typeof setTimeout>;

  private running?: Promise<boolean>;

  private listening = false;

  private stopped = false;

  private started = false;

  private readonly listeners = new Set<() => void>();

  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
    this.locale = this.stored();
  }

  isPending = (): boolean => this.locale !== undefined;

  getLocale = (): Locale | undefined => this.locale;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  start(): void {
    this.stopped = false;
    if (this.locale === undefined) return;
    this.listen();
    if (this.started) return;
    this.started = true;
    void this.retry();
  }

  mark(locale: Locale): void {
    this.cancel();
    this.locale = locale;
    this.attempts = 0;
    this.options.persistence.writePending(locale);
    this.listen();
    this.schedule();
    this.notify();
  }

  clear(): void {
    this.cancel();
    this.attempts = 0;
    const stored = this.options.persistence.readPending();
    if (stored !== undefined) this.options.persistence.clearPending();
    if (this.locale === undefined) return;
    this.locale = undefined;
    this.notify();
  }

  sync(): void {
    const stored = this.stored();
    if (stored === this.locale) return;
    this.cancel();
    this.locale = stored;
    this.notify();
  }

  retry = (): Promise<boolean> => {
    this.running ??= this.attempt().finally(() => {
      this.running = undefined;
    });
    return this.running;
  };

  dispose(): void {
    this.stopped = true;
    this.cancel();
    if (!this.listening) return;
    globalThis.removeEventListener?.('online', this.online);
    this.listening = false;
  }

  private async attempt(): Promise<boolean> {
    const { locale } = this;
    if (locale === undefined) return true;
    this.cancel();
    try {
      await this.options.save?.(locale);
    } catch (error) {
      this.options.onError(error, locale);
      if (this.locale === locale) this.schedule();
      return false;
    }
    if (this.locale !== locale) return this.locale === undefined;
    this.clear();
    this.options.onSaved?.(locale);
    return true;
  }

  private schedule(): void {
    if (this.stopped) return;
    const delay = SAVE_RETRY_DELAYS[this.attempts];
    if (delay === undefined) return;
    this.attempts += 1;
    this.timer = setTimeout(() => void this.retry(), delay);
  }

  private cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private stored(): Locale | undefined {
    return matchLocale(this.options.locales, this.options.persistence.readPending());
  }

  private online = (): void => {
    void this.retry();
  };

  private listen(): void {
    if (this.listening || this.stopped) return;
    globalThis.addEventListener?.('online', this.online);
    this.listening = true;
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
