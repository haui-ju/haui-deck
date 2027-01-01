import type { Direction } from '@lib/direction';
import type { Config, Dictionary, Locale, Save } from '@lib/i18n';
import type { CookieSpec } from '@lib/i18n/persist/createPersist';

export interface LoadedI18n {
  locale: Locale;
  dir: Direction;
  locales: readonly Locale[];
  defaultLocale: Locale;
  dictionary: Dictionary;
  cookie: CookieSpec;
  save?: Save;
}

type CookieOptions = {
  type: 'cookie';
  /**
   * Nombre de la cookie.
   *
   * @default 'locale'
   */
  name?: string;
  /**
   * Duración de la cookie en milisegundos (se escribe como `max-age` en segundos).
   *
   * @default 31_536_000_000 (un año)
   */
  maxAge?: number;
};

type CookieSpecOption = 'cookie' | CookieOptions;

type NextPersist =
  | 'cookie'
  | (CookieOptions & { storage?: never; save?: never })
  | {
      /**
       * Cookie de caché del idioma; el servidor solo puede leer cookies.
       */
      storage: CookieSpecOption;
      /**
       * Guarda el idioma en tu backend al cambiarlo (un server action).
       *
       * @default undefined (no guarda en el backend)
       */
      save?: Save;
      type?: never;
      name?: never;
      maxAge?: never;
    };

/**
 * `Config` para Next: igual que la de `createI18n`, pero `persist` es obligatorio y solo admite una cookie (el servidor no puede leer `localStorage` ni `sessionStorage`).
 */
export type NextConfig = Omit<Config, 'persist' | 'loadTimeout'> & { persist: NextPersist };
