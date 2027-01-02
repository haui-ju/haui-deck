import type { Locale } from '@typings/i18n.type';

const SEGMENT = /^\/*([^/?#]*)(.*)$/s;

/**
 * Quita el idioma del principio de una ruta si el primer segmento es uno de `locales`.
 *
 * Conserva query y hash y reduce las barras iniciales repetidas a una. Un primer segmento que no es un idioma (`/about`) deja la ruta igual.
 *
 * @param locales - `readonly Locale[]`. Los idiomas disponibles.
 * @param path - `string`. Ruta interna, con query y hash opcionales.
 * @returns `string`. Ruta que empieza por `/`; la raíz es `/`.
 *
 * @example
 * stripLocale(['es', 'en'], '/en/about?x=1'); // '/about?x=1'
 */
export const stripLocale = (locales: readonly Locale[], path: string): string => {
  const [, first, tail] = SEGMENT.exec(path) ?? ['', '', ''];
  if (!locales.includes(first)) return path.replace(/^\/*/, '/');
  if (tail.startsWith('/')) return tail;
  return `/${tail}`;
};
