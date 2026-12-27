import { useMemo, useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import type { Locale } from '@lib/i18n';

interface LocaleState {
  locale: Locale;
  locales: readonly Locale[];
  defaultLocale: Locale;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
}

/**
 * Idioma activo y cómo cambiarlo.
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
      locales: i18n.locales,
      defaultLocale: i18n.defaultLocale,
      setLocale: i18n.setLocale,
      applyLocale: i18n.applyLocale,
    }),
    [i18n, locale]
  );
};
