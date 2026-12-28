import { isApiError } from '@lib/ApiError';

const RETRY_STATUS = [429, 502, 503, 504];

/**
 * Dice si un error merece otro intento: fallos de red, tiempo agotado o los status 429, 502, 503 y 504. Un 4xx de cliente, un 500 o una cancelación no se repiten.
 *
 * @param error - `unknown`. El error de una petición.
 *
 * @returns `boolean`. `true` si conviene reintentar.
 *
 * @example
 * if (isRetryable(error)) scheduleAnotherTry();
 */
const isRetryable = (error: unknown): boolean => {
  if (!isApiError(error) || error.isCanceled) return false;
  return error.isNetwork || error.isTimeout || RETRY_STATUS.includes(error.status);
};

export default isRetryable;
