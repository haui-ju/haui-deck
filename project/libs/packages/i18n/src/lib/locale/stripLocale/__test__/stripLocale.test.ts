import { describe, expect, it } from 'vitest';
import { stripLocale } from '../index';

const locales = ['es', 'en'];

describe('stripLocale', () => {
  it('quita el idioma del principio', () => {
    expect(stripLocale(locales, '/en/about')).toBe('/about');
  });

  it('la raíz de un idioma queda en /', () => {
    expect(stripLocale(locales, '/es')).toBe('/');
    expect(stripLocale(locales, '/es/')).toBe('/');
  });

  it('conserva query y hash', () => {
    expect(stripLocale(locales, '/es?x=1')).toBe('/?x=1');
    expect(stripLocale(locales, '/es#a')).toBe('/#a');
    expect(stripLocale(locales, '/en/about?x=1#a')).toBe('/about?x=1#a');
  });

  it('una ruta sin idioma queda igual y con una sola barra inicial', () => {
    expect(stripLocale(locales, '/about')).toBe('/about');
    expect(stripLocale(locales, 'about')).toBe('/about');
    expect(stripLocale(locales, '//evil.com')).toBe('/evil.com');
    expect(stripLocale(locales, '')).toBe('/');
  });

  it('solo cuenta el primer segmento y distingue mayúsculas', () => {
    expect(stripLocale(locales, '/about/en')).toBe('/about/en');
    expect(stripLocale(locales, '/EN/about')).toBe('/EN/about');
    expect(stripLocale(locales, '/english')).toBe('/english');
  });
});
