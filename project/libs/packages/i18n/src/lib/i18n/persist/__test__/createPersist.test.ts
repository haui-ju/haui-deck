import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MAX_AGE } from '../../../defaults';
import { blockCookies } from '../../__test__/blockCookies';
import { cookieOf, createPersist } from '../createPersist';

const written = () => {
  const writes: string[] = [];
  vi.spyOn(document, 'cookie', 'set').mockImplementation(value => {
    writes.push(value);
  });
  return writes;
};

describe('createPersist: max-age de la cookie', () => {
  afterEach(() => vi.restoreAllMocks());

  it('convierte maxAge de milisegundos a segundos', () => {
    const writes = written();
    createPersist({ storage: { type: 'cookie', maxAge: 20_000 } }).write('en');
    expect(writes[0]).toContain('max-age=20;');
  });

  it('sin maxAge escribe un año en segundos', () => {
    const writes = written();
    createPersist('cookie').write('en');
    expect(writes[0]).toContain(`max-age=${DEFAULT_MAX_AGE / 1000};`);
    expect(writes[0]).toContain('max-age=31536000;');
  });
});

describe('createPersist: lectura y Secure', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.cookie = 'locale=; path=/; max-age=0';
  });

  it('una cookie mal codificada devuelve undefined en vez de lanzar', () => {
    document.cookie = 'locale=%E0%A4%A; path=/';
    expect(createPersist('cookie').read()).toBeUndefined();
  });

  it('agrega Secure solo en https', () => {
    const writes = written();
    createPersist('cookie').write('en');
    expect(writes[0]).not.toContain('Secure');
    vi.stubGlobal('location', { protocol: 'https:' });
    createPersist('cookie').write('en');
    expect(writes[1]).toMatch(/; Secure$/);
  });
});

describe('createPersist: escritura que no lanza', () => {
  it('write con las cookies bloqueadas no lanza', () => {
    const restore = blockCookies();
    expect(() => createPersist('cookie').write('en')).not.toThrow();
    restore();
  });

  it('cookieOf conserva un maxAge de 0 en vez de volverlo un año', () => {
    expect(cookieOf({ type: 'cookie', maxAge: 0 })?.maxAge).toBe(0);
  });
});
