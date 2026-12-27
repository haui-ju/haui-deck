import { createAuth } from '@haui-ju/api';

let token: string | undefined = 'demo-token';

/**
 * Sesión del ejemplo: un token en memoria. Un 401 renueva el token (`renewed`) y repite la petición; si la renovación falla, la sesión se pierde.
 */
const auth = createAuth({
  getToken: () => token,
  refreshFn: async () => {
    token = 'renewed';
    return token;
  },
  onSessionLost: () => {
    // TODO: ir al login
    (globalThis as { sessionLost?: boolean }).sessionLost = true;
  },
});

export default auth;
