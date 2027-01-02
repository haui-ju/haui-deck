import type { Locale } from '@typings/i18n.type';

export interface LocaleChannel {
  post: (locale: Locale) => void;
  close: () => void;
}

const closed: LocaleChannel = { post: () => undefined, close: () => undefined };

/**
 * Abre el `BroadcastChannel` `haui-i18n:<nombre>` por el que las pestañas del mismo navegador se avisan del idioma elegido. Sin navegador o sin `BroadcastChannel` (SSR, navegadores viejos) devuelve un canal que no hace nada; nunca lanza.
 *
 * @param name - `string`. Nombre con el que se guarda el idioma (el de la cookie de `persist`).
 * @param onMessage - `(locale: string) => void`. Se llama con el idioma que eligió otra pestaña; no recibe lo que esta misma pestaña publica.
 * @returns `LocaleChannel`. `post(locale)` avisa a las demás pestañas; `close()` cierra el canal.
 *
 * @example
 * const channel = openLocaleChannel('locale', locale => console.log(locale));
 * channel.post('en');
 */
export const openLocaleChannel = (
  name: string,
  onMessage: (locale: string) => void
): LocaleChannel => {
  if (!globalThis.document || typeof globalThis.BroadcastChannel !== 'function') return closed;
  try {
    const channel = new BroadcastChannel(`haui-i18n:${name}`);
    channel.onmessage = event => {
      if (typeof event.data === 'string') onMessage(event.data);
    };
    return {
      post: locale => {
        try {
          channel.postMessage(locale);
        } catch {
          return;
        }
      },
      close: () => channel.close(),
    };
  } catch {
    return closed;
  }
};
