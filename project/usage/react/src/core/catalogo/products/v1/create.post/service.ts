import { catalogoApi } from '../../../../instances';
import { mapProduct } from '../list.get/input.mapper';
import type { CreateProductInput, CreateProductInputMapped } from './input.type';
import mapCreateProductOutput from './output.mapper';
import type { CreateProductOutput } from './output.type';

/**
 * Crea un producto.
 *
 * @param output - `CreateProductOutput`. Los datos del producto.
 *
 * @returns `Promise<CreateProductInputMapped>`. El producto creado, ya mapeado.
 *
 * @example
 * const product = await createProduct({ name: 'Mouse', price: 10, stock: 3 });
 */
const createProduct = async (output: CreateProductOutput): Promise<CreateProductInputMapped> => {
  const { data } = await catalogoApi.post<CreateProductInput>(
    '/v1/products',
    mapCreateProductOutput(output)
  );
  return mapProduct(data);
};

export default createProduct;
