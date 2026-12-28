import { ApiError } from '@lib/ApiError';
import type { HttpInterceptor } from './interceptor.type';

interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
}

/**
 * Limita las peticiones del lado del cliente: si se supera el máximo en la ventana, rechaza con un `ApiError` 429 (`code: 'RATE_LIMIT_CLIENT'`) sin llegar al servidor.
 *
 * @param maxRequests - `number`. Máximo de peticiones permitidas dentro de la ventana.
 * @param windowMs - `number`. Tamaño de la ventana, en ms.
 *
 * @returns `HttpInterceptor`. El interceptor que limita las peticiones.
 *
 * @example
 * createRateLimiter({ maxRequests: 30, windowMs: 10_000 }); // 30 cada 10 s
 */
const createRateLimiter = ({ maxRequests, windowMs }: RateLimitOptions): HttpInterceptor => {
  const timestamps: number[] = [];

  return {
    request: config => {
      const now = Date.now();
      while (timestamps.length && now - (timestamps[0] ?? now) > windowMs) timestamps.shift();
      if (timestamps.length >= maxRequests) {
        throw new ApiError({
          message: 'Demasiadas peticiones',
          status: 429,
          code: 'RATE_LIMIT_CLIENT',
        });
      }
      timestamps.push(now);
      return config;
    },
  };
};

export default createRateLimiter;
