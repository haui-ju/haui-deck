import { describe, expect, it } from 'vitest';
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
