import { directionOf } from '@haui-ju/i18n';
import type { Direction, Locale } from '@haui-ju/i18n';

interface LocaleInfo {
  label: string;
  lang: string;
  dir: Direction;
}

const LOCALE_MAP: Record<Locale, LocaleInfo> = {
  es: { label: 'Español', lang: 'es', dir: directionOf('es') },
  en: { label: 'English', lang: 'en', dir: directionOf('en') },
  it: { label: 'Italiano', lang: 'it', dir: directionOf('it') },
  ja: { label: 'Japonés', lang: 'ja', dir: directionOf('ja') },
};

export const mapLocale = (locale: Locale) => ({ locale, ...LOCALE_MAP[locale] });

export const mapLocales = (locales: readonly Locale[]) => locales.map(mapLocale);
