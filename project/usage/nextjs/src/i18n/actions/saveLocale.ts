'use server';

import { loaders } from '../generated';

/**
 * Guarda el idioma del usuario en el backend. Esta app funciona solo con la cookie, sin backend: solo valida el idioma.
 *
 * @param locale - `string`. El idioma elegido; lanza si no es uno de los idiomas de la app.
 *
 * @example
 * await saveLocale('en');
 */
export async function saveLocale(locale: string): Promise<void> {
  if (!Object.hasOwn(loaders, locale)) throw new Error(`Idioma no válido: ${locale}`);
  // TODO: autenticar al usuario y guardar el idioma en tu backend
}
