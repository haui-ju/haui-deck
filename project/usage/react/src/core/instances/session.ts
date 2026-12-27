import { createAuth } from '@haui-ju/api';

let token: string | undefined = 'demo-token';

/**
 * Sesión del ejemplo: un token en memoria. Un 401 intenta renovarlo; como no hay a dónde renovar, la sesión se pierde.
 */
const auth = createAuth({
  getToken: () => token,
  refreshFn: async () => {
    token = undefined;
    throw new Error('No se pudo renovar la sesión');
  },
  onSessionLost: () => {
    // TODO: ir al login
  },
});

export default auth;
