import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { richTranslator } from '../index';

const dictionary = {
  proto: 'a {__proto__} b',
  value: 'a {valueOf} b',
  own: 'a {hasOwnProperty} b',
  string: 'a {toString} b',
  name: 'hola {name}',
} as const;

const html = (node: unknown) => renderToStaticMarkup(<>{node as never}</>);

describe('richTranslator: renderers seguros', () => {
  const t = richTranslator(dictionary);
  const rich = t.rich as unknown as (key: string, params: object, renderers: object) => unknown;

  it('una variable con nombre de propiedad heredada no lanza ni pinta código', () => {
    for (const key of ['proto', 'value', 'own', 'string']) {
      expect(() => html(rich(key, {}, {}))).not.toThrow();
    }
    expect(html(rich('proto', {}, {}))).toBe('a  b');
    expect(html(rich('string', {}, {}))).toBe('a  b');
  });

  it('un renderer propio sigue funcionando', () => {
    const node = rich('name', { name: 'Ana' }, { name: (value: string) => <b>{value}</b> });
    expect(html(node)).toBe('hola <b>Ana</b>');
  });

  it('un renderer que no es función se ignora', () => {
    expect(html(rich('name', { name: 'Ana' }, { name: 'x' }))).toBe('hola Ana');
  });
});
