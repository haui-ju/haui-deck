/**
 * Texto del `matcher` para copiar en `proxy.ts`: todo salvo `_next`, `api` y los archivos con extensión.
 *
 * El `matcher` de Next debe ser un literal en el archivo del proyecto (se analiza al compilar), así que no se puede importar: copia este valor.
 *
 * @example
 * export const config = { matcher: ['/((?!_next|api|.*\\..*).*)'] };
 */
export const i18nMatcher = '/((?!_next|api|.*\\..*).*)';
