import type { Locale } from '@typings/i18n.type';
import { localePath } from '@lib/locale/localePath';
import { stripLocale } from '@lib/locale/stripLocale';

/**
 * Cambia el idioma de una ruta: quita el actual (si lo trae) y pone `locale`; conserva query y hash.
 *
 * @param locales - `readonly Locale[]`. Los idiomas disponibles.
 * @param locale - `Locale`. El idioma nuevo, uno de `locales`.
 * @param path - `string`. Ruta interna con el idioma actual, por ejemplo `/es/about?x=1#a`.
 * @returns `string`. `/en/about?x=1#a`. Un `locale` que no está en `locales` devuelve la ruta sin idioma (`/about?x=1#a`).
 *
 * @example
 * swapLocale(['es', 'en'], 'en', '/es/about'); // '/en/about'
 */
export const swapLocale = (locales: readonly Locale[], locale: Locale, path: string): string => {
  const bare = stripLocale(locales, path);
  if (!locales.includes(locale)) return bare;
  return localePath(locale, bare);
};
