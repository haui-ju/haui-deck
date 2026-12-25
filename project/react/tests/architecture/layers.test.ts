import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALLOWED_IMPORTS, layerOf, resolveImport, sourceFiles } from './support';

const libFolder = (relative: string) => relative.match(/^lib\/([^/]+)\//)?.[1] ?? null;

describe('capas de importación', () => {
  const files = sourceFiles();

  it('cada capa importa solo de las capas permitidas', () => {
    const violations: string[] = [];
    for (const source of files) {
      const from = layerOf(source.relative);
      if (!from) continue;
      for (const item of source.imports) {
        const target = resolveImport(source, item.specifier);
        if (!target || !target.startsWith(source.root)) continue;
        const to = layerOf(path.relative(source.root, target).split(path.sep).join('/'));
        if (to && !ALLOWED_IMPORTS[from].includes(to)) {
          violations.push(
            `${source.relative}:${item.line} ${from} no puede importar de ${to} (${item.specifier})`
          );
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('una lib se importa por su index, nunca un archivo interno', () => {
    const violations: string[] = [];
    for (const source of files) {
      const own = libFolder(source.relative);
      for (const item of source.imports) {
        const target = resolveImport(source, item.specifier);
        if (!target || !target.startsWith(source.root)) continue;
        const relative = path.relative(source.root, target).split(path.sep).join('/');
        const folder = libFolder(relative);
        if (folder && folder !== own && !/\/index\.(ts|tsx)$/.test(relative)) {
          violations.push(
            `${source.relative}:${item.line} importa un archivo interno de lib/${folder} (${item.specifier})`
          );
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
