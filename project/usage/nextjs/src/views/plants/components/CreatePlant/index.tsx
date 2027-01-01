'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import { PLANT_STATUS, useCreatePlant } from '@core/config/company/v2/plants';
import MutationFeedback from '../common/MutationFeedback';

interface Props {
  companyId: number;
}

/**
 * Botón que crea una planta (`POST`) con datos fijos; al terminar la lista se refresca.
 *
 * @param companyId - `number`. La empresa de la planta.
 *
 * @example
 * <CreatePlant companyId={1} />
 */
const CreatePlant: FC<Props> = ({ companyId }) => {
  const t = useT('plants');
  const mutation = useCreatePlant();

  return (
    <div>
      <button
        type="button"
        onClick={() =>
          mutation.mutate({
            companyId,
            name: t('plant.newName'),
            location: t('plant.newLocation'),
            status: PLANT_STATUS.active,
          })
        }
      >
        {t('plant.create')}
      </button>
      <MutationFeedback {...mutation} />
    </div>
  );
};

export default CreatePlant;
