import { queryOptions, skipToken } from '@tanstack/react-query';
import { PRODUCTS_KEYS } from '../shared/keys';
import getProduct from './service';

const fetcher = (id: string | undefined) => {
  if (id === undefined) return skipToken;
  return ({ signal }: { signal: AbortSignal }) => getProduct({ id }, signal);
};

/**
 * Key y función de un producto. Sin `id` no consulta.
 *
 * @param id - `string | undefined`. El producto, si ya se conoce.
 *
 * @returns `UseQueryOptions`. Para `useQuery` o `prefetchQuery`.
 *
 * @example
 * queryClient.prefetchQuery(productOptions(id));
 */
const productOptions = (id?: string) =>
  queryOptions({ queryKey: PRODUCTS_KEYS.detail(id), queryFn: fetcher(id) });

export default productOptions;
