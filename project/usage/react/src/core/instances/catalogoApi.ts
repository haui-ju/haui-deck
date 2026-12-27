import { apiLogger, axiosFactory, createRequestId } from '@haui-ju/api';

/**
 * Instancia del servicio `catalogo` (NestJS de `project/usage/nestjs`, puerto 5197).
 *
 * @example
 * const { data } = await catalogoApi.get('/v1/products');
 */
const catalogoApi = axiosFactory('http://localhost:5197', {
  interceptors: [createRequestId(), apiLogger({ label: 'CATALOGO', enabled: false })],
});

export default catalogoApi;
