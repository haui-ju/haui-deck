import { useMutation, useQueryClient } from '@tanstack/react-query';
import { USERS_KEYS } from '../users.keys';
import { removeUser } from './removeUser';

/**
 * Mutación para eliminar un usuario; invalida las queries de `users`.
 */
export const useRemoveUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEYS.all }),
  });
};
