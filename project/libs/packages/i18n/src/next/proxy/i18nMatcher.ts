import { STATIC_EXTENSIONS } from './staticExtensions';

/**
 * Texto del `matcher` para copiar en `proxy.ts`: todo salvo `_next`, `api`, `/.well-known/` y los archivos con una extensión conocida (`.png`, `.js`, `.json`…); una ruta con punto que no es un archivo (`/user/john.doe`) sí pasa por el proxy.
 *
 * El `matcher` de Next debe ser un literal en el archivo del proyecto (se analiza al compilar), así que no se puede importar: copia este valor.
 *
 * @example
 * export const config = { matcher: ['/((?!_next|api|\\.well-known|.*\\.(?:ico|png|…)$).*)'] };
 */
export const i18nMatcher = `/((?!_next|api|\\.well-known|.*\\.(?:${STATIC_EXTENSIONS.join('|')})$).*)`;
