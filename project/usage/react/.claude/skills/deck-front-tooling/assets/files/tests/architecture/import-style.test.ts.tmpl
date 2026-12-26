import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

describe('estilo de imports', () => {
  it('nunca ../ : ./ dentro del componente y el alias del ámbito (@core, @lib…) al cruzar ámbitos', () => {
    const violations: string[] = [];
    for (const source of sourceFiles()) {
      for (const item of source.imports) {
        if (item.specifier.startsWith('../')) {
          violations.push(
            `${source.relative}:${item.line} usa "${item.specifier}"; usa ./ dentro del componente o el alias del ámbito (@core, @store, @lib, @hooks, @components, @views)`
          );
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
