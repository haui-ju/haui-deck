import { useQuery } from '@tanstack/react-query';
import productOptions from './options';
import type { ProductOutput } from './output.type';

/**
 * Query de un producto; no consulta mientras no haya `id`.
 *
 * @param id - `string | undefined`. El producto, si ya se conoce.
 *
 * @returns `UseQueryResult`. `data` es un `Product`.
 *
 * @example
 * const { data: product } = useGetProduct({ id });
 */
const useGetProduct = ({ id }: Partial<ProductOutput>) => useQuery(productOptions(id));

export default useGetProduct;
