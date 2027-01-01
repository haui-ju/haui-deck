import { cookies, headers } from 'next/headers';
import { unstable_rethrow as rethrow } from 'next/navigation';
import { cache } from 'react';
import { directionOf } from '@lib/direction';
import { DEFAULT_RESOLVE_TIMEOUT } from '@lib/defaults';
import type { Locale } from '@lib/i18n';
import { cookieOf, createPersist } from '@lib/i18n/persist/createPersist';
import { loadLocale } from '@lib/loadLocale';
import { matchLocale } from '@lib/matchLocale';
import { preferredLocale } from '@lib/preferredLocale';
import { validateConfig } from '@lib/validateConfig';
import { withTimeout } from '@lib/withTimeout';
import type { LoadedI18n, NextConfig } from './next.type';
import { routedLocale } from './routedLocale';

const matched = (config: NextConfig, value: unknown): Locale | undefined => {
  if (typeof value !== 'string') return undefined;
  return matchLocale(config.locales, value);
};

const fromBackend = async (config: NextConfig) => {
  const controller = new AbortController();
  const pending = Promise.resolve().then(() => config.resolve?.({ signal: controller.signal }));
  return withTimeout(pending, config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT, controller);
};

const fromRequest = async (config: NextConfig, cookieName: string): Promise<Locale> => {
  const saved = (await cookies()).get(cookieName)?.value;
  const acceptLanguage = (await headers()).get('accept-language');
  return preferredLocale(config, saved, acceptLanguage);
};

const fallbackAfter = async (
  config: NextConfig,
  cookieName: string,
  error: unknown
): Promise<Locale> => {
  const locale = await fromRequest(config, cookieName);
  console.error(error);
  config.onError?.(error, locale);
  return locale;
};

const decide = async (config: NextConfig, cookieName: string): Promise<Locale> => {
  if (config.routing) return routedLocale(config);
  if (!config.resolve) return fromRequest(config, cookieName);
  const outcome = await fromBackend(config);
  if (outcome.kind === 'timeout') {
    const limit = config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT;
    return fallbackAfter(
      config,
      cookieName,
      new Error(`resolve superó resolveTimeout (${limit} ms)`)
    );
  }
  if (outcome.kind === 'error') {
    rethrow(outcome.error);
    return fallbackAfter(config, cookieName, outcome.error);
  }
  if (outcome.value === undefined || outcome.value === null) {
    return fromRequest(config, cookieName);
  }
  return matched(config, outcome.value) ?? config.defaultLocale;
};

/**
 * Decide el idioma de la petición en el servidor y carga su diccionario.
 *
 * Orden: `resolve()` (tu backend, con `resolveTimeout`), la cookie de `persist.storage`, `Accept-Language` y `defaultLocale`; si `resolve` devuelve un idioma que no existe se usa `defaultLocale`; si falla (menos las señales internas de Next, como `cookies()` en una ruta estática, que se relanzan) o tarda más de `resolveTimeout`, se avisa a `onError` y se sigue el mismo orden que cuando no devuelve nada (cookie, `Accept-Language`, `defaultLocale`). La respuesta tardía se descarta. `loadTimeout` no aplica: el diccionario se carga en el servidor. Valida la config al llamarse (`locales` no vacío y sin repetidos, `defaultLocale` en `locales`, un cargador por idioma, `resolveTimeout` entero entre 1 y 2 147 483 647, `maxAge` finito y positivo) y lanza un `Error` que nombra la opción. Un cargador que no devuelve un objeto de traducciones lanza un error. Con `routing` (idioma en la URL) el idioma sale de `routing.url()`, validado contra `locales` (si no existe, `notFound()`), sin `resolve`, cookies ni cabeceras: la página puede ser estática. El resultado se comparte durante la petición (lo usan el layout y `getT`) y incluye `dir` (`'rtl'` o `'ltr'`) para `<html lang={i18n.locale} dir={i18n.dir}>` y se pasa tal cual al `I18nProvider` de `@haui-ju/i18n/next/client`.
 *
 * @param config - `NextConfig`. Como la de `createI18n`, pero `persist` es obligatorio y solo admite una cookie (`persist: { storage: 'cookie', save }`).
 *
 * @example
 * const i18n = await loadI18n(i18nConfig);
 * <I18nProvider {...i18n}>{children}</I18nProvider>
 */
export const loadI18n = cache(async (config: NextConfig): Promise<LoadedI18n> => {
  validateConfig(config);
  const cookie = cookieOf(config.persist);
  if (!cookie) {
    throw new Error(
      'En Next, persist.storage debe ser una cookie (persist: { storage: "cookie", save }): el servidor solo puede leer cookies'
    );
  }
  const locale = await decide(config, cookie.name);
  const dictionary = await loadLocale(config.loaders, locale);
  return {
    routing: Boolean(config.routing),
    locale,
    dir: directionOf(locale),
    locales: Object.freeze([...config.locales]),
    defaultLocale: config.defaultLocale,
    dictionary,
    cookie,
    save: createPersist(config.persist).save,
  };
});
