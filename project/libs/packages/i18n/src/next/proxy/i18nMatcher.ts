import { METADATA_ROUTES } from './metadataRoutes';
import { STATIC_EXTENSIONS } from './staticExtensions';

/**
 * Texto del `matcher` para copiar en `proxy.ts`: todo salvo `_next`, las rutas internas de desarrollo (`__nextjs…`), `api`, `/.well-known/`, las rutas de metadatos (`/icon`, `/apple-icon`, `/opengraph-image`, `/twitter-image`) y los archivos con una extensión conocida (`.png`, `.js`, `.json`…); una ruta con punto que no es un archivo (`/user/john.doe`) sí pasa por el proxy.
 *
 * El `matcher` de Next debe ser un literal en el archivo del proyecto (se analiza al compilar), así que no se puede importar: copia este valor.
 *
 * @example
 * export const config = { matcher: ['/((?!_next|__nextjs|api|\\.well-known|<rutas de metadatos>|.*\\.(?:ico|png|…)$).*)'] };
 */
export const i18nMatcher = `/((?!_next|__nextjs|api|\\.well-known|${METADATA_ROUTES}|.*\\.(?:${STATIC_EXTENSIONS.join('|')})$).*)`;
