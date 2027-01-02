import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateBase } from '../index';

const base = { locales: ['es', 'en'], defaultLocale: 'es' };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('validateBase: pasada final', () => {
  it('rechaza una persist con la forma equivocada', () => {
    for (const persist of ['cookies', { type: 'cookies' }, 42, {}, { storage: 'cookies' }]) {
      expect(() => validateBase({ ...base, persist: persist as never })).toThrow('persist');
    }
  });

  it('acepta las formas válidas de persist', () => {
    const forms = [
      undefined,
      null,
      'cookie',
      async () => undefined,
      { type: 'localStorage', name: 'x' },
      { storage: 'cookie' },
      { storage: { type: 'cookie', name: 'x' }, save: async () => undefined },
      { save: async () => undefined },
    ];
    for (const persist of forms) {
      expect(() => validateBase({ ...base, persist: persist as never })).not.toThrow();
    }
  });

  it('dev debe ser un booleano', () => {
    expect(() => validateBase({ ...base, dev: 'false' })).toThrow('dev');
    expect(() => validateBase({ ...base, dev: true })).not.toThrow();
  });

  it('un maxAge menor a 1000 ms avisa de un probable error de unidades', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    validateBase({ ...base, persist: { storage: { type: 'cookie', maxAge: 60 } } });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('60');
    validateBase({ ...base, persist: { storage: { type: 'cookie', maxAge: 60_000 } } });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('rechaza una etiqueta que no es válida, como pt_BR', () => {
    expect(() => validateBase({ locales: ['pt_BR'], defaultLocale: 'pt_BR' })).toThrow('pt_BR');
    expect(() => validateBase({ locales: ['pt-BR', 'es'], defaultLocale: 'es' })).not.toThrow();
  });
});
