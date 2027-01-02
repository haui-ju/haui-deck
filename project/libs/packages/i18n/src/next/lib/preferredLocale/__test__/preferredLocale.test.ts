import { describe, expect, it } from 'vitest';
import { preferredLocale } from '../index';

const options = { locales: ['es', 'en'], defaultLocale: 'es' };

describe('preferredLocale', () => {
  it('la cookie manda sobre Accept-Language', () => {
    expect(preferredLocale(options, 'en', 'es')).toBe('en');
  });

  it('sin cookie usa Accept-Language por peso', () => {
    expect(preferredLocale(options, undefined, 'fr, en-US;q=0.9, es;q=0.5')).toBe('en');
  });

  it('ignora una cookie inválida y los pesos en cero', () => {
    expect(preferredLocale({ ...options, defaultLocale: 'en' }, 'xx', 'en;q=0, es;q=0.4')).toBe(
      'es'
    );
  });

  it('con detect en false ignora Accept-Language', () => {
    expect(preferredLocale({ ...options, detect: false }, undefined, 'en')).toBe('es');
  });

  it('sin nada usa el idioma por defecto', () => {
    expect(preferredLocale(options, undefined, null)).toBe('es');
    expect(preferredLocale(options, 42, 'fr')).toBe('es');
  });
});
