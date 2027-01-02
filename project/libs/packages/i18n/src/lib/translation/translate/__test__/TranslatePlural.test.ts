import { describe, expect, it } from 'vitest';
import type { Translation } from '@typings/i18n.type';
import { Translate } from '../index';

const ru = {
  files: {
    one: '{value} файл',
    few: '{value} файла',
    many: '{value} файлов',
    other: '{value} файла',
  },
} as const;

const ar = {
  books: {
    zero: 'لا كتب',
    one: 'كتاب',
    two: 'كتابان',
    few: '{value} كتب',
    many: '{value} كتابًا',
    other: '{value} كتاب',
  },
} as const;

const es = {
  items: { '=0': 'Sin productos', one: 'Un producto', other: '{value} productos' },
  twelve: { '!=12': 'No es doce', '=12': 'Doce', other: 'x' },
  kind: { book: 'Libro', one: 'Uno', other: 'Otro' },
  order: { '<=5': 'Pocos', one: 'Uno', other: 'Muchos' },
} as const;

const russian = Translate.translator<typeof ru>(ru, undefined, 'ru');
const arabic = Translate.translator<typeof ar>(ar, undefined, 'ar');
const spanish = Translate.translator<typeof es>(es, undefined, 'es');

const expected = (dictionary: Record<string, string>, locale: string, value: number) => {
  const category = new Intl.PluralRules(locale).select(value);
  return dictionary[category].replace('{value}', String(value));
};

describe('Translate: categorías de plural', () => {
  it.each([1, 2, 5, 11, 21, 22, 25, 111])('ruso %i coincide con Intl.PluralRules', value => {
    expect(russian('files', value)).toBe(expected(ru.files, 'ru', value));
  });

  it('ruso da las formas conocidas', () => {
    expect(russian('files', 1)).toBe('1 файл');
    expect(russian('files', 2)).toBe('2 файла');
    expect(russian('files', 5)).toBe('5 файлов');
    expect(russian('files', 11)).toBe('11 файлов');
    expect(russian('files', 21)).toBe('21 файл');
    expect(russian('files', 22)).toBe('22 файла');
    expect(russian('files', 25)).toBe('25 файлов');
    expect(russian('files', 111)).toBe('111 файлов');
  });

  it.each([0, 1, 2, 3, 11, 100])('árabe %i coincide con Intl.PluralRules', value => {
    expect(arabic('books', value)).toBe(expected(ar.books, 'ar', value));
  });

  it('las reglas exactas mandan sobre la categoría', () => {
    expect(spanish('items', 0)).toBe('Sin productos');
    expect(spanish('items', 1)).toBe('Un producto');
    expect(spanish('items', 7)).toBe('7 productos');
  });

  it('las reglas numéricas se prueban antes que la categoría, en el orden escrito', () => {
    expect(spanish('order', 1)).toBe('Pocos');
    expect(spanish('order', 9)).toBe('Muchos');
  });

  it('la regla != se cumple con cualquier número distinto', () => {
    expect(spanish('twelve', 12)).toBe('Doce');
    expect(spanish('twelve', 3)).toBe('No es doce');
    expect(spanish('twelve', 0)).toBe('No es doce');
  });

  it('una selección por texto con la clave one sigue siendo exacta', () => {
    expect(spanish('kind', 'book')).toBe('Libro');
    expect(spanish('kind', 'one')).toBe('Uno');
    expect(spanish('kind', 'library' as never)).toBe('Otro');
  });

  it('un argumento de texto numérico no usa categorías', () => {
    expect(spanish('items', '1' as never)).toBe('{value} productos'.replace('{value}', '1'));
  });

  it('sin idioma no hay categorías y se usa other', () => {
    expect(Translate.translator<typeof es>(es)('items', 1)).toBe('1 productos');
  });

  it('un idioma inválido no lanza y usa other', () => {
    const t = Translate.translator<typeof es>(es, undefined, 'not a locale!!');
    expect(t('items', 1)).toBe('1 productos');
    expect(t('items', 1)).toBe('1 productos');
  });

  it('los valores raros no lanzan', () => {
    expect(spanish('items', Number.NaN)).toBe('NaN productos');
    expect(spanish('items', Number.POSITIVE_INFINITY)).toBe('Infinity productos');
  });

  it('parts usa las mismas categorías', () => {
    expect(Translate.parts(ru, 'files', 2, undefined, 'ru')).toEqual([
      { name: 'value', value: '2' },
      ' файла',
    ]);
  });

  it('una categoría que falta cae en other', () => {
    const t = Translate.translator({ n: { other: 'muchos' } }, undefined, 'ru');
    expect(t('n' as never, 1 as never)).toBe('muchos');
  });
});

const pluralTranslation = {
  items: { '=0': 'Нет', one: 'a', few: 'b', many: 'c', other: 'd' },
  twelve: { '!=12': 'x', '=12': 'y', other: 'z' },
  kind: { book: 'Книга', one: 'Один', other: 'Другое' },
  order: { '<=5': 'a', one: 'b', other: 'c' },
} as const satisfies Translation<typeof es>;
void pluralTranslation;

const typeChecks = () => {
  russian('files', 3);
  spanish('items', 3);
  // @ts-expect-error las categorías exigen un número
  russian('files', 'tres');
};
void typeChecks;

const incomplete = {
  // @ts-expect-error la regla =0 es obligatoria aunque las categorías sean libres
  items: { one: 'a', other: 'd' },
  twelve: { '!=12': 'x', '=12': 'y', other: 'z' },
  kind: { book: 'Книга', one: 'Один', other: 'Другое' },
  order: { '<=5': 'a', one: 'b', other: 'c' },
} as const satisfies Translation<typeof es>;
void incomplete;
