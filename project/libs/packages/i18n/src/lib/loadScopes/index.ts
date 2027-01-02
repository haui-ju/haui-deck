import { isPlainObject } from '@lib/isPlainObject';
import type { Dictionary, ScopeDictionaries, ScopeLoaders } from '@typings/i18n.type';

const prefixed = (scope: string, dictionary: Dictionary): [string, Dictionary[string]][] => {
  const entries = Object.entries(dictionary);
  if (scope === '') return entries;
  return entries.map(([key, entry]) => [`${scope}.${key}`, entry]);
};

const dictionaryOf = async (source: ScopeLoaders[string] | Dictionary): Promise<Dictionary> => {
  let dictionary: unknown = source;
  if (typeof source === 'function') dictionary = (await source()).default;
  if (!isPlainObject(dictionary)) {
    throw new Error('Un ámbito no devolvió un objeto de traducciones');
  }
  return dictionary as Dictionary;
};

/**
 * Junta los diccionarios de un idioma en uno solo con las claves prefijadas por su ámbito (`products.header.title`; el ámbito `''` no lleva prefijo).
 *
 * Con cargadores baja cada ámbito bajo demanda y en paralelo; con diccionarios ya importados solo los junta. Las claves se copian como propias, así que una clave `__proto__` no altera el prototipo del resultado. Lanza un error si un ámbito no es un objeto plano.
 *
 * @param scopes - `ScopeLoaders | ScopeDictionaries`. Ámbito → cargador (`() => import(...)`) o diccionario.
 *
 * @example
 * const en = await loadScopes({ products: () => import('./products/en.locale') });
 */
export async function loadScopes(scopes: ScopeLoaders | ScopeDictionaries): Promise<Dictionary> {
  const loaded = await Promise.all(
    Object.entries(scopes).map(async ([scope, source]) => {
      return prefixed(scope, await dictionaryOf(source));
    })
  );
  return Object.fromEntries(loaded.flat());
}
