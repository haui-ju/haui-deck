import { useMutation, useQueryClient } from '@tanstack/react-query';
import { USERS_KEYS } from '@core/users/v2/users.keys';
import { createUser } from './createUser';

/**
 * Mutación para crear un usuario; invalida las queries de `users`.
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEYS.all }),
  });
};
