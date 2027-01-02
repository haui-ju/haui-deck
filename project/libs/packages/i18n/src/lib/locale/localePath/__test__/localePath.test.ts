import { describe, expect, it } from 'vitest';
import { localePath } from '../index';

describe('localePath', () => {
  it('antepone el idioma a una ruta', () => {
    expect(localePath('en', '/about')).toBe('/en/about');
    expect(localePath('en', 'about')).toBe('/en/about');
  });

  it('la raíz queda en /<idioma>', () => {
    expect(localePath('es', '/')).toBe('/es');
  });

  it('una ruta relativa a la página actual queda igual', () => {
    for (const path of ['', '.', '..', './x', '../x', '..?a=1', '.#top']) {
      expect(localePath('es', path)).toBe(path);
    }
    expect(localePath('es', '..x')).toBe('/es/..x');
  });

  it('conserva query y hash', () => {
    expect(localePath('en', '/about?tab=1#top')).toBe('/en/about?tab=1#top');
    expect(localePath('en', '/?tab=1')).toBe('/en?tab=1');
    expect(localePath('en', '/#top')).toBe('/en#top');
  });

  it('nunca produce una dirección de otro sitio', () => {
    expect(localePath('en', '//evil.com')).toBe('/en/evil.com');
    expect(localePath('en', '////evil.com/x')).toBe('/en/evil.com/x');
    expect(localePath('en', '/\\evil.com')).toBe('/en/\\evil.com');
  });
});
