'use client';

import type { Locale } from '@haui-ju/i18n';
import { useLocale, useT } from '@haui-ju/i18n/react';
import { useId } from 'react';
import type { FC } from 'react';
import { LOCALE_MAP } from '@i18n/locale.map';

/**
 * Selector accesible del idioma activo (con `<label>` y `lang`/`dir` en cada opción): cambiarlo navega a la misma ruta con el idioma nuevo; si el guardado en el backend quedó pendiente muestra un botón para reintentarlo.
 */
const LocaleSwitch: FC = () => {
  const { locale, locales, setLocale, pending, retrySave } = useLocale();
  const t = useT();
  const id = useId();

  return (
    <>
      <label htmlFor={id}>{t('nav.language')}</label>
      <select
        id={id}
        value={locale}
        onChange={event => void setLocale(event.target.value as Locale)}
      >
        {locales.map(code => (
          <option key={code} value={code} lang={LOCALE_MAP[code].lang} dir={LOCALE_MAP[code].dir}>
            {LOCALE_MAP[code].label}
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
