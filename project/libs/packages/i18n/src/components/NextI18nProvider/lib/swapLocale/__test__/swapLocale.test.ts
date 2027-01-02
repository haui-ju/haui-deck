import { describe, expect, it } from 'vitest';
import { swapLocale } from '../index';

const locales = ['es', 'en'];

describe('swapLocale', () => {
  it('cambia el idioma y conserva la ruta, la query y el hash', () => {
    expect(swapLocale(locales, 'en', '/es/about?x=1#a')).toBe('/en/about?x=1#a');
  });

  it('funciona en la raíz', () => {
    expect(swapLocale(locales, 'en', '/es')).toBe('/en');
  });

  it('cambiar al mismo idioma no altera la ruta', () => {
    expect(swapLocale(locales, 'es', '/es/about')).toBe('/es/about');
  });

  it('un idioma que no existe devuelve la ruta sin idioma', () => {
    expect(swapLocale(locales, 'xx', '/es/about')).toBe('/about');
  });

  it('no permite salir del sitio', () => {
    expect(swapLocale(locales, 'en', '/es//evil.com')).toBe('/en/evil.com');
    expect(swapLocale(locales, 'en', '//evil.com')).toBe('/en/evil.com');
    expect(swapLocale(locales, 'xx', '//evil.com')).toBe('/evil.com');
  });
});
