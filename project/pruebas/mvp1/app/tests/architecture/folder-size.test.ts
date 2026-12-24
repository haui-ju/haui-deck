import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

const WARN_ENTRIES = Number(process.env.ARCH_WARN_ENTRIES ?? 10);
const MAX_ENTRIES = Number(process.env.ARCH_MAX_ENTRIES ?? 20);
const NOT_COUNTED = /^(index\.(ts|tsx)|.*\.types?\.ts|.*\.keys\.ts)$/;

describe('tamaño de carpetas', () => {
  it(`ninguna carpeta pasa de ${MAX_ENTRIES} elementos directos (aviso desde ${WARN_ENTRIES}; core/ exento)`, () => {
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
    const label = (dir: string) => dir.split('|')[1] || dir.split('|')[0];
    const warnings = [...entries].filter(
      ([, names]) => names.size > WARN_ENTRIES && names.size <= MAX_ENTRIES
    );
    warnings.forEach(([dir, names]) =>
      console.warn(
        `AVISO ${label(dir)} tiene ${names.size} elementos (aviso desde ${WARN_ENTRIES}): revisa si hay ámbitos mezclados`
      )
    );
    const violations = [...entries]
      .filter(([, names]) => names.size > MAX_ENTRIES)
      .map(
        ([dir, names]) =>
          `${label(dir)} tiene ${names.size} elementos (máx. ${MAX_ENTRIES}): mueve cada pieza a su ámbito o agrupa por tema`
      );
    expect(violations).toEqual([]);
  });
});
