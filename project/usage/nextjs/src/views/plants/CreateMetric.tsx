'use client';

import type { FC } from 'react';
import { useCreateMetric } from '@core/config/company/v2/plants';

interface Props {
  companyId: number;
}

/**
 * Botón que crea una métrica de la planta 1. Usa `useLockedMutation`: un doble clic envía una sola petición, y al terminar invalida la lista de plantas.
 *
 * @param companyId - `number`. La empresa de la planta.
 *
 * @example
 * <CreateMetric companyId={1} />
 */
const CreateMetric: FC<Props> = ({ companyId }) => {
  const mutation = useCreateMetric();

  return (
    <div>
      <button
        type="button"
        onClick={() => mutation.mutate({ companyId, plantId: 1, name: 'Temperatura' })}
      >
        Crear métrica
      </button>
      {mutation.isPending && <span> Creando…</span>}
      {mutation.isSuccess && <span> Métrica creada</span>}
      {mutation.isError && <span> Error al crear</span>}
    </div>
  );
};

export default CreateMetric;
