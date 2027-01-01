const BACKEND = 'http://localhost:5197';

const readSid = (): string | undefined => {
  const pair = document.cookie.split('; ').find(item => item.startsWith('sid='));
  return pair?.slice('sid='.length);
};

const ensureSid = (): string => {
  const current = readSid();
  if (current) return current;
  const sid = crypto.randomUUID();
  document.cookie = `sid=${sid}; path=/; max-age=31536000; SameSite=Lax`;
  return sid;
};

/**
 * Llama al backend de pruebas (`usage/nestjs`) con la sesión de la cookie `sid`; si no existe, la crea.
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
    headers: { 'content-type': 'application/json', ...init.headers, 'x-session': ensureSid() },
  });
