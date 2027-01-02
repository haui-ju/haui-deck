import type { BroadcastLike, BroadcastScope, Locale } from '@typings/i18n.type';

const NAMESPACE = 'i18n';

interface Handlers {
  onMessage: (locale: string) => void;
  current: () => Locale | undefined;
}

/**
 * Canal de `@haui-ju/web` por el que las pestañas del mismo navegador se avisan del idioma: namespace `i18n`, canal `locale-<nombre>` (el nombre de la cookie de `persist`, codificado para que no lleve `:`), así dos cookies distintas no se mezclan. Sin `broadcast` no hace nada. Nunca lanza: un fallo del canal no rompe el cambio de idioma.
 *
 * @param broadcast - `BroadcastLike | undefined`. La clase `Broadcast` de `@haui-ju/web/broadcast-channel`.
 * @param name - `string`. Nombre con el que se guarda el idioma (el de la cookie de `persist`).
 *
 * @example
 * const channel = new LocaleBroadcast(Broadcast, 'locale');
 * channel.open({ onMessage: locale => apply(locale), current: () => 'es' });
 * channel.post('en');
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
   * @param handlers - `{ onMessage, current }`. `onMessage` recibe cada idioma que publica otra pestaña (sin validar); `current` devuelve el idioma actual de esta.
   */
  open(handlers: Handlers): void {
    const { scope, channel } = this;
    if (!scope) return;
    try {
      this.stops.push(
        scope.subscribe(channel, (data: unknown) => {
          if (typeof data === 'string') handlers.onMessage(data);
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
   */
  post(locale: Locale): void {
    try {
      this.scope?.send(this.channel, locale);
    } catch {
      return;
    }
  }

  /**
   * Pregunta a las demás pestañas el idioma actual; devuelve la primera respuesta o `undefined` si no hay otras pestañas, nadie responde a tiempo, la respuesta no es un texto o se cerró el canal.
   *
   * @returns `Promise<string | undefined>`. El idioma respondido, sin validar contra `locales`.
   */
  async ask(): Promise<string | undefined> {
    if (!this.scope) return undefined;
    try {
      const answer = await this.scope.ask(this.channel, { signal: this.controller.signal });
      if (typeof answer === 'string') return answer;
      return undefined;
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
