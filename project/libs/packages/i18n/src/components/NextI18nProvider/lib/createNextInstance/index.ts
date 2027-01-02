import { DEFAULT_SAVE_TIMEOUT } from '@lib/defaults';
import type { I18nInstance } from '@typings/i18n.type';
import { createPersist } from '@lib/createPersist';
import { matchLocale } from '@lib/locale/matchLocale';
import { MissingKey } from '@lib/translation/missingKey';
import type { PendingSave } from '@lib/sync/pendingSave';
import { SaveQueue } from '@lib/sync/saveQueue';
import { withTimeout } from '@lib/sync/withTimeout';
import type { LoadedI18n } from '@typings/next.type';

interface Options extends Omit<LoadedI18n, 'dir' | 'routing'> {
  pending: PendingSave;
  refresh: () => void;
  navigate?: (locale: string) => void;
  broadcast?: (locale: string) => void;
  queue?: SaveQueue;
  onChoose?: (locale?: string) => number;
  current?: () => number;
  onError?: (error: unknown, locale: string) => void;
  onMissingKey?: (key: string, locale: string) => void;
}

export interface NextInstance extends I18nInstance {
  adopt: (locale: string) => void;
  clearPending: () => void;
}

const saveFailure = (outcome: { kind: string; error?: unknown }): unknown => {
  if (outcome.kind === 'error') return outcome.error;
  return new Error(`save superó el tiempo máximo (${DEFAULT_SAVE_TIMEOUT} ms)`);
};

/**
 * Instancia de i18n del cliente de Next: el servidor ya decidió el idioma y cargó el diccionario, así que cambiar de idioma es guardar, escribir la cookie y pedir al servidor que vuelva a renderizar (o, con `navigate`, ir a la misma ruta en el idioma nuevo).
 *
 * `setLocale` normaliza el idioma como `matchLocale` y lo aplica enseguida (cookie, `broadcast` y `refresh` o `navigate`) sin esperar a `save`; `save` corre por detrás en una cola (de uno en uno y en orden: gana el último clic; el mismo guardado no se repite) y, si falla o vence (como mucho 10 000 ms), avisa a `onError` y deja el idioma pendiente de guardar (`isPending()`, `retrySave()`). Sin red (`navigator.onLine` en `false`) escribe la cookie pero no refresca ni navega, porque el servidor no responde y Next recargaría la página en blanco; al volver la red `NextSync` lo aplica. `applyLocale` no llama a `save` y borra el pendiente. `adopt` aplica un idioma que viene del backend o de otra pestaña sin tocar el pendiente. `clearPending()` borra el pendiente y detiene sus reintentos (para el cierre de sesión). El idioma nuevo llega después por las props del provider.
 *
 * @param options - `Options`. Lo que devuelve `loadI18n` más `pending` (el guardado pendiente, que vive más que la instancia), `refresh` (`router.refresh`), `navigate` (`router.replace` con el idioma en la URL o el refresco coalescido en modo cookie: sustituye a `refresh`), `broadcast` (avisa a las demás pestañas), `queue` (la cola de guardados, que vive más que la instancia; sin ella la instancia crea la suya), `onChoose` (cuenta una elección del usuario, recibe su idioma y devuelve su número) y `current` (el número de la última elección), que el provider comparte con `NextSync`, y `onError`.
 */
export const createNextInstance = (options: Options): NextInstance => {
  const {
    locale,
    locales,
    defaultLocale,
    dictionary,
    cookie,
    dev,
    save,
    pending,
    refresh,
    navigate,
    broadcast,
    onError,
    onMissingKey,
  } = options;
  const counter = { value: 0 };
  const {
    queue = new SaveQueue(),
    onChoose = () => {
      counter.value += 1;
      return counter.value;
    },
    current = () => counter.value,
  } = options;
  const missing = new MissingKey(onMissingKey, dev);
  const persistence = createPersist(
    {
      type: 'cookie',
      name: cookie.name,
      maxAge: cookie.maxAge,
      sameSite: cookie.sameSite,
    },
    dev
  );

  const send = async (next: string): Promise<void> => {
    const outcome = await withTimeout(
      Promise.resolve().then(() => save?.(next)),
      DEFAULT_SAVE_TIMEOUT
    );
    if (outcome.kind === 'value') return;
    throw saveFailure(outcome);
  };

  const persisted = async (next: string, mark: number): Promise<boolean> => {
    if (!save) return true;
    try {
      await queue.run(
        next,
        () => send(next),
        () => mark !== current()
      );
      return true;
    } catch (error) {
      console.error(error);
      onError?.(error, next);
      return false;
    }
  };

  const go = (next: string) => {
    if (globalThis.navigator?.onLine === false) return;
    if (navigate) navigate(next);
    else refresh();
  };

  const adopt = (next: string) => {
    persistence.write(next);
    go(next);
  };

  const settle = async (next: string, mark: number) => {
    const saved = await persisted(next, mark);
    if (mark !== current()) return;
    if (saved && !pending.isPending()) return;
    if (saved) pending.clear();
    else pending.mark(next);
    broadcast?.(next);
  };

  const setLocale = async (input: string): Promise<boolean> => {
    const next = matchLocale(locales, input);
    if (!next) return false;
    const mark = onChoose(next);
    adopt(next);
    broadcast?.(next);
    void settle(next, mark);
    return true;
  };

  const applyLocale = async (input: string): Promise<boolean> => {
    const next = matchLocale(locales, input);
    if (!next) return false;
    adopt(next);
    pending.clear();
    return true;
  };

  const clearPending = () => {
    onChoose();
    pending.clear();
  };

  return {
    locales,
    defaultLocale,
    getLocale: () => locale,
    getDictionary: () => dictionary,
    reportMissing: key => missing.report(key, locale),
    reportRule: missing.invalid,
    subscribe: pending.subscribe,
    isPending: pending.isPending,
    retrySave: pending.retry,
    setLocale,
    applyLocale,
    adopt,
    clearPending,
  };
};
