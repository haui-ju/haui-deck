import type { InternalAxiosRequestConfig } from 'axios';
import { toApiError } from '@lib/ApiError';
import type { HttpInterceptor } from './interceptor.type';

interface LoggerOptions {
  label: string;
  enabled?: boolean;
  verbose?: boolean;
  onlyErrors?: boolean;
  onlySlow?: number;
  ignore?: number[];
}

type Timed = InternalAxiosRequestConfig & { _startedAt?: number };

const elapsedOf = (config: Timed | undefined): number | null => {
  if (config?._startedAt === undefined) return null;
  return Date.now() - config._startedAt;
};

/**
 * Registra en consola cada petición con su estado y duración. Nunca imprime cabeceras ni el token.
 *
 * @param label - `string`. Prefijo de cada línea.
 * @param enabled - `boolean`. Si es `false` no registra nada; el proyecto lo activa, por ejemplo solo en desarrollo. Por defecto `false`.
 * @param verbose - `boolean`. Incluye el body de la respuesta. Por defecto `false`.
 * @param onlyErrors - `boolean`. Registra solo las peticiones que fallan. Por defecto `false`.
 * @param onlySlow - `number`. Registra solo las que tardan al menos esos ms.
 * @param ignore - `number[]`. Status que no se registran.
 *
 * @returns `HttpInterceptor`. El interceptor de registro; vacío si `enabled` es `false`.
 *
 * @example
 * axiosFactory(url, { interceptors: [apiLogger({ label: 'config', enabled: isDev })] });
 */
const apiLogger = ({
  label,
  enabled = false,
  verbose = false,
  onlyErrors = false,
  onlySlow,
  ignore = [],
}: LoggerOptions): HttpInterceptor => {
  if (!enabled) return {};

  const line = (config: Timed | undefined) =>
    `[${label}] ${config?.method?.toUpperCase() ?? '?'} ${config?.baseURL ?? ''}${config?.url ?? ''}`;

  return {
    request: config => {
      (config as Timed)._startedAt = Date.now();
      return config;
    },
    response: response => {
      const elapsed = elapsedOf(response.config as Timed);
      const skipped = onlyErrors || ignore.includes(response.status);
      const fast = onlySlow !== undefined && (elapsed ?? 0) < onlySlow;
      if (skipped || fast) return response;
      const details: Record<string, unknown> = { params: response.config.params };
      if (verbose) details.data = response.data;
      console.warn(`${line(response.config)} ${response.status} ${elapsed ?? '?'}ms`, details);
      return response;
    },
    error: error => {
      const apiError = toApiError(error);
      const config = (error as { config?: Timed }).config;
      if (!ignore.includes(apiError.status)) {
        console.warn(
          `${line(config)} ✗ ${apiError.status || 'sin respuesta'} ${elapsedOf(config) ?? '?'}ms`,
          {
            message: apiError.message,
            body: apiError.body,
          }
        );
      }
      return Promise.reject(error);
    },
  };
};

export default apiLogger;
