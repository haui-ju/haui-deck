import {
  defaultShouldDehydrateQuery,
  isServer,
  MutationCache,
  QueryCache,
  QueryClient,
  type QueryClientConfig,
} from '@tanstack/react-query';
import { isApiError } from '@haui-ju/api';
import { retryDelay, retryPolicy } from '@lib/retryPolicy';

export type ErrorSource = 'query' | 'mutation';

export interface CreateQueryClientConfig extends QueryClientConfig {
  /**
   * Gancho global de errores: se llama una vez por consulta o mutación que falla, salvo cancelaciones y las marcadas con `meta: { silent: true }`. Ahí va el reporte de errores (Sentry, logs).
   */
  onError?: (error: unknown, source: ErrorSource) => void;
}

const GC_TIME_MS = 30 * 60_000;

const gcTimeOf = (): number | undefined => {
  if (isServer) return undefined;
  return GC_TIME_MS;
};

const retryOf = () => {
  if (isServer) return false;
  return retryPolicy;
};

const onlyIfSuccess = (query: { state: { status: string } }) => query.state.status === 'success';

const isReportable = (error: unknown, meta?: Record<string, unknown>): boolean => {
  if (meta?.silent === true) return false;
  return !(isApiError(error) && error.isCanceled);
};

/**
 * Crea el `QueryClient` del proyecto con una configuración ya pensada; cualquier opción de `QueryClient` se puede pasar y gana sobre la nuestra.
 *
 * Por defecto:
 * - Consultas: en el navegador, hasta 5 reintentos con espera creciente o la de `Retry-After` (`retryPolicy` y `retryDelay`), solo si el error lo merece (`isRetryable`); así `failureCount` sirve para mostrar el progreso (`useQueryFeedback`). En el servidor no reintentan: una página no debe esperar 15 s por un backend caído, el navegador reintenta; datos frescos 5 min y 30 min en memoria sin uso (en el servidor no hay límite: el cliente vive una sola petición y un temporizador por consulta solo estorba); al volver a la pestaña o a la red solo se repiden si la última carga fue buena.
 * - Mutaciones: sin reintentos.
 * - Errores: pasan por `onError` (salvo cancelaciones y `meta.silent`); la librería no escribe en consola.
 * - SSR: la deshidratación incluye las consultas pendientes, para el streaming de Next.
 *
 * `defaultOptions` se mezcla por sección (`queries`, `mutations`, `hydrate`, `dehydrate`): pasar `queries.staleTime` no pierde el resto. Si se pasa un `queryCache` o `mutationCache` propio, ese manda y `onError` no se engancha.
 *
 * @param onError - `(error, source) => void`. Gancho global de errores. Opcional.
 * @param defaultOptions - `DefaultOptions`. Se mezcla por sección con los nuestros.
 * @param queryCache - `QueryCache`. Uno propio; si se pasa, `onError` no se engancha a las consultas.
 * @param mutationCache - `MutationCache`. Uno propio; si se pasa, `onError` no se engancha a las mutaciones. El resto de opciones de `QueryClient` se pasan tal cual.
 *
 * @returns `QueryClient`. Con los valores por defecto mezclados con los tuyos.
 *
 * @example
 * export const queryClient = createQueryClient({
 *   onError: (error, source) => reportError(error, source),
 *   defaultOptions: { queries: { staleTime: 60_000 } },
 * });
 */
const createQueryClient = ({
  onError,
  defaultOptions,
  queryCache,
  mutationCache,
  ...rest
}: CreateQueryClientConfig = {}) =>
  new QueryClient({
    ...rest,
    queryCache:
      queryCache ??
      new QueryCache({
        onError: (error, query) => {
          if (!isReportable(error, query.meta)) return;
          onError?.(error, 'query');
        },
      }),
    mutationCache:
      mutationCache ??
      new MutationCache({
        onError: (error, _variables, _context, mutation) => {
          if (!isReportable(error, mutation.meta)) return;
          onError?.(error, 'mutation');
        },
      }),
    defaultOptions: {
      queries: {
        retry: retryOf(),
        retryDelay,
        staleTime: 5 * 60_000,
        gcTime: gcTimeOf(),
        refetchOnWindowFocus: onlyIfSuccess,
        refetchOnReconnect: onlyIfSuccess,
        ...defaultOptions?.queries,
      },
      mutations: { retry: false, ...defaultOptions?.mutations },
      dehydrate: {
        shouldDehydrateQuery: query =>
          defaultShouldDehydrateQuery(query) || query.state.status === 'pending',
        ...defaultOptions?.dehydrate,
      },
      hydrate: defaultOptions?.hydrate,
    },
  });

export default createQueryClient;
