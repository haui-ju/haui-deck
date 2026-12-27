import { apiLogger, axiosFactory, createRequestId } from '@haui-ju/api';
import fakeAdapter from '../../lib/fakeApi';
import auth from './session';

/**
 * Instancia del servicio `config`. Aquí responde un backend simulado (`lib/fakeApi.ts`).
 *
 * @example
 * const { data } = await configApi.get('/v2/company/1/plants');
 */
const configApi = axiosFactory('http://config.fake', {
  interceptors: [
    createRequestId(),
    auth.bearer,
    auth.refresher,
    apiLogger({ label: 'CONFIG', enabled: false }),
  ],
  config: { adapter: fakeAdapter },
});

export default configApi;
