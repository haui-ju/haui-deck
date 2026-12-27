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
const PlantsError: FC<Props> = ({ retry }) => (
  <button type="button" onClick={retry}>
    No se pudo cargar. Reintentar
  </button>
);

export default PlantsError;
