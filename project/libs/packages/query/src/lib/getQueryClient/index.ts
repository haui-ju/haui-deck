import { cache } from 'react';
import createQueryClient from '@lib/createQueryClient';

/**
 * `QueryClient` del servidor de Next: el mismo durante una petición y uno nuevo en la siguiente, para precargar datos con `query` sin compartir cache entre usuarios.
 *
 * @example
 * await getQueryClient().query(attributesOptions(companyId)).catch(noop);
 */
const getQueryClient = cache(() => createQueryClient());

export default getQueryClient;
