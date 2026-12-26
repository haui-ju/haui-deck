import { cookies } from 'next/headers';
import { cache } from 'react';

const NAME = 'backend-locale';

/**
 * Simula el perfil del usuario en un backend: el idioma vive en una cookie `backend-locale` (una sola lectura por petición).
 * Devuelve `undefined` cuando no hay sesión.
 */
export const getMe = cache(async () => {
  const locale = (await cookies()).get(NAME)?.value;
  if (!locale) return undefined;
  return { locale };
});

/**
 * Simula guardar el idioma en el perfil del usuario en el backend.
 *
 * @param locale - `string`. El idioma elegido.
 */
export const patchMe = async (locale: string) => {
  (await cookies()).set(NAME, locale, { path: '/', maxAge: 31536000 });
};
