import type { FC } from 'react';
import type { Plant } from '@core/config/company/v2/plants';
import PlantRow from '../PlantRow';

interface Props {
  companyId: number;
  plants: Plant[];
}

/**
 * Lista de plantas, cada una con sus botones de editar y eliminar.
 *
 * @param companyId - `number`. La empresa de las plantas.
 * @param plants - `Plant[]`. Las plantas a pintar.
 *
 * @example
 * <PlantsList companyId={1} plants={plants} />
 */
const PlantsList: FC<Props> = ({ companyId, plants }) => (
  <ul>
    {plants.map(plant => (
      <PlantRow key={plant.id} companyId={companyId} plant={plant} />
    ))}
  </ul>
);

export default PlantsList;
