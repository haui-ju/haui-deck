import type { QueryClient } from '@tanstack/react-query';
import { PRODUCTS_KEYS } from '../shared/keys';
import type { ProductOutput } from './output.type';

/**
 * Refresca un producto, y solo ese.
 *
 * @param queryClient - `QueryClient`. El cliente de la app.
 * @param id - `string`. El producto.
 *
 * @returns `Promise<void>`. Termina cuando la consulta activa se vuelve a cargar.
 *
 * @example
 * await invalidateProduct(queryClient, { id });
 */
const invalidateProduct = (queryClient: QueryClient, { id }: ProductOutput) =>
  queryClient.invalidateQueries({ queryKey: PRODUCTS_KEYS.detail(id) });

export default invalidateProduct;
