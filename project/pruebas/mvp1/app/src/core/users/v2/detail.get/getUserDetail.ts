import { Api } from '../../../../lib/api';
import mapUserDetail from './mapUserDetail';
import type { UserDetailMapped, UserDetailOutput } from './detail.type';

/**
 * Detalle de un usuario.
 *
 * @param id - `number`. Identificador del usuario.
 */
export const getUserDetail = async (id: number): Promise<UserDetailMapped> => {
  const data = await Api.get<UserDetailOutput>(`/v2/users/${id}`);
  return mapUserDetail(data);
};
