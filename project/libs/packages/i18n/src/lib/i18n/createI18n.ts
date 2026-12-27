import { I18n } from './index';
import type { Config } from './i18n.type';

/**
 * Crea la instancia de i18n de una aplicación (en Next, una por petición).
 *
 * @param config - `Config`. `locales`, `defaultLocale` y `loaders` son obligatorios; el resto es opcional.
 */
export const createI18n = (config: Config) => new I18n(config);
