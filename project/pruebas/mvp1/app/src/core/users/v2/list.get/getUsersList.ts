import { Api } from '../../../../lib/api';
import mapUsersList from './mapUsersList';
import type { UsersListInput, UsersListMapped, UsersListOutput } from './list.type';

/**
 * Lista usuarios paginados.
 *
 * @param params - `UsersListInput`. Paginación (`pnum` desde 1, `size`).
 */
export const getUsersList = async (params: UsersListInput): Promise<UsersListMapped> => {
  const data = await Api.get<UsersListOutput>('/v2/users/list', { params });
  return mapUsersList(data);
};
