import { AxiosError } from 'axios';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const PLANTS = [
  { plantaId: 1, nombre: 'Planta Norte', ubicacion: 'Lima', estado: 1 },
  { plantaId: 2, nombre: 'Planta Sur', ubicacion: 'Arequipa', estado: 3 },
];

let flaky = 0;

/**
 * Escenario del backend simulado: en el navegador sale de `?scenario=` y en el servidor de `SCENARIO`.
 * Valores: `ok`, `empty`, `slow`, `flaky` (503 dos veces), `503`, `500`, `404`, `401`.
 *
 * @returns `string`. El escenario activo; `ok` si no hay ninguno.
 *
 * @example
 * scenarioOf(); // 'ok'
 */
export const scenarioOf = (): string => {
  if (typeof window !== 'undefined')
    return new URLSearchParams(window.location.search).get('scenario') ?? 'ok';
  return process.env.SCENARIO ?? 'ok';
};

const reply = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = {},
  headers = {}
): Promise<AxiosResponse> => {
  const response = { data, status, statusText: '', headers, config } as AxiosResponse;
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(
    new AxiosError(`status ${status}`, 'ERR_BAD_RESPONSE', config, null, response)
  );
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Adaptador de axios que hace de backend de `config` sin red: responde según `scenarioOf()`.
 *
 * @param config - `InternalAxiosRequestConfig`. La petición que axios iba a enviar.
 * @returns `Promise<AxiosResponse>`. La respuesta o el error del escenario.
 *
 * @example
 * axiosFactory('http://fake.local', { config: { adapter: fakeAdapter } });
 */
const fakeAdapter: AxiosAdapter = async config => {
  const scenario = scenarioOf();
  if (scenario === 'slow') await wait(2000);
  if (scenario === 'flaky') {
    flaky += 1;
    if (flaky % 3 !== 0) return reply(config, 503);
  }
  if (['401', '404', '500', '503'].includes(scenario)) return reply(config, Number(scenario));
  if (config.method === 'post') return reply(config, 201);
  if (scenario === 'empty') return reply(config, 200, { data: [] });
  return reply(config, 200, { data: PLANTS });
};

export default fakeAdapter;
