import type { Locale } from '../i18n/i18n.type';

/**
 * Busca entre `locales` el que coincide con una etiqueta de idioma del navegador (exacta, `pt-BR`, o solo el idioma, `pt`).
 *
 * @param locales - `readonly Locale[]`. Los idiomas disponibles.
 * @param tag - `string`. Etiqueta como `en-US`.
 */
export const matchLocale = (locales: readonly Locale[], tag: string): Locale | undefined => {
  const lower = tag.toLowerCase();
  const language = lower.split('-')[0];
  const exact = locales.find(locale => locale.toLowerCase() === lower);
  return exact ?? locales.find(locale => locale.toLowerCase().split('-')[0] === language);
};
