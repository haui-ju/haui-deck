import type { Dictionary, Locale, Save } from '@lib/i18n';
import type { CookieSpec } from '@lib/i18n/persist/createPersist';

export interface LoadedI18n {
  locale: Locale;
  locales: readonly Locale[];
  defaultLocale: Locale;
  dictionary: Dictionary;
  cookie: CookieSpec;
  save?: Save;
}
