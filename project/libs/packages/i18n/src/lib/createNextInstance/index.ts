import { DEFAULT_SAVE_TIMEOUT } from '../defaults';
import type { I18nInstance } from '../i18n/i18n.type';
import { createPersist } from '../i18n/persist/createPersist';
import { MissingKey } from '../missingKey';
import type { PendingSave } from '../pendingSave';
import { withTimeout } from '../withTimeout';
import type { LoadedI18n } from '../../next/next.type';

interface Options extends Omit<LoadedI18n, 'dir' | 'routing'> {
  pending: PendingSave;
  refresh: () => void;
  navigate?: (locale: string) => void;
  broadcast?: (locale: string) => void;
  onChoose?: () => void;
  onError?: (error: unknown, locale: string) => void;
  onMissingKey?: (key: string, locale: string) => void;
}

export interface NextInstance extends I18nInstance {
  adopt: (locale: string) => void;
}

const saveFailure = (outcome: { kind: string; error?: unknown }): unknown => {
  if (outcome.kind === 'error') return outcome.error;
  return new Error(`save superó el tiempo máximo (${DEFAULT_SAVE_TIMEOUT} ms)`);
};

/**
 * Instancia de i18n del cliente de Next: el servidor ya decidió el idioma y cargó el diccionario, así que cambiar de idioma es guardar, escribir la cookie y pedir al servidor que vuelva a renderizar (o, con `navigate`, ir a la misma ruta en el idioma nuevo).
 *
 * `setLocale` llama a `save` primero (como mucho 10 000 ms); si falla o vence, avisa a `onError`, deja el idioma pendiente de guardar (`isPending()`, `retrySave()`) y lo aplica igual (cookie, `broadcast` y `refresh` o `navigate`). Sin red (`navigator.onLine` en `false`) escribe la cookie pero no refresca ni navega, porque el servidor no responde y Next recargaría la página en blanco; al volver la red `NextSync` lo aplica. `applyLocale` no llama a `save` y borra el pendiente. `adopt` aplica un idioma que viene del backend o de otra pestaña sin tocar el pendiente. El idioma nuevo llega después por las props del provider.
 *
 * @param options - `Options`. Lo que devuelve `loadI18n` más `pending` (el guardado pendiente, que vive más que la instancia), `refresh` (`router.refresh`), `navigate` (`router.replace`, solo con el idioma en la URL: sustituye a `refresh`), `broadcast` (avisa a las demás pestañas), `onChoose` (se llama en cada elección del usuario) y `onError`.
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
    onChoose,
    onError,
    onMissingKey,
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

  const persisted = async (next: string): Promise<boolean> => {
    if (!save) return true;
    const outcome = await withTimeout(
      Promise.resolve().then(() => save(next)),
      DEFAULT_SAVE_TIMEOUT
    );
    if (outcome.kind === 'value') return true;
    const error = saveFailure(outcome);
    console.error(error);
    onError?.(error, next);
    return false;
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

  const settle = (next: string, saved: boolean) => {
    if (saved) pending.clear();
    else pending.mark(next);
    broadcast?.(next);
  };

  const change = async (next: string, saving: boolean): Promise<boolean> => {
    if (!locales.includes(next)) return false;
    if (saving) onChoose?.();
    const saved = !saving || (await persisted(next));
    persistence.write(next);
    if (saving) settle(next, saved);
    go(next);
    return true;
  };

  const apply = async (next: string): Promise<boolean> => {
    const applied = await change(next, false);
    if (applied) pending.clear();
    return applied;
  };

  return {
    locales,
    defaultLocale,
    getLocale: () => locale,
    getDictionary: () => dictionary,
    reportMissing: key => missing.report(key, locale),
    subscribe: pending.subscribe,
    isPending: pending.isPending,
    retrySave: pending.retry,
    setLocale: next => change(next, true),
    applyLocale: apply,
    adopt,
  };
};
