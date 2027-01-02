import { DEFAULT_SAVE_TIMEOUT, RESOLVE_RETRY_DELAYS, WANTED_TTL } from '@lib/defaults';
import type { NextInstance } from '../createNextInstance';
import type { Persistence } from '@lib/createPersist';
import { LocaleBroadcast } from '@lib/sync/localeBroadcast';
import type { Received } from '@lib/sync/localeBroadcast';
import { LocaleClock } from '@lib/sync/localeClock';
import type { LocaleMessage } from '@lib/sync/localeClock';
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
 * Lo que `NextI18nProvider` mantiene vivo entre renders: el guardado pendiente, el contador de elecciones del usuario y el idioma al que va la página (`wanted`: lo último que eligió el usuario o adoptó un mensaje, hasta que la página lo muestra o pasan 10 s (`WANTED_TTL`, que solo corre mientras no hay un guardado en curso: si el refresco se perdió o el servidor pinta otro idioma vuelven a valer `resolve`, los mensajes y `reconcile`); un mensaje se compara con él y no con lo pintado, así en una ráfaga alternada un mensaje intermedio que ya se repintó no hace ignorar al último), el idioma de la última elección versionada (`target`, misma caducidad), el canal entre pestañas (`broadcast`) y los reintentos y revalidaciones de `resolve` desde el cliente.
 *
 * Al volver la red (`online`) aplica el idioma de la cookie si la página sigue en otro (un cambio hecho sin red no pudo refrescar ni navegar). Con el idioma en la URL (`routing`) no hay canal entre pestañas ni consultas a `resolve`: cada pestaña sigue a su URL. Con `broadcast` (y sin `routing`) las pestañas se avisan del idioma (`{ locale, version }`, reloj híbrido de `LocaleClock`: solo se aplica un mensaje con una versión mayor que la de la elección vigente, y cada elección propia sube la versión, así todas acaban en la última sea cual sea el orden de llegada) y, al montar, esta pregunta a las otras el idioma actual (`ask`, cuya respuesta lleva versión) y lo aplica si es válido y el servidor no tomó el idioma del backend, el usuario no eligió y no hay un guardado pendiente; sin `broadcast` cada pestaña va por su cuenta. Una respuesta de `resolve` solo se aplica si el usuario no eligió otro idioma desde que se pidió y no hay un guardado pendiente ni en curso; aplicar es escribir la cookie y `router.refresh()` (o navegar, con el idioma en la URL). Guardados y reintentos pasan por una misma cola (`queue`): gana la última elección y el mismo guardado no se repite. `reconcile` corre al hidratar y en cada cambio del idioma pintado (no actúa mientras la página va hacia un idioma elegido que aún no pinta: la cookie la comparten las pestañas y en una ráfaga alternada tendría valores intermedios que harían volver atrás): si la cookie cambió después de que el servidor decidió el idioma (otra pestaña eligió otro mientras esta cargaba) se aplica la de la cookie; si no, la cookie se corrige con el idioma recibido (el backend manda); con el idioma en la URL no se sigue a la cookie. Con `broadcast` la cookie (que no tiene versión) no se sigue: si un repintado viejo llega después de la última elección versionada, `reconcile` vuelve a adoptar `target` (no con `origin: 'backend'`, que manda, ni con el idioma en la URL).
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

  private target?: string;

  private expiry?: ReturnType<typeof setTimeout>;

  private deferred = false;

  private readonly clock = new LocaleClock();

  private channel?: LocaleBroadcast;

  constructor(options: { persistence: Persistence; locales: readonly string[] }) {
    this.persistence = options.persistence;
    this.locales = options.locales;
    this.queue.onIdle(() => this.resume());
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
    if (locale) this.clock.tick();
    this.hold(locale, locale);
    return this.choices;
  };

  latest = (): number => this.choices;

  broadcast = (locale: string): void => {
    this.channel?.post(locale, this.clock.version());
  };

  start(options: StartOptions): () => void {
    const stops: (() => void)[] = [this.followOnline()];
    const { resolves, routing } = options;
    if (!routing) stops.push(this.listen(options));
    if (resolves && !routing) stops.push(this.watch(options));
    this.pending.start();
    return () => {
      for (const stop of stops) stop();
      clearTimeout(this.expiry);
      this.pending.dispose();
    };
  }

  reconcile(origin: Origin | undefined, routing: boolean): void {
    const current = this.snapshot;
    if (!current) return;
    if (this.wanted && this.wanted !== current.locale) return;
    const saved = this.persistence.read();
    const next = matchLocale(this.locales, saved);
    const target = this.channel && this.target;
    const stale = !routing && origin !== 'backend' && target && target !== current.locale;
    if (stale) {
      this.wanted = target;
      current.instance.adopt(target);
      return;
    }
    const follows = !routing && origin !== 'backend' && next && next !== current.locale;
    if (follows && !target) {
      this.choices += 1;
      this.hold(next, undefined);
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

  private resume(): void {
    if (!this.deferred) return;
    this.deferred = false;
    this.arm();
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
      current: () => this.currentMessage(),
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
    if (answer !== undefined) this.apply(answer.locale, mark, { version: answer.version });
  }

  private currentMessage(): LocaleMessage | undefined {
    const locale = this.snapshot?.locale;
    if (locale === undefined) return undefined;
    return { locale, version: this.clock.version() };
  }

  private hold(wanted: string | undefined, target: string | undefined): void {
    clearTimeout(this.expiry);
    this.expiry = undefined;
    this.wanted = wanted;
    this.target = target;
    this.deferred = false;
    this.arm();
  }

  private arm(): void {
    if (this.wanted === undefined && this.target === undefined) return;
    this.expiry = setTimeout(() => {
      this.expiry = undefined;
      if (this.queue.isBusy()) {
        this.deferred = true;
        return;
      }
      this.wanted = undefined;
      this.target = undefined;
    }, WANTED_TTL);
  }

  private take(version: unknown): boolean {
    const accepted = this.clock.accepts(version);
    if (!accepted) return false;
    this.clock.take(accepted);
    return true;
  }

  private differs(next: string): boolean {
    return next !== (this.wanted ?? this.snapshot?.locale);
  }

  private receive({ locale, version }: Received): void {
    this.pending.sync();
    const next = matchLocale(this.snapshot?.locales ?? [], locale);
    if (!next || !this.take(version)) return;
    this.choices += 1;
    const moves = this.differs(next);
    if (moves) this.hold(next, next);
    else this.hold(this.wanted, next);
    if (moves) this.snapshot?.instance.adopt(next);
  }

  private alive(mark: number): boolean {
    return this.choices === mark && !this.pending.isPending() && !this.queue.isBusy();
  }

  private apply(value: unknown, mark: number, versioned?: { version: unknown }): void {
    const next = matchLocale(this.snapshot?.locales ?? [], value);
    if (!next || !this.alive(mark)) return;
    if (versioned && !this.take(versioned.version)) return;
    if (this.differs(next)) this.snapshot?.instance.adopt(next);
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
