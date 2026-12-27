import type { InternalAxiosRequestConfig } from 'axios';
import type { HttpInterceptor, Retryable } from './interceptor.type';

type MaybePromise<T> = T | Promise<T>;

interface AuthOptions {
  getToken: (config: InternalAxiosRequestConfig) => MaybePromise<string | null | undefined>;
  refreshFn: () => Promise<string>;
  onSessionLost?: (error: unknown) => MaybePromise<void>;
  withCredentials?: boolean;
  canRefresh?: () => boolean;
}

interface Auth {
  bearer: HttpInterceptor;
  refresher: HttpInterceptor;
}

const isBrowser = () => typeof window !== 'undefined';

/**
 * Sesión de una API: adjunta el Bearer y, ante un 401, renueva el token una sola vez (las demás peticiones esperan esa misma renovación) y repite la petición.
 *
 * `bearer` y `refresher` comparten el estado de la renovación: van los dos, en la misma instancia y en ese orden.
 *
 * @param getToken - `(config) => string | null | undefined`. Lee el token actual; recibe la config por si viene de las cookies de Next.
 * @param refreshFn - `() => Promise<string>`. Pide un token nuevo, lo guarda y lo devuelve; lanza si no se pudo.
 * @param onSessionLost - `(error) => void`. Qué hacer si ya no hay sesión: cerrar sesión e ir al login. Opcional.
 * @param withCredentials - `boolean`. Si es `true`, envía cookies en cada petición. Por defecto `false`.
 * @param canRefresh - `() => boolean`. Si es `false` no se renueva (en el servidor no hay dónde guardar el token nuevo). Por defecto, solo en el navegador.
 *
 * @returns `{ bearer, refresher }`. Los dos interceptores, que comparten una sola renovación en curso.
 *
 * @example
 * export const auth = createAuth({ getToken: () => store.token, refreshFn: renewToken, onSessionLost: logout });
 * export const configApi = axiosFactory(URL, { interceptors: [auth.bearer, auth.refresher] });
 * export const authApi = axiosFactory(URL_AUTH, { interceptors: [auth.bearer, auth.refresher] });
 */
const createAuth = ({
  getToken,
  refreshFn,
  onSessionLost,
  withCredentials = false,
  canRefresh = isBrowser,
}: AuthOptions): Auth => {
  let refreshing: Promise<string> | null = null;

  const renew = () => {
    refreshing ??= refreshFn().finally(() => {
      refreshing = null;
    });
    return refreshing;
  };

  const bearer: HttpInterceptor = {
    request: async config => {
      if (withCredentials) config.withCredentials = true;
      if (config.headers.Authorization) return config;
      const renewed = await refreshing?.catch(() => null);
      const token = renewed ?? (await getToken(config));
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
  };

  const refresher: HttpInterceptor = {
    error: async (error, client) => {
      const { response, config } = error as { response?: { status: number }; config?: Retryable };
      if (response?.status !== 401 || !config || config._retry || !canRefresh()) {
        return Promise.reject(error);
      }
      config._retry = true;
      try {
        const token = await renew();
        config.headers.Authorization = `Bearer ${token}`;
        return await client.request(config);
      } catch (refreshError) {
        if (refreshError === error) return Promise.reject(error);
        await onSessionLost?.(refreshError);
        return Promise.reject(refreshError);
      }
    },
  };

  return { bearer, refresher };
};

export default createAuth;
