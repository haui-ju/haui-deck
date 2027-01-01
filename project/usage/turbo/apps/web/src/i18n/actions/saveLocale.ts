"use server";

import { meFetch } from "../meApi";
import { loaders } from "../generated";

export async function saveLocale(locale: string) {
  if (!Object.hasOwn(loaders, locale))
    throw new Error(`Idioma no válido: ${locale}`);
  // TODO: autenticar al usuario antes de guardar
  const response = await meFetch("/v1/me/locale", {
    method: "PATCH",
    body: JSON.stringify({ locale }),
  });
  if (response && !response.ok)
    throw new Error(`PATCH /v1/me/locale respondió ${response.status}`);
}
