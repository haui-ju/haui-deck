import { catalogoApi } from '../../../../instances';
import { mapProduct } from '../list.get/input.mapper';
import type { ProductInput, ProductInputMapped } from './input.type';
import type { ProductOutput } from './output.type';

/**
 * Detalle de un producto.
 *
 * @param id - `string`. El producto.
 * @param signal - `AbortSignal`. Cancela la petición; React Query lo entrega.
 *
 * @returns `Promise<ProductInputMapped>`. El producto ya mapeado.
 *
 * @example
 * const product = await getProduct({ id }, signal);
 */
const getProduct = async (
  { id }: ProductOutput,
  signal?: AbortSignal
): Promise<ProductInputMapped> => {
  const { data } = await catalogoApi.get<ProductInput>(`/v1/products/${id}`, { signal });
  return mapProduct(data);
};

export default getProduct;
