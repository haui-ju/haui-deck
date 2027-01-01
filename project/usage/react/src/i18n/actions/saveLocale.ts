import { meFetch } from '../meApi';

/**
 * Guarda el idioma del usuario en el backend de pruebas (`PATCH /v1/me/locale`); lanza si responde con un error.
 *
 * @param locale - `string`. El idioma elegido.
 *
 * @example
 * await saveLocale('en');
 */
export async function saveLocale(locale: string): Promise<void> {
  const response = await meFetch('/v1/me/locale', {
    method: 'PATCH',
    body: JSON.stringify({ locale }),
  });
  if (!response.ok) throw new Error(`PATCH /v1/me/locale respondió ${response.status}`);
}
