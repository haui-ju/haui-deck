import { isAxiosError } from 'axios';
import retryAfterOf from '@lib/retryAfterOf';
import { IDEMPOTENCY_HEADER } from './createIdempotencyKey';
import type { HttpInterceptor, Retryable } from './interceptor.type';

interface RetryOptions {
  retries?: number;
  delay?: number;
  backoff?: 'fixed' | 'exponential';
  retryOn?: number[];
  maxRetryAfter?: number;
}

const IDEMPOTENT = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);

const retriableStatus = (
  status: number | undefined,
  code: string | undefined,
  retryOn: number[]
) => {
  if (status === undefined) return code === 'ERR_NETWORK';
  return retryOn.includes(status);
};

const waitFor = (attempt: number, delay: number, backoff: 'fixed' | 'exponential') => {
  if (backoff === 'exponential') return delay * 2 ** attempt;
  return delay;
};

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Reintenta con espera fija o creciente las peticiones que fallaron por el servidor (429, 502, 503, 504) o sin red.
 *
 * Si la respuesta trae `Retry-After` (segundos o fecha), espera eso en lugar de la espera calculada, hasta `maxRetryAfter`. Solo repite métodos idempotentes (`GET`, `HEAD`, `OPTIONS`, `PUT`, `DELETE`) o peticiones con `Idempotency-Key` (`createIdempotencyKey`): repetir un `POST` sin llave puede duplicar un efecto.
 *
 * @param retries - `number`. Cuántas veces repite. Por defecto 3.
 * @param delay - `number`. Espera entre intentos, en ms. Por defecto 500.
 * @param backoff - `'fixed' | 'exponential'`. Si la espera es fija o crece en cada intento. Por defecto `'exponential'`.
 * @param retryOn - `number[]`. Los status que se reintentan. Por defecto `[429, 502, 503, 504]`.
 * @param maxRetryAfter - `number`. Tope, en ms, de lo que se acepta esperar por un `Retry-After`; si pide más, no se reintenta. Por defecto 30 000.
 *
 * @returns `HttpInterceptor`. El interceptor de reintentos.
 *
 * @example
 * createRetry({ retries: 2, delay: 300, backoff: 'fixed' });
 */
const createRetry = ({
  retries = 3,
  delay = 500,
  backoff = 'exponential',
  retryOn = [429, 502, 503, 504],
  maxRetryAfter = 30_000,
}: RetryOptions = {}): HttpInterceptor => ({
  error: async (error, client) => {
    if (!isAxiosError(error) || !error.config) return Promise.reject(error);
    const config = error.config as Retryable;
    const method = (config.method ?? 'get').toUpperCase();
    const status = error.response?.status;
    const retriable = retriableStatus(status, error.code, retryOn);
    const attempt = config._retryCount ?? 0;
    const safe = IDEMPOTENT.has(method) || config.headers.has(IDEMPOTENCY_HEADER);
    if (!safe || !retriable || attempt >= retries) return Promise.reject(error);
    const retryAfter = retryAfterOf(error.response?.headers['retry-after']);
    if (retryAfter !== null && retryAfter > maxRetryAfter) return Promise.reject(error);
    config._retryCount = attempt + 1;
    await wait(retryAfter ?? waitFor(attempt, delay, backoff));
    return client.request(config);
  },
});

export default createRetry;
