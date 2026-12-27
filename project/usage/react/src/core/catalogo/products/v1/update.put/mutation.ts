import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidateProducts from '../list.get/invalidate';
import invalidateProduct from '../detail.get/invalidate';
import type { UpdateProductOutput } from './output.type';
import updateProduct from './service';

/**
 * Mutación que reemplaza un producto y refresca su detalle y las páginas de productos.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `UpdateProductOutput`.
 *
 * @example
 * const update = useUpdateProduct();
 * update.mutate({ id, name: 'Mouse', price: 12, stock: 3 });
 */
const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: UpdateProductOutput) => updateProduct(output),
    onSuccess: async (_data, { id }) => {
      await invalidateProduct(queryClient, { id });
      await invalidateProducts(queryClient);
    },
  });
};

export default useUpdateProduct;
