const PLANTS = [
  { plantaId: 1, nombre: 'Planta Norte', ubicacion: 'Lima', estado: 1 },
  { plantaId: 2, nombre: 'Planta Sur', ubicacion: 'Arequipa', estado: 3 },
];

const ERROR_STATUSES = [400, 403, 404, 409, 422, 500, 502, 503, 504];

interface BackendState {
  scenario: string;
  delayMs: number;
  retryAfter: string;
  flakyFailures: number;
  hits: { GET: number; POST: number };
  aborted: number;
  last: { authorization: string | null; requestId: string | null };
}

const initial = (): BackendState => ({
  scenario: 'ok',
  delayMs: 0,
  retryAfter: '1',
  flakyFailures: 0,
  hits: { GET: 0, POST: 0 },
  aborted: 0,
  last: { authorization: null, requestId: null },
});

const holder = globalThis as unknown as { __usageBackend?: BackendState };

/**
 * Estado del backend de pruebas. Vive en `globalThis` porque cada ruta se compila por separado y todas deben ver el mismo.
 *
 * @returns `BackendState`. El escenario activo, los contadores de peticiones y las últimas cabeceras.
 *
 * @example
 * backendState().scenario; // 'ok'
 */
export const backendState = (): BackendState => {
  holder.__usageBackend ??= initial();
  return holder.__usageBackend;
};

/**
 * Cambia el escenario y reinicia los contadores.
 *
 * @param patch - `Partial<BackendState>`. Lo que cambia (`scenario`, `delayMs`, `retryAfter`).
 *
 * @example
 * configure({ scenario: '503' });
 */
export const configure = (
  patch: Partial<Pick<BackendState, 'scenario' | 'delayMs' | 'retryAfter'>>
) => {
  holder.__usageBackend = { ...initial(), ...patch };
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const failure = (status: number, headers: Record<string, string> = {}) =>
  Response.json({ message: `error simulado ${status}`, code: `E${status}` }, { status, headers });

const success = (method: string, plants: unknown[]) => {
  if (method === 'POST') return Response.json({ ok: true }, { status: 201 });
  return Response.json({ data: plants });
};

/**
 * Backend de pruebas: responde según el escenario activo (`/api/control?scenario=…`).
 * Escenarios: `ok`, `empty`, `slow`, `hang`, `flaky`, `auth`, `expired`, `badjson`, `429`, `429-long` y los códigos 400, 403, 404, 409, 422, 500, 502, 503 y 504.
 *
 * @param request - `Request`. La petición HTTP; se leen sus cabeceras y su `signal`.
 * @returns `Promise<Response>`. La respuesta del escenario.
 *
 * @example
 * export const GET = (request: Request) => respond(request);
 */
const respond = async (request: Request): Promise<Response> => {
  const state = backendState();
  const method = request.method as 'GET' | 'POST';
  state.hits[method] += 1;
  state.last = {
    authorization: request.headers.get('authorization'),
    requestId: request.headers.get('x-request-id'),
  };
  request.signal.addEventListener('abort', () => {
    state.aborted += 1;
  });
  const { scenario } = state;
  if (scenario === 'slow') await wait(1500);
  if (scenario === 'hang') await wait(8000);
  if (state.delayMs) await wait(state.delayMs);
  if (ERROR_STATUSES.includes(Number(scenario))) return failure(Number(scenario));
  if (scenario === '429') return failure(429, { 'Retry-After': state.retryAfter });
  if (scenario === '429-long') return failure(429, { 'Retry-After': '60' });
  if (scenario === 'expired') return failure(401);
  if (scenario === 'auth' && request.headers.get('authorization') !== 'Bearer renewed')
    return failure(401);
  if (scenario === 'badjson')
    return new Response('<html>oops</html>', { headers: { 'content-type': 'text/html' } });
  if (scenario === 'flaky') {
    state.flakyFailures += 1;
    if (state.flakyFailures <= 2) return failure(503);
  }
  if (scenario === 'empty') return success(method, []);
  return success(method, PLANTS);
};

export default respond;
