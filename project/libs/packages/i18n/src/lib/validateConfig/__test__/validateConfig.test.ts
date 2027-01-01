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
});
