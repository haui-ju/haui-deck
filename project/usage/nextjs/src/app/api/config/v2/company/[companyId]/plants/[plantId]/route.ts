import respond from '@lib/backend';

export const dynamic = 'force-dynamic';

interface Context {
  params: Promise<{ companyId: string; plantId: string }>;
}

/**
 * `PUT /v2/company/{companyId}/plants/{plantId}` del servicio `config`: modifica una planta.
 *
 * @example
 * // PUT /api/config/v2/company/1/plants/2
 */
export const PUT = (request: Request, context: Context) => respond(request, 'plant', context);

/**
 * `DELETE /v2/company/{companyId}/plants/{plantId}` del servicio `config`: borra una planta.
 *
 * @example
 * // DELETE /api/config/v2/company/1/plants/2
 */
export const DELETE = (request: Request, context: Context) => respond(request, 'plant', context);
