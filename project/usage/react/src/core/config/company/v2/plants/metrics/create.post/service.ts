import { configApi } from '../../../../../../instances';
import mapCreateMetricOutput from './output.mapper';
import type { CreateMetricOutput } from './output.type';

/**
 * Crea una métrica en las plantas de una empresa.
 *
 * @param output - `CreateMetricOutput`. Empresa, planta y nombre de la métrica.
 *
 * @example
 * await createMetric({ companyId: 1, plantId: 7, name: 'Temperatura' });
 */
const createMetric = async (output: CreateMetricOutput): Promise<void> => {
  await configApi.post(
    `/v2/company/${output.companyId}/plants/metricts`,
    mapCreateMetricOutput(output)
  );
};

export default createMetric;
