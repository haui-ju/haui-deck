import type { Config, Dictionary, Messages, Translator } from '@lib/i18n';
import { richTranslator } from '@lib/richTranslator';
import { loadI18n } from './loadI18n';

/**
 * Función de traducción para server components: mismas claves y tipos que `useT`, pero `async` porque un server component no puede usar hooks.
 *
 * Comparte el resultado de `loadI18n` de la misma petición.
 *
 * @param config - `Config`. La misma que se pasa a `loadI18n`.
 *
 * @example
 * const t = await getT(i18nConfig);
 * <h1>{t('products.header.title')}</h1>
 */
export const getT = async <D extends Dictionary = Messages>(
  config: Config
): Promise<Translator<D>> => {
  const { dictionary } = await loadI18n(config);
  return richTranslator(dictionary as D);
};
