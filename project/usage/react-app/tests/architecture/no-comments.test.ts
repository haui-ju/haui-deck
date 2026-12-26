import { describe, expect, it } from 'vitest';
import { isTypeOnlyStatement, sourceFiles } from './support';

const TODO = /^\/\/\s*TODO:/;
const DIRECTIVE =
  /^(\/\/\/\s*<reference|\/\/\s*(@ts-|eslint-|oxlint-|prettier-ignore|biome-ignore|UI exception)|\/\*\s*(eslint|oxlint|prettier)-)/;
const JSDOC = /^\/\*\*/;

describe('sin comentarios', () => {
  const files = sourceFiles();

  it('solo hay TODO, directivas de herramientas y un JSDoc de API pública', () => {
    const violations: string[] = [];
    for (const source of files) {
      const jsdocLines: number[] = [];
      for (const comment of source.comments) {
        if (TODO.test(comment.text) || DIRECTIVE.test(comment.text)) continue;
        if (!JSDOC.test(comment.text)) {
          violations.push(`${source.relative}:${comment.line} comentario no permitido`);
          continue;
        }
        jsdocLines.push(comment.line);
        const owner = source.body.find(
          statement =>
            statement.start >= comment.end &&
            source.text.slice(comment.end, statement.start).trim() === ''
        );
        if (!owner || isTypeOnlyStatement(owner)) {
          violations.push(
            `${source.relative}:${comment.line} JSDoc sobre algo que no es el símbolo principal`
          );
        }
      }
      if (jsdocLines.length > 1) {
        violations.push(
          `${source.relative} tiene ${jsdocLines.length} JSDoc (líneas ${jsdocLines.join(', ')}); se permite uno`
        );
      }
    }
    expect(violations).toEqual([]);
  });
});
