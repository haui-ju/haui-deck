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
const PlantsRetrying: FC<Props> = ({ attempt, maxAttempts }) => (
  <p>
    Reintentando ({attempt} de {maxAttempts})…
  </p>
);

export default PlantsRetrying;
