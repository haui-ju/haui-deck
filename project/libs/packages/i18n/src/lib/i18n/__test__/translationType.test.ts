import { describe, expect, it } from 'vitest';
import type { Translation } from '@typings/i18n.type';

const es = { items: { '=0': 'Nada', other: '{value} cosas' }, title: 'Hola' } as const;

describe('Translation', () => {
  it('un idioma puede usar categorías de plural aunque el idioma por defecto no las use', () => {
    const ru: Translation<typeof es> = {
      items: {
        '=0': 'Ничего',
        one: '{value} вещь',
        few: '{value} вещи',
        many: '{value} вещей',
        other: '{value} вещи',
      },
      title: 'Привет',
    };
    expect(ru.title).toBe('Привет');
  });

  it('sigue exigiendo los casos que no son categorías', () => {
    // @ts-expect-error falta '=0'
    const broken: Translation<typeof es> = { items: { other: 'x' }, title: 'Hola' };
    expect(broken.title).toBe('Hola');
  });
});
