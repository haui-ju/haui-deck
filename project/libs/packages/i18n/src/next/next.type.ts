import type { Config, Dictionary, Locale, Save } from '@lib/i18n';
import type { CookieSpec } from '@lib/i18n/persist/createPersist';

export interface LoadedI18n {
  locale: Locale;
  locales: readonly Locale[];
  defaultLocale: Locale;
  dictionary: Dictionary;
  cookie: CookieSpec;
  save?: Save;
}

type CookieSpecOption = 'cookie' | { type: 'cookie'; name?: string; maxAge?: number };

type NextPersist =
  | 'cookie'
  | { type: 'cookie'; name?: string; maxAge?: number; storage?: never; save?: never }
  | { storage: CookieSpecOption; save?: Save; type?: never; name?: never; maxAge?: never };

/**
 * `Config` para Next: igual que la de `createI18n`, pero `persist` es obligatorio y solo admite una cookie (el servidor no puede leer `localStorage` ni `sessionStorage`).
 */
export type NextConfig = Omit<Config, 'persist' | 'loadTimeout'> & { persist: NextPersist };
