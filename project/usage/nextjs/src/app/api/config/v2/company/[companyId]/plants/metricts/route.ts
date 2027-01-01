import respond from '@lib/backend';

export const dynamic = 'force-dynamic';

interface Context {
  params: Promise<{ companyId: string }>;
}

/**
 * `POST /v2/company/{companyId}/plants/metricts` del servicio `config`.
 *
 * @example
 * // POST /api/config/v2/company/1/plants/metricts
 */
export const POST = (request: Request, context: Context) => respond(request, 'metric', context);
