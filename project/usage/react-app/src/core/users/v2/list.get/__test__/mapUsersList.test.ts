import { describe, expect, it } from 'vitest';
import mapUsersList from '@core/users/v2/list.get/mapUsersList';

describe('mapUsersList', () => {
  it('traduce los campos del backend y marca baja como inactivo', () => {
    const mapped = mapUsersList({
      data: [
        { usuarioId: 1, nombre: 'Ana', email: 'a@b.c', estado: 'activo' },
        { usuarioId: 2, nombre: 'Luis', email: null, estado: 'baja' },
      ],
      totalCount: 2,
    });
    expect(mapped).toEqual({
      items: [
        { id: 1, name: 'Ana', email: 'a@b.c', active: true },
        { id: 2, name: 'Luis', email: null, active: false },
      ],
      total: 2,
    });
  });
});
