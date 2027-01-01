import { PLANT_STATUS_TO_API } from '../list.get/dictionary';
import type { UpdatePlantOutput, UpdatePlantOutputMapped } from './output.type';

/**
 * Traduce lo que enviamos al formato que espera el backend (`name` → `nombre`, `location` → `ubicacion`, `status` → `estado` numérico). `companyId` y `plantId` van en el path, no en el cuerpo.
 *
 * @param name - `string`. Nuevo nombre.
 * @param location - `string`. Nueva ubicación.
 * @param status - `PlantStatusKnown`. Nuevo estado, como clave del diccionario.
 *
 * @returns `UpdatePlantOutputMapped`. El cuerpo en el formato del backend.
 *
 * @example
 * mapUpdatePlantOutput({ companyId: 1, plantId: 2, name: 'Planta Sur', location: 'Arequipa', status: 'inactive' }); // { nombre: 'Planta Sur', ubicacion: 'Arequipa', estado: 2 }
 */
const mapUpdatePlantOutput = ({
  name,
  location,
  status,
}: UpdatePlantOutput): UpdatePlantOutputMapped => ({
  nombre: name,
  ubicacion: location,
  estado: PLANT_STATUS_TO_API[status],
});

export default mapUpdatePlantOutput;
