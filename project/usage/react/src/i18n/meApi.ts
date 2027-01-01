const BACKEND = 'http://localhost:5197';

const SIMULATED_USER = 'usr_1';

const readSid = (): string => {
  const pair = document.cookie.split('; ').find(item => item.startsWith('sid='));
  return pair?.slice('sid='.length) ?? SIMULATED_USER;
};

/**
 * Llama al backend de pruebas (`usage/nestjs`) como el usuario simulado: la sesión es la de la cookie `sid` y, si no existe, `usr_1` (la misma sesión en dos navegadores son dos dispositivos del mismo usuario).
 *
 * @param path - `string`. La ruta del backend (`/v1/me`).
 * @param init - `RequestInit`. Opciones de `fetch` (método, cuerpo, `signal`).
 * @returns `Promise<Response>`. La respuesta sin interpretar.
 *
 * @example
 * const me = await meFetch('/v1/me', { signal });
 */
export const meFetch = (path: string, init: RequestInit = {}): Promise<Response> =>
  fetch(`${BACKEND}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers, 'x-session': readSid() },
  });
