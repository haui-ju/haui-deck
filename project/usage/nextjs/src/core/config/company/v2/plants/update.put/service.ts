import { configApi } from '../../../../../instances';
import mapUpdatePlantOutput from './output.mapper';
import type { UpdatePlantOutput } from './output.type';

/**
 * Modifica una planta de una empresa.
 *
 * @param output - `UpdatePlantOutput`. Empresa, planta y los datos nuevos.
 *
 * @example
 * await updatePlant({ companyId: 1, plantId: 2, name: 'Planta Sur', location: 'Arequipa', status: 'inactive' });
 */
const updatePlant = async (output: UpdatePlantOutput): Promise<void> => {
  await configApi.put(
    `/v2/company/${output.companyId}/plants/${output.plantId}`,
    mapUpdatePlantOutput(output)
  );
};

export default updatePlant;
