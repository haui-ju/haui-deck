import { useQuery } from '@tanstack/react-query';
import productsOptions from './options';
import type { ProductsOutput } from './output.type';

/**
 * Query de una página de productos.
 *
 * @param output - `ProductsOutput`. Página, tamaño y estado (opcionales).
 *
 * @returns `UseQueryResult`. `data` es un `ProductsInputMapped`.
 *
 * @example
 * const { data } = useGetProducts({ page: 1 });
 */
const useGetProducts = (output: ProductsOutput = {}) => useQuery(productsOptions(output));

export default useGetProducts;
