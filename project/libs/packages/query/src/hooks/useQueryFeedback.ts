import type { UseQueryResult } from '@tanstack/react-query';
import { MAX_RETRIES } from '@lib/retryPolicy';

export type QueryPhase = 'loading' | 'retrying' | 'error' | 'empty' | 'ready';

interface Common<TError> {
  attempt: number;
  maxAttempts: number;
  error: TError | null;
  retry: () => void;
}

export type QueryFeedbackState<TData, TError = Error> =
  | (Common<TError> & { phase: 'ready'; data: TData })
  | (Common<TError> & { phase: 'empty'; data: TData })
  | (Common<TError> & { phase: 'loading'; data: undefined })
  | (Common<TError> & { phase: 'retrying'; data: undefined })
  | (Common<TError> & { phase: 'error'; data: TData | undefined });

interface Options<TData> {
  isEmpty?: (data: TData) => boolean;
}

const isEmptyData = (data: unknown): boolean => {
  if (Array.isArray(data)) return data.length === 0;
  const items = (data as { items?: unknown } | null)?.items;
  return Array.isArray(items) && items.length === 0;
};

const phaseOf = <TData, TError>(
  query: UseQueryResult<TData, TError>,
  isEmpty: (data: TData) => boolean
): QueryPhase => {
  if (query.isError) return 'error';
  if (query.isPending) {
    if (query.failureCount > 0) return 'retrying';
    return 'loading';
  }
  if (isEmpty(query.data)) return 'empty';
  return 'ready';
};

/**
 * Convierte el estado de una consulta en una fase de pantalla: `loading`, `retrying` (con el número de intento), `error`, `empty` o `ready`. No pinta nada; cada proyecto decide la UI.
 *
 * Con `phase === 'ready'`, `data` ya no es `undefined`.
 *
 * @param query - `UseQueryResult`. El resultado de `useQuery` (por ejemplo `useGetPlants`).
 * @param isEmpty - `(data) => boolean`. Cuándo los datos cuentan como vacíos. Por defecto, un arreglo vacío o un `items` vacío.
 *
 * @returns `QueryFeedbackState`. `phase`, `data`, `attempt`, `maxAttempts`, `error` y `retry`.
 *
 * @example
 * const feedback = useQueryFeedback(useGetPlants({ companyId }));
 * if (feedback.phase !== 'ready') return <QueryFeedback {...feedback} />;
 * return <List rows={feedback.data} />;
 */
const useQueryFeedback = <TData, TError = Error>(
  query: UseQueryResult<TData, TError>,
  { isEmpty = isEmptyData }: Options<TData> = {}
): QueryFeedbackState<TData, TError> => {
  const phase = phaseOf(query, isEmpty);
  const common = {
    attempt: query.failureCount,
    maxAttempts: MAX_RETRIES,
    error: query.error,
    retry: () => void query.refetch(),
  };
  return { ...common, phase, data: query.data } as QueryFeedbackState<TData, TError>;
};

export default useQueryFeedback;
