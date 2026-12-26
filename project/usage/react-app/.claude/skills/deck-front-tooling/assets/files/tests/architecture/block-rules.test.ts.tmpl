import { describe, expect, it } from 'vitest';
import { importersByTarget, sourceFiles } from './support';

const BLOCK_FOLDER = /(^|\/)blocks\/([^/]+)\/(.+)$/;
const BLOCK_OWNER = /^(.*)\/blocks\/[^/]+/;

describe('bloques', () => {
  const files = sourceFiles();

  it('un bloque no contiene components/ ni blocks/ (es la unidad mínima)', () => {
    const violations: string[] = [];
    for (const source of files) {
      const match = source.relative.match(BLOCK_FOLDER);
      if (!match) continue;
      const inner = match[3].split('/').slice(0, -1);
      if (inner.includes('components') || inner.includes('blocks')) {
        violations.push(
          `${source.relative}: el bloque ${match[2]} no puede contener components/ ni blocks/`
        );
      }
    }
    expect(violations).toEqual([]);
  });

  it('un bloque solo lo usa su componente; si lo usan dos, sube como componente', () => {
    const violations: string[] = [];
    for (const [target, importers] of importersByTarget(files)) {
      const relative = files.find(source => source.file === target)?.relative ?? '';
      const owner = relative.match(BLOCK_OWNER)?.[1];
      if (!owner) continue;
      for (const importer of importers) {
        if (!importer.relative.startsWith(`${owner}/`)) {
          violations.push(`${importer.relative} usa un bloque de ${owner}: súbelo como componente`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
