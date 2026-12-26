import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportsOf, sourceFiles } from './support';

const mainNames = (source: ReturnType<typeof sourceFiles>[number]) => [
  ...new Set(
    exportsOf(source)
      .filter(item => item.main)
      .map(item => item.name.replace(/^default:/, ''))
  ),
];

describe('un símbolo principal por archivo', () => {
  const files = sourceFiles();

  it('exporta como máximo un símbolo principal', () => {
    const violations = files.flatMap(source => {
      const names = mainNames(source);
      return names.length > 1
        ? [`${source.relative} exporta ${names.length} símbolos principales: ${names.join(', ')}`]
        : [];
    });
    expect(violations).toEqual([]);
  });

  it('el archivo se llama como su símbolo (salvo index)', () => {
    const violations: string[] = [];
    for (const source of files) {
      const base = path.basename(source.relative).replace(/\.(ts|tsx)$/, '');
      const names = mainNames(source);
      if (base === 'index' || names.length !== 1) continue;
      if (names[0] === '<anonymous>')
        violations.push(`${source.relative} exporta un símbolo anónimo`);
      else if (names[0] !== base)
        violations.push(
          `${source.relative} exporta "${names[0]}"; el archivo debe llamarse ${names[0]}`
        );
    }
    expect(violations).toEqual([]);
  });
});
