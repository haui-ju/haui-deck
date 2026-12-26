import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { useT } from '@hooks/useT';
import { I18n } from '@lib/i18n';

const es = {
  title: 'Productos',
  welcome: 'Hola {name}, {name} te damos la bienvenida',
  items: { '=0': 'Sin productos', '<=10': '{value} productos' },
} as const;

const bundle = I18n.define(es);

beforeAll(() => {
  I18n.configure({ locales: ['es', 'en'], main: 'es' });
});

type T = ReturnType<typeof useT<typeof es>>;

const Probe = ({ render }: { render: (t: T) => unknown }) =>
  createElement('div', null, render(useT(bundle)) as never);

const html = (render: (t: T) => unknown) => renderToStaticMarkup(createElement(Probe, { render }));

const typeChecks = (t: T) => {
  t.rich('welcome', { name: 'Ana' }, { name: value => value });
  t.rich('title', {});
  t.rich('items', 3, { value: value => value });
  // @ts-expect-error el renderer solo puede ser de una variable del texto
  t.rich('welcome', { name: 'Ana' }, { nombre: value => value });
  // @ts-expect-error welcome necesita la variable name
  t.rich('welcome', {}, {});
};

describe('useT', () => {
  it('traduce texto plano', () => {
    expect(html(t => t('title'))).toBe('<div>Productos</div>');
  });

  it('t.rich usa el renderer en cada lugar donde aparece la variable', () => {
    const result = html(t =>
      t.rich('welcome', { name: 'Ana' }, { name: value => createElement('strong', null, value) })
    );
    expect(result).toBe(
      '<div>Hola <strong>Ana</strong>, <strong>Ana</strong> te damos la bienvenida</div>'
    );
  });

  it('una variable sin renderer se inserta como texto', () => {
    expect(html(t => t.rich('welcome', { name: 'Ana' }, {}))).toBe(
      '<div>Hola Ana, Ana te damos la bienvenida</div>'
    );
  });

  it('t.rich también funciona con reglas numéricas', () => {
    const result = html(t =>
      t.rich('items', 4, { value: value => createElement('b', null, value) })
    );
    expect(result).toBe('<div><b>4</b> productos</div>');
  });

  void typeChecks;
});
