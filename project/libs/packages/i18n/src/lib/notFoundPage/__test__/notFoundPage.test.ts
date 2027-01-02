import { afterEach, describe, expect, it } from 'vitest';
import { notFoundPage } from '../index';

afterEach(() => {
  for (const meta of document.head.querySelectorAll('meta[name="robots"]')) meta.remove();
});

describe('notFoundPage', () => {
  it('una página normal no es un 404', () => {
    expect(notFoundPage()).toBe(false);
  });

  it('la página de no encontrado de Next trae noindex', () => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.append(meta);
    expect(notFoundPage()).toBe(true);
  });
});
