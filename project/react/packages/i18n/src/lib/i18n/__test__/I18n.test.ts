import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18n } from '@lib/i18n';

const es = {
  title: 'Productos',
  welcome: 'Hola {name}, {name} te damos la bienvenida',
  status: { activo: 'Activo', baja: 'De baja', other: 'Desconocido' },
  mode: { light: 'Claro', dark: 'Oscuro' },
  items: {
    '=0': 'Sin productos',
    '=1': 'Un producto',
    '<=10': '{value} productos',
    '>10': 'Muchos ({value})',
  },
  stock: { '<=0': 'Agotado', '<5': 'Quedan {value} de {name}', other: 'Disponible' },
} as const;

const LOCALES = ['es', 'en'];
const MAIN_LOCALE = 'es';
const other = 'en';

const CONFIG = { locales: LOCALES, main: MAIN_LOCALE };

const t = I18n.translator<typeof es>(es);

const typeChecks = () => {
  t('title');
  t('welcome', { name: 'Ana' });
  t('status', 'activo');
  t('status', 'borrado');
  t('mode', 'dark');
  t('items', 3);
  t('stock', { value: 3, name: 'café' });
  // @ts-expect-error la clave no existe
  t('titel');
  // @ts-expect-error falta la variable name
  t('welcome');
  // @ts-expect-error sin other, solo valen los valores listados
  t('mode', 'blue');
  // @ts-expect-error las reglas numéricas exigen un número
  t('items', 'tres');
  // @ts-expect-error stock necesita además la variable name
  t('stock', 3);
};

describe('I18n', () => {
  beforeEach(() => {
    I18n.configure(CONFIG);
  });

  afterEach(async () => {
    await I18n.setLocale(MAIN_LOCALE);
  });

  it('devuelve el texto y la clave si no existe', () => {
    expect(t('title')).toBe('Productos');
    expect(I18n.translator(es)('no.existe' as never)).toBe('no.existe');
  });

  it('inserta un valor las veces que aparezca', () => {
    expect(t('welcome', { name: 'Ana' })).toBe('Hola Ana, Ana te damos la bienvenida');
  });

  it('elige por valor exacto y usa other como respaldo', () => {
    expect(t('status', 'baja')).toBe('De baja');
    expect(I18n.translator(es)('status', 'borrado' as never)).toBe('Desconocido');
  });

  it('elige por reglas numéricas, de arriba hacia abajo, e inserta {value}', () => {
    expect(t('items', 0)).toBe('Sin productos');
    expect(t('items', 1)).toBe('Un producto');
    expect(t('items', 7)).toBe('7 productos');
    expect(t('items', 12)).toBe('Muchos (12)');
  });

  it('parts divide el texto en trozos y variables, también con reglas numéricas', () => {
    expect(I18n.parts(es, 'welcome', { name: 'Ana' })).toEqual([
      'Hola ',
      { name: 'name', value: 'Ana' },
      ', ',
      { name: 'name', value: 'Ana' },
      ' te damos la bienvenida',
    ]);
    expect(I18n.parts(es, 'items', 7)).toEqual([{ name: 'value', value: '7' }, ' productos']);
    expect(I18n.parts(es, 'no.existe')).toEqual(['no.existe']);
  });

  it('combina regla numérica y variables, con other por defecto', () => {
    expect(t('stock', { value: 3, name: 'café' })).toBe('Quedan 3 de café');
    expect(t('stock', { value: 0, name: 'café' })).toBe('Agotado');
    expect(t('stock', { value: 9, name: 'café' })).toBe('Disponible');
  });

  it('cambia el idioma y avisa a los suscriptores una vez', async () => {
    let calls = 0;
    const unsubscribe = I18n.subscribe(() => {
      calls += 1;
    });
    await I18n.setLocale(other);
    expect(I18n.getLocale()).toBe(other);
    unsubscribe();
    expect(calls).toBe(1);
  });

  it('carga el idioma nuevo en los diccionarios registrados antes de cambiar (sin parpadeo)', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const bundle = I18n.define(es, {
      [other]: async () => {
        await gate;
        return { default: { ...es, title: 'Products' } };
      },
    });
    const switching = I18n.setLocale(other);
    expect(I18n.getLocale()).toBe(MAIN_LOCALE);
    release();
    await switching;
    expect(I18n.getLocale()).toBe(other);
    expect(I18n.translator<typeof es>(bundle.get(other))('title')).toBe('Products');
  });

  it('si se pide otro idioma antes de terminar, gana el último', async () => {
    await Promise.all([I18n.setLocale(other), I18n.setLocale(MAIN_LOCALE)]);
    expect(I18n.getLocale()).toBe(MAIN_LOCALE);
  });

  it('ready() carga el idioma activo para esperar antes del primer render', async () => {
    let loads = 0;
    I18n.define(es, {
      [other]: async () => {
        loads += 1;
        return { default: es };
      },
    });
    await I18n.setLocale(other);
    await I18n.ready();
    expect(loads).toBe(1);
  });

  it('carga un idioma bajo demanda una sola vez', async () => {
    let loads = 0;
    const bundle = I18n.define(es, {
      [other]: async () => {
        loads += 1;
        return { default: { ...es, title: 'Products' } };
      },
    });
    expect(bundle.get(other)).toBe(es);
    await bundle.load(other);
    await bundle.load(other);
    expect(loads).toBe(1);
    expect(I18n.translator<typeof es>(bundle.get(other))('title')).toBe('Products');
  });

  void typeChecks;
});

describe('idioma inicial y <html lang>', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const fresh = async (options: Record<string, unknown> = {}) => {
    vi.resetModules();
    const { I18n: Fresh } = await import('@lib/i18n');
    Fresh.configure({ ...CONFIG, ...options });
    return Fresh;
  };

  it('en la primera visita usa el idioma del navegador si está en locales (detect)', async () => {
    vi.stubGlobal('navigator', { languages: [`${other}-XX`, MAIN_LOCALE] });
    expect((await fresh()).getLocale()).toBe(other);
  });

  it('con detect en false usa el idioma principal', async () => {
    vi.stubGlobal('navigator', { languages: [other] });
    expect((await fresh({ detect: false })).getLocale()).toBe(MAIN_LOCALE);
  });

  it('ignora los idiomas del navegador que no están en locales', async () => {
    vi.stubGlobal('navigator', { languages: ['xx-YY'] });
    expect((await fresh()).getLocale()).toBe(MAIN_LOCALE);
  });

  it('<html lang> sigue al idioma activo cuando htmlLang está activo', async () => {
    const root = { lang: '' };
    vi.stubGlobal('document', { documentElement: root });
    await (await fresh()).setLocale(other);
    expect(root.lang).toBe(other);
  });

  it('con htmlLang en false no toca <html lang>', async () => {
    const root = { lang: '' };
    vi.stubGlobal('document', { documentElement: root });
    await (await fresh({ htmlLang: false })).setLocale(other);
    expect(root.lang).toBe('');
  });

  it('usar I18n antes de configure lanza un error claro', async () => {
    vi.resetModules();
    const { I18n: Fresh } = await import('@lib/i18n');
    expect(() => Fresh.getLocale()).toThrow('I18n.configure');
  });
});
