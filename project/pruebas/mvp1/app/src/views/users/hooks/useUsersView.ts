import { useEffect } from 'react';
import { useUsersViewStore } from '../store/useUsersViewStore';

/**
 * Orquesta la vista de usuarios: reinicia su store al desmontar.
 */
export const useUsersView = () => {
  const reset = useUsersViewStore(state => state.reset);

  useEffect(() => () => reset(), [reset]);
};
