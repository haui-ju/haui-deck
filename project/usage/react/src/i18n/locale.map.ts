import type { Locale } from '@haui-ju/i18n';

interface LocaleInfo {
  label: string;
}

const LOCALE_MAP: Record<Locale, LocaleInfo> = {
  es: { label: 'Español' },
  en: { label: 'English' },
  it: { label: 'Italiano' },
  ja: { label: 'Japonés' },
  ko: { label: 'Coreano' },
};

export const mapLocale = (locale: Locale) => ({ locale, ...LOCALE_MAP[locale] });

export const mapLocales = (locales: readonly Locale[]) => locales.map(mapLocale);
