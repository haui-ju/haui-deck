import { cookies } from "next/headers";

const BACKEND = "http://localhost:5197";

/**
 * Llama al backend de pruebas (`usage/nestjs`) desde el servidor con la sesión de la cookie `sid`.
 * Sin `sid` devuelve `undefined`: no hay sesión que consultar.
 *
 * @param path - `string`. La ruta del backend (`/v1/me`).
 * @param init - `RequestInit`. Opciones de `fetch` (método, cuerpo, `signal`).
 * @returns `Promise<Response | undefined>`. La respuesta sin interpretar.
 *
 * @example
 * const response = await meFetch('/v1/me', { signal });
 */
export const meFetch = async (
  path: string,
  init: RequestInit = {},
): Promise<Response | undefined> => {
  const sid = (await cookies()).get("sid")?.value;
  if (!sid) return undefined;
  return fetch(`${BACKEND}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      ...init.headers,
      "x-session": sid,
    },
  });
};
