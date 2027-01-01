import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidatePlants from '../list.get/invalidate';
import type { UpdatePlantOutput } from './output.type';
import updatePlant from './service';

/**
 * Mutación que modifica una planta y refresca las plantas de su empresa.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `UpdatePlantOutput`.
 *
 * @example
 * const update = useUpdatePlant();
 * update.mutate({ companyId: 1, plantId: 2, name: 'Planta Sur', location: 'Arequipa', status: 'inactive' });
 */
const useUpdatePlant = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: UpdatePlantOutput) => updatePlant(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};

export default useUpdatePlant;
