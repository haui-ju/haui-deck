import { describe, expect, it } from 'vitest';
import { Arrow } from '@lib/arrow';

const rows = [
  { id: 1, user: { name: 'Ana', age: 30 }, tags: ['a', 'b'] },
  { id: 2, user: { name: 'Luis', age: 41 }, tags: [] },
  { id: 3, user: { name: 'Marta', age: 25 }, tags: ['c'] },
];

describe('Arrow', () => {
  it('un arreglo vacío da un buffer vacío y se lee como sin filas', () => {
    expect(Arrow.createArrowBuffer([]).length).toBe(0);
  });

  it('ida y vuelta: objetos anidados y arreglos se reconstruyen', () => {
    const { result } = Arrow.fromArrowBuffer(Arrow.createArrowBuffer(rows));
    expect(result).toEqual(rows);
  });

  it('un campo ausente en una fila vuelve como null', () => {
    const buffer = Arrow.createArrowBuffer([
      { id: 1, user: { name: 'Ana', age: 30 } },
      { id: 2, user: { name: 'Luis' } },
    ]);
    const { result } = Arrow.fromArrowBuffer<{
      id: number;
      user: { name: string; age: number | null };
    }>(buffer);
    expect(result[1]).toEqual({ id: 2, user: { name: 'Luis', age: null } });
  });

  it('selectFromBuffer elige columnas y expande el prefijo con .*', () => {
    const buffer = Arrow.createArrowBuffer(rows);
    expect(Arrow.selectFromBuffer(buffer, ['id']).result[0]).toEqual({ id: 1 });
    expect(Arrow.selectFromBuffer(buffer, ['user.*']).result[2]).toEqual({
      user: { name: 'Marta', age: 25 },
    });
  });

  it('sliceFromBuffer recorta filas', () => {
    const { result } = Arrow.sliceFromBuffer<{ id: number }>(Arrow.createArrowBuffer(rows), 1, 3);
    expect(result.map(row => row.id)).toEqual([2, 3]);
  });

  it('schema lista las columnas aplanadas con su tipo', () => {
    const { fields } = Arrow.schema(Arrow.createArrowBuffer(rows));
    expect(fields.map(field => field.name)).toEqual(['id', 'user.name', 'user.age', 'tags']);
  });
});
