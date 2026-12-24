import type { UsersListInput } from './list.get/list.type';

const PREFIX = 'users';

export const USERS_KEYS = {
  all: [PREFIX] as const,
  list: (params: UsersListInput) => [PREFIX, 'list', params] as const,
  detail: (id: number) => [PREFIX, 'detail', id] as const,
};
