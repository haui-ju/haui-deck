interface ApiConfig {
  baseUrl: string;
  getHeaders?: () => Record<string, string>;
}

interface RequestOptions {
  params?: object;
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Cliente HTTP del proyecto. Los services de `core` lo usan con el path literal del endpoint, incluida la versión.
 *
 * Configuración: `Api.configure({ baseUrl, getHeaders })`. `params` es un objeto plano (se omiten los `undefined`). `baseUrl` es `string` (origen del backend; vacío usa el origen de la página). `getHeaders` es una función opcional que devuelve cabeceras extra (por ejemplo `Authorization`).
 *
 * @example
 * Api.configure({ baseUrl: import.meta.env.VITE_API_URL, getHeaders: () => ({ Authorization: `Bearer ${token}` }) });
 * const users = await Api.get<UsersListOutput>('/v2/users/list', { params: { pnum: 1 } });
 */
export class Api {
  private static config: ApiConfig = { baseUrl: '' };

  static configure(config: ApiConfig) {
    Api.config = config;
  }

  static get<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('GET', path, options);
  }

  static post<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('POST', path, options);
  }

  static put<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('PUT', path, options);
  }

  static patch<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('PATCH', path, options);
  }

  static delete<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('DELETE', path, options);
  }

  private static buildUrl(path: string, params: object = {}) {
    const url = new URL(path, Api.config.baseUrl || globalThis.location.origin);
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
    return url;
  }

  private static async request<T>(
    method: string,
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const response = await fetch(Api.buildUrl(path, options.params), {
      method,
      headers: { 'Content-Type': 'application/json', ...Api.config.getHeaders?.() },
      body: JSON.stringify(options.body),
      signal: options.signal,
    });
    if (!response.ok) throw new Error(`${method} ${path} → ${response.status}`);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
}
