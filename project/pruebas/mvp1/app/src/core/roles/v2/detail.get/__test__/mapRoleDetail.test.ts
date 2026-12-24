import { describe, expect, it } from 'vitest';
import mapRoleDetail from '@core/roles/v2/detail.get/mapRoleDetail';

describe('mapRoleDetail', () => {
  it('traduce el detalle de un rol', () => {
    expect(mapRoleDetail({ rolId: 7, companyId: 11, nombre: 'Admin' })).toEqual({
      id: 7,
      companyId: 11,
      name: 'Admin',
    });
  });
});
