'use server';

/**
 * Lee el idioma del usuario en el backend. Esta app funciona solo con la cookie, sin backend: no hay idioma que leer.
 *
 * @returns `Promise<string | undefined>`. Siempre `undefined`.
 *
 * @example
 * const locale = await resolveLocale();
 */
export async function resolveLocale(): Promise<string | undefined> {
  // TODO: leer el idioma del usuario en tu backend (la fuente de la verdad)
  return undefined;
}
