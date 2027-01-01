import { useMemo, useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import { directionOf } from '@lib/direction';
import type { Direction } from '@lib/direction';
import type { Locale } from '@lib/i18n';

interface LocaleState {
  locale: Locale;
  dir: Direction;
  locales: readonly Locale[];
  defaultLocale: Locale;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
}

/**
 * Idioma activo, su dirección de escritura (`dir`: `'rtl'` o `'ltr'`) y cómo cambiarlo.
 *
 * `setLocale` es la elección del usuario: guarda según `persist` y devuelve `false` sin cambiar nada si falla. `applyLocale` aplica un idioma que viene del backend y no llama a `save`.
 *
 * @example
 * const { locale, locales, setLocale } = useLocale();
 */
export const useLocale = (): LocaleState => {
  const i18n = useI18n();
  const locale = useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);

  return useMemo(
    () => ({
      locale,
      dir: directionOf(locale),
      locales: i18n.locales,
      defaultLocale: i18n.defaultLocale,
      setLocale: i18n.setLocale,
      applyLocale: i18n.applyLocale,
    }),
    [i18n, locale]
  );
};
