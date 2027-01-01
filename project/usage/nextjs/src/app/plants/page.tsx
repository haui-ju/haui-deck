import { getQueryClient } from '@haui-ju/query/next';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { plantsOptions } from '@core/config/company/v2/plants';
import PlantsView from '@views/plants';

interface Props {
  searchParams: Promise<{ companyId?: string }>;
}

/**
 * Página de plantas: el servidor precarga con las mismas options que usa el hook y el cliente recibe los datos ya cargados. `?companyId=500` prueba el servidor con un backend que falla: `.catch(noop)` evita que rompa y el navegador vuelve a pedir los datos.
 *
 * @param searchParams - `Promise<{ companyId?: string }>`. La empresa; sin ella, la 1.
 *
 * @example
 * // /plants?companyId=500
 */
const Page = async ({ searchParams }: Props) => {
  const companyId = Number((await searchParams).companyId) || 1;
  const queryClient = getQueryClient();
  await queryClient.query(plantsOptions(companyId)).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PlantsView companyId={companyId} />
    </HydrationBoundary>
  );
};

export default Page;
