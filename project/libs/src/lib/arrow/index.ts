import { tableFromArrays, tableFromIPC, tableToIPC } from 'apache-arrow';
import type { Table } from 'apache-arrow';
import type { ArrowResult, Plain } from './arrow.type';

type Column = NonNullable<ReturnType<Table['getChild']>>;

/**
 * Convierte filas de objetos a un buffer Arrow IPC y las lee de vuelta, con selección de columnas y recortes.
 *
 * Los objetos anidados se aplanan en columnas con nombre `padre.hijo` y los arreglos se guardan serializados; al leer se reconstruyen. Todos los métodos son estáticos.
 *
 * @example
 * const buffer = Arrow.createArrowBuffer([{ id: 1, user: { name: 'Ana' } }]);
 * const { result } = Arrow.fromArrowBuffer<{ id: number; user: { name: string } }>(buffer);
 */
export class Arrow {
  private static readonly ARRAY_PREFIX = '\x00ARR:';

  static createArrowBuffer(data: Plain[]): Uint8Array {
    if (data.length === 0) return new Uint8Array(0);
    const columns = new Map<string, unknown[]>();
    data.forEach((row, index) => Arrow.flattenIntoColumns(row, '', index, columns, data.length));
    return tableToIPC(tableFromArrays(Object.fromEntries(columns)), 'file');
  }

  static fromArrowBuffer<T = Plain>(buffer: Uint8Array): ArrowResult<T> {
    const table = tableFromIPC(buffer);
    return { result: Arrow.deserializeTable(table) as T[], table };
  }

  static selectFromBuffer<T = Plain>(buffer: Uint8Array, columns: string[]): ArrowResult<T> {
    const table = tableFromIPC(buffer);
    const selected = table.select(Arrow.resolveColumns(table, columns));
    return { result: Arrow.deserializeTable(selected) as T[], table };
  }

  static sliceFromBuffer<T = Plain>(
    buffer: Uint8Array,
    start: number,
    end: number
  ): ArrowResult<T> {
    const table = tableFromIPC(buffer);
    return { result: Arrow.deserializeTable(table.slice(start, end)) as T[], table };
  }

  static schema(buffer: Uint8Array) {
    const table = tableFromIPC(buffer);
    return {
      fields: table.schema.fields.map(field => ({ name: field.name, type: field.type.toString() })),
    };
  }

  private static resolveColumns(table: Table, columns: string[]): string[] {
    const names = table.schema.fields.map(field => field.name);
    return columns.flatMap(column => {
      if (!column.endsWith('.*')) return [column];
      const prefix = column.slice(0, -1);
      return names.filter(name => name.startsWith(prefix));
    });
  }

  private static deserializeTable(table: Table): Plain[] {
    if (table.numRows === 0) return [];
    const rows: Plain[] = Array.from({ length: table.numRows }, () => ({}));
    for (const field of table.schema.fields) {
      const column = table.getChild(field.name);
      if (column) Arrow.fillColumn(rows, field.name.split('.'), column);
    }
    return rows;
  }

  private static fillColumn(rows: Plain[], parts: string[], column: Column) {
    rows.forEach((row, index) => Arrow.setNestedValue(row, parts, Arrow.decode(column.get(index))));
  }

  private static flattenIntoColumns(
    object: Plain,
    prefix: string,
    rowIndex: number,
    columns: Map<string, unknown[]>,
    totalRows: number
  ) {
    for (const [key, value] of Object.entries(object)) {
      const fullKey = Arrow.joinKey(prefix, key);
      if (Arrow.isNested(value)) {
        Arrow.flattenIntoColumns(value as Plain, fullKey, rowIndex, columns, totalRows);
        continue;
      }
      Arrow.column(columns, fullKey, totalRows)[rowIndex] = Arrow.encode(value);
    }
  }

  private static joinKey(prefix: string, key: string): string {
    if (!prefix) return key;
    return `${prefix}.${key}`;
  }

  private static isNested(value: unknown): boolean {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    );
  }

  private static column(
    columns: Map<string, unknown[]>,
    key: string,
    totalRows: number
  ): unknown[] {
    const existing = columns.get(key);
    if (existing) return existing;
    const created = new Array<unknown>(totalRows).fill(null);
    columns.set(key, created);
    return created;
  }

  private static encode(value: unknown): unknown {
    if (Array.isArray(value)) return Arrow.ARRAY_PREFIX + JSON.stringify(value);
    return value;
  }

  private static decode(value: unknown): unknown {
    if (typeof value === 'string' && value.startsWith(Arrow.ARRAY_PREFIX)) {
      return JSON.parse(value.slice(Arrow.ARRAY_PREFIX.length));
    }
    return value;
  }

  private static setNestedValue(row: Plain, parts: string[], value: unknown) {
    const target = parts.slice(0, -1).reduce<Plain>((current, part) => {
      current[part] ??= {};
      return current[part] as Plain;
    }, row);
    target[parts[parts.length - 1] as string] = value;
  }
}

export type { ArrowResult, Plain } from './arrow.type';
