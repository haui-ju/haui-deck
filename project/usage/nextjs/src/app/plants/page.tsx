import { getQueryClient } from '@haui-ju/query/next';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { plantsOptions } from '@core/config/company/v2/plants';
import PlantsView from '@views/plants';

/**
 * Página de plantas: el servidor precarga con las mismas options que usa el hook y el cliente recibe los datos ya cargados.
 *
 * @example
 * // /plants
 */
const Page = async () => {
  const queryClient = getQueryClient();
  await queryClient.query(plantsOptions(1)).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PlantsView companyId={1} />
    </HydrationBoundary>
  );
};

export default Page;
