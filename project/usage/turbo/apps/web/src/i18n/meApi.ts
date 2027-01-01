import { cookies } from "next/headers";

const BACKEND = "http://localhost:5197";

const SIMULATED_USER = "usr_1";

/**
 * Llama al backend de pruebas (`usage/nestjs`) desde el servidor como el usuario simulado: la sesión es la de la cookie `sid` y, si no existe, `usr_1` (la misma sesión en dos navegadores son dos dispositivos del mismo usuario).
 *
 * @param path - `string`. La ruta del backend (`/v1/me`).
 * @param init - `RequestInit`. Opciones de `fetch` (método, cuerpo, `signal`).
 * @returns `Promise<Response>`. La respuesta sin interpretar.
 *
 * @example
 * const response = await meFetch('/v1/me', { signal });
 */
export const meFetch = async (
  path: string,
  init: RequestInit = {},
): Promise<Response> => {
  const sid = (await cookies()).get("sid")?.value ?? SIMULATED_USER;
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
