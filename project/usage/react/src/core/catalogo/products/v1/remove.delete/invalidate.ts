import type { QueryClient } from '@tanstack/react-query';
import invalidateProducts from '../list.get/invalidate';

/**
 * Lo que refresca eliminar un producto: las páginas de productos.
 *
 * @param queryClient - `QueryClient`. El cliente de la app.
 *
 * @returns `Promise<void>`. Termina cuando las consultas activas se vuelven a cargar.
 *
 * @example
 * await invalidateRemoveProduct(queryClient);
 */
const invalidateRemoveProduct = (queryClient: QueryClient) => invalidateProducts(queryClient);

export default invalidateRemoveProduct;
