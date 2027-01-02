import { acceptedTags } from './acceptedTags';
import type { Locale } from '@typings/i18n.type';
import { matchLocale } from '@lib/locale/matchLocale';

interface Options {
  locales: readonly Locale[];
  defaultLocale: Locale;
  detect?: boolean;
}

const matched = (locales: readonly Locale[], value: unknown): Locale | undefined => {
  if (typeof value !== 'string') return undefined;
  return matchLocale(locales, value);
};

/**
 * Idioma preferido de una petición sin backend: el de la cookie, luego `Accept-Language` (salvo `detect: false`) y por último `defaultLocale`.
 *
 * @param options - `{ locales, defaultLocale, detect? }`. Los campos de la config de i18n.
 * @param saved - `unknown`. Valor de la cookie del idioma; se ignora si no coincide con `locales`.
 * @param acceptLanguage - `string | null | undefined`. Valor de la cabecera `Accept-Language`.
 * @returns `Locale`. Siempre uno de `locales`.
 *
 * @example
 * preferredLocale(config, cookies.get('locale')?.value, headers.get('accept-language'));
 */
export const preferredLocale = (
  options: Options,
  saved: unknown,
  acceptLanguage: string | null | undefined
): Locale => {
  const fromCookie = matched(options.locales, saved);
  if (fromCookie) return fromCookie;
  if (options.detect === false) return options.defaultLocale;
  for (const tag of acceptedTags(acceptLanguage)) {
    const match = matchLocale(options.locales, tag);
    if (match) return match;
  }
  return options.defaultLocale;
};
