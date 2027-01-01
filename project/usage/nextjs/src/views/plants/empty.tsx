'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

/**
 * Fase `empty` de la vista de plantas.
 *
 * @example
 * <PlantsEmpty />
 */
const PlantsEmpty: FC = () => {
  const t = useT('plants');

  return <p>{t('phase.empty')}</p>;
};

export default PlantsEmpty;
