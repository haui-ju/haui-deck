import { DEFAULT_ROUTING_PARAM } from '@lib/defaults';
import type { NextConfig } from '@typings/next.type';

/**
 * Parámetros para `generateStaticParams`: una entrada por idioma, con la clave de `routing.param`.
 *
 * @param config - `NextConfig`. Usa `locales` y `routing.param` (por defecto `lang`).
 * @returns `Record<string, string>[]`. `[{ lang: 'es' }, { lang: 'en' }]`.
 *
 * @example
 * export const generateStaticParams = () => localeParams(i18nConfig);
 */
export const localeParams = (config: NextConfig): Record<string, string>[] => {
  const param = config.routing?.param ?? DEFAULT_ROUTING_PARAM;
  return config.locales.map(locale => ({ [param]: locale }));
};
