'use client';

import { useQueryFeedback } from '@haui-ju/query/react';
import type { FC } from 'react';
import { useGetPlants } from '@core/config/company/v2/plants';
import CreateMetric from './CreateMetric';
import PlantsEmpty from './empty';
import PlantsError from './error';
import PlantsList from './PlantsList';
import PlantsLoading from './loading';
import PlantsRetrying from './retrying';

interface Props {
  companyId?: number;
}

/**
 * Vista de plantas: lee la fase de la consulta con `useQueryFeedback` y pinta el archivo de cada fase.
 *
 * @param companyId - `number | undefined`. La empresa; sin ella no consulta.
 *
 * @example
 * <PlantsView companyId={1} />
 */
const PlantsView: FC<Props> = ({ companyId }) => {
  const feedback = useQueryFeedback(useGetPlants({ companyId }));

  if (feedback.phase === 'loading') return <PlantsLoading />;
  if (feedback.phase === 'retrying')
    return <PlantsRetrying attempt={feedback.attempt} maxAttempts={feedback.maxAttempts} />;
  if (feedback.phase === 'error') return <PlantsError retry={feedback.retry} />;
  if (feedback.phase === 'empty') return <PlantsEmpty />;

  return (
    <>
      <PlantsList plants={feedback.data} />
      <CreateMetric companyId={companyId ?? 0} />
    </>
  );
};

export default PlantsView;
