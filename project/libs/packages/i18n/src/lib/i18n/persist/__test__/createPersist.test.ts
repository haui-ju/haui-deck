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

  it('sin maxAge escribe 7 días en segundos', () => {
    const writes = written();
    createPersist('cookie').write('en');
    expect(writes[0]).toContain(`max-age=${DEFAULT_MAX_AGE / 1000};`);
    expect(writes[0]).toContain('max-age=604800;');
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

describe('createPersist: sameSite y pendiente', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.cookie = 'locale=; path=/; max-age=0';
    document.cookie = 'locale-pending=; path=/; max-age=0';
  });

  it('por defecto escribe SameSite=Lax sin Secure', () => {
    const writes = written();
    createPersist('cookie').write('en');
    expect(writes[0]).toContain('SameSite=Lax');
    expect(writes[0]).not.toContain('Secure');
  });

  it.each([
    ['strict', 'SameSite=Strict'],
    ['lax', 'SameSite=Lax'],
  ] as const)('sameSite %s', (sameSite, attribute) => {
    const writes = written();
    createPersist({ storage: { type: 'cookie', sameSite } }).write('en');
    expect(writes[0]).toContain(attribute);
  });

  it('none escribe SameSite=None; Secure aunque sea http', () => {
    const writes = written();
    createPersist({ type: 'cookie', sameSite: 'none' }).write('en');
    expect(writes[0]).toContain('SameSite=None; Secure');
  });

  it('none con dev true escribe SameSite=Lax sin Secure', () => {
    const writes = written();
    createPersist({ type: 'cookie', sameSite: 'none' }, true).write('en');
    expect(writes[0]).toContain('SameSite=Lax');
    expect(writes[0]).not.toContain('Secure');
    expect(writes[0]).not.toContain('SameSite=None');
  });

  it('none con dev false escribe SameSite=None; Secure', () => {
    const writes = written();
    createPersist({ type: 'cookie', sameSite: 'none' }, false).write('en');
    expect(writes[0]).toContain('SameSite=None; Secure');
  });

  it('dev true no cambia strict y el pendiente también usa Lax', () => {
    const writes = written();
    createPersist({ type: 'cookie', sameSite: 'strict' }, true).write('en');
    const persistence = createPersist({ type: 'cookie', sameSite: 'none' }, true);
    persistence.writePending('en');
    expect(writes[0]).toContain('SameSite=Strict');
    expect(writes[1]).toContain('SameSite=Lax');
    expect(writes[1]).not.toContain('Secure');
  });

  it('el pendiente usa <nombre>-pending con los mismos atributos y se borra con max-age=0', () => {
    const writes = written();
    const persistence = createPersist({ type: 'cookie', name: 'idioma', sameSite: 'none' });
    persistence.writePending('en');
    persistence.clearPending();
    expect(writes[0]).toContain('idioma-pending=en;');
    expect(writes[0]).toContain('SameSite=None; Secure');
    expect(writes[1]).toContain('idioma-pending=;');
    expect(writes[1]).toContain('max-age=0');
  });

  it('con localStorage el pendiente se guarda y se borra ahí', () => {
    const persistence = createPersist('localStorage');
    persistence.writePending('en');
    expect(localStorage.getItem('locale-pending')).toBe('en');
    expect(persistence.readPending()).toBe('en');
    persistence.clearPending();
    expect(localStorage.getItem('locale-pending')).toBeNull();
  });

  it('sin storage el pendiente no se guarda en ningún lado', () => {
    const persistence = createPersist({ save: async () => undefined });
    persistence.writePending('en');
    expect(persistence.readPending()).toBeUndefined();
    expect(persistence.name).toBe('locale');
  });

  it('escribir o borrar el pendiente con las cookies bloqueadas no lanza', () => {
    const restore = blockCookies();
    const persistence = createPersist('cookie');
    expect(() => {
      persistence.writePending('en');
      persistence.clearPending();
    }).not.toThrow();
    restore();
  });
});
