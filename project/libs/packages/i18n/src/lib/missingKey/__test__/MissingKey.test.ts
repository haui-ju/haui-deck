import { afterEach, describe, expect, it, vi } from 'vitest';
import { MissingKey } from '../index';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('MissingKey', () => {
  it('en desarrollo avisa con console.warn una sola vez por clave e idioma', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const missing = new MissingKey();
    for (let i = 0; i < 5; i += 1) missing.report('a.b', 'es');
    expect(warn).toHaveBeenCalledTimes(1);
    missing.report('a.b', 'en');
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('en producción no avisa por consola pero llama a onMissingKey con (key, locale)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const callback = vi.fn();
    const missing = new MissingKey(callback);
    missing.report('a.b', 'es');
    missing.report('a.b', 'es');
    expect(warn).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('a.b', 'es');
  });

  it('un onMissingKey que lanza no rompe la traducción', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const missing = new MissingKey(() => {
      throw new Error('boom');
    });
    expect(() => missing.report('a', 'es')).not.toThrow();
    expect(error).toHaveBeenCalledTimes(1);
  });
});
