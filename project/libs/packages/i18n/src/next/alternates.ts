import { localePath } from '@lib/locale/localePath';
import { stripLocale } from '@lib/locale/stripLocale';
import { routedLocale } from './routedLocale';
import type { Alternates, NextConfig } from '@typings/next.type';

/**
 * Rutas `canonical` y `languages` (con `x-default`) de una página para `generateMetadata`, en el modo `routing`.
 *
 * Devuelve rutas relativas: `metadataBase` del layout las vuelve absolutas. `x-default` apunta a `defaultLocale`.
 *
 * @param config - `NextConfig`. Con `routing`.
 * @param path - `string`. Ruta de la página sin idioma (`/`, `/about`).
 * @returns `Promise<Alternates>`. `{ canonical, languages }` listo para `metadata.alternates`.
 *
 * @example
 * export const generateMetadata = async () => ({ alternates: await alternates(i18nConfig, '/about') });
 */
export const alternates = async (config: NextConfig, path: string): Promise<Alternates> => {
  const current = await routedLocale(config);
  const bare = stripLocale(config.locales, path);
  const entries = config.locales.map(locale => [locale, localePath(locale, bare)]);
  return {
    canonical: localePath(current, bare),
    languages: {
      ...Object.fromEntries(entries),
      'x-default': localePath(config.defaultLocale, bare),
    },
  };
};
