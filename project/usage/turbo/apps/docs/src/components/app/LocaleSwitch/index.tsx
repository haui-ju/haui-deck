'use client';

import { useLocale } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import { mapLocales } from '@i18n/locale.map';

/**
 * Selector del idioma activo: cambiarlo navega a la misma ruta con el idioma nuevo; si el guardado en el backend quedó pendiente muestra un botón para reintentarlo.
 */
const LocaleSwitch: FC = () => {
  const { locale, locales, setLocale, pending, retrySave } = useLocale();

  return (
    <>
      <select
        aria-label="language"
        value={locale}
        onChange={event => void setLocale(event.target.value as typeof locale)}
      >
        {mapLocales(locales).map(item => (
          <option key={item.locale} value={item.locale}>
            {item.label}
          </option>
        ))}
      </select>
      {pending && (
        <button type="button" data-testid="pending" onClick={() => void retrySave()}>
          ↻
        </button>
      )}
    </>
  );
};

export default LocaleSwitch;
