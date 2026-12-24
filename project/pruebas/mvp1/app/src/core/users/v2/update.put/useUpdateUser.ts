import { useMutation, useQueryClient } from '@tanstack/react-query';
import { USERS_KEYS } from '@core/users/v2/users.keys';
import type { UserUpdateInput } from './update.type';
import { updateUser } from './updateUser';

/**
 * Mutación para actualizar un usuario; invalida las queries de `users`.
 */
export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UserUpdateInput }) => updateUser(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEYS.all }),
  });
};
