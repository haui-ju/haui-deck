import { useMemo, useSyncExternalStore } from 'react';
import { useI18n } from '@hooks/useI18n';
import { directionOf } from '@lib/locale/direction';
import type { Direction } from '@lib/locale/direction';
import type { Locale } from '@typings/i18n.type';

interface LocaleState {
  locale: Locale;
  dir: Direction;
  locales: readonly Locale[];
  defaultLocale: Locale;
  pending: boolean;
  setLocale: (locale: Locale) => Promise<boolean>;
  applyLocale: (locale: Locale) => Promise<boolean>;
  retrySave: () => Promise<boolean>;
  clearPending: () => void;
}

const notPending = () => false;

/**
 * Idioma activo, su dirección de escritura (`dir`: `'rtl'` o `'ltr'`), si hay un guardado pendiente y cómo cambiar de idioma.
 *
 * `setLocale` es la elección del usuario: aplica el idioma, lo guarda según `persist` y devuelve `false` solo si no se pudo cargar; si `save` falla el idioma se aplica igual y `pending` pasa a `true` (se reintenta solo; `retrySave()` lo fuerza y devuelve `true` si ya quedó guardado). `applyLocale` aplica un idioma que viene del backend y no llama a `save`. `clearPending()` borra el guardado pendiente y detiene sus reintentos: llámalo al cerrar la sesión, porque si dos personas comparten el navegador un idioma pendiente del usuario anterior se guardaría en la cuenta del siguiente.
 *
 * @example
 * const { locale, locales, setLocale, pending, retrySave, clearPending } = useLocale();
 */
export const useLocale = (): LocaleState => {
  const i18n = useI18n();
  const locale = useSyncExternalStore(i18n.subscribe, i18n.getLocale, i18n.getLocale);
  const pending = useSyncExternalStore(i18n.subscribe, i18n.isPending, notPending);

  return useMemo(
    () => ({
      locale,
      dir: directionOf(locale),
      locales: i18n.locales,
      defaultLocale: i18n.defaultLocale,
      pending,
      setLocale: i18n.setLocale,
      applyLocale: i18n.applyLocale,
      retrySave: i18n.retrySave,
      clearPending: i18n.clearPending,
    }),
    [i18n, locale, pending]
  );
};
