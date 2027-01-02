import { DEFAULT_SAVE_TIMEOUT, RESOLVE_RETRY_DELAYS } from '@lib/defaults';
import type { NextInstance } from '../createNextInstance';
import type { Persistence } from '@lib/createPersist';
import { LocaleBroadcast } from '@lib/sync/localeBroadcast';
import { matchLocale } from '@lib/locale/matchLocale';
import { PendingSave } from '@lib/sync/pendingSave';
import { queryResolve } from '@lib/sync/queryResolve';
import { retryResolve } from '@lib/sync/retryResolve';
import { SaveQueue } from '@lib/sync/saveQueue';
import { watchVisibility } from '@lib/sync/watchVisibility';
import { withTimeout } from '@lib/sync/withTimeout';
import type { BroadcastLike } from '@typings/i18n.type';
import type { Origin, ResolveAction } from '@typings/next.type';

interface Snapshot {
  locale: string;
  locales: readonly string[];
  save?: (locale: string) => void | Promise<void>;
  resolve?: ResolveAction;
  onError?: (error: unknown, locale: string) => void;
  instance: NextInstance;
}

interface StartOptions {
  cookieName: string;
  resolves?: boolean;
  origin?: Origin;
  interval?: number | false;
  routing?: boolean;
  broadcast?: BroadcastLike;
}

/**
 * Lo que `NextI18nProvider` mantiene vivo entre renders: el guardado pendiente, el contador de elecciones del usuario y el idioma al que va la página (`wanted`: lo último que eligió el usuario o adoptó un mensaje, hasta que la página lo muestra; un mensaje se compara con él y no con lo pintado, así en una ráfaga alternada un mensaje intermedio que ya se repintó no hace ignorar al último), el canal entre pestañas (`broadcast`) y los reintentos y revalidaciones de `resolve` desde el cliente.
 *
 * Al volver la red (`online`) aplica el idioma de la cookie si la página sigue en otro (un cambio hecho sin red no pudo refrescar ni navegar). Con el idioma en la URL (`routing`) no hay canal entre pestañas ni consultas a `resolve`: cada pestaña sigue a su URL. Con `broadcast` (y sin `routing`) las pestañas se avisan del idioma y, al montar, esta pregunta a las otras el idioma actual (`ask`) y lo aplica si es válido y el servidor no tomó el idioma del backend, el usuario no eligió y no hay un guardado pendiente; sin `broadcast` cada pestaña va por su cuenta. Una respuesta de `resolve` solo se aplica si el usuario no eligió otro idioma desde que se pidió y no hay un guardado pendiente; aplicar es escribir la cookie y `router.refresh()` (o navegar, con el idioma en la URL). Guardados y reintentos pasan por una misma cola (`queue`): gana la última elección y el mismo guardado no se repite. `reconcile` corre al hidratar y en cada cambio del idioma pintado (no actúa mientras la página va hacia un idioma elegido que aún no pinta: la cookie la comparten las pestañas y en una ráfaga alternada tendría valores intermedios que harían volver atrás): si la cookie cambió después de que el servidor decidió el idioma (otra pestaña eligió otro mientras esta cargaba) se aplica la de la cookie; si no, la cookie se corrige con el idioma recibido (el backend manda); con el idioma en la URL no se sigue a la cookie.
 *
 * @param options - `{ persistence, locales }`. `persistence`: la cookie de `persist`. `locales`: idiomas válidos.
 *
 * @example
 * const sync = new NextSync({ persistence, locales });
 * const stop = sync.start({ cookieName: 'locale', resolves: true, origin: 'fallback', interval: 60_000 });
 */
export class NextSync {
  readonly pending: PendingSave;

  readonly queue = new SaveQueue();

  private readonly persistence: Persistence;

  private readonly locales: readonly string[];

  private snapshot?: Snapshot;

  private choices = 0;

  private wanted?: string;

  private channel?: LocaleBroadcast;

  constructor(options: { persistence: Persistence; locales: readonly string[] }) {
    this.persistence = options.persistence;
    this.locales = options.locales;
    this.pending = new PendingSave({
      persistence: options.persistence,
      locales: options.locales,
      save: next => this.save(next),
      onError: (error, locale) => this.report(error, locale),
      onSaved: locale => this.broadcast(locale),
    });
  }

  update(snapshot: Snapshot): void {
    this.snapshot = snapshot;
    if (snapshot.locale === this.wanted) this.wanted = undefined;
  }

  choose = (locale?: string): number => {
    this.choices += 1;
    this.wanted = locale;
    return this.choices;
  };

