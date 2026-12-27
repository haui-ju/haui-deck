import { apiLogger, axiosFactory, createRequestId } from '@haui-ju/api';
import auth from './session';

const origin = () => {
  if (typeof window === 'undefined') return process.env.API_ORIGIN ?? 'http://localhost:5198';
  return window.location.origin;
};

/**
 * Instancia del servicio `config`: habla con el backend de pruebas de esta app (`/api/config`).
 *
 * @example
 * const { data } = await configApi.get('/v2/company/1/plants');
 */
const configApi = axiosFactory(`${origin()}/api/config`, {
  interceptors: [
    createRequestId(),
    auth.bearer,
    auth.refresher,
    apiLogger({ label: 'CONFIG', enabled: false }),
  ],
  config: { timeout: 3_000 },
});

export default configApi;
