import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

const MAX_ENTRIES = Number(process.env.ARCH_MAX_ENTRIES ?? 10);
const NOT_COUNTED = /^(index\.(ts|tsx)|.*\.types?\.ts|.*\.keys\.ts)$/;

describe('tamaño de carpetas', () => {
  it(`ninguna carpeta tiene más de ${MAX_ENTRIES} elementos directos (core/ exento)`, () => {
    const entries = new Map<string, Set<string>>();
    for (const source of sourceFiles()) {
      const parts = source.relative.split('/');
      if (parts[0] === 'core') continue;
      parts.forEach((part, index) => {
        const isFile = index === parts.length - 1;
        if (isFile && NOT_COUNTED.test(part)) return;
        const dir = `${source.root}|${parts.slice(0, index).join('/')}`;
        entries.set(dir, (entries.get(dir) ?? new Set<string>()).add(part));
      });
    }
    const violations = [...entries]
      .filter(([, names]) => names.size > MAX_ENTRIES)
      .map(([dir, names]) => {
        const [root, relative] = dir.split('|');
        return `${relative || root} tiene ${names.size} elementos (máx. ${MAX_ENTRIES}): agrupa por tema o mueve cada pieza a su ámbito`;
      });
    expect(violations).toEqual([]);
  });
});