  latest = (): number => this.choices;

  broadcast = (locale: string): void => {
    this.channel?.post(locale);
  };

  start(options: StartOptions): () => void {
    const stops: (() => void)[] = [this.followOnline()];
    const { resolves, routing } = options;
    if (!routing) stops.push(this.listen(options));
    if (resolves && !routing) stops.push(this.watch(options));
    this.pending.start();
    return () => {
      for (const stop of stops) stop();
      this.pending.dispose();
    };
  }

  reconcile(origin: Origin | undefined, routing: boolean): void {
    const current = this.snapshot;
    if (!current) return;
    if (this.wanted && this.wanted !== current.locale) return;
    const saved = this.persistence.read();
    const next = matchLocale(this.locales, saved);
    const follows = !routing && origin !== 'backend' && next && next !== current.locale;
    if (follows) {
      this.choices += 1;
      this.wanted = next;
      current.instance.adopt(next);
      return;
    }
    if (saved !== current.locale) this.persistence.write(current.locale);
  }

  private followOnline(): () => void {
    const follow = () => {
      const saved = matchLocale(this.locales, this.persistence.read());
      if (saved && saved !== this.snapshot?.locale) this.snapshot?.instance.adopt(saved);
    };
    globalThis.addEventListener?.('online', follow);
    return () => globalThis.removeEventListener?.('online', follow);
  }

  private async save(next: string): Promise<void> {
    const mark = this.choices;
    await this.queue.run(
      next,
      () => this.send(next),
      () => mark !== this.choices
    );
  }

  private async send(next: string): Promise<void> {
    const action = this.snapshot?.save;
    const outcome = await withTimeout(
      Promise.resolve().then(() => action?.(next)),
      DEFAULT_SAVE_TIMEOUT
    );
    if (outcome.kind === 'error') throw outcome.error;
    if (outcome.kind === 'timeout') {
      throw new Error(`save superó el tiempo máximo (${DEFAULT_SAVE_TIMEOUT} ms)`);
    }
  }

  private report(error: unknown, locale: string): void {
    console.error(error);
    this.snapshot?.onError?.(error, locale);
  }

  private listen(options: StartOptions): () => void {
    const channel = new LocaleBroadcast(options.broadcast, options.cookieName);
    channel.open({
      onMessage: message => this.receive(message),
      current: () => this.snapshot?.locale,
    });
    this.channel = channel;
    void this.catchUp(channel, options.origin);
    return () => {
      channel.close();
      this.channel = undefined;
    };
  }

  private async catchUp(channel: LocaleBroadcast, origin: Origin | undefined): Promise<void> {
    if (origin === 'backend') return;
    const mark = this.choices;
    const answer = await channel.ask();
    if (answer !== undefined) this.apply(answer, mark);
  }

  private receive(message: string): void {
    this.pending.sync();
    const next = this.valid(message);
    if (!next) return;
    this.choices += 1;
    this.wanted = next;
    this.snapshot?.instance.adopt(next);
  }

  private valid(value: unknown): string | undefined {
    const { locale, locales } = this.snapshot ?? { locale: '', locales: [] };
    const next = matchLocale(locales, value);
    if (next === (this.wanted ?? locale)) return undefined;
    return next;
  }

  private alive(mark: number): boolean {
    return this.choices === mark && !this.pending.isPending();
  }

  private apply(value: unknown, mark: number): void {
    const next = this.valid(value);
    if (next && this.alive(mark)) this.snapshot?.instance.adopt(next);
  }

  private watch(options: StartOptions): () => void {
    const ask = () => queryResolve(() => this.snapshot?.resolve?.());
    let active = true;
    if (options.origin === 'fallback') {
      const mark = this.choices;
      void retryResolve({
        query: ask,
        delays: RESOLVE_RETRY_DELAYS,
        alive: () => active && this.alive(mark),
        onAnswer: value => this.apply(value, mark),
        onFailure: error => this.report(error, this.snapshot?.locale ?? ''),
      });
    }
    const stopWatching = this.revalidate(ask, options.interval);
    return () => {
      active = false;
      stopWatching();
    };
  }

  private revalidate(ask: () => ReturnType<typeof queryResolve>, interval?: number | false) {
    if (!interval) return () => undefined;
    return watchVisibility(interval, () => {
      if (this.pending.isPending()) return;
      const mark = this.choices;
      void ask().then(outcome => {
        if (outcome.kind === 'error') this.report(outcome.error, this.snapshot?.locale ?? '');
        if (outcome.kind === 'value') this.apply(outcome.value, mark);
      });
    });
  }
}
