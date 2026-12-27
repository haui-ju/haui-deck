import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse, CreateAxiosDefaults } from 'axios';
import type { HttpInterceptor } from './interceptors/interceptor.type';
import normalizeErrors from './interceptors/normalizeErrors';

type Versions = Readonly<Record<string, string | undefined>>;

type UseKey<T> = T extends Versions ? keyof T & string : never;

export type RequestConfig<K extends string = never> = Omit<AxiosRequestConfig, 'baseURL'> & {
  use?: K;
};

interface FactoryOptions {
  interceptors?: HttpInterceptor[];
  config?: CreateAxiosDefaults;
}

type Call<T, A extends unknown[]> = <U = unknown>(
  ...args: [...A, config?: RequestConfig<UseKey<T>>]
) => Promise<AxiosResponse<U>>;

export interface Api<T> {
  get: Call<T, [url: string]>;
  post: Call<T, [url: string, data?: unknown]>;
  put: Call<T, [url: string, data?: unknown]>;
  patch: Call<T, [url: string, data?: unknown]>;
  delete: Call<T, [url: string]>;
  abort: () => void;
}

const forKey = (use?: string) => {
  if (use) return ` para la clave "${use}"`;
  return '';
};

export class MissingBaseURLError extends Error {
  constructor(use?: string) {
    super(`[axiosFactory] No hay baseURL${forKey(use)} (¿falta una variable de entorno?).`);
    this.name = 'MissingBaseURLError';
  }
}

const DEFAULT_KEY = 'default';
const DEFAULT_TIMEOUT = 60_000;

const urlsOf = (
  baseURL: string | Versions | null | undefined
): Record<string, string | undefined> => {
  if (!baseURL) return {};
  if (typeof baseURL === 'string') return { [DEFAULT_KEY]: baseURL };
  return { ...baseURL };
};

const attach = (client: AxiosInstance, interceptors: HttpInterceptor[]) => {
  for (const { request } of [...interceptors].reverse()) {
    if (request) client.interceptors.request.use(request);
  }
  for (const { response, error } of interceptors) {
    if (response || error) {
      client.interceptors.response.use(response, error && (e => error(e, client)));
    }
  }
};

/**
 * Crea el cliente HTTP de un servicio del backend.
 *
 * `baseURL` es una URL o un objeto de versiones (`{ v1, v2 }`). Sin `use`, cada petición va a la primera versión; con `use: 'v2'`, a esa (si la clave no existe, no compila). Se crea un solo cliente de axios por versión, con los interceptores ejecutándose en el orden dado (también los de petición) y `normalizeErrors` al final: toda falla llega como `ApiError`. El `signal` de una petición y el de `abort()` se combinan: cualquiera cancela. Si la URL falta (variable de entorno vacía), cada petición se rechaza con `MissingBaseURLError`.
 *
 * @param baseURL - `string | { [versión]: string } | null | undefined`. La URL base o sus versiones.
 * @param options - `FactoryOptions`. `interceptors` y `config` (defaults de axios; `timeout` vale 60 s si no se indica).
 *
 * @returns `Api`. Un cliente con `get`, `post`, `put`, `patch`, `delete` y `abort`; `use` elige la versión.
 *
 * @example
 * export const configApi = axiosFactory(process.env.API_CONFIG, { interceptors: [auth.bearer, auth.refresher] });
 * const { data } = await configApi.get<Output>('/enums/anomaly-zones');
 */
const axiosFactory = <const T extends string | Versions | null | undefined>(
  baseURL: T,
  options: FactoryOptions = {}
): Api<Exclude<T, null | undefined | string>> => {
  const urls = urlsOf(baseURL);
  const [firstKey] = Object.keys(urls);
  const clients = new Map<string, AxiosInstance>();
  const interceptors = [...(options.interceptors ?? []), normalizeErrors];
  let controller = new AbortController();

  const clientFor = (use?: string): AxiosInstance => {
    const key = use ?? firstKey;
    const url = urls[key ?? ''];
    if (!key || !url) throw new MissingBaseURLError(use);
    const existing = clients.get(key);
    if (existing) return existing;
    const client = axios.create({ timeout: DEFAULT_TIMEOUT, ...options.config, baseURL: url });
    attach(client, interceptors);
    clients.set(key, client);
    return client;
  };

  const send = async <U>(
    method: string,
    url: string,
    data?: unknown,
    config: RequestConfig<string> = {}
  ): Promise<AxiosResponse<U>> => {
    const { use, signal, ...rest } = config;
    const client = clientFor(use);
    const signals = [controller.signal];
    if (signal) signals.push(signal as AbortSignal);
    return client.request<U>({ ...rest, signal: AbortSignal.any(signals), method, url, data });
  };

  return {
    get: (url, config) => send('GET', url, undefined, config),
    post: (url, data, config) => send('POST', url, data, config),
    put: (url, data, config) => send('PUT', url, data, config),
    patch: (url, data, config) => send('PATCH', url, data, config),
    delete: (url, config) => send('DELETE', url, undefined, config),
    abort: () => {
      controller.abort();
      controller = new AbortController();
    },
  } as Api<Exclude<T, null | undefined | string>>;
};

export default axiosFactory;
