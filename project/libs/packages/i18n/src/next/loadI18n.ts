import { cookies, headers } from 'next/headers';
import { unstable_rethrow as rethrow } from 'next/navigation';
import { cache } from 'react';
import type { Locale } from '@lib/i18n';
import { cookieOf, createPersist } from '@lib/i18n/persist/createPersist';
import { loadLocale } from '@lib/loadLocale';
import { matchLocale } from '@lib/matchLocale';
import { withTimeout } from '@lib/withTimeout';
import type { LoadedI18n, NextConfig } from './next.type';

const DEFAULT_TIMEOUT = 1500;

const acceptedTags = (header: string | null | undefined): string[] => {
  const weighted = (header ?? '')
    .split(',')
    .map(part => part.trim().split(';q='))
    .filter(([tag]) => tag)
    .map(([tag, q]) => ({ tag, q: Number(q ?? 1) }));
  return weighted.sort((a, b) => b.q - a.q).map(item => item.tag);
};

const fromBackend = async (config: NextConfig) => {
  const pending = Promise.resolve().then(config.resolve);
  return withTimeout(pending, config.resolveTimeout ?? DEFAULT_TIMEOUT);
};

const fromRequest = async (config: NextConfig, cookieName: string): Promise<Locale> => {
  const saved = (await cookies()).get(cookieName)?.value;
  if (saved && config.locales.includes(saved)) return saved;
  if (config.detect === false) return config.defaultLocale;
  const tags = acceptedTags((await headers()).get('accept-language'));
  for (const tag of tags) {
    const match = matchLocale(config.locales, tag);
    if (match) return match;
  }
  return config.defaultLocale;
};

const decide = async (config: NextConfig, cookieName: string): Promise<Locale> => {
  if (!config.resolve) return fromRequest(config, cookieName);
  const outcome = await fromBackend(config);
  if (outcome.kind === 'timeout') return config.defaultLocale;
  if (outcome.kind === 'error') {
    rethrow(outcome.error);
    console.error(outcome.error);
    config.onError?.(outcome.error, config.defaultLocale);
    return config.defaultLocale;
  }
  if (outcome.value === undefined || outcome.value === null) {
    return fromRequest(config, cookieName);
  }
  const value = outcome.value as Locale;
  if (config.locales.includes(value)) return value;
  return config.defaultLocale;
};

/**
 * Decide el idioma de la petición en el servidor y carga su diccionario.
 *
 * Orden: `resolve()` (tu backend, con `resolveTimeout`), la cookie de `persist.storage`, `Accept-Language` y `defaultLocale`; si `resolve` falla (menos las señales internas de Next, como `cookies()` en una ruta estática, que se relanzan), tarda o devuelve un idioma que no existe, se usa `defaultLocale`. El resultado se comparte durante la petición (lo usan el layout y `getT`) y se pasa tal cual al `I18nProvider` de `@haui-ju/i18n/next/client`.
 *
 * @param config - `NextConfig`. Como la de `createI18n`, pero `persist` es obligatorio y solo admite una cookie (`persist: { storage: 'cookie', save }`).
 *
 * @example
 * const i18n = await loadI18n(i18nConfig);
 * <I18nProvider {...i18n}>{children}</I18nProvider>
 */
export const loadI18n = cache(async (config: NextConfig): Promise<LoadedI18n> => {
  if (!config.locales.includes(config.defaultLocale)) {
    throw new Error(`defaultLocale "${config.defaultLocale}" no está en locales`);
  }
  const cookie = cookieOf(config.persist);
  if (!cookie) {
    throw new Error(
      'En Next, persist.storage debe ser una cookie (persist: { storage: "cookie", save }): el servidor solo puede leer cookies'
    );
  }
  const locale = await decide(config, cookie.name);
  const dictionary = await loadLocale(config.loaders, locale);
  return {
    locale,
    locales: config.locales,
    defaultLocale: config.defaultLocale,
    dictionary,
    cookie,
    save: createPersist(config.persist).save,
  };
});
