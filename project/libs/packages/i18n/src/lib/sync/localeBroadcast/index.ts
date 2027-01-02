import type { LocaleMessage, LocaleVersion } from '@lib/sync/localeClock';
import type { BroadcastLike, BroadcastScope, Locale } from '@typings/i18n.type';

const NAMESPACE = 'i18n';

/**
 * Lo que llega por el canal sin validar: el idioma (ya comprobado como texto) y la versión tal cual se recibió.
 */
export interface Received {
  locale: string;
  version: unknown;
}

interface Handlers {
  onMessage: (message: Received) => void;
  current: () => LocaleMessage | undefined;
}

const received = (data: unknown): Received | undefined => {
  if (typeof data !== 'object' || data === null) return undefined;
  const { locale, version } = data as Record<string, unknown>;
  if (typeof locale !== 'string') return undefined;
  return { locale, version };
};

/**
 * Canal de `@haui-ju/web` por el que las pestañas del mismo navegador se avisan del idioma (`{ locale, version }`, con la versión de `LocaleClock`; un mensaje sin forma de idioma se ignora): namespace `i18n`, canal `locale-<nombre>` (el nombre de la cookie de `persist`, codificado para que no lleve `:`), así dos cookies distintas no se mezclan. Sin `broadcast` no hace nada. Nunca lanza: un fallo del canal no rompe el cambio de idioma.
 *
 * @param broadcast - `BroadcastLike | undefined`. La clase `Broadcast` de `@haui-ju/web/broadcast-channel`.
 * @param name - `string`. Nombre con el que se guarda el idioma (el de la cookie de `persist`).
 *
 * @example
 * const channel = new LocaleBroadcast(Broadcast, 'locale');
 * channel.open({ onMessage: ({ locale, version }) => apply(locale, version), current: () => message });
 * channel.post('en', version);
 */
export class LocaleBroadcast {
  private readonly scope?: BroadcastScope;

  private readonly channel: string;

  private readonly stops: (() => void)[] = [];

  private readonly controller = new AbortController();

  constructor(broadcast: BroadcastLike | undefined, name: string) {
    this.channel = `locale-${encodeURIComponent(name)}`;
    this.scope = LocaleBroadcast.scopeOf(broadcast);
  }

  /**
   * Escucha lo que eligen las otras pestañas y responde a las que preguntan con el idioma actual.
   *
   * @param handlers - `{ onMessage, current }`. `onMessage` recibe cada idioma y versión que publica otra pestaña (sin validar contra `locales` ni el reloj); `current` devuelve el idioma actual de esta con su versión.
   */
  open(handlers: Handlers): void {
    const { scope, channel } = this;
    if (!scope) return;
    try {
      this.stops.push(
        scope.subscribe(channel, (data: unknown) => {
          const message = received(data);
          if (message) handlers.onMessage(message);
        }),
        scope.answer(channel, () => handlers.current())
      );
    } catch {
      return;
    }
  }

  /**
   * Avisa a las demás pestañas del idioma de esta (no llega a esta misma).
   *
   * @param locale - `Locale`. El idioma elegido o ya guardado.
   * @param version - `LocaleVersion`. La versión de la elección que lo originó.
   */
  post(locale: Locale, version: LocaleVersion): void {
    try {
      this.scope?.send(this.channel, { locale, version });
    } catch {
      return;
    }
  }

  /**
   * Pregunta a las demás pestañas el idioma actual; devuelve la primera respuesta o `undefined` si no hay otras pestañas, nadie responde a tiempo, la respuesta no tiene forma de idioma o se cerró el canal.
   *
   * @returns `Promise<Received | undefined>`. El idioma y la versión respondidos, sin validar.
   */
  async ask(): Promise<Received | undefined> {
    if (!this.scope) return undefined;
    try {
      const answer = await this.scope.ask(this.channel, { signal: this.controller.signal });
      return received(answer);
    } catch {
      return undefined;
    }
  }

  /**
   * Deja de escuchar y de responder, y cancela la pregunta en curso. Se puede llamar más de una vez.
   */
  close(): void {
    this.controller.abort();
    for (const stop of this.stops.splice(0)) stop();
  }

  private static scopeOf(broadcast: BroadcastLike | undefined): BroadcastScope | undefined {
    if (!broadcast) return undefined;
    try {
      return broadcast.in(NAMESPACE);
    } catch {
      return undefined;
    }
  }
}
