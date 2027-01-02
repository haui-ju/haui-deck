import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import I18nProvider from '@components/I18nProvider';
import { useT } from '@hooks/useT';
import type { Dictionary, ScopeMessages, ScopeName } from '@typings/i18n.type';
import { createI18n } from '@lib/i18n/createI18n';

const app = { 'nav.logout': 'Cerrar sesión' } as const;

const products = {
  'header.title': 'Productos',
  'header.welcome': 'Hola {name}',
  'list.count': { '=0': 'Sin productos', other: '{value} productos' },
} as const;

type Scopes = { '': typeof app; products: typeof products };

const make = async () => {
  const i18n = createI18n({
    locales: ['es'],
    defaultLocale: 'es',
    loaders: { es: { '': app, products } as Record<string, Dictionary> },
    detect: false,
  });
  await i18n.ready();
  return i18n;
};

const html = async (Probe: () => string) => {
  const i18n = await make();
  return renderToStaticMarkup(
    <I18nProvider i18n={i18n}>
      <div>
        <Probe />
      </div>
    </I18nProvider>
  );
};

const typeChecks = () => {
  const names: ScopeName<Scopes>[] = ['', 'products'];
  // @ts-expect-error el ámbito no existe
  const bad: ScopeName<Scopes> = 'productz';
  const key: keyof ScopeMessages<'products', Scopes> = 'header.title';
  // @ts-expect-error la clave es de otro ámbito
  const other: keyof ScopeMessages<'products', Scopes> = 'nav.logout';
  const root: keyof ScopeMessages<'', Scopes> = 'nav.logout';
  // @ts-expect-error sin ámbito solo valen las claves del raíz
  const notRoot: keyof ScopeMessages<'', Scopes> = 'products.header.title';
  const noRoot: keyof ScopeMessages<'', { products: typeof products }> = '' as never;
  return [names, bad, key, other, root, notRoot, noRoot];
};

describe('useT con ámbito', () => {
  it('resuelve claves relativas al ámbito', async () => {
    const Probe = () => {
      const t = useT('products');
      return t('header.title' as never);
    };
    expect(await html(Probe)).toContain('Productos');
  });

  it('resuelve variables y reglas numéricas', async () => {
    const Probe = () => {
      const t = useT('products') as unknown as (key: string, arg?: unknown) => string;
      return `${t('header.welcome', { name: 'Ana' })}|${t('list.count', 0)}|${t('list.count', 3)}`;
    };
    expect(await html(Probe)).toContain('Hola Ana|Sin productos|3 productos');
  });

  it('el ámbito raíz conserva sus claves con puntos', async () => {
    const Probe = () => {
      const t = useT('') as unknown as (key: string) => string;
      return t('nav.logout');
    };
    expect(await html(Probe)).toContain('Cerrar sesión');
  });

  it('sin ámbito, null y undefined son el ámbito raíz', async () => {
    const Probe = () => {
      const plain = useT() as unknown as (key: string) => string;
      const nil = useT(null) as unknown as (key: string) => string;
      const undef = useT(undefined) as unknown as (key: string) => string;
      return [plain, nil, undef].map(t => t('nav.logout')).join('|');
    };
    expect(await html(Probe)).toContain('Cerrar sesión|Cerrar sesión|Cerrar sesión');
  });

  it('las comprobaciones de tipos existen', () => {
    expect(typeChecks).toBeTypeOf('function');
  });
});
