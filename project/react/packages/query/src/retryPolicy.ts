import { isApiError, isRetryable } from '@haui-ju/api';

export const MAX_RETRIES = 5;

export const MAX_RETRY_AFTER = 30_000;

const retryAfterOf = (error: unknown): number | undefined => {
  if (!isApiError(error)) return undefined;
  return error.retryAfter;
};

/**
 * Política de reintentos de las consultas: hasta `MAX_RETRIES` veces, solo si el error lo merece (`isRetryable`) y sin esperar más de `MAX_RETRY_AFTER` si el backend pide una espera con `Retry-After`.
 *
 * @param failureCount - `number`. Fallos acumulados de la consulta.
 * @param error - `unknown`. El error que acaba de ocurrir.
 *
 * @returns `boolean`. `true` si React Query debe reintentar.
 *
 * @example
 * new QueryClient({ defaultOptions: { queries: { retry: retryPolicy, retryDelay } } });
 */
export const retryPolicy = (failureCount: number, error: unknown): boolean => {
  if (failureCount >= MAX_RETRIES || !isRetryable(error)) return false;
  return (retryAfterOf(error) ?? 0) <= MAX_RETRY_AFTER;
};

/**
 * Espera entre reintentos: lo que pida el backend con `Retry-After` o, si no, 500 ms duplicándose en cada intento, con tope de 10 s.
 *
 * @param failureCount - `number`. Fallos acumulados de la consulta.
 * @param error - `unknown`. El error que acaba de ocurrir. Opcional.
 *
 * @returns `number`. Milisegundos de espera.
 *
 * @example
 * retryDelay(0); // 500
 */
export const retryDelay = (failureCount: number, error?: unknown): number =>
  retryAfterOf(error) ?? Math.min(500 * 2 ** failureCount, 10_000);
