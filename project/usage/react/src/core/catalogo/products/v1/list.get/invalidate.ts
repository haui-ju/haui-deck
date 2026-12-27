import type { QueryClient } from '@tanstack/react-query';
import { PRODUCTS_KEYS } from '../shared/keys';

/**
 * Refresca todas las páginas de productos.
 *
 * @param queryClient - `QueryClient`. El cliente de la app.
 *
 * @returns `Promise<void>`. Termina cuando las consultas activas se vuelven a cargar.
 *
 * @example
 * await invalidateProducts(queryClient);
 */
const invalidateProducts = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: PRODUCTS_KEYS.all });

export default invalidateProducts;
