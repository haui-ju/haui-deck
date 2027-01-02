import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const tsc = path.resolve(root, '../../node_modules/typescript/bin/tsc');

const check = (fixture: string) =>
  spawnSync(
    process.execPath,
    [tsc, '-p', path.join(root, 'type-tests', fixture, 'tsconfig.json')],
    {
      encoding: 'utf8',
    }
  );

describe('la clase Broadcast real de @haui-ju/web cabe en la opción broadcast', () => {
  it('sin canales declarados (createI18n y el I18nProvider de Next)', () => {
    const result = check('untyped');
    expect(result.stdout).toBe('');
    expect(result.status).toBe(0);
  });

  it('con Channels y Namespaces declarados por el proyecto', () => {
    const result = check('typed');
    expect(result.stdout).toBe('');
    expect(result.status).toBe(0);
  });

  it('un valor que no es un Broadcast no compila', () => {
    const result = check('broken');
    expect(result.status).not.toBe(0);
    expect(result.stdout).toContain('index.ts(9,');
  });

  it('una declaración con propiedades de función (sin métodos) sí falla con Namespaces: por eso son métodos', () => {
    const result = check('naive');
    expect(result.status).not.toBe(0);
    expect(result.stdout).toContain("'string' is not assignable to type '\"shop\"'");
  });
});
