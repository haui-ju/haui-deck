import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

const MAPPER = /(^|\/)core\/.*\/map[A-Z][^/]*\.ts$/;
const LIB = /(^|\/)lib\/[^/]+\/index\.ts$/;

const hasTests = (dir: string) =>
  fs.existsSync(dir) && fs.readdirSync(dir).some(name => /\.test\.tsx?$/.test(name));

describe('pruebas obligatorias', () => {
  it('cada mapper tiene su prueba en el __test__/ de su carpeta, y cada lib tiene pruebas', () => {
    const missing: string[] = [];
    for (const source of sourceFiles()) {
      const testDir = path.join(path.dirname(source.file), '__test__');
      if (MAPPER.test(source.relative)) {
        const name = path.basename(source.file, '.ts');
        const found = [`${name}.test.ts`, `${name}.test.tsx`].some(file =>
          fs.existsSync(path.join(testDir, file))
        );
        if (!found)
          missing.push(
            `${source.relative}: falta ${path.relative(source.root, path.join(testDir, `${name}.test.ts`))}`
          );
      }
      if (LIB.test(source.relative) && !hasTests(testDir)) {
        missing.push(
          `${source.relative}: falta al menos una prueba en ${path.relative(source.root, testDir)}/`
        );
      }
    }
    expect(missing).toEqual([]);
  });
});
