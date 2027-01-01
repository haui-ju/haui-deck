'use client';

import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

interface Props {
  attempt: number;
  maxAttempts: number;
}

/**
 * Fase `retrying` de la vista de plantas.
 *
 * @param attempt - `number`. El intento que va.
 * @param maxAttempts - `number`. Cuántos reintentos hay como máximo.
 *
 * @example
 * <PlantsRetrying attempt={2} maxAttempts={5} />
 */
const PlantsRetrying: FC<Props> = ({ attempt, maxAttempts }) => {
  const t = useT('plants');

  return <p>{t('phase.retrying', { attempt, max: maxAttempts })}</p>;
};

export default PlantsRetrying;
