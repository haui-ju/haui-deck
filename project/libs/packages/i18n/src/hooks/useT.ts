import { useMemo, useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import type { Dictionary, Messages, Translator } from '@lib/i18n';
import { richTranslator } from '@lib/richTranslator';

/**
 * Función de traducción del idioma activo, con las claves prefijadas por su carpeta (`products.header.title`).
 *
 * Repinta al cambiar de idioma. Las claves, las variables y los valores posibles están tipados desde `Register`. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto). Una variable sin valor se pinta vacía.
 *
 * @example
 * const t = useT();
 * <h1>{t('products.header.title')}</h1>
 * <p>{t.rich('welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT = <D extends Dictionary = Messages>(): Translator<D> => {
  const i18n = useI18n();
  useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);
  const dictionary = i18n.getDictionary();

  return useMemo(() => richTranslator(dictionary as D), [dictionary]);
};
