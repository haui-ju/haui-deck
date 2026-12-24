import { Api } from '../../../../lib/api';
import mapRoleDetail from './mapRoleDetail';
import type { RoleDetailMapped, RoleDetailOutput } from './detail.type';

/**
 * Detalle de un rol de una empresa.
 *
 * @param companyId - `number`. Empresa dueña del rol.
 * @param roleId - `number`. Identificador del rol.
 */
export const getRoleDetail = async (
  companyId: number,
  roleId: number
): Promise<RoleDetailMapped> => {
  const data = await Api.get<RoleDetailOutput>(`/v2/company/${companyId}/roles/${roleId}`);
  return mapRoleDetail(data);
};
