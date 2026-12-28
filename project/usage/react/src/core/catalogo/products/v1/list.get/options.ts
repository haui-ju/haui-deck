import { queryOptions } from '@tanstack/react-query';
import { PRODUCTS_KEYS } from '../shared/keys';
import type { ProductsOutput } from './output.type';
import getProducts from './service';

/**
 * Key y función de una página de productos.
 *
 * @param output - `ProductsOutput`. Página, tamaño y estado (opcionales).
 *
 * @returns `UseQueryOptions`. Para `useQuery` o `queryClient.query`.
 *
 * @example
 * queryClient.query(productsOptions({ page: 1 })).catch(noop);
 */
const productsOptions = (output: ProductsOutput = {}) =>
  queryOptions({
    queryKey: PRODUCTS_KEYS.list(output.page, output.pageSize, output.status),
    queryFn: ({ signal }) => getProducts(output, signal),
  });

export default productsOptions;
