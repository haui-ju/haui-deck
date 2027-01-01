'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

/**
 * Fase `loading` de la vista de plantas.
 *
 * @example
 * <PlantsLoading />
 */
const PlantsLoading: FC = () => {
  const t = useT('plants');

  return <p>{t('phase.loading')}</p>;
};

export default PlantsLoading;
