import type { QueryClient } from '@tanstack/react-query';
import invalidateProduct from '../detail.get/invalidate';
import invalidateProducts from '../list.get/invalidate';
import type { UpdateProductOutput } from './output.type';

/**
 * Lo que refresca actualizar un producto: su detalle y las páginas de productos.
 *
 * @param queryClient - `QueryClient`. El cliente de la app.
 * @param id - `string`. El producto actualizado.
 *
 * @returns `Promise<void>`. Termina cuando las consultas activas se vuelven a cargar.
 *
 * @example
 * await invalidateUpdateProduct(queryClient, { id });
 */
const invalidateUpdateProduct = async (
  queryClient: QueryClient,
  { id }: Pick<UpdateProductOutput, 'id'>
) => {
  await invalidateProduct(queryClient, { id });
  await invalidateProducts(queryClient);
};

export default invalidateUpdateProduct;
