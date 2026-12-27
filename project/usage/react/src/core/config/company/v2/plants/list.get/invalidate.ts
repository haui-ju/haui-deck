import type { QueryClient } from '@tanstack/react-query';
import { PLANTS_KEYS } from '../shared/keys';
import type { PlantsOutput } from './output.type';

/**
 * Refresca la lista de plantas de una empresa, y solo esa.
 *
 * @param queryClient - `QueryClient`. El cliente de la app.
 * @param companyId - `number`. La empresa cuya lista se refresca.
 *
 * @returns `Promise<void>`. Termina cuando la consulta activa se vuelve a cargar.
 *
 * @example
 * await invalidatePlants(queryClient, { companyId: 1 });
 */
const invalidatePlants = (queryClient: QueryClient, { companyId }: PlantsOutput) =>
  queryClient.invalidateQueries({ queryKey: PLANTS_KEYS.byCompany(companyId) });

export default invalidatePlants;
