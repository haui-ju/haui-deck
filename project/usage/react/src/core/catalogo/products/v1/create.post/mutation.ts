import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidateProducts from '../list.get/invalidate';
import type { CreateProductOutput } from './output.type';
import createProduct from './service';

/**
 * Mutación que crea un producto y refresca las páginas de productos.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `CreateProductOutput`.
 *
 * @example
 * const create = useCreateProduct();
 * create.mutate({ name: 'Mouse', price: 10, stock: 3 });
 */
const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: CreateProductOutput) => createProduct(output),
    onSuccess: () => invalidateProducts(queryClient),
  });
};

export default useCreateProduct;
