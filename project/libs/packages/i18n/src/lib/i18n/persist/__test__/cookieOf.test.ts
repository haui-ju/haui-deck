import { describe, expect, it } from 'vitest';
import { cookieOf } from '../createPersist';

describe('cookieOf', () => {
  it('devuelve nombre y duración por defecto de una cookie', () => {
    expect(cookieOf('cookie')).toEqual({ name: 'locale', maxAge: 31_536_000_000, sameSite: 'lax' });
    expect(cookieOf({ storage: 'cookie' })).toEqual({
      name: 'locale',
      maxAge: 31_536_000_000,
      sameSite: 'lax',
    });
  });

  it('respeta name y maxAge', () => {
    expect(
      cookieOf({
        storage: { type: 'cookie', name: 'idioma', maxAge: 60_000 },
        save: async () => undefined,
      })
    ).toEqual({
      name: 'idioma',
      maxAge: 60_000,
      sameSite: 'lax',
    });
    expect(cookieOf({ type: 'cookie', name: 'x' })).toEqual({
      name: 'x',
      maxAge: 31_536_000_000,
      sameSite: 'lax',
    });
  });

  it('devuelve el sameSite indicado', () => {
    expect(cookieOf({ type: 'cookie', sameSite: 'none' })?.sameSite).toBe('none');
    expect(cookieOf({ storage: { type: 'cookie', sameSite: 'strict' } })?.sameSite).toBe('strict');
  });

  it('devuelve null si no es una cookie o no hay persist', () => {
    expect(cookieOf(undefined)).toBeNull();
    expect(cookieOf(null)).toBeNull();
    expect(cookieOf('localStorage')).toBeNull();
    expect(cookieOf(async () => undefined)).toBeNull();
    expect(cookieOf({ save: async () => undefined })).toBeNull();
  });
});
