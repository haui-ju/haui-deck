'use server';

import { patchMe } from '@lib/fakeBackend';
import { loaders } from '../generated';

export async function saveLocale(locale: string) {
  if (!Object.hasOwn(loaders, locale)) throw new Error(`Idioma no válido: ${locale}`);
  // TODO: autenticar al usuario antes de guardar
  // await patchMe(locale);

  console.log('locale simulado y guardado', locale);
}
