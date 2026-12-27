import { backendState, configure } from '@lib/backend';

export const dynamic = 'force-dynamic';

/**
 * Panel de control del backend de pruebas. `?scenario=503&delay=500&retryAfter=2` cambia el escenario y reinicia los contadores; sin parámetros solo lee.
 *
 * @example
 * // GET /api/control?scenario=flaky
 */
export const GET = (request: Request) => {
  const params = new URL(request.url).searchParams;
  const scenario = params.get('scenario');
  if (scenario) {
    configure({
      scenario,
      delayMs: Number(params.get('delay') ?? 0),
      retryAfter: params.get('retryAfter') ?? '1',
    });
  }
  return Response.json(backendState());
};
