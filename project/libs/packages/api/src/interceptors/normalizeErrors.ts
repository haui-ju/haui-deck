import { toApiError } from '@lib/ApiError';
import type { HttpInterceptor } from './interceptor.type';

/**
 * Convierte todo error en un `ApiError`. `axiosFactory` lo agrega al final de la cadena: no hace falta ponerlo.
 *
 * @example
 * axiosFactory(url, { interceptors: [auth.bearer] }); // normalizeErrors se agrega solo
 */
const normalizeErrors: HttpInterceptor = {
  error: error => Promise.reject(toApiError(error)),
};

export default normalizeErrors;
