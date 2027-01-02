import { cookies, headers } from 'next/headers';
import { unstable_rethrow as rethrow } from 'next/navigation';
import { cache } from 'react';
import { directionOf } from '@lib/locale/direction';
import {
  DEFAULT_RESOLVE_TIMEOUT,
  DEFAULT_REVALIDATE_INTERVAL,
  PENDING_SUFFIX,
} from '@lib/defaults';
import type { Locale } from '@typings/i18n.type';
import { cookieOf, createPersist } from '@lib/createPersist';
import { loadLocale } from '@lib/loadLocale';
import { matchLocale } from '@lib/locale/matchLocale';
import { preferredLocale } from './lib/preferredLocale';
import { validateConfig } from '@lib/validation/validateConfig';
import { withTimeout } from '@lib/sync/withTimeout';
import type { LoadedI18n, NextConfig, Origin, ResolveAction } from '@typings/next.type';
import { routedLocale } from './routedLocale';
import { serverActionOf } from './serverActionOf';

const matched = (config: NextConfig, value: unknown): Locale | undefined => {
  if (typeof value !== 'string') return undefined;
  return matchLocale(config.locales, value);
};

const fromBackend = async (config: NextConfig) => {
  const controller = new AbortController();
  const pending = Promise.resolve().then(() => config.resolve?.({ signal: controller.signal }));
  return withTimeout(pending, config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT, controller);
};

interface Decision {
  locale: Locale;
  origin: Origin;
}

const fromRequest = async (config: NextConfig, cookieName: string): Promise<Locale> => {
  const saved = (await cookies()).get(cookieName)?.value;
  const acceptLanguage = (await headers()).get('accept-language');
  return preferredLocale(config, saved, acceptLanguage);
};

const fallbackAfter = async (
  config: NextConfig,
  cookieName: string,
  error: unknown,
  quiet = false
): Promise<Decision> => {
  const locale = await fromRequest(config, cookieName);
  if (!quiet || config.dev) console.error(error);
  config.onError?.(error, locale);
  return { locale, origin: 'fallback' };
};

const pendingOf = async (config: NextConfig, cookieName: string): Promise<Locale | undefined> => {
  const value = (await cookies()).get(`${cookieName}${PENDING_SUFFIX}`)?.value;
  return matched(config, value);
};

const answered = async (
  config: NextConfig,
  cookieName: string,
  value: unknown
): Promise<Decision> => {
  if (value === undefined || value === null) {
    return { locale: await fromRequest(config, cookieName), origin: 'backend' };
  }
  return { locale: matched(config, value) ?? config.defaultLocale, origin: 'backend' };
};

const decide = async (config: NextConfig, cookieName: string): Promise<Decision> => {
  if (config.routing) return { locale: await routedLocale(config), origin: 'local' };
  const pending = await pendingOf(config, cookieName);
  if (pending) return { locale: pending, origin: 'local' };
  if (!config.resolve) return { locale: await fromRequest(config, cookieName), origin: 'local' };
  const outcome = await fromBackend(config);
  if (outcome.kind === 'timeout') {
    const limit = config.resolveTimeout ?? DEFAULT_RESOLVE_TIMEOUT;
    return fallbackAfter(
      config,
      cookieName,
      new Error(`resolve superó resolveTimeout (${limit} ms)`),
      true
    );
  }
  if (outcome.kind === 'error') {
    rethrow(outcome.error);
    return fallbackAfter(config, cookieName, outcome.error);
  }
  return answered(config, cookieName, outcome.value);
};

const revalidateOf = (config: NextConfig): LoadedI18n['revalidate'] => {
  if (config.revalidate === false) return false;
  return { minInterval: config.revalidate?.minInterval ?? DEFAULT_REVALIDATE_INTERVAL };
};

/**
 * Decide el idioma de la petición en el servidor y carga su diccionario.
 *
 * Orden: un guardado pendiente (cookie `<nombre>-pending`, sin consultar al backend), `resolve()` (tu backend, la fuente de la verdad, con `resolveTimeout` de 500 ms por defecto), la cookie de `persist.storage`, `Accept-Language` y `defaultLocale`; si `resolve` devuelve un idioma que no existe se usa `defaultLocale`; si falla (menos las señales internas de Next, como `cookies()` en una ruta estática, que se relanzan) o tarda más de `resolveTimeout`, se avisa a `onError` (el vencimiento de `resolveTimeout` solo va a `console.error` con `dev: true`, porque en móvil es normal) y se sigue el mismo orden que cuando no devuelve nada (cookie, `Accept-Language`, `defaultLocale`). La llamada se aborta (`signal`) al vencer; si el servidor no obtuvo respuesta (`origin: 'fallback'`) y `resolve` es una server action, `I18nProvider` la reintenta desde el cliente (1 s y 3 s) y aplica su respuesta (cookie + `router.refresh()`). `loadTimeout` no aplica: el diccionario se carga en el servidor. Valida la config al llamarse (`locales` no vacío y sin repetidos, `defaultLocale` en `locales`, un cargador por idioma, `resolveTimeout` entero entre 1 y 2 147 483 647, `maxAge` finito y positivo; `dev` llega al cliente en el resultado) y lanza un `Error` que nombra la opción. Un cargador que no devuelve un objeto de traducciones lanza un error. Con `routing` (idioma en la URL) el idioma sale de `routing.url()`, validado contra `locales` (si no existe, `notFound()`), sin `resolve`, cookies ni cabeceras: la página puede ser estática. El resultado se comparte durante la petición (lo usan el layout y `getT`) y incluye `origin` (`'backend'`, `'fallback'` o `'local'`), `dir` (`'rtl'` o `'ltr'`) para `<html lang={i18n.locale} dir={i18n.dir}>` y se pasa tal cual al `I18nProvider` de `@haui-ju/i18n/next/client`.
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
  const { locale, origin } = await decide(config, cookie.name);
  const dictionary = await loadLocale(config.loaders, locale);
  return {
    routing: Boolean(config.routing),
    locale,
    dir: directionOf(locale),
    locales: Object.freeze([...config.locales]),
    defaultLocale: config.defaultLocale,
    dictionary,
    cookie,
    dev: Boolean(config.dev),
    save: createPersist(config.persist, config.dev).save,
    resolve: serverActionOf(config.resolve as ResolveAction | undefined),
    origin,
    revalidate: revalidateOf(config),
  };
});
