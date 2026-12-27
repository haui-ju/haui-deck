import { catalogoApi } from '../../../../instances';
import { mapProduct } from '../list.get/input.mapper';
import type { UpdateProductInput, UpdateProductInputMapped } from './input.type';
import mapUpdateProductOutput from './output.mapper';
import type { UpdateProductOutput } from './output.type';

/**
 * Reemplaza un producto.
 *
 * @param output - `UpdateProductOutput`. El `id` y los datos completos del producto.
 *
 * @returns `Promise<UpdateProductInputMapped>`. El producto actualizado, ya mapeado.
 *
 * @example
 * const product = await updateProduct({ id, name: 'Mouse', price: 12, stock: 3 });
 */
const updateProduct = async (output: UpdateProductOutput): Promise<UpdateProductInputMapped> => {
  const { data } = await catalogoApi.put<UpdateProductInput>(
    `/v1/products/${output.id}`,
    mapUpdateProductOutput(output)
  );
  return mapProduct(data);
};

export default updateProduct;
