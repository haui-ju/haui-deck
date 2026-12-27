import { catalogoApi } from '../../../../instances';
import type { RemoveProductOutput } from './output.type';

/**
 * Elimina un producto.
 *
 * @param id - `string`. El producto.
 *
 * @example
 * await removeProduct({ id });
 */
const removeProduct = async ({ id }: RemoveProductOutput): Promise<void> => {
  await catalogoApi.delete(`/v1/products/${id}`);
};

export default removeProduct;
