'use server';

import { patchMe } from '@lib/fakeBackend';

export async function saveLocale(locale: string) {
  // await patchMe(locale);

  console.log('locale simulado y guardado', locale);
}
