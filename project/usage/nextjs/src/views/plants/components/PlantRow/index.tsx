'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import {
  PLANT_STATUS,
  type Plant,
  type PlantStatus,
  type PlantStatusKnown,
  useRemovePlant,
  useUpdatePlant,
} from '@core/config/company/v2/plants';
import MutationFeedback from '../common/MutationFeedback';

interface Props {
  companyId: number;
  plant: Plant;
}

const NEXT_STATUS: Record<PlantStatus, PlantStatusKnown> = {
  active: PLANT_STATUS.maintenance,
  maintenance: PLANT_STATUS.inactive,
  inactive: PLANT_STATUS.active,
  unknown: PLANT_STATUS.active,
};

/**
 * Una planta con dos botones: cambiar su estado (`PUT`) y eliminarla (`DELETE`). Cada uno muestra su propio resultado.
 *
 * @param companyId - `number`. La empresa de la planta.
 * @param plant - `Plant`. La planta a pintar.
 *
 * @example
 * <PlantRow companyId={1} plant={plant} />
 */
const PlantRow: FC<Props> = ({ companyId, plant }) => {
  const t = useT('plants');
  const update = useUpdatePlant();
  const remove = useRemovePlant();

  return (
    <li>
      {plant.name} ({plant.location}) · {t('list.status', plant.status)}{' '}
      <button
        type="button"
        onClick={() =>
          update.mutate({
            companyId,
            plantId: plant.id,
            name: plant.name,
            location: plant.location,
            status: NEXT_STATUS[plant.status],
          })
        }
      >
        {t('plant.edit')}
      </button>
      <MutationFeedback {...update} />{' '}
      <button type="button" onClick={() => remove.mutate({ companyId, plantId: plant.id })}>
        {t('plant.remove')}
      </button>
      <MutationFeedback {...remove} />
    </li>
  );
};

export default PlantRow;
