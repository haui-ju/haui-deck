import { describe, expect, it } from 'vitest';
import mapUserDetail from '@core/users/v2/detail.get/mapUserDetail';

describe('mapUserDetail', () => {
  it('traduce el detalle de un usuario', () => {
    expect(mapUserDetail({ usuarioId: 3, nombre: 'Marta', email: null, estado: 'baja' })).toEqual({
      id: 3,
      name: 'Marta',
      email: null,
      active: false,
    });
  });
});
