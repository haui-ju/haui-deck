import type { Direction } from '@lib/locale/direction';
import type { Config, Dictionary, Locale, Save, SameSite } from '@typings/i18n.type';
import type { CookieSpec } from '@lib/createPersist';

export type Origin = 'backend' | 'fallback' | 'local';

export type ResolveAction = () => Promise<Locale | string | null | undefined>;

export interface LoadedI18n {
  locale: Locale;
  dir: Direction;
  locales: readonly Locale[];
  defaultLocale: Locale;
  dictionary: Dictionary;
  cookie: CookieSpec;
  dev?: boolean;
  save?: Save;
  resolve?: ResolveAction;
  origin?: Origin;
  revalidate?: false | { minInterval: number };
  routing?: boolean;
}

export interface Alternates {
  canonical: string;
  languages: Record<string, string>;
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
   * Duración de la cookie en milisegundos (se escribe como `max-age` en segundos); número finito mayor que 0.
   *
   * @default 604_800_000 (7 días)
   */
  maxAge?: number;
  /**
   * Atributo `SameSite` de la cookie: `'lax'`, `'strict'` o `'none'` (`SameSite=None; Secure`, necesario para que el idioma se guarde dentro de un iframe de otro sitio; solo en https y en `localhost`; con `dev: true` se escribe `SameSite=Lax` sin `Secure`).
   *
   * @default 'lax'
   */
  sameSite?: SameSite;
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
       * Guarda el idioma en tu backend al cambiarlo (un server action). Si falla, el idioma se aplica igual y queda pendiente de guardar.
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
export type NextConfig = Omit<Config, 'persist' | 'loadTimeout' | 'saveTimeout' | 'broadcast'> & {
  persist: NextPersist;
  /**
   * Idioma en la URL (`/es/…`, `/en/…`): `url` devuelve el parámetro de la carpeta `[lang]` (el getter `lang` de `next/root-params`) y `param` es el nombre de esa carpeta. Con él, el idioma sale de la URL y las páginas pueden ser estáticas; `resolve` no se usa.
   *
   * @default undefined (modo cookie: el idioma sale de `resolve`, la cookie y `Accept-Language`)
   */
  routing?: {
    url: () => Promise<string | undefined>;
    /**
     * Nombre del parámetro de ruta que usa `generateStaticParams`.
     *
     * @default 'lang'
     */
    param?: string;
  };
};

/**
 * Lo que necesita `createI18nProxy`: el proxy no puede importar `next/root-params` ni los diccionarios, así que recibe solo estos campos de `NextConfig`.
 */
export type ProxyConfig = Pick<NextConfig, 'locales' | 'defaultLocale' | 'persist' | 'detect'>;
