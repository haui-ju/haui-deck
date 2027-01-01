import { PLANT_STATUS_TO_API } from '../list.get/dictionary';
import type { CreatePlantOutput, CreatePlantOutputMapped } from './output.type';

/**
 * Traduce lo que enviamos al formato que espera el backend (`name` → `nombre`, `location` → `ubicacion`, `status` → `estado` numérico). `companyId` va en el path, no en el cuerpo.
 *
 * @param name - `string`. Nombre de la planta.
 * @param location - `string`. Dónde está.
 * @param status - `PlantStatusKnown`. Estado inicial, como clave del diccionario.
 *
 * @returns `CreatePlantOutputMapped`. El cuerpo en el formato del backend.
 *
 * @example
 * mapCreatePlantOutput({ companyId: 1, name: 'Planta Este', location: 'Cusco', status: 'active' }); // { nombre: 'Planta Este', ubicacion: 'Cusco', estado: 1 }
 */
const mapCreatePlantOutput = ({
  name,
  location,
  status,
}: CreatePlantOutput): CreatePlantOutputMapped => ({
  nombre: name,
  ubicacion: location,
  estado: PLANT_STATUS_TO_API[status],
});

export default mapCreatePlantOutput;
