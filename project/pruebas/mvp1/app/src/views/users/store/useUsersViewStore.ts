import { create } from 'zustand';

const getInitialData = () => ({ page: 1 });

interface UsersViewState {
  page: number;
  setPage: (page: number) => void;
  reset: () => void;
}

export const useUsersViewStore = create<UsersViewState>(set => ({
  ...getInitialData(),
  setPage: page => set({ page }),
  reset: () => set(getInitialData()),
}));
