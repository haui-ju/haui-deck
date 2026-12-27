import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidatePlants from '../../list.get/invalidate';
import type { CreateMetricOutput } from './output.type';
import createMetric from './service';

/**
 * Mutación que crea una métrica y refresca las plantas de su empresa.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `CreateMetricOutput`.
 *
 * @example
 * const create = useCreateMetric();
 * create.mutate({ companyId: 1, plantId: 7, name: 'Temperatura' });
 */
const useCreateMetric = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: CreateMetricOutput) => createMetric(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};

export default useCreateMetric;
