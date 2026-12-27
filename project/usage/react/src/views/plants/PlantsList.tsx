import type { FC } from 'react';
import type { Plant } from '@core/config/company/v2/plants';

interface Props {
  plants: Plant[];
}

/**
 * Lista de plantas.
 *
 * @param plants - `Plant[]`. Las plantas a pintar.
 *
 * @example
 * <PlantsList plants={plants} />
 */
const PlantsList: FC<Props> = ({ plants }) => (
  <ul>
    {plants.map(plant => (
      <li key={plant.id}>
        {plant.name} ({plant.location}) · {plant.status}
      </li>
    ))}
  </ul>
);

export default PlantsList;
