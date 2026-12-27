import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidateProducts from '../list.get/invalidate';
import type { RemoveProductOutput } from './output.type';
import removeProduct from './service';

/**
 * Mutación que elimina un producto y refresca las páginas de productos.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `RemoveProductOutput`.
 *
 * @example
 * const remove = useRemoveProduct();
 * remove.mutate({ id });
 */
const useRemoveProduct = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: RemoveProductOutput) => removeProduct(output),
    onSuccess: () => invalidateProducts(queryClient),
  });
};

export default useRemoveProduct;
