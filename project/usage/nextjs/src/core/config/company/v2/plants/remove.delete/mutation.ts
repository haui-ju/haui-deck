import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidatePlants from '../list.get/invalidate';
import type { RemovePlantOutput } from './output.type';
import removePlant from './service';

/**
 * Mutación que borra una planta y refresca las plantas de su empresa.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `RemovePlantOutput`.
 *
 * @example
 * const remove = useRemovePlant();
 * remove.mutate({ companyId: 1, plantId: 2 });
 */
const useRemovePlant = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: RemovePlantOutput) => removePlant(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};

export default useRemovePlant;
