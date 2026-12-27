import { loadScopes } from '../loadScopes';
import type { Dictionary, Loaders, Locale } from '../i18n/i18n.type';

/**
 * Carga el diccionario completo de un idioma con su cargador.
 *
 * @param loaders - `Loaders`. Los cargadores de `createI18n`.
 * @param locale - `Locale`. Idioma pedido; lanza un error si no tiene cargador.
 */
export const loadLocale = async (loaders: Loaders, locale: Locale): Promise<Dictionary> => {
  const loader = loaders[locale];
  if (!loader) throw new Error(`No hay cargador para el idioma "${locale}"`);
  if (typeof loader === 'function') return loader();
  return loadScopes(loader);
};
