import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import I18nProvider from '@components/I18nProvider';
import { useLocale } from '@hooks/useLocale';
import { useT } from '@hooks/useT';
import type { Translator } from '@typings/i18n.type';
import { createI18n } from '@lib/i18n/createI18n';
import { loadScopes } from '@lib/loadScopes';

const es = {
  title: 'Productos',
  welcome: 'Hola {name}, {name} te damos la bienvenida',
  items: { '=0': 'Sin productos', '<=10': '{value} productos' },
  cats: { one: '{value} gato', other: '{value} gatos' },
} as const;

const en = {
  title: 'Products',
  welcome: 'Hello {name}, {name} welcome',
  items: { '=0': 'No products', '<=10': '{value} products' },
  cats: { one: '{value} cat', other: '{value} cats' },
} as const;

const loaders = {
  es: { '': es },
  en: () => loadScopes({ '': async () => ({ default: en }) }),
};

const make = async () => {
  const i18n = createI18n({
    locales: ['es', 'en'],
    defaultLocale: 'es',
    loaders,
    detect: false,
    dev: true,
  });
  await i18n.ready();
  return i18n;
};

type T = Translator<typeof es>;

const Probe = ({ render }: { render: (t: T) => unknown }) => (
  <div>{render(useT<typeof es>()) as never}</div>
);

const html = async (render: (t: T) => unknown) => {
  const i18n = await make();
  return renderToStaticMarkup(
    <I18nProvider i18n={i18n}>
      <Probe render={render} />
    </I18nProvider>
  );
};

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
  it('usa las categorías de plural del idioma activo', async () => {
    expect(await html(t => t('cats', 1))).toBe('<div>1 gato</div>');
    expect(await html(t => t('cats', 3))).toBe('<div>3 gatos</div>');
    expect(await html(t => t.rich('cats', 1, {}))).toBe('<div>1 gato</div>');
  });

  it('traduce texto plano', async () => {
    expect(await html(t => t('title'))).toBe('<div>Productos</div>');
  });

  it('t.rich usa el renderer en cada lugar donde aparece la variable', async () => {
    const result = await html(t =>
      t.rich('welcome', { name: 'Ana' }, { name: value => createElement('strong', null, value) })
    );
    expect(result).toBe(
      '<div>Hola <strong>Ana</strong>, <strong>Ana</strong> te damos la bienvenida</div>'
    );
  });

  it('una variable sin renderer se inserta como texto', async () => {
    expect(await html(t => t.rich('welcome', { name: 'Ana' }, {}))).toBe(
      '<div>Hola Ana, Ana te damos la bienvenida</div>'
    );
  });

  it('t.rich también funciona con reglas numéricas', async () => {
    const result = await html(t =>
      t.rich('items', 4, { value: value => createElement('b', null, value) })
    );
    expect(result).toBe('<div><b>4</b> productos</div>');
  });

  it('una variable sin valor se pinta vacía', async () => {
    expect(await html(t => t.rich('welcome', { name: undefined }, {}))).toBe(
      '<div>Hola ,  te damos la bienvenida</div>'
    );
  });

  it('fuera de I18nProvider lanza un error que nombra al provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderToStaticMarkup(<Probe render={t => t('title')} />)).toThrow('I18nProvider');
    spy.mockRestore();
  });

  void typeChecks;
});

describe('repintado al cambiar de idioma', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.append(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('useT y useLocale se actualizan con setLocale', async () => {
    const i18n = await make();
    const Screen = () => {
      const t = useT<typeof es>();
      const { locale, locales, setLocale } = useLocale();
      return createElement(
        'button',
        { onClick: () => void setLocale('en'), 'data-locales': locales.join(',') },
        `${locale}:${t('title')}`
      );
    };
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <I18nProvider i18n={i18n}>
          <Screen />
        </I18nProvider>
      );
    });
    const button = container.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toBe('es:Productos');
    expect(button.dataset.locales).toBe('es,en');
    await act(async () => {
      button.click();
    });
    expect(button.textContent).toBe('en:Products');
    await act(async () => root.unmount());
  });
});

describe('traductor compartido', () => {
  it('useT con el mismo ámbito devuelve el mismo t y otro ámbito, otro t', async () => {
    const i18n = await make();
    const seen: unknown[] = [];
    const Probe = () => {
      seen.push(useT(), useT(), useT<typeof es>(), useT(null));
      return null;
    };
    renderToStaticMarkup(
      <I18nProvider i18n={i18n}>
        <Probe />
        <Probe />
      </I18nProvider>
    );
    expect(new Set(seen).size).toBe(1);
  });

  it('cambiar de idioma devuelve otro t', async () => {
    const i18n = await make();
    const seen: unknown[] = [];
    const Probe = () => {
      seen.push(useT());
      return null;
    };
    const render = () =>
      renderToStaticMarkup(
        <I18nProvider i18n={i18n}>
          <Probe />
        </I18nProvider>
      );
    render();
    await i18n.setLocale('en');
    render();
    expect(seen).toHaveLength(2);
    expect(seen[0]).not.toBe(seen[1]);
  });
});

describe('dirección y claves faltantes en React', () => {
  it('useLocale().dir cambia con el idioma', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const i18n = createI18n({
      locales: ['es', 'ar'],
      defaultLocale: 'es',
      loaders: { es: { '': es }, ar: { '': { title: 'منتجات' } } },
      detect: false,
    });
    await i18n.ready();
    const container = document.createElement('div');
    document.body.append(container);
    const Screen = () => {
      const { dir, setLocale } = useLocale();
      return createElement('button', { onClick: () => void setLocale('ar') }, dir);
    };
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <I18nProvider i18n={i18n}>
          <Screen />
        </I18nProvider>
      );
    });
    const button = container.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toBe('ltr');
    await act(async () => {
      button.click();
    });
    expect(button.textContent).toBe('rtl');
    await act(async () => root.unmount());
    container.remove();
  });

  it('useT avisa una vez por clave aunque haya varios componentes y conserva el t compartido', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const i18n = await make();
    const seen: unknown[] = [];
    const Probe = () => {
      const t = useT();
      seen.push(t);
      return <span>{(t as unknown as (key: string) => string)('nope')}</span>;
    };
    const markup = renderToStaticMarkup(
      <I18nProvider i18n={i18n}>
        <Probe />
        <Probe />
      </I18nProvider>
    );
    expect(markup).toBe('<span>nope</span><span>nope</span>');
    expect(new Set(seen).size).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('useT llama a onMissingKey de su instancia con dev false', async () => {
    const onMissingKey = vi.fn();
    const i18n = createI18n({
      locales: ['es', 'en'],
      defaultLocale: 'es',
      loaders,
      detect: false,
      onMissingKey,
      dev: false,
    });
    await i18n.ready();
    const Probe = () => <span>{(useT() as unknown as (key: string) => string)('nope')}</span>;
    renderToStaticMarkup(
      <I18nProvider i18n={i18n}>
        <Probe />
      </I18nProvider>
    );
    expect(onMissingKey).toHaveBeenCalledWith('nope', 'es');
  });
});
