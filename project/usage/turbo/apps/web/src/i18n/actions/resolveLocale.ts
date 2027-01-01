"use server";

import { meFetch } from "../meApi";

/**
 * Lee el idioma del usuario en el backend de pruebas (`GET /v1/me`); `undefined` si no tiene uno guardado. El servidor la llama con `{ signal }`; el cliente, sin argumentos.
 *
 * @param options - `{ signal }`. El `AbortSignal` que pasa `resolve`, para cancelar la petición.
 * @returns `Promise<string | undefined>`. El idioma guardado.
 *
 * @example
 * const locale = await resolveLocale({ signal });
 */
export async function resolveLocale(options?: {
  signal?: AbortSignal;
}): Promise<string | undefined> {
  const response = await meFetch("/v1/me", { signal: options?.signal });
  if (!response.ok) throw new Error(`GET /v1/me respondió ${response.status}`);
  const me = (await response.json()) as { locale: string | null };
  return me.locale ?? undefined;
}
