import { useQuery } from '@tanstack/react-query';
import type { PlantsOutput } from './output.type';
import plantsOptions from './options';

/**
 * Query de las plantas de una empresa; no consulta mientras no haya `companyId`.
 *
 * @param companyId - `number | undefined`. La empresa, si ya se conoce.
 *
 * @returns `UseQueryResult`. `data` es un `Plant[]`.
 *
 * @example
 * const { data: plants } = useGetPlants({ companyId });
 */
const useGetPlants = ({ companyId }: Partial<PlantsOutput>) => useQuery(plantsOptions(companyId));

export default useGetPlants;
