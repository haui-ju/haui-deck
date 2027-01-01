import { configApi } from '../../../../../instances';
import type { RemovePlantOutput } from './output.type';

/**
 * Borra una planta de una empresa.
 *
 * @param companyId - `number`. La empresa.
 * @param plantId - `number`. La planta a borrar.
 *
 * @example
 * await removePlant({ companyId: 1, plantId: 2 });
 */
const removePlant = async ({ companyId, plantId }: RemovePlantOutput): Promise<void> => {
  await configApi.delete(`/v2/company/${companyId}/plants/${plantId}`);
};

export default removePlant;
