import { queryOptions, skipToken } from '@tanstack/react-query';
import { PLANTS_KEYS } from '../shared/keys';
import getPlants from './service';

const fetcher = (companyId: number | undefined) => {
  if (companyId === undefined) return skipToken;
  return ({ signal }: { signal: AbortSignal }) => getPlants({ companyId }, signal);
};

/**
 * Key y función de las plantas de una empresa. Sin `companyId` no consulta.
 *
 * @param companyId - `number | undefined`. La empresa, si ya se conoce.
 *
 * @returns `UseQueryOptions`. Para `useQuery` o `queryClient.query`.
 *
 * @example
 * queryClient.query(plantsOptions(companyId)).catch(noop);
 */
const plantsOptions = (companyId?: number) =>
  queryOptions({ queryKey: PLANTS_KEYS.byCompany(companyId), queryFn: fetcher(companyId) });

export default plantsOptions;
