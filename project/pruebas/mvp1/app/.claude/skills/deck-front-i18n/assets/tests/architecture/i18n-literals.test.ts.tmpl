import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sourceFiles } from './support';

interface Node {
  type: string;
  start: number;
  [key: string]: any;
}

interface Literals {
  allow: string[];
  ignore: string[];
}

const TEXT_ATTRIBUTES = new Set([
  'aria-label',
  'aria-description',
  'aria-placeholder',
  'placeholder',
  'title',
  'alt',
]);
const HAS_LETTER = /\p{L}/u;

const readConfig = (): { enabled: boolean; literals: Literals } => {
  const file = path.resolve(process.cwd(), '.haui-deck', 'config.json');
  if (!fs.existsSync(file)) return { enabled: false, literals: { allow: [], ignore: [] } };
  const i18n = JSON.parse(fs.readFileSync(file, 'utf8')).libs?.i18n;
  return {
    enabled: Boolean(i18n),
    literals: { allow: i18n?.literals?.allow ?? [], ignore: i18n?.literals?.ignore ?? [] },
  };
};

const walk = (node: unknown, visit: (node: Node) => void) => {
  if (Array.isArray(node)) return node.forEach(item => walk(item, visit));
  if (typeof node !== 'object' || node === null) return;
  const current = node as Node;
  if (typeof current.type === 'string') visit(current);
  Object.values(current).forEach(value => walk(value, visit));
};

const textsIn = (expression: Node | null | undefined): string[] => {
  if (!expression) return [];
  if (expression.type === 'Literal' && typeof expression.value === 'string')
    return [expression.value];
  if (expression.type === 'TemplateLiteral')
    return [expression.quasis.map((q: Node) => q.value.cooked).join('')];
  if (expression.type === 'LogicalExpression') return textsIn(expression.right);
  if (expression.type === 'ConditionalExpression')
    return [...textsIn(expression.consequent), ...textsIn(expression.alternate)];
  return [];
};

const { enabled, literals } = readConfig();

describe.skipIf(!enabled)('textos literales con i18n activo', () => {
  it('ningún texto de interfaz va literal en el JSX: usa t(…) del diccionario del ámbito', () => {
    const violations: string[] = [];
    for (const source of sourceFiles()) {
      if (
        !source.relative.endsWith('.tsx') ||
        literals.ignore.some(prefix => source.relative.startsWith(prefix))
      )
        continue;
      const report = (start: number, text: string) => {
        const clean = text.trim();
        if (!HAS_LETTER.test(clean) || literals.allow.includes(clean)) return;
        const line = source.text.slice(0, start).split('\n').length;
        violations.push(
          `${source.relative}:${line} texto literal "${clean}": muévelo al diccionario (i18n/)`
        );
      };
      walk(source.body, node => {
        if (node.type === 'JSXText') report(node.start, node.value);
        if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
          node.children
            .filter((child: Node) => child.type === 'JSXExpressionContainer')
            .forEach((child: Node) =>
              textsIn(child.expression).forEach(text => report(child.start, text))
            );
        }
        if (node.type === 'JSXAttribute' && TEXT_ATTRIBUTES.has(node.name?.name)) {
          const value = node.value;
          if (value?.type === 'Literal') textsIn(value).forEach(text => report(node.start, text));
          if (value?.type === 'JSXExpressionContainer')
            textsIn(value.expression).forEach(text => report(node.start, text));
        }
      });
    }
    expect(violations).toEqual([]);
  });
});
