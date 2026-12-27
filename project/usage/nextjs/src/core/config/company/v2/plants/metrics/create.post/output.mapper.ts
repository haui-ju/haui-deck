import type { CreateMetricOutput, CreateMetricOutputMapped } from './output.type';

/**
 * Traduce lo que enviamos al formato que espera el backend (`plantId` → `plantaId`, `name` → `nombre`). `companyId` va en el path, no en el cuerpo.
 *
 * @param plantId - `number`. La planta a la que pertenece la métrica.
 * @param name - `string`. Nombre de la métrica.
 *
 * @returns `CreateMetricOutputMapped`. El cuerpo en el formato del backend.
 *
 * @example
 * mapCreateMetricOutput({ companyId: 1, plantId: 7, name: 'Temperatura' }); // { plantaId: 7, nombre: 'Temperatura' }
 */
const mapCreateMetricOutput = ({
  plantId,
  name,
}: CreateMetricOutput): CreateMetricOutputMapped => ({
  plantaId: plantId,
  nombre: name,
});

export default mapCreateMetricOutput;
