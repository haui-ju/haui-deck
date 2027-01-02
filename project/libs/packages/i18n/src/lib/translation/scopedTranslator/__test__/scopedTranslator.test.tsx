import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Dictionary } from '@typings/i18n.type';
import { richTranslator } from '@lib/translation/richTranslator';
import { scopedTranslator } from '../index';

const dictionary: Dictionary = {
  'nav.logout': 'Cerrar sesión',
  'billing.invoices.header.title': 'Facturas',
  'billing.invoices.header.welcome': 'Hola {name}, {name}',
  'billing.invoices.list.count': { '=0': 'Sin facturas', other: '{value} facturas' },
  'billing.invoices.list.status': { activa: 'Activa', other: 'Desconocida' },
};

const full = richTranslator(dictionary);

describe('scopedTranslator', () => {
  it('antepone el ámbito a la clave', () => {
    const t = scopedTranslator<Dictionary>(full, 'billing.invoices');
    expect((t as unknown as (key: string) => string)('header.title')).toBe('Facturas');
  });

  it('el ámbito raíz no antepone nada y conserva claves con puntos', () => {
    const t = scopedTranslator<Dictionary>(full, '');
    expect((t as unknown as (key: string) => string)('nav.logout')).toBe('Cerrar sesión');
  });

  it('resuelve variables, reglas numéricas y selección igual que sin ámbito', () => {
    const t = scopedTranslator<Dictionary>(full, 'billing.invoices') as unknown as (
      key: string,
      arg?: unknown
    ) => string;
    expect(t('header.welcome', { name: 'Ana' })).toBe('Hola Ana, Ana');
    expect(t('list.count', 0)).toBe('Sin facturas');
    expect(t('list.count', 4)).toBe('4 facturas');
    expect(t('list.status', 'activa')).toBe('Activa');
  });

  it('t.rich usa el mismo ámbito', () => {
    const t = scopedTranslator<Dictionary>(full, 'billing.invoices') as unknown as {
      rich: (key: string, data: unknown, renderers: unknown) => unknown;
    };
    const node = t.rich(
      'header.welcome',
      { name: 'Ana' },
      { name: (value: string) => `<${value}>` }
    );
    expect(renderToStaticMarkup(node as never)).toBe('Hola &lt;Ana&gt;, &lt;Ana&gt;');
  });
});
