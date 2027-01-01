import respond from '@lib/backend';

export const dynamic = 'force-dynamic';

interface Context {
  params: Promise<{ companyId: string }>;
}

/**
 * `GET /v2/company/{companyId}/plants` del servicio `config`.
 *
 * @example
 * // GET /api/config/v2/company/1/plants
 */
export const GET = (request: Request, context: Context) => respond(request, 'list', context);

/**
 * `POST /v2/company/{companyId}/plants` del servicio `config`: crea una planta.
 *
 * @example
 * // POST /api/config/v2/company/1/plants
 */
export const POST = (request: Request, context: Context) => respond(request, 'list', context);
