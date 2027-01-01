'use client';

import { useQueryFeedback } from '@haui-ju/query/react';
import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';
import { useGetPlants } from '@core/config/company/v2/plants';
import CompanyLinks from './components/CompanyLinks';
import CreateMetric from './components/CreateMetric';
import CreatePlant from './components/CreatePlant';
import PlantsList from './components/PlantsList';
import ScenarioBar from './components/ScenarioBar';
import PlantsEmpty from './empty';
import PlantsError from './error';
import PlantsLoading from './loading';
import PlantsRetrying from './retrying';

interface Props {
  companyId: number;
}

const Phase: FC<Props> = ({ companyId }) => {
  const feedback = useQueryFeedback(useGetPlants({ companyId }));

  if (feedback.phase === 'loading') return <PlantsLoading />;
  if (feedback.phase === 'retrying')
    return <PlantsRetrying attempt={feedback.attempt} maxAttempts={feedback.maxAttempts} />;
  if (feedback.phase === 'error') return <PlantsError retry={feedback.retry} />;
  if (feedback.phase === 'empty') return <PlantsEmpty />;
  return <PlantsList companyId={companyId} plants={feedback.data} />;
};

/**
 * Vista de plantas: elige la empresa y el escenario del backend, pinta la fase de la consulta (`useQueryFeedback`) y ofrece los botones que prueban `POST`, `PUT` y `DELETE`.
 *
 * @param companyId - `number`. La empresa.
 *
 * @example
 * <PlantsView companyId={1} />
 */
const PlantsView: FC<Props> = ({ companyId }) => {
  const t = useT('plants');

  return (
    <>
      <h2>{t('header.title')}</h2>
      <CompanyLinks current={companyId} />
      <ScenarioBar companyId={companyId} />
      <Phase companyId={companyId} />
      <CreatePlant companyId={companyId} />
      <CreateMetric companyId={companyId} />
    </>
  );
};

export default PlantsView;
