import { useContext } from 'react';
import type { I18nInstance } from '@typings/i18n.type';
import { I18nContext } from '@store/I18nContext';

/**
 * Instancia de `I18n` del `I18nProvider` más cercano; lanza un error claro si no hay ninguno.
 */
export const useI18n = (): I18nInstance => {
  const i18n = useContext(I18nContext);
  if (!i18n)
    throw new Error('useT, useLocale, useLocalePath y Link deben usarse dentro de <I18nProvider>');
  return i18n;
};
