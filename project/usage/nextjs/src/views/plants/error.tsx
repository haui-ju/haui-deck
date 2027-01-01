'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

interface Props {
  retry: () => void;
}

/**
 * Fase `error` de la vista de plantas.
 *
 * @param retry - `() => void`. Vuelve a pedir los datos.
 *
 * @example
 * <PlantsError retry={feedback.retry} />
 */
const PlantsError: FC<Props> = ({ retry }) => {
  const t = useT('plants');

  return (
    <button type="button" onClick={retry}>
      {t('phase.error')}
    </button>
  );
};

export default PlantsError;
