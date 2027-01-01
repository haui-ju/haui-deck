'use server';

import { loaders } from '../generated';

export async function saveLocale(locale: string) {
  if (!Object.hasOwn(loaders, locale)) throw new Error(`Idioma no válido: ${locale}`);
  // TODO: guardar el idioma del usuario en el backend (otro change)
}
