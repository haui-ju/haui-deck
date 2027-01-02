import { useCallback } from 'react';
import { useLocale } from '@hooks/useLocale';
import { localePath } from '@lib/locale/localePath';
import type { Locale } from '@typings/i18n.type';

/**
 * Función que antepone el idioma a una ruta interna, para el idioma en la URL: `path('/about')` da `/es/about`.
 *
 * @returns `(path: string, locale?: Locale) => string`. Usa el idioma activo; con `locale` (uno de `locales`), ese. Un `locale` que no existe usa el activo.
 *
 * @example
 * const path = useLocalePath();
 * router.push(path('/products'));
 */
export const useLocalePath = (): ((path: string, locale?: Locale) => string) => {
  const { locale, locales } = useLocale();
  return useCallback(
    (path: string, other?: Locale) => {
      const chosen = locales.find(item => item === other) ?? locale;
      return localePath(chosen, path);
    },
    [locale, locales]
  );
};
