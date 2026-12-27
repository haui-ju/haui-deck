import { catalogoApi } from '../../../../instances';
import mapProductsInput from './input.mapper';
import type { ProductsInput, ProductsInputMapped } from './input.type';
import mapProductsOutput from './output.mapper';
import type { ProductsOutput } from './output.type';

/**
 * Página de productos.
 *
 * @param output - `ProductsOutput`. Página, tamaño y estado (todos opcionales).
 * @param signal - `AbortSignal`. Cancela la petición; React Query lo entrega.
 *
 * @returns `Promise<ProductsInputMapped>`. La página ya mapeada.
 *
 * @example
 * const { items } = await getProducts({ page: 1, status: 'active' }, signal);
 */
const getProducts = async (
  output: ProductsOutput = {},
  signal?: AbortSignal
): Promise<ProductsInputMapped> => {
  const { data } = await catalogoApi.get<ProductsInput>('/v1/products', {
    params: mapProductsOutput(output),
    signal,
  });
  return mapProductsInput(data);
};

export default getProducts;
