import type { Locale } from '@typings/i18n.type';

/**
 * Antepone un idioma a una ruta interna: `/about?x=1#a` con `en` da `/en/about?x=1#a`.
 *
 * Una ruta relativa a la página actual (`''`, `.`, `..`, `./x`, `../x`) se devuelve igual: el navegador la resuelve. Si no, el resultado empieza siempre por `/<locale>`: las barras iniciales repetidas de la ruta (`//evil.com`) se reducen a una, así nunca es una dirección de otro sitio. La ruta no debe traer ya un idioma (para cambiarlo, `swapLocale`).
 *
 * @param locale - `Locale`. Un idioma de `locales`; el que llama lo valida.
 * @param path - `string`. Ruta interna con o sin `/` inicial, con query y hash opcionales.
 * @returns `string`. La ruta con el idioma delante; `/` da `/<locale>`; una ruta relativa queda igual.
 *
 * @example
 * localePath('en', '/about?tab=1'); // '/en/about?tab=1'
 */
const RELATIVE = /^(?:\.{1,2}(?:[/?#]|$)|$)/;

export const localePath = (locale: Locale, path: string): string => {
  if (RELATIVE.test(path)) return path;
  const rest = path.replace(/^\/*/, '');
  if (!rest || /^[?#]/.test(rest)) return `/${locale}${rest}`;
  return `/${locale}/${rest}`;
};
