import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { cookieOf } from '@lib/createPersist';
import { DEFAULT_COOKIE_NAME } from '@lib/defaults';
import { localePath } from '@lib/locale/localePath';
import { preferredLocale } from '../lib/preferredLocale';
import { validateBase } from '@lib/validation/validateBase';
import type { ProxyConfig } from '@typings/next.type';
import { METADATA_ROUTES } from './metadataRoutes';
import { STATIC_EXTENSIONS } from './staticExtensions';

const SKIPPED = new RegExp(
  `^/(?:_next|api|\\.well-known)(?:/|$)|^/__nextjs|^/${METADATA_ROUTES}|\\.(?:${STATIC_EXTENSIONS.join('|')})$`,
  'i'
);

const firstSegment = (pathname: string): string => pathname.split('/')[1];

const hasLocale = (config: ProxyConfig, pathname: string): boolean =>
  config.locales.includes(firstSegment(pathname));

const canonicalOf = (config: ProxyConfig, pathname: string): string | undefined => {
  const first = firstSegment(pathname).toLowerCase();
  return config.locales.find(locale => locale.toLowerCase() === first);
};

/**
 * `proxy` de Next 16 para el idioma en la URL: una ruta sin idioma (`/about`) se redirige (307) a `/<idioma>/about`, y una con el idioma en otras mayúsculas (`/ES/about`) se redirige (308) a la forma canónica (`/es/about`) conservando ruta y query.
 *
 * El idioma sale de la cookie de `persist`, luego de `Accept-Language` (salvo `detect: false`) y por último de `defaultLocale`; siempre es uno de `locales`, nunca un dato de la petición, y la ruta se reduce a una sola `/` inicial, así que no hay redirección abierta (`//evil.com` queda en `/es/evil.com`). Las rutas con un idioma válido, `_next`, `__nextjs…`, `api`, `/.well-known/`, las rutas de metadatos (`/icon`, `/apple-icon`, `/opengraph-image`, `/twitter-image`) y los archivos con una extensión conocida (`STATIC_EXTENSIONS`: imágenes, `.js`, `.json`, fuentes…) continúan; una ruta con punto que no es un archivo (`/user/john.doe`, `/docs/v1.2`) se prefija. Valida `config` al crearse (`locales`, `defaultLocale`, `maxAge`) y lanza un `Error` claro. No llama a `resolve`. La redirección lleva `Cache-Control: private, no-store` y `Vary` porque depende de la cookie y de la cabecera.
 *
 * @param config - `ProxyConfig`. `locales`, `defaultLocale`, `persist` y `detect` de la config de i18n. No se pasa `i18nConfig` entero: el proxy no puede importar `next/root-params` (no existe en el proxy) ni los diccionarios, así que el proxy declara esos campos.
 * @returns `(request: NextRequest) => NextResponse`. Exportar como `proxy` en `proxy.ts`, junto a un `matcher` literal (ver `i18nMatcher`).
 *
 * @example
 * export const proxy = createI18nProxy({ locales: ['es', 'en'], defaultLocale: 'es', persist: 'cookie' });
 * export const config = { matcher: [i18nMatcher] };
 */
export const createI18nProxy = (config: ProxyConfig) => {
  validateBase(config);
  const cookieName = cookieOf(config.persist)?.name ?? DEFAULT_COOKIE_NAME;

  return (request: NextRequest): NextResponse => {
    const { pathname } = request.nextUrl;
    if (SKIPPED.test(pathname) || hasLocale(config, pathname)) return NextResponse.next();
    const canonical = canonicalOf(config, pathname);
    if (canonical) {
      const fixed = request.nextUrl.clone();
      fixed.pathname = `/${canonical}${pathname.slice(firstSegment(pathname).length + 1)}`;
      return NextResponse.redirect(fixed, 308);
    }
    const locale = preferredLocale(
      config,
      request.cookies.get(cookieName)?.value,
      request.headers.get('accept-language')
    );
    const target = request.nextUrl.clone();
    target.pathname = localePath(locale, pathname);
    const response = NextResponse.redirect(target, 307);
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Vary', 'Cookie, Accept-Language');
    return response;
  };
};
