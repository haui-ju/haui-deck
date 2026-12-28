import { useMemo, useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import type { Dictionary, Messages, ScopeMessages, ScopeName, Translator } from '@lib/i18n';
import { richTranslator } from '@lib/richTranslator';
import { scopedTranslator } from '@lib/scopedTranslator';

interface UseT {
  <P extends ScopeName>(scope: P): Translator<ScopeMessages<P>>;
  (scope?: null): Translator<ScopeMessages<''>>;
  <D extends Dictionary = Messages>(): Translator<D>;
}

/**
 * Función de traducción del idioma activo, con las claves relativas a un ámbito (`useT('products')` → `t('header.title')`). Sin ámbito (vacío, `null` o `undefined`) es el ámbito raíz, el de `src/i18n-app/` (`t('nav.logout')`).
 *
 * Repinta al cambiar de idioma. El ámbito, las claves, las variables y los valores posibles están tipados desde `Register`. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto). Una variable sin valor se pinta vacía.
 *
 * @param scope - `ScopeName | null`. Opcional: el ámbito (la ruta de la vista con puntos). Vacío, `null` o `undefined`: el raíz.
 * @returns `Translator`. `t` y `t.rich` del idioma activo.
 *
 * @example
 * const t = useT('products');
 * <h1>{t('header.title')}</h1>
 * <p>{t.rich('header.welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT: UseT = (scope?: string | null) => {
  const i18n = useI18n();
  useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);
  const dictionary = i18n.getDictionary();

  return useMemo(() => {
    const full = richTranslator(dictionary);
    if (!scope) return full;
    return scopedTranslator(full, scope);
  }, [dictionary, scope]) as never;
};
