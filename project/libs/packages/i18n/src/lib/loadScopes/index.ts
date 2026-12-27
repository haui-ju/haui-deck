import type { Dictionary, ScopeDictionaries, ScopeLoaders } from '../i18n/i18n.type';

const prefixed = (scope: string, dictionary: Dictionary): Dictionary => {
  const entries = Object.entries(dictionary);
  if (scope === '') return Object.fromEntries(entries);
  return Object.fromEntries(entries.map(([key, entry]) => [`${scope}.${key}`, entry]));
};

const dictionaryOf = async (source: ScopeLoaders[string] | Dictionary): Promise<Dictionary> => {
  if (typeof source !== 'function') return source;
  return (await source()).default;
};

/**
 * Junta los diccionarios de un idioma en uno solo con las claves prefijadas por su ámbito (`products.header.title`; el ámbito `''` no lleva prefijo).
 *
 * Con cargadores baja cada ámbito bajo demanda y en paralelo; con diccionarios ya importados solo los junta.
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
  return Object.assign({}, ...loaded);
}
