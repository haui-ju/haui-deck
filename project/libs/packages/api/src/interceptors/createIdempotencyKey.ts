import generateId from './generateId';
import type { HttpInterceptor } from './interceptor.type';

export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

const DEFAULT_METHODS = ['POST', 'PATCH'];

/**
 * Agrega un `Idempotency-Key` único a las peticiones que no son idempotentes por naturaleza (`POST` y `PATCH`). Si ya trae uno, lo respeta.
 *
 * El backend usa la llave para no repetir el efecto si recibe la misma petición dos veces. Con ella `createRetry` ya puede reintentar un `POST`, y el reintento lleva la misma llave. Solo sirve si el backend soporta la cabecera; si no, no hace nada.
 *
 * @param methods - `string[]`. Los métodos que reciben llave. Por defecto `['POST', 'PATCH']`.
 *
 * @returns `HttpInterceptor`. El interceptor que pone la llave.
 *
 * @example
 * axiosFactory(URL, { interceptors: [createIdempotencyKey(), createRetry()] });
 */
const createIdempotencyKey = (methods: string[] = DEFAULT_METHODS): HttpInterceptor => ({
  request: config => {
    const method = (config.method ?? 'get').toUpperCase();
    if (!methods.includes(method)) return config;
    if (!config.headers.has(IDEMPOTENCY_HEADER))
      config.headers.set(IDEMPOTENCY_HEADER, generateId());
    return config;
  },
});

export default createIdempotencyKey;
