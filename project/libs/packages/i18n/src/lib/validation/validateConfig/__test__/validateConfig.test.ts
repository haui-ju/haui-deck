import { describe, expect, it } from 'vitest';
import { validateConfig } from '../index';

const base = {
  locales: ['es', 'en'],
  defaultLocale: 'es',
  loaders: { es: {}, en: async () => ({}) },
};

describe('validateConfig', () => {
  it('acepta una config válida', () => {
    expect(() => validateConfig(base)).not.toThrow();
  });

  it('nombra la opción y el valor recibido', () => {
    expect(() => validateConfig({ ...base, resolveTimeout: -5 })).toThrow(
      'resolveTimeout debe ser un entero de milisegundos entre 1 y 2147483647 (recibido: -5)'
    );
    expect(() => validateConfig({ ...base, defaultLocale: 'fr' })).toThrow('defaultLocale "fr"');
  });

  it('un cargador que no es función ni objeto lanza', () => {
    expect(() => validateConfig({ ...base, loaders: { es: {}, en: 'x' } })).toThrow('"en"');
  });

  it('valida revalidate y sameSite', () => {
    expect(() => validateConfig({ ...base, revalidate: false })).not.toThrow();
    expect(() => validateConfig({ ...base, revalidate: { minInterval: 5_000 } })).not.toThrow();
    expect(() => validateConfig({ ...base, revalidate: { minInterval: 0 } })).toThrow(
      'revalidate.minInterval'
    );
    expect(() =>
      validateConfig({ ...base, persist: { type: 'cookie', sameSite: 'lax' } })
    ).not.toThrow();
    expect(() =>
      validateConfig({
        ...base,
        persist: { type: 'cookie', sameSite: 'weird' as unknown as 'lax' },
      })
    ).toThrow('sameSite');
  });

  it('broadcast acepta la clase Broadcast (función con in) y rechaza lo demás', () => {
    const Broadcast = Object.assign(function Broadcast() {}, { in: () => ({}) });
    expect(() => validateConfig({ ...base, broadcast: Broadcast })).not.toThrow();
    expect(() => validateConfig({ ...base, broadcast: { in: () => ({}) } })).not.toThrow();
    expect(() => validateConfig({ ...base, broadcast: undefined })).not.toThrow();
    for (const wrong of [null, 'x', {}, { in: 'no' }, 7, true]) {
      expect(() => validateConfig({ ...base, broadcast: wrong })).toThrow(
        'broadcast debe ser la clase Broadcast'
      );
    }
  });
});
