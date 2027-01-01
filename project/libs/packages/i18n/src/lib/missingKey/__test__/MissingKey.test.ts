import { afterEach, describe, expect, it, vi } from 'vitest';
import { MissingKey } from '../index';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MissingKey', () => {
  it('con dev true avisa con console.warn una sola vez por clave e idioma', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const missing = new MissingKey(undefined, true);
    for (let i = 0; i < 5; i += 1) missing.report('a.b', 'es');
    expect(warn).toHaveBeenCalledTimes(1);
    missing.report('a.b', 'en');
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('con dev false no avisa por consola pero llama a onMissingKey con (key, locale)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const callback = vi.fn();
    const missing = new MissingKey(callback);
    missing.report('a.b', 'es');
    missing.report('a.b', 'es');
    expect(warn).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('a.b', 'es');
  });

  it('sin dev no avisa por consola por defecto', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    new MissingKey().report('a.b', 'es');
    expect(warn).not.toHaveBeenCalled();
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
