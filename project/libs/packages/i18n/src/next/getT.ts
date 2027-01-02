import type {
  Dictionary,
  Messages,
  ScopeMessages,
  ScopeName,
  Translator,
} from '@typings/i18n.type';
import { MissingKey } from '@lib/translation/missingKey';
import { richTranslator } from '@lib/translation/richTranslator';
import { scopedTranslator } from '@lib/translation/scopedTranslator';
import { loadI18n } from './loadI18n';
import type { NextConfig } from '@typings/next.type';

const REPORTERS = new WeakMap<NextConfig, MissingKey>();

const reporterOf = (config: NextConfig): MissingKey => {
  const cached = REPORTERS.get(config);
  if (cached) return cached;
  const created = new MissingKey(config.onMissingKey, config.dev);
  REPORTERS.set(config, created);
  return created;
};

interface GetT {
  <P extends ScopeName>(config: NextConfig, scope: P): Promise<Translator<ScopeMessages<P>>>;
  (config: NextConfig, scope?: null): Promise<Translator<ScopeMessages<''>>>;
  <D extends Dictionary = Messages>(config: NextConfig): Promise<Translator<D>>;
}

/**
 * Función de traducción para server components: mismas claves y tipos que `useT`, pero `async` porque un server component no puede usar hooks.
 *
 * Una clave que falta avisa una vez por clave e idioma (`onMissingKey` de `NextConfig`, y `console.warn` con `dev: true`). Comparte el resultado de `loadI18n` de la misma petición. Las claves son relativas al ámbito; sin ámbito (vacío, `null` o `undefined`), las del raíz.
 *
 * @param config - `NextConfig`. La misma que se pasa a `loadI18n`.
 * @param scope - `ScopeName | null`. Opcional: el ámbito (la ruta de la vista con puntos). Vacío, `null` o `undefined`: el raíz.
 * @returns `Promise<Translator>`. `t` y `t.rich` del idioma de la petición.
 *
 * @example
 * const t = await getT(i18nConfig, 'products');
 * <h1>{t('header.title')}</h1>
 */
export const getT: GetT = async (config: NextConfig, scope?: string | null) => {
  const { dictionary, locale } = await loadI18n(config);
  const reporter = reporterOf(config);
  const full = richTranslator(
    dictionary,
    key => reporter.report(key, locale),
    locale,
    reporter.invalid
  );
  if (!scope) return full as never;
  return scopedTranslator(full, scope) as never;
};
