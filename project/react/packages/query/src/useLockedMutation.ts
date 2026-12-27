import { useMutation, type MutateOptions, type UseMutationOptions } from '@tanstack/react-query';
import { useRef } from 'react';
import type { ApiError } from '@haui-ju/api';

/**
 * `useMutation` que ignora un segundo disparo mientras el primero no termina.
 *
 * `isPending` llega al componente después de un doble clic rápido, así que no basta con deshabilitar el botón; este hook lleva el bloqueo y lo libera en `onSettled`.
 *
 * @param options - `UseMutationOptions`. Las mismas de `useMutation`; el error por defecto es `ApiError`.
 *
 * @returns `UseMutationResult`. Igual que `useMutation`, con `mutate` bloqueado mientras hay una petición en curso.
 *
 * @example
 * const createUser = useLockedMutation({ mutationFn: createUserService });
 * createUser.mutate(body, { onSuccess: (user) => navigate(`/users/${user.id}`) });
 */
const useLockedMutation = <TData, TVariables = void, TError = ApiError, TContext = unknown>(
  options: UseMutationOptions<TData, TError, TVariables, TContext>
) => {
  const locked = useRef(false);
  const mutation = useMutation(options);

  const mutate = (
    variables: TVariables,
    callbacks?: MutateOptions<TData, TError, TVariables, TContext>
  ) => {
    if (locked.current) return;
    locked.current = true;
    mutation.mutate(variables, {
      ...callbacks,
      onSettled: (...args) => {
        locked.current = false;
        callbacks?.onSettled?.(...args);
      },
    });
  };

  return { ...mutation, mutate };
};

export default useLockedMutation;
