import { configApi } from '../../../../../instances';
import mapCreatePlantOutput from './output.mapper';
import type { CreatePlantOutput } from './output.type';

/**
 * Crea una planta en una empresa.
 *
 * @param output - `CreatePlantOutput`. Empresa, nombre, ubicación y estado de la planta.
 *
 * @example
 * await createPlant({ companyId: 1, name: 'Planta Este', location: 'Cusco', status: 'active' });
 */
const createPlant = async (output: CreatePlantOutput): Promise<void> => {
  await configApi.post(`/v2/company/${output.companyId}/plants`, mapCreatePlantOutput(output));
};

export default createPlant;
