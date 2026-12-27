import generateId from './generateId';
import type { HttpInterceptor } from './interceptor.type';

export const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * Agrega a cada petición un `X-Request-Id` único, para encontrarla en los logs del backend. Si la petición ya trae uno, lo respeta. Los reintentos conservan el mismo id.
 *
 * El `ApiError` lo expone como `requestId`: es el dato que el usuario o soporte da cuando algo falla.
 *
 * @returns `HttpInterceptor`. El interceptor que pone el id.
 *
 * @example
 * axiosFactory(URL, { interceptors: [createRequestId(), auth.bearer, auth.refresher] });
 * // error.requestId === '3b241101-e2bb-4255-8caf-4136c566a962'
 */
const createRequestId = (): HttpInterceptor => ({
  request: config => {
    if (!config.headers.has(REQUEST_ID_HEADER)) config.headers.set(REQUEST_ID_HEADER, generateId());
    return config;
  },
});

export default createRequestId;
