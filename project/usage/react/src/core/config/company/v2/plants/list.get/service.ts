import { configApi } from '../../../../../instances';
import type { PlantsInput, PlantsInputMapped } from './input.type';
import mapPlantsInput from './input.mapper';
import type { PlantsOutput } from './output.type';

/**
 * Plantas de una empresa.
 *
 * @param companyId - `number`. La empresa.
 * @param signal - `AbortSignal`. Cancela la petición; React Query lo entrega.
 *
 * @returns `Promise<PlantsInputMapped>`. Las plantas ya mapeadas.
 *
 * @example
 * const plants = await getPlants({ companyId: 1 }, signal);
 */
const getPlants = async (
  { companyId }: PlantsOutput,
  signal?: AbortSignal
): Promise<PlantsInputMapped> => {
  const { data } = await configApi.get<PlantsInput>(`/v2/company/${companyId}/plants`, { signal });
  return mapPlantsInput(data);
};

export default getPlants;
