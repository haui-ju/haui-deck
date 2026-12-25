import { useQuery } from '@tanstack/react-query';
import { USERS_KEYS } from '@core/users/v2/users.keys';
import { getUserDetail } from './getUserDetail';

/**
 * Query del detalle de un usuario.
 *
 * @param id - `number`. Identificador del usuario.
 */
export const useGetUserDetail = (id: number) =>
  useQuery({
    queryKey: USERS_KEYS.detail(id),
    queryFn: () => getUserDetail(id),
  });
