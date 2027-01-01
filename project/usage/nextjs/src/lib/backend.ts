interface Plant {
  plantaId: number;
  nombre: string;
  ubicacion: string;
  estado: number;
}

const SEED: Plant[] = [
  { plantaId: 1, nombre: 'Planta Norte', ubicacion: 'Lima', estado: 1 },
  { plantaId: 2, nombre: 'Planta Sur', ubicacion: 'Arequipa', estado: 3 },
];

const ERROR_STATUSES = [400, 403, 404, 409, 422, 500, 502, 503, 504];

type Kind = 'list' | 'plant' | 'metric';

interface RouteContext {
  params: Promise<{ companyId?: string; plantId?: string }>;
}

interface BackendState {
  scenario: string;
  delayMs: number;
  retryAfter: string;
  flakyFailures: number;
  hits: Record<string, number>;
  aborted: number;
  last: { authorization: string | null; requestId: string | null };
  plants: Plant[];
  nextId: number;
}

const initial = (): BackendState => ({
  scenario: 'ok',
  delayMs: 0,
  retryAfter: '1',
  flakyFailures: 0,
  hits: { GET: 0, POST: 0, PUT: 0, DELETE: 0 },
  aborted: 0,
  last: { authorization: null, requestId: null },
  plants: SEED.map(plant => ({ ...plant })),
  nextId: 3,
});

const holder = globalThis as unknown as { __usageBackend?: BackendState };

/**
 * Estado del backend de pruebas. Vive en `globalThis` porque cada ruta se compila por separado y todas deben ver el mismo.
 *
 * @returns `BackendState`. El escenario activo, los contadores de peticiones, las plantas en memoria y las últimas cabeceras.
 *
 * @example
 * backendState().scenario; // 'ok'
 */
export const backendState = (): BackendState => {
  holder.__usageBackend ??= initial();
  return holder.__usageBackend;
};

/**
 * Cambia el escenario y reinicia los contadores y las plantas (vuelven a las dos de partida).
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

const readBody = async (request: Request): Promise<Partial<Plant>> => {
  try {
    return (await request.json()) as Partial<Plant>;
  } catch {
    return {};
  }
};

const createPlant = async (request: Request, state: BackendState) => {
  const body = await readBody(request);
  const plant: Plant = {
    plantaId: state.nextId,
    nombre: body.nombre ?? 'Planta nueva',
    ubicacion: body.ubicacion ?? 'Sin ubicación',
    estado: body.estado ?? 1,
  };
  state.nextId += 1;
  state.plants.push(plant);
  return Response.json({ data: plant }, { status: 201 });
};

const updatePlant = async (request: Request, state: BackendState, plantId: number) => {
  const plant = state.plants.find(item => item.plantaId === plantId);
  if (!plant) return failure(404);
  Object.assign(plant, await readBody(request), { plantaId: plantId });
  return Response.json({ data: plant });
};

const removePlant = (state: BackendState, plantId: number) => {
  const index = state.plants.findIndex(item => item.plantaId === plantId);
  if (index === -1) return failure(404);
  state.plants.splice(index, 1);
  return Response.json({ ok: true });
};

const success = async (
  request: Request,
  state: BackendState,
  kind: Kind,
  plantId: number,
  empty: boolean
) => {
  if (kind === 'metric') return Response.json({ ok: true }, { status: 201 });
  if (kind === 'plant' && request.method === 'DELETE') return removePlant(state, plantId);
  if (kind === 'plant') return updatePlant(request, state, plantId);
  if (request.method === 'POST') return createPlant(request, state);
  if (empty) return Response.json({ data: [] });
  return Response.json({ data: state.plants });
};

/**
 * Backend de pruebas: responde según el escenario activo (`/api/control?scenario=…`) y según la empresa de la ruta.
 * Escenarios: `ok`, `empty`, `slow`, `hang`, `flaky`, `auth`, `expired`, `badjson`, `429`, `429-long` y los códigos 400, 403, 404, 409, 422, 500, 502, 503 y 504.
 * Una empresa cuyo `companyId` es uno de esos códigos (`/plants?companyId=500`) siempre falla con ese código, sea cual sea el escenario.
 * Las plantas viven en memoria: `POST` crea, `PUT` y `DELETE` sobre `/plants/{plantId}` modifican y borran (404 si no existe).
 *
 * @param request - `Request`. La petición HTTP; se leen sus cabeceras y su `signal`.
 * @param kind - `'list' | 'plant' | 'metric'`. Qué ruta atiende: la lista de plantas, una planta o las métricas.
 * @param context - `RouteContext`. Los parámetros de la ruta (`companyId`, `plantId`).
 * @returns `Promise<Response>`. La respuesta del escenario.
 *
 * @example
 * export const GET = (request: Request, context: RouteContext) => respond(request, 'list', context);
 */
const respond = async (request: Request, kind: Kind, context: RouteContext): Promise<Response> => {
  const state = backendState();
  const { companyId, plantId } = await context.params;
  state.hits[request.method] = (state.hits[request.method] ?? 0) + 1;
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
  if (ERROR_STATUSES.includes(Number(companyId))) return failure(Number(companyId));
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
  return success(request, state, kind, Number(plantId), scenario === 'empty');
};

export default respond;
