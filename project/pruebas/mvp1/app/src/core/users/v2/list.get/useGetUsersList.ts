import { useQuery } from '@tanstack/react-query';
import { USERS_KEYS } from '../users.keys';
import { getUsersList } from './getUsersList';
import type { UsersListInput } from './list.type';

/**
 * Query de la lista de usuarios.
 *
 * @param params - `UsersListInput`. Paginación.
 */
export const useGetUsersList = (params: UsersListInput) =>
  useQuery({
    queryKey: USERS_KEYS.list(params),
    queryFn: () => getUsersList(params),
  });
