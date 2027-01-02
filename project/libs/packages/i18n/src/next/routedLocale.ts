import { notFound } from 'next/navigation';
import type { Locale } from '@typings/i18n.type';
import type { NextConfig } from '@typings/next.type';

/**
 * Idioma de la URL de la petición (modo `routing`), validado contra `locales`; si no existe, responde 404 con `notFound()`.
 *
 * @param config - `NextConfig`. Debe traer `routing`.
 * @returns `Promise<Locale>`. Uno de `locales`, comparado tal cual (`/EN` no es `en`).
 *
 * @example
 * const locale = await routedLocale(i18nConfig);
 */
export const routedLocale = async (config: NextConfig): Promise<Locale> => {
  if (!config.routing) throw new Error('routedLocale necesita routing en la config de i18n');
  const segment = await config.routing.url();
  const locale = config.locales.find(item => item === segment);
  if (!locale) notFound();
  return locale;
};
