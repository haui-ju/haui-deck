import { describe, expect, it } from 'vitest';
import { sourceFiles, viewChain } from './support';

const MAX_DEPTH = Number(process.env.ARCH_MAX_VIEW_DEPTH ?? 4);

describe('anidamiento de vistas', () => {
  it(`las vistas anidan como máximo ${MAX_DEPTH} niveles bajo views/ (dominio, vista, hijas)`, () => {
    const violations = [
      ...new Set(
        sourceFiles()
          .map(source => ({ relative: source.relative, depth: viewChain(source.relative).length }))
          .filter(({ depth }) => depth > MAX_DEPTH)
          .map(({ relative }) => `${relative}: más de ${MAX_DEPTH} niveles bajo views/`)
      ),
    ];
    expect(violations).toEqual([]);
  });
});
