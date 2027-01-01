'use client';

import { useT } from '@haui-ju/i18n/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FC } from 'react';
import { invalidatePlants } from '@core/config/company/v2/plants';
import { setScenario } from '@lib/setScenario';

interface Props {
  companyId: number;
}

const SCENARIOS = [
  'ok',
  'empty',
  'slow',
  'hang',
  'flaky',
  '404',
  '500',
  '503',
  '429',
  'expired',
  'badjson',
] as const;

/**
 * Botones que cambian el escenario del backend de pruebas (Server Action) y vuelven a pedir las plantas, para ver cada fase y cada error. El escenario reinicia también las plantas.
 *
 * @param companyId - `number`. La empresa cuya lista se vuelve a pedir.
 *
 * @example
 * <ScenarioBar companyId={1} />
 */
const ScenarioBar: FC<Props> = ({ companyId }) => {
  const t = useT('plants');
  const queryClient = useQueryClient();
  const [active, setActive] = useState<string>('');

  const choose = async (scenario: string) => {
    setActive(await setScenario(scenario));
    await invalidatePlants(queryClient, { companyId });
  };

  return (
    <section aria-label={t('scenario.title')}>
      <h3>{t('scenario.title')}</h3>
      {SCENARIOS.map(scenario => (
        <button
          key={scenario}
          type="button"
          aria-pressed={scenario === active}
          onClick={() => choose(scenario)}
          style={{ marginRight: 4 }}
        >
          {t('scenario.label', scenario)}
        </button>
      ))}
      {active && <p>{t('scenario.active', { name: t('scenario.label', active) })}</p>}
    </section>
  );
};

export default ScenarioBar;
