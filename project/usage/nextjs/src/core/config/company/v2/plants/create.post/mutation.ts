import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidatePlants from '../list.get/invalidate';
import type { CreatePlantOutput } from './output.type';
import createPlant from './service';

/**
 * Mutación que crea una planta y refresca las plantas de su empresa.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `CreatePlantOutput`.
 *
 * @example
 * const create = useCreatePlant();
 * create.mutate({ companyId: 1, name: 'Planta Este', location: 'Cusco', status: 'active' });
 */
const useCreatePlant = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: CreatePlantOutput) => createPlant(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};

export default useCreatePlant;
