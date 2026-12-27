import { PLANT_STATUS, PLANT_STATUS_BY_API } from './dictionary';
import type { PlantsInput, PlantsInputMapped } from './input.type';

/**
 * Traduce lo que envía el backend a la lista de plantas del front: renombra los campos y convierte el `estado` numérico en la clave del diccionario (`unknown` si llega un valor que no conocemos).
 *
 * @param data - `PlantsInput['data']`. Las plantas, con los nombres del backend.
 *
 * @returns `PlantsInputMapped`. Plantas con los nombres del front y su estado como clave.
 *
 * @example
 * mapPlantsInput(raw); // [{ id: 1, name: 'Planta Norte', location: 'Lima', status: 'active' }]
 */
const mapPlantsInput = ({ data }: PlantsInput): PlantsInputMapped =>
  data.map(({ plantaId, nombre, ubicacion, estado }) => ({
    id: plantaId,
    name: nombre,
    location: ubicacion,
    status: PLANT_STATUS_BY_API[estado] ?? PLANT_STATUS.unknown,
  }));

export default mapPlantsInput;
