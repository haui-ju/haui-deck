import { describe, expect, it, vi } from 'vitest';
import { Translate } from '@lib/translate';

const es = {
  title: 'Productos',
  welcome: 'Hola {name}, {name} te damos la bienvenida',
  remove: 'Vas a eliminar {name}.',
  count: '{count} cosas',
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

const t = Translate.translator<typeof es>(es);

const typeChecks = () => {
  t('title');
  t('welcome', { name: 'Ana' });
  t('remove', { name: undefined });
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

describe('Translate', () => {
  it('devuelve el texto y la clave si no existe', () => {
    expect(t('title')).toBe('Productos');
    expect(Translate.translator(es)('no.existe' as never)).toBe('no.existe');
  });

  it('inserta un valor las veces que aparezca', () => {
    expect(t('welcome', { name: 'Ana' })).toBe('Hola Ana, Ana te damos la bienvenida');
  });

  it('una variable ausente, undefined o null se pinta vacía', () => {
    expect(Translate.translator(es)('remove' as never)).toBe('Vas a eliminar .');
    expect(t('remove', { name: undefined })).toBe('Vas a eliminar .');
    expect(t('remove', { name: null })).toBe('Vas a eliminar .');
  });

  it('el cero y el texto vacío sí se pintan', () => {
    expect(t('count', { count: 0 })).toBe('0 cosas');
    expect(t('count', { count: '' })).toBe(' cosas');
  });

  it('elige por valor exacto y usa other como respaldo', () => {
    expect(t('status', 'baja')).toBe('De baja');
    expect(Translate.translator(es)('status', 'borrado' as never)).toBe('Desconocido');
  });

  it('elige por reglas numéricas, de arriba hacia abajo, e inserta {value}', () => {
    expect(t('items', 0)).toBe('Sin productos');
    expect(t('items', 1)).toBe('Un producto');
    expect(t('items', 7)).toBe('7 productos');
    expect(t('items', 12)).toBe('Muchos (12)');
  });

  it('parts divide el texto en trozos y variables, también con reglas numéricas', () => {
    expect(Translate.parts(es, 'welcome', { name: 'Ana' })).toEqual([
      'Hola ',
      { name: 'name', value: 'Ana' },
      ', ',
      { name: 'name', value: 'Ana' },
      ' te damos la bienvenida',
    ]);
    expect(Translate.parts(es, 'items', 7)).toEqual([{ name: 'value', value: '7' }, ' productos']);
    expect(Translate.parts(es, 'no.existe')).toEqual(['no.existe']);
  });

  it('combina regla numérica y variables, con other por defecto', () => {
    expect(t('stock', { value: 3, name: 'café' })).toBe('Quedan 3 de café');
    expect(t('stock', { value: 0, name: 'café' })).toBe('Agotado');
    expect(t('stock', { value: 9, name: 'café' })).toBe('Disponible');
  });

  void typeChecks;
});

describe('Translate: casos límite de equivalencia', () => {
  const dictionary = {
    plain: 'Sin variables',
    empty: '',
    only: '{a}',
    twice: '{a}-{a}-{b}',
    spaced: '{ a } {1x}',
    value: 'Valor {value}',
    eq: { '=2': 'dos', other: 'otro {value}' },
    lt: { '<0': 'negativo', other: 'no negativo' },
    le: { '<=1.5': 'hasta uno y medio', other: 'más' },
    gt: { '>100': 'enorme', other: 'normal' },
    ge: { '>=-1': 'desde menos uno', other: 'menos' },
    exact: { a: 'A', 'b c': 'B C', other: 'O' },
    noOther: { x: 'X' },
  } as Record<string, unknown>;
  const u = Translate.translator(dictionary as never) as unknown as (
    key: string,
    arg?: unknown
  ) => string;

  it('texto sin placeholders y texto vacío', () => {
    expect(u('plain')).toBe('Sin variables');
    expect(u('plain', { a: 1 })).toBe('Sin variables');
    expect(u('empty')).toBe('');
  });

  it('placeholders repetidos, ausentes y mal formados', () => {
    expect(u('only', { a: 'x' })).toBe('x');
    expect(u('twice', { a: 1, b: 2 })).toBe('1-1-2');
    expect(u('twice', { a: 1 })).toBe('1-1-');
    expect(u('twice')).toBe('--');
    expect(u('spaced', { a: 1 })).toBe('{ a } ');
  });

  it('repetir la llamada da la misma salida (caché)', () => {
    expect(u('twice', { a: 1, b: 2 })).toBe('1-1-2');
    expect(u('twice', { a: 3, b: 4 })).toBe('3-3-4');
  });

  it('{value} sin selector se pinta vacío y con él, el valor', () => {
    expect(u('value', { value: 5 })).toBe('Valor 5');
    expect(u('value')).toBe('Valor ');
  });

  it('reglas =, <, <=, >, >= y other', () => {
    expect(u('eq', 2)).toBe('dos');
    expect(u('eq', 3)).toBe('otro 3');
    expect(u('lt', -1)).toBe('negativo');
    expect(u('lt', 0)).toBe('no negativo');
    expect(u('le', 1.5)).toBe('hasta uno y medio');
    expect(u('le', 1.6)).toBe('más');
    expect(u('gt', 101)).toBe('enorme');
    expect(u('gt', 100)).toBe('normal');
    expect(u('ge', -1)).toBe('desde menos uno');
    expect(u('ge', -2)).toBe('menos');
  });

  it('selector no numérico: las reglas no aplican y cae en other', () => {
    expect(u('eq', '2')).toBe('otro 2');
    expect(u('lt', 'abc')).toBe('no negativo');
    expect(u('eq', undefined)).toBe('otro ');
    expect(u('eq', { value: 2 })).toBe('dos');
  });

  it('claves literales del texto, con espacios y sin other', () => {
    expect(u('exact', 'a')).toBe('A');
    expect(u('exact', 'b c')).toBe('B C');
    expect(u('exact', 'zzz')).toBe('O');
    expect(u('noOther', 'x')).toBe('X');
    expect(u('noOther', 'y')).toBe('noOther');
  });

  it('claves inexistentes o heredadas de Object devuelven la clave', () => {
    expect(u('missing')).toBe('missing');
    expect(u('constructor')).toBe('constructor');
    expect(u('toString')).toBe('toString');
    expect(u('__proto__')).toBe('__proto__');
  });

  it('parts coincide con t en texto sin placeholders y con repetidos', () => {
    expect(Translate.parts(dictionary as never, 'plain')).toEqual(['Sin variables']);
    expect(Translate.parts(dictionary as never, 'empty')).toEqual([]);
    expect(Translate.parts(dictionary as never, 'twice', { a: 1 })).toEqual([
      { name: 'a', value: '1' },
      '-',
      { name: 'a', value: '1' },
      '-',
      { name: 'b', value: '' },
    ]);
  });

  it('solo usa parámetros propios: constructor, toString y __proto__ quedan vacíos', () => {
    const dict = { hi: 'a {constructor}|{toString}|{__proto__}|{name}' };
    const plain = Translate.translator(dict);
    expect(plain('hi', { name: 'Ana' } as never)).toBe('a |||Ana');
    const parts = Translate.parts(dict, 'hi', { name: 'Ana' });
    expect(parts).toEqual([
      'a ',
      { name: 'constructor', value: '' },
      '|',
      { name: 'toString', value: '' },
      '|',
      { name: '__proto__', value: '' },
      '|',
      { name: 'name', value: 'Ana' },
    ]);
  });

  it('un parámetro propio con ese nombre sí se usa', () => {
    const plain = Translate.translator({ hi: '{constructor}' });
    expect(plain('hi', { constructor: 'X' } as never)).toBe('X');
  });
});

describe('Translate nunca lanza', () => {
  const cyclic: Record<string, unknown> = {};
  cyclic.other = cyclic;
  const hostile = {
    numero: 5,
    nulo: null,
    otroNulo: { other: null },
    ciclico: cyclic,
    lista: ['a'],
    texto: 'Hola {name}',
  } as never;

  it.each(['numero', 'nulo', 'otroNulo', 'ciclico', 'lista'])(
    '%s devuelve la clave y avisa como clave faltante',
    key => {
      const missing: string[] = [];
      const t = Translate.translator(hostile, k => missing.push(k));
      expect(t(key as never)).toBe(key);
      expect(Translate.parts(hostile, key)).toEqual([key]);
      expect(missing).toEqual([key]);
    }
  );

  it('una variable que no se puede convertir a texto devuelve la clave', () => {
    const t = Translate.translator(hostile);
    const bad = {
      toString() {
        throw new Error('boom');
      },
    };
    expect(t('texto' as never, { name: bad } as never)).toBe('texto');
  });

  it('solo lee claves propias: una clave heredada no existe', () => {
    const inherited = Object.create({ polluted: 'YES' });
    expect(Translate.translator(inherited)('polluted' as never)).toBe('polluted');
  });
});

describe('claves que parecen regla pero no se reconocen', () => {
  it('avisa una vez a onInvalidRule y las trata como texto exacto', () => {
    const entry = { '=>5': 'raro', '==3': 'doble', other: 'otro' };
    const dictionary = { items: entry };
    const onInvalid = vi.fn();
    const t = Translate.translator<typeof dictionary>(dictionary, undefined, 'es', onInvalid);
    expect((t as unknown as (key: string, value: number) => string)('items', 9)).toBe('otro');
    expect(onInvalid).toHaveBeenCalledWith('items', '=>5');
    expect(onInvalid).toHaveBeenCalledWith('items', '==3');
    expect(onInvalid).toHaveBeenCalledTimes(2);
    (t as unknown as (key: string, value: number) => string)('items', 9);
    expect(onInvalid).toHaveBeenCalledTimes(2);
  });
});
