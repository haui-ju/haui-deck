import type { I18nInstance } from '../i18n/i18n.type';
import { createPersist } from '../i18n/persist/createPersist';
import type { LoadedI18n } from '../../next/next.type';

interface Options extends LoadedI18n {
  refresh: () => void;
  onError?: (error: unknown, locale: string) => void;
}

/**
 * Instancia de i18n del cliente de Next: el servidor ya decidió el idioma y cargó el diccionario, así que cambiar de idioma es guardar, escribir la cookie y pedir al servidor que vuelva a renderizar.
 *
 * `setLocale` llama a `save` primero y, si falla, devuelve `false` sin tocar la cookie ni refrescar; `applyLocale` no llama a `save`. El idioma nuevo llega después por las props del provider.
 *
 * @param options - `Options`. Lo que devuelve `loadI18n` más `refresh` (`router.refresh`) y `onError`.
 */
export const createNextInstance = (options: Options): I18nInstance => {
  const { locale, locales, defaultLocale, dictionary, cookie, save, refresh, onError } = options;
  const persistence = createPersist({ type: 'cookie', name: cookie.name, maxAge: cookie.maxAge });

  const change = async (next: string, saving: boolean): Promise<boolean> => {
    if (!locales.includes(next)) return false;
    try {
      if (saving) await save?.(next);
    } catch (error) {
      console.error(error);
      onError?.(error, next);
      return false;
    }
    persistence.write(next);
    refresh();
    return true;
  };

  return {
    locales,
    defaultLocale,
    getLocale: () => locale,
    getDictionary: () => dictionary,
    subscribe: () => () => undefined,
    setLocale: next => change(next, true),
    applyLocale: next => change(next, false),
  };
};
