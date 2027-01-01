'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import { useCreateMetric } from '@core/config/company/v2/plants';
import MutationFeedback from '../common/MutationFeedback';

interface Props {
  companyId: number;
}

/**
 * Botón que crea una métrica de la planta 1 (`POST`). Usa `useLockedMutation`: un doble clic envía una sola petición, y al terminar invalida la lista de plantas.
 *
 * @param companyId - `number`. La empresa de la planta.
 *
 * @example
 * <CreateMetric companyId={1} />
 */
const CreateMetric: FC<Props> = ({ companyId }) => {
  const t = useT('plants');
  const mutation = useCreateMetric();

  return (
    <div>
      <button
        type="button"
        onClick={() => mutation.mutate({ companyId, plantId: 1, name: 'Temperatura' })}
      >
        {t('metric.create')}
      </button>
      <MutationFeedback {...mutation} />
    </div>
  );
};

export default CreateMetric;
