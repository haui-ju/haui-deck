import { isPlainObject } from '@lib/isPlainObject';
import { loadScopes } from '@lib/loadScopes';
import type { Dictionary, Loaders, Locale } from '@typings/i18n.type';

const loadFrom = (loader: Loaders[Locale]) => {
  if (typeof loader === 'function') return loader();
  return loadScopes(loader);
};

/**
 * Carga el diccionario completo de un idioma con su cargador.
 *
 * @param loaders - `Loaders`. Los cargadores de `createI18n`.
 * @param locale - `Locale`. Idioma pedido; lanza un error si no tiene cargador o si el cargador no devuelve un objeto plano.
 */
export const loadLocale = async (loaders: Loaders, locale: Locale): Promise<Dictionary> => {
  const loader = loaders[locale];
  if (!loader) throw new Error(`No hay cargador para el idioma "${locale}"`);
  const dictionary = await loadFrom(loader);
  if (!isPlainObject(dictionary)) {
    throw new Error(`El cargador de "${locale}" no devolvió un objeto de traducciones`);
  }
  return dictionary as Dictionary;
};
