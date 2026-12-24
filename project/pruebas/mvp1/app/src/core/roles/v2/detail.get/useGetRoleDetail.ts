import { useQuery } from '@tanstack/react-query';
import { ROLES_KEYS } from '@core/roles/v2/roles.keys';
import { getRoleDetail } from './getRoleDetail';

/**
 * Query del detalle de un rol.
 *
 * @param companyId - `number`. Empresa dueña del rol.
 * @param roleId - `number`. Identificador del rol.
 */
export const useGetRoleDetail = (companyId: number, roleId: number) =>
  useQuery({
    queryKey: ROLES_KEYS.detail(companyId, roleId),
    queryFn: () => getRoleDetail(companyId, roleId),
  });
