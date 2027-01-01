import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MAX_AGE } from '../../../defaults';
import { createPersist } from '../createPersist';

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
