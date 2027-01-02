import { describe, expect, it } from 'vitest';
import type { Persist } from '@typings/i18n.type';

describe('tipos de persist', () => {
  it('acepta las formas válidas', () => {
    const forms: Persist[] = [
      null,
      'cookie',
      async () => undefined,
      { type: 'cookie', name: 'x', maxAge: 60_000 },
      { type: 'localStorage', name: 'x' },
      { storage: 'sessionStorage' },
      { storage: { type: 'cookie', maxAge: 60_000 }, save: async () => undefined },
    ];
    expect(forms).toHaveLength(7);
  });

  it('rechaza mezclar las formas', () => {
    const forms: Persist[] = [
      // @ts-expect-error maxAge va dentro de storage
      { storage: 'cookie', maxAge: 60_000 },
      // @ts-expect-error type va dentro de storage
      { type: 'cookie', storage: 'cookie' },
      // @ts-expect-error save no va junto a type
      { type: 'cookie', save: async () => undefined },
      // @ts-expect-error maxAge solo existe en cookie
      { storage: { type: 'localStorage', maxAge: 60_000 } },
      // @ts-expect-error name va dentro de storage
      { storage: 'cookie', name: 'x' },
    ];
    expect(forms).toHaveLength(5);
  });
});
